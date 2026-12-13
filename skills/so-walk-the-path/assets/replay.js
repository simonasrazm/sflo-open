const trail = JSON.parse(document.getElementById("trail-data").textContent);
document.querySelector("h1").textContent = trail.title;
document.title = trail.title + " · SO Walk the Path";
const $ = (id) => document.getElementById(id),
  events = trail.events,
  sources = new Map(trail.sources.map((s) => [s.id, s]));
const key = (e) => e.source + "#" + e.id;
const allQuestions = questionRoute(trail);
const positions = allQuestions.map((_,i)=>({x:90+i*680,y:130+(i%2)*80}));
function currentQuestionIndex() { const reached=questionRoute(trail,index); return Math.max(0,reached.length-1); }
let index = 0,
  playing = false,
  timer = null,
  following = true,
  scale = 1,
  tx = 0,
  ty = 0,
  drag = null;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
if (reduced) $("motion").value = "0";
const human = (value) =>
  String(value).replaceAll("-", " ").replaceAll("_", " ");
function eQuestion(event) { return allQuestions.find(q=>q.key===key(event)); }
function title(event) {
  const p = event.data.payload || {};
  if (p.changeKind)
    return human(p.changeKind) + " · " + (p.destinationId || "destinations");
  if (eQuestion(event)) return eQuestion(event).text;
  if (p.questionId) return "Question record updated";
  if (p.selection)
    return "Choice · " + p.selection.selectedOptionIds.map(id=>allQuestions.find(q=>q.questionId===p.selection.questionId)?.options.find(o=>o.id===id)?.text || human(id)).join(", ");
  if (p.testId)
    return human(p.testId) + " · " + human(p.testResult || p.testState);
  if (p.pursuitState) return "Pursuit · " + human(p.pursuitState);
  if (p.coverageState) return "A gap in the record";
  if (p.retentionAction) return "Source erased";
  if (p.targetEventId) return "Correction · " + p.targetEventId;
  return human(
    p.subjectId ||
      p.actionId ||
      p.attemptId ||
      p.sourceId ||
      event.type.split(".").slice(-2).join(" "),
  );
}
function kind(event) {
  return event.type.replace("org.sflo.trail.", "").replaceAll(".", " · ");
}
function element(tag, text, className) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
}
function original(event) {
  return (event.data.sourceRefs || [])
    .map((ref) => sources.get(ref))
    .filter(Boolean);
}
function setCamera(x, y, z, animate = true) {
  tx = x;
  ty = y;
  scale = z;
  $("world").style.transitionDuration = animate
    ? $("motion").value + "ms"
    : "0ms";
  $("world").style.transform = `translate(${tx}px,${ty}px) scale(${scale})`;
}
function focus() {
  following = true;
  const p = positions[currentQuestionIndex()] || {x:90,y:130},
    box = $("viewport").getBoundingClientRect();
  const z = box.width < 500 ? 0.76 : 1;
  setCamera(
    box.width / 2 - (p.x + 190) * z,
    box.height / 2 - (p.y + 155) * z,
    z,
  );
}
function overview() {
  following = false;
  const visible = positions.slice(0, Math.max(1,questionRoute(trail,index).length));
  const width = Math.max(...visible.map((p) => p.x)) + 490,
    height = Math.max(...visible.map((p) => p.y)) + 430;
  const box = $("viewport").getBoundingClientRect();
  const z = Math.min(
    (box.width - 50) / width,
    (box.height - 130) / height,
    1.05,
  );
  setCamera((box.width - width * z) / 2, (box.height - height * z) / 2 + 30, z);
}
const nodes = [];
function drawRoute() {
  const questions = questionRoute(trail,index);
  $("nodes").replaceChildren(); $("edges").replaceChildren(); nodes.length=0;
  questions.forEach((q,i)=>{
    const p=positions[i], node=element('button',undefined,'node');
    node.style.left=p.x+'px';node.style.top=p.y+'px';node.dataset.event=events[q.eventIndex].id;
    node.classList.toggle('active',i===questions.length-1);
    node.append(element('span','QUESTION '+(i+1),'kind'),element('strong',q.text));
    const options=element('div',undefined,'options');
    q.options.forEach(o=>{const row=element('div',undefined,'option'+(o.selected?' selected':''));row.append(element('span',o.text));if(o.recommended)row.append(element('small','Recommended','recommendation'));if(o.selected)row.append(element('small','Selected','selection'));else if(o.disposition)row.append(element('small',o.disposition,'not-taken'));options.append(row);});
    node.append(options);
    if(!q.recommendationRecorded)node.append(element('small','Recommendation not recorded','missing'));
    if(!q.options.length)node.append(element('small','Options not recorded','missing'));
    if(!q.routeAnswer)node.append(element('small',q.completeness==='unknown'?'Answer unknown · reply retained in evidence':'Awaiting an answer','awaiting'));
    if(q.completeness==='partial')node.append(element('small','Partly answered · unresolved parts remain','awaiting'));
    node.addEventListener('click',()=>{pause();show(q.eventIndex)});$('nodes').append(node);nodes.push(node);
    if(q.routeAnswer && q.answerText){
      const label=element('div',undefined,'route-answer');label.style.left=(p.x+395)+'px';label.style.top=(p.y+120)+'px';label.append(element('small',q.completeness==='partial'?'PARTIAL ANSWER':q.hasSelection?'SELECTED ANSWER':'RECORDED ANSWER'),element('strong',q.answerText),element('small','→ Journey order')); $('nodes').append(label);
      const next=positions[i+1];const end=next&&i+1<questions.length?next:{x:p.x+660,y:p.y};
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.classList.add('edge');path.setAttribute('d', 'M '+(p.x+380)+' '+(p.y+110)+' C '+(p.x+450)+' '+(p.y+110)+', '+(end.x-60)+' '+(end.y+110)+', '+end.x+' '+(end.y+110));$('edges').append(path);
    }
  });
  if(!questions.length){const empty=element('div','The destination is set. Play to reach the first question.','route-empty');$('nodes').append(empty);}
}
function fact(text, warning = false) {
  $("facts").append(element("span", text, "fact" + (warning ? " warn" : "")));
}
function renderDestinations() {
  const revisions = new Map(),
    states = new Map();
  events.slice(0, index + 1).forEach((e) => {
    const p = e.data.payload || {};
    const introduced =
      p.introduced || (p.destinationId && p.revision ? [p] : []);
    for (const d of introduced)
      revisions.set(d.destinationId, { ...d, event: e.id });
    if (["split", "merge"].includes(p.changeKind))
      for (const prior of p.from || []) {
        const id = prior.split("@")[0];
        states.set(id, {
          state:
            p.changeKind === "split"
              ? "split into " +
                p.introduced.map((x) => x.destinationId).join(", ")
              : "merged into " +
                p.introduced.map((x) => x.destinationId).join(", "),
          evidence: "earlier destination",
        });
      }
    if (p.destinationId && p.pursuitState)
      states.set(p.destinationId, {
        state: p.pursuitState,
        evidence: p.evidenceAuthority,
      });
  });
  $("destinations").replaceChildren();
  $("goal-prose").replaceChildren();
  $("goal-history").replaceChildren();
  for(const e of events.slice(0,index+1)){const p=e.data.payload||{}; for(const d of p.introduced||(p.destinationId&&p.revision?[p]:[])){const text=sources.get(d.formulationSource)?.content||"Formulation source unavailable";$("goal-history").append(element("p",`${d.destinationId} @ ${d.revision}: ${text}`));}}
  if (!revisions.size)
    $("destinations").append(
      element("p", "No destination formulation recorded yet."),
    );
  for (const [id, d] of revisions) {
    const row = element("div", undefined, "destination"),
      state = states.get(id);
    row.append(element("span", `${id} @ ${d.revision}`));
    const source = sources.get(d.formulationSource);
    row.append(
      element("div", source?.content || "Formulation source unavailable"),
    );
    if (state)
      row.append(
        element(
          "small",
          human(state.state) +
            (state.evidence ? " · " + human(state.evidence) : ""),
        ),
      );
    $("destinations").append(row);
    if(!state || !state.state.startsWith("split into") && !state.state.startsWith("merged into")){const goal=element("p",source?.content || "Formulation source unavailable");goal.append(element("small",`${id} @ ${d.revision}`+(state?" · "+human(state.state):" · in progress")));$("goal-prose").append(goal);}
  }
}
function renderSources(event) {
  $("source-list").replaceChildren();
  for (const ref of event.data.sourceRefs || []) {
    const source = sources.get(ref),
      row = element("div", undefined, "source");
    row.append(element("strong", ref));
    row.append(
      element(
        "pre",
        source?.erased
          ? "Source body erased under the recorded retention action."
          : source?.content || "Source unavailable.",
      ),
    );
    if (source) row.append(element("code", "SHA-256 " + source.sha256));
    $("source-list").append(row);
  }
}
function show(next) {
  document.querySelector(".detail").scrollTop = 0;
  index = Math.max(0, Math.min(events.length - 1, next));
  const e = events[index],
    p = e.data.payload || {};
  drawRoute();
  $("scrubber").value = index;
  $("position").textContent = String(index + 1).padStart(2, "0");
  $("step-count").textContent =
    `STEP ${index + 1} OF ${events.length} · ${e.id}`;
  $("step-title").textContent = title(e);
  $("actor").textContent =
    human(e.data.actor.kind) +
    " · " +
    e.data.actor.id +
    " · " +
    human(e.data.actor.authority || "unknown authority");
  const retained = original(e);
  $("source-preview").textContent =
    retained
      .map((s) => (s.erased ? "[Source erased]" : s.content))
      .join("\n\n") || "The source for this step is unavailable.";
  $("facts").replaceChildren();
  for (const field of [
    "testState",
    "testResult",
    "executionState",
    "outcome",
    "pursuitState",
    "evidenceAuthority",
    "completeness",
    "conflictState",
    "coverageState",
    "selectionDisposition",
  ])
    if (p[field])
      fact(
        human(field.replace(/([A-Z])/g, " $1")) + ": " + human(p[field]),
        [
          "failed",
          "unknown",
          "partial",
          "unresolved",
          "incomplete",
          "agent-reported",
        ].includes(p[field]),
      );
  
  if (p.selection)
    for (const [disposition, ids] of Object.entries(p.selection))
      if (Array.isArray(ids))
        for (const id of ids)
          fact(human(disposition.replace("OptionIds", "")) + ": " + (allQuestions.find(q=>q.questionId===p.selection.questionId)?.options.find(o=>o.id===id)?.text || human(id)));
  if (p.unresolvedParts)
    fact("Still unknown: " + p.unresolvedParts.map(human).join(", "), true);
  renderDestinations();
  renderSources(e);
  $("timing").replaceChildren(
    element("div", "Occurred: " + (e.time || "unknown")),
    element("div", "Recorded: " + e.data.recordedAt),
    element(
      "div",
      "Source session: " +
        e.data.sessionId +
        " · sequence " +
        (e.data.seq ?? "unknown"),
    ),
    element("div", trail.orderNote),
    element(
      "div",
      trail.warnings
        .filter((w) =>
          events.slice(0, index + 1).some((x) => w.startsWith(x.id + ":")),
        )
        .join("; "),
    ),
    element(
      "div",
      "This is a step-by-step historical view. Later events and destination revisions appear only when reached.",
    ),
  );
  $("previous").disabled = index === 0;
  $("next").disabled = index === events.length - 1;
  $("map-status").textContent =
    `${questionRoute(trail,index).length} questions reached · ${kind(e)}`;
  $("coverage").textContent =
    trail.label +
    " · " +
    events.length +
    " recorded events · gaps remain explicit · timeline order is not proof of causation.";
  if (following) focus();
  else overview();
  document.body.dataset.step = String(index);
}
function pause() {
  playing = false;
  clearTimeout(timer);
  timer = null;
  $("play").textContent =
    index === events.length - 1 ? "Replay journey" : "Play journey";
  $("play-state").textContent = "Paused";
  document.body.dataset.playing = "false";
}
function schedule() {
  clearTimeout(timer);
  if (!playing) return;
  const delay = Number($("dwell").value) + Number($("motion").value);
  $("play-state").textContent = "Reading step";
  timer = setTimeout(() => {
    if (index >= events.length - 1) {
      pause();
      $("play-state").textContent = "Journey end";
      return;
    }
    show(index + 1);
    schedule();
  }, delay);
}
function play() {
  if (playing) {
    pause();
    return;
  }
  if (index === events.length - 1) show(0);
  following = true;
  focus();
  playing = true;
  $("play").textContent = "Pause";
  document.body.dataset.playing = "true";
  schedule();
}
$("play").addEventListener("click", play);
$("next").addEventListener("click", () => {
  pause();
  show(index + 1);
});
$("previous").addEventListener("click", () => {
  pause();
  show(index - 1);
});
$("scrubber").max = events.length - 1;
$("scrubber").addEventListener("input", (e) => {
  pause();
  show(Number(e.target.value));
});
$("overview").addEventListener("click", overview);
$("focus").addEventListener("click", focus);
$("dwell").addEventListener("change", schedule);
$("motion").addEventListener("change", () => {
  focus();
  schedule();
});
$("zoom-in").addEventListener("click", () => {
  following = false;
  setCamera(tx, ty, Math.min(2, scale * 1.2));
});
$("zoom-out").addEventListener("click", () => {
  following = false;
  setCamera(tx, ty, Math.max(0.1, scale / 1.2));
});
$("viewport").addEventListener("pointerdown", (e) => {
  if (e.target.closest("button")) return;
  following = false;
  drag = { x: e.clientX, y: e.clientY, tx, ty };
  $("viewport").setPointerCapture(e.pointerId);
});
$("viewport").addEventListener("pointermove", (e) => {
  if (drag)
    setCamera(
      drag.tx + e.clientX - drag.x,
      drag.ty + e.clientY - drag.y,
      scale,
      false,
    );
});
$("viewport").addEventListener("pointerup", () => (drag = null));
$("viewport").addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") {
    pause();
    show(index + 1);
  }
  if (e.key === "ArrowLeft") {
    pause();
    show(index - 1);
  }
  if (e.key === " ") {
    e.preventDefault();
    play();
  }
});
window.addEventListener("resize", () => (following ? focus() : overview()));
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
$("format").append(
  element(
    "strong",
    trail.format === "markdown" ? "MARKDOWN SOURCE" : "JSONL SOURCE",
  ),
  element("div", "Same evidence · " + events.length + " steps"),
);
$("total").textContent = events.length;
$("world").style.width = allQuestions.length*680+600+"px";
$("world").style.height = "900px";
show(0);
