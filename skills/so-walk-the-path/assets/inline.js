const $ = name => root.querySelector(`[data-slot="${name}"]`);
const trail = JSON.parse(root.querySelector('#trail-data').textContent);
const events = trail.events, sources = new Map(trail.sources.map(s => [s.id,s]));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let index = 0, playing = false, cards = [], current = 0, questions = [], overview=false, edges;
let following=true, camera={x:0,y:0,zoom:1}, drag;
const stateBridge=createWidgetStateBridge(typeof crypto.randomUUID==='function'?crypto.randomUUID():String(Date.now())+Math.random());
const node = (tag,text,cls) => {const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
function save() {
  window.openai?.setWidgetState(stateBridge.outgoing({step:index,dwell:$('dwell').value},{step:index+1,event:events[index].id,format:trail.format}))?.catch(()=>{});
}
function layout(animate=true) {
  const width=$('viewport').getBoundingClientRect().width;
  const cardWidth=Math.min(400,Math.max(1,width-24)), stride=cardWidth+140;
  cards.forEach((c,i)=>{c.style.width=cardWidth+'px';c.style.left=(i*stride)+'px';});
  if(edges){edges.replaceChildren();edges.setAttribute('width',String(stride*cards.length));edges.setAttribute('height',String(Math.max(110,...cards.map(c=>c.offsetHeight))));questions.forEach((q,i)=>{if(!q.routeAnswer||i>=questions.length-1)return;const y=cards[i].offsetHeight-40,path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',`M ${i*stride+cardWidth} ${y} C ${i*stride+cardWidth+70} ${y}, ${(i+1)*stride-70} 30, ${(i+1)*stride} 30`);edges.append(path);});}
  if(following)camera={x:(width-cardWidth)/2-current*stride,y:0,zoom:1};
  $('world').style.transitionDuration=animate&&!reduced?'850ms':'0ms';
  $('world').style.transform=`translate(${camera.x}px,${camera.y}px) scale(${camera.zoom})`;
  $('camera-status').textContent=overview?'Overview':following?'Following step':`Free view · ${Math.round(camera.zoom*100)}%`;
  $('viewport').style.height=(Math.max(110,...cards.map(c=>c.offsetHeight))+16)+'px';
}
function render() {
  const e=events[index], reached=questionRoute(trail,index);questions=reached;
  const world=$('world');world.replaceChildren();cards=[];current=Math.max(0,reached.length-1);
  edges=document.createElementNS('http://www.w3.org/2000/svg','svg');edges.classList.add('connectors');edges.setAttribute('aria-hidden','true');world.append(edges);
  reached.forEach((q,i)=>{
    const card=node('article',undefined,'question');
    card.append(node('span',`Question ${i+1}`,'text-small text-muted'),node('strong',q.text));
    const inspect=node('button','Inspect question','btn btn-ghost');inspect.onclick=()=>playback.jump(q.eventIndex);card.append(inspect);
    const options=node('div',undefined,'options');
    q.options.forEach(o=>{
      const declined=['Rejected','Not taken'].includes(o.disposition);
      const row=node('div',undefined,'option'+(o.selected?' selected':declined?' not-selected':''));row.append(node('span',(o.selected?'+ ':declined?'− ':'')+o.text));
      if(o.recommended)row.append(node('span','Recommended','text-small'));
      if(o.disposition)row.append(node('span',o.disposition,'text-small'));
      options.append(row);
    });card.append(options);
    if(!q.recommendationRecorded)card.append(node('span','Recommendation not recorded','text-small text-muted'));
    if(!q.options.length)card.append(node('span','Options not recorded','text-small text-muted'));
    if(q.routeAnswer&&q.answerText){const answer=node('div',undefined,'answer-path');answer.append(node('span',q.completeness==='partial'?'Partial answer: ':q.hasSelection?'Selected answer: ':'Recorded answer: ','text-small'),node('strong',q.answerText),node('div','Journey order · not proof of causation','text-small text-muted'));card.append(answer);}
    else card.append(node('span',q.completeness==='unknown'?'Answer unknown · reply retained in evidence':'Awaiting an answer','text-small'));
    world.append(card);cards.push(card);
  });
  if(!cards.length){const intro=node('div','The destination is set. Play to reach the first question.','question');world.append(intro);cards.push(intro);}
  const revisions=new Map(),states=new Map();$('history').replaceChildren();
  events.slice(0,index+1).forEach(event=>{
    const p=event.data.payload||{}, ds=p.introduced||(p.destinationId&&p.revision?[p]:[]);
    ds.forEach(d=>{revisions.set(d.destinationId,d);$('history').append(node('p',`${d.destinationId} @ ${d.revision}: ${sources.get(d.formulationSource)?.content||'Formulation unavailable'}`));});
    if(['split','merge'].includes(p.changeKind))(p.from||[]).forEach(prior=>states.set(prior.split('@')[0],'replaced'));
    if(p.destinationId&&p.pursuitState)states.set(p.destinationId,p.pursuitState);
  });
  $('goal').replaceChildren();
  for(const d of destinationState(trail,index)){const id=d.destinationId;if(states.get(id)==='replaced')continue;for(const f of d.formulations){const goal=node('p',f.text);goal.append(node('span',`${id} @ ${f.revision} · ${f.kind==='clarification'?'added clarification':'intent'} · source ${f.sourceId}`,'revision text-small text-muted'));$('goal').append(goal);}if(d.gap)$('goal').append(node('p',d.gap,'text-small'));}
  if(!revisions.size)$('goal').append(node('p','Destination formulation not recorded.'));
  const beat=destinationBeat(trail,index), beatBox=$('destination-beat');beatBox.replaceChildren();beatBox.hidden=!beat;$('goal-section').hidden=!!beat;
  if(beat){const clarification=beat.kind==='clarification';beatBox.append(node('h3',clarification?'Destination clarified':beat.before.length?'Destination changed':'Destination set'));for(const[side,items]of [['before',beat.before],['after',beat.after]])for(const d of items){const row=node('div',undefined,'destination-line'+(clarification?'':' destination-'+side)),label=clarification?(side==='before'?'Earlier intent still applies: ':'Added clarification: '):(side==='before'?'− Before: ':'+ Now: ');row.append(node('strong',label+d.text),node('span',`${d.destinationId} @ ${d.revision} · source ${d.sourceId}`,'revision text-small'));beatBox.append(row);}if(beat.gap)beatBox.append(node('p',beat.gap,'text-small'));}
  const actor=e.data.actor||{};
  $('evidence').replaceChildren(node('p',`Record ${e.id} · ${actor.kind||'unknown actor'} ${actor.id||''} · ${actor.authority||'authority not recorded'} · session ${e.data.sessionId||'unknown'} · sequence ${e.data.seq??'unknown'}`,'evidence-meta text-small'));
  const sourceRefs=e.data.sourceRefs||[];
  for(const ref of sourceRefs){const source=sources.get(ref);$('evidence').append(node('p',`Source ${ref} · verbatim retained text`,'evidence-meta text-small'),node('blockquote',source?.erased?'[Source erased]':source?.content||'Source unavailable','source'));}
  if(!sourceRefs.length)$('evidence').append(node('p','No source reference recorded for this step.'));
  if(trail.warnings.length)$('evidence').append(node('p',trail.warnings.join('; ')));
  $('position').textContent=`${index+1} / ${events.length}`;$('scrub').value=index;
  $('status').textContent=`${playing?'Playing':'Paused'} · ${reached.length} questions reached · ${e.type.replace('org.sflo.trail.','').replaceAll('.',' · ')}`;
  const p=e.data.payload||{}, evidence=p.evidenceAuthority||'not recorded', checks=[];
  if(p.testState)checks.push('Test: '+p.testState);
  if(p.testResult)checks.push('Result: '+p.testResult);
  if(p.executionState)checks.push('Execution: '+p.executionState);
  if(p.unresolvedParts)checks.push('Still unknown: '+p.unresolvedParts.join(', '));
  const unresolved=reached.filter(q=>!q.routeAnswer||q.completeness==='partial').at(-1);
  if(unresolved)checks.push('Open question: '+unresolved.text);
  const choice=e.data.payload?.selection||e.type.includes('.answer.');
  $('evidence-status').textContent=[choice?'The source records the answer; it does not by itself show that the choice worked.':null,'Verification status: '+evidence,...checks].filter(Boolean).join(' · ');
  $('previous').disabled=index===0;$('next').disabled=index===events.length-1;
  root.dataset.step=String(index);layout();
}
const playback=createPlayback({length:events.length,delay:()=>Number($('dwell').value)+(reduced?0:850),onChange:state=>{index=state.index;playing=state.playing;$('play').textContent=playing?'Pause':index===events.length-1?'Replay journey':'Play journey';render();},onSave:save});
$('play').onclick=()=>playback.play();
$('previous').onclick=()=>playback.jump(index-1);$('next').onclick=()=>playback.jump(index+1);
$('overview').onclick=()=>{overview=!overview;root.classList.toggle('overview',overview);$('overview').setAttribute('aria-pressed',String(overview));$('overview').textContent=overview?'Close overview':'Overview';layout();};
$('scrub').max=events.length-1;$('scrub').oninput=e=>playback.jump(Number(e.target.value));
$('dwell').onchange=()=>{save();playback.reschedule();};
function restore(state){if(!stateBridge.accept(state))return;const s=state.privateContent;if(Number.isInteger(s.step)){if(['1800','4000','7000'].includes(s.dwell))$('dwell').value=s.dwell;playback.restore(s.step);}}
window.addEventListener('openai:set_globals',event=>restore(event.detail?.globals?.widgetState));
document.addEventListener('visibilitychange',()=>{if(document.hidden)playback.pause();});
function follow(){following=true;overview=false;root.classList.remove('overview');$('overview').setAttribute('aria-pressed','false');$('overview').textContent='Overview';layout();}
$('follow').onclick=follow;
function zoom(factor){overview=false;root.classList.remove('overview');$('overview').setAttribute('aria-pressed','false');$('overview').textContent='Overview';following=false;const box=$('viewport').getBoundingClientRect(),z=Math.max(.5,Math.min(2,camera.zoom*factor)),ratio=z/camera.zoom;camera={x:box.width/2-(box.width/2-camera.x)*ratio,y:box.height/2-(box.height/2-camera.y)*ratio,zoom:z};layout(false);}
$('zoom-in').onclick=()=>zoom(1.2);$('zoom-out').onclick=()=>zoom(1/1.2);
$('viewport').addEventListener('pointerdown',e=>{if(overview||e.target.closest('button,a,input,select'))return;following=false;drag={x:e.clientX,y:e.clientY,camera:{...camera}};$('viewport').setPointerCapture(e.pointerId);});
$('viewport').addEventListener('pointermove',e=>{if(!drag)return;camera.x=drag.camera.x+e.clientX-drag.x;camera.y=drag.camera.y+e.clientY-drag.y;layout(false);});
for(const event of ['pointerup','pointercancel','lostpointercapture'])$('viewport').addEventListener(event,()=>{drag=null;});
$('viewport').addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();zoom(e.deltaY<0?1.1:1/1.1);},{passive:false});
new ResizeObserver(()=>layout(false)).observe($('viewport'));
$('title').textContent=trail.title;$('format').textContent=`${trail.format==='markdown'?'Markdown':'JSONL'} · ${events.length} recorded steps`;
$('coverage').textContent=trail.label;
render();restore(window.openai?.widgetState);
