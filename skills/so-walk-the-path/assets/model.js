// Projection only: source events remain the authority. No inferred branches.
export function questionRoute(trail, cutoff = trail.events.length - 1) {
  const visible = trail.events.slice(0, cutoff + 1);
  const source = new Map(trail.sources.map(s => [s.id, s]));
  const body = e => (e.data.sourceRefs || []).map(id => source.get(id)?.content).filter(Boolean).join('\n\n');
  return visible.flatMap((e, eventIndex) => {
    if (!e.type.endsWith('.question.presented') && !e.type.endsWith('.question')) return [];
    const p = e.data.payload || {};
    if (!p.questionId) return [];
    const reopenedAt = visible.findLastIndex(a => (a.data.links || []).some(l => l.relation === 'reopens' && l.target === e.id && (l.targetSource || a.source) === e.source));
    const answers = visible.filter((a, ai) => ai > reopenedAt && (a.data.links || []).some(l => l.relation === 'answers' && l.target === e.id && (l.targetSource || a.source) === e.source));
    const answer = answers.at(-1);
    const completeness = answer?.data.payload?.completeness || (answer?'recorded':'unanswered');
    const routeAnswer = !!answer && !['unknown','unanswered'].includes(completeness);
    const candidateSelection = routeAnswer ? answer?.data.payload?.selection : undefined;
    const selection = candidateSelection?.questionId === p.questionId ? candidateSelection : undefined;
    const selected = selection?.questionId === p.questionId ? selection.selectedOptionIds || [] : [];
    const options = (p.options || []).map(o => ({id:o.id, text:o.label || o.text || o.id, recommended:o.recommended === true || (p.recommendedOptionIds || []).includes(o.id), selected:selected.includes(o.id), disposition:selected.includes(o.id)?'Selected':(selection?.rejectedOptionIds || []).includes(o.id)?'Rejected':(selection?.deferredOptionIds || []).includes(o.id)?'Deferred':selected.length?'Not taken':null}));
    return [{key:e.source+'#'+e.id, eventIndex, questionId:p.questionId, text:p.questionText || body(e) || 'Question wording not recorded', options, recommendationRecorded:options.some(o=>o.recommended), answerEvent:answer?.id, answerText:answer ? (selected.length ? selected.map(id=>options.find(o=>o.id===id)?.text || id).join('; ') : body(answer) || 'Answer wording unavailable') : null, completeness, routeAnswer, hasSelection:selected.length > 0}];
  });
}

function projectDestinations(trail,cutoff) {
  const source=new Map(trail.sources.map(s=>[s.id,s]));
  const active=new Map(),history=new Map();
  for(const e of trail.events.slice(0,cutoff+1)){
    const p=e.data.payload||{};
    for(const d of p.introduced||(p.destinationId&&p.revision?[p]:[])){
      const kind=d.changeKind||p.changeKind, predecessor=d.predecessorRevision?history.get(d.destinationId+'@'+d.predecessorRevision):active.get(d.destinationId);
      const record={...d,kind,text:source.get(d.formulationSource)?.content||'Formulation source unavailable',sourceId:d.formulationSource||'not recorded'};
      const gap=d.predecessorRevision&&!predecessor?`Earlier destination ${d.destinationId} @ ${d.predecessorRevision} is outside the available record.`:predecessor?.gap||null;
      const state={...record,formulations:kind==='clarification'&&predecessor?[...predecessor.formulations,record]:[record],gap:(d.predecessorRevision&&!predecessor)||kind==='clarification'?gap:null};
      active.set(d.destinationId,state);history.set(d.destinationId+'@'+d.revision,state);
    }
  }
  return {active,history};
}

export function destinationState(trail,cutoff=trail.events.length-1){return [...projectDestinations(trail,cutoff).active.values()];}

// A destination change is a timeline beat, never an invented question node.
export function destinationBeat(trail, cutoff) {
  const event=trail.events[cutoff], p=event?.data.payload||{};
  const introduced=p.introduced||(p.destinationId&&p.revision?[p]:[]);
  if(!introduced.length)return null;
  const previous=projectDestinations(trail,cutoff-1), current=projectDestinations(trail,cutoff);
  const beforeIds=new Set([...(p.from||[]).map(id=>id.split('@')[0]),...introduced.map(d=>d.destinationId)]);
  const before=[...beforeIds].flatMap(id=>{const d=introduced.find(d=>d.destinationId===id),state=d?.predecessorRevision?previous.history.get(id+'@'+d.predecessorRevision):previous.active.get(id);return state?.formulations||[];});
  const states=introduced.map(d=>current.history.get(d.destinationId+'@'+d.revision));
  return {kind:p.changeKind||'updated',before,after:states.map(s=>s.formulations.at(-1)),gap:states.map(s=>s.gap).filter(Boolean).join(' '),eventId:event.id};
}
