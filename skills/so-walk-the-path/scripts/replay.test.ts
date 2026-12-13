import { test, expect } from "bun:test";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
const { loadTrail, renderTrail } = await import(
  process.env.REPLAY_MODULE || "./replay"
);
function fixture(format = "markdown", modify?: (events: any[]) => void) {
  const root = mkdtempSync(join(tmpdir(), "replay-check-"));
  mkdirSync(join(root, "sources"));
  const content = "Original question <script>window.bad=true</script>";
  writeFileSync(join(root, "sources/s1.md"), content);
  writeFileSync(
    join(root, "sources.json"),
    JSON.stringify([
      {
        id: "s1",
        path: "sources/s1.md",
        sha256: createHash("sha256").update(content).digest("hex"),
      },
    ]),
  );
  const events = [1, 2].map((i) => ({
    id: "e" + i,
    source: "urn:test",
    type: "org.sflo.trail.question",
    data: {
      recordedAt: i === 1 ? "2026-01-02" : "2026-01-01",
      sessionId: "a",
      seq: i,
      actor: { kind: "human" },
      sourceRefs: ["s1"],
      payload: { questionId: "q" + i },
      links: [],
    },
  }));
  modify?.(events);
  if (format === "markdown")
    events.forEach((e, i) =>
      writeFileSync(
        join(root, `${2 - i}.event.md`),
        "# event\n```json\n" + JSON.stringify(e) + "\n```\n",
      ),
    );
  else
    writeFileSync(
      join(root, "events.jsonl"),
      events.map(JSON.stringify).join("\n") + "\n",
    );
  return { root, content, events };
}
test("independent Markdown/JSONL imports preserve exact sources and equivalent history", () => {
  const m = fixture(),
    j = fixture("jsonl");
  const a = loadTrail(m.root, "markdown"),
    b = loadTrail(j.root, "jsonl");
  expect(a.events).toEqual(b.events);
  expect(a.sources).toEqual(b.sources);
  expect(a.sources[0].content).toBe(m.content);
  expect(a.events.map((e) => e.id)).toEqual(["e1", "e2"]);
});
test("source tampering fails integrity", () => {
  const f = fixture();
  writeFileSync(join(f.root, "sources/s1.md"), "Changed");
  expect(() => loadTrail(f.root, "markdown")).toThrow("hash mismatch");
});
test("torn journal is rejected", () => {
  const f = fixture("jsonl");
  writeFileSync(join(f.root, "events.jsonl"), JSON.stringify(f.events[0]));
  expect(() => loadTrail(f.root, "jsonl")).toThrow("Incomplete journal");
});
test("causal cycles fail rather than invent order", () => {
  const f = fixture(
    "markdown",
    (e) => (e[0].data.links = [{ relation: "caused-by", target: "e2" }]),
  );
  expect(() => loadTrail(f.root, "markdown")).toThrow("cycle");
});
test("missing relationship target is explicit coverage warning", () => {
  const f = fixture(
    "markdown",
    (e) => (e[0].data.links = [{ relation: "answers", target: "missing" }]),
  );
  expect(loadTrail(f.root, "markdown").warnings).toHaveLength(1);
});
test("retention erasure prevents body embedding while preserving occurrence", () => {
  const f = fixture(
    "markdown",
    (e) =>
      (e[1].data.payload = {
        sourceId: "s1",
        retentionAction: "erase-content-retain-tombstone",
      }),
  );
  const packet = loadTrail(f.root, "markdown");
  expect(packet.events).toHaveLength(2);
  expect(packet.sources[0].content).toBeNull();
  expect(renderTrail(packet)).not.toContain(f.content);
});
test("embedded sources cannot break out of data script", () => {
  const f = fixture();
  const html = renderTrail(loadTrail(f.root, "markdown"));
  expect(html).not.toContain("<script>window.bad");
  expect(html).toContain("\\u003cscript>window.bad");
});
test("literal replacement tokens in sources round-trip exactly", () => {
  const f = fixture();
  const packet = loadTrail(f.root, "markdown");
  packet.sources[0].content = "Literal $& and $` and $' text";
  const html = renderTrail(packet);
  const embedded = JSON.parse(
    html.match(
      /<script id="trail-data" type="application\/json">([\s\S]*?)<\/script>/,
    )![1],
  );
  expect(embedded.sources[0].content).toBe(packet.sources[0].content);
});

test("question projection distinguishes recommendation, selection and unreached branches", async () => {
  const { questionRoute } = await import('../assets/model.js');
  const q = {id:'q-event',source:'demo',type:'org.sflo.trail.question.presented',data:{payload:{questionId:'q1',questionText:'Where shall we meet?',options:[{id:'hall',label:'Village hall',recommended:true},{id:'garden',label:'Garden'}]},sourceRefs:[]}};
  const a = {id:'a-event',source:'demo',type:'org.sflo.trail.answer.recorded',data:{payload:{selection:{questionId:'q1',selectedOptionIds:['garden']}},links:[{relation:'answers',target:'q-event'}]}};
  const packet = {events:[q,a,{...q,id:'link',type:'org.sflo.trail.record.linked'}],sources:[]};
  expect(questionRoute(packet,0)[0].answerText).toBeNull();
  expect(questionRoute(packet)).toHaveLength(1);
  expect(questionRoute(packet)[0].text).toBe('Where shall we meet?');
  expect(questionRoute(packet)[0].answerText).toBe('Garden');
  expect(questionRoute(packet)[0].options[0]).toMatchObject({recommended:true,selected:false});
  expect(questionRoute(packet)[0].options[1]).toMatchObject({recommended:false,selected:true});
  q.data.payload.options.forEach(o=>delete o.recommended);
  expect(questionRoute(packet)[0].recommendationRecorded).toBe(false);
});

test('standalone viewer embeds the projection and performs no runtime requests',()=>{
 const html=renderTrail(loadTrail(fixture().root,'markdown'),'standalone');
 expect(html).toContain('<!doctype html>');
 expect(html).toContain('function questionRoute(');
 expect(html).not.toMatch(/<script[^>]+src=|<link[^>]+href=|\bfetch\s*\(|XMLHttpRequest|WebSocket/);
 expect(html).toContain('id="goal-prose"');
});

test('reopening a question clears the effective answer until it is answered again',async()=>{
 const {questionRoute}=await import('../assets/model.js');
 const base={source:'x',data:{sourceRefs:[],payload:{},links:[]}};
 const q={...base,id:'q',type:'org.sflo.trail.question.presented',data:{...base.data,payload:{questionId:'question',questionText:'Ready?'}}};
 const a={...base,id:'a',type:'org.sflo.trail.answer.recorded',data:{...base.data,links:[{relation:'answers',target:'q'}]}};
 const r={...base,id:'r',type:'org.sflo.trail.question.reopened',data:{...base.data,links:[{relation:'reopens',target:'q'}]}};
 expect(questionRoute({events:[q,a,r],sources:[]})[0].answerText).toBeNull();
});

test('unknown replies retain evidence without implying a selection or a route',async()=>{
 const {questionRoute}=await import('../assets/model.js');
 const q={id:'q',source:'x',type:'org.sflo.trail.question.presented',data:{payload:{questionId:'q1',questionText:'Which room?',options:[{id:'a',label:'Hall'},{id:'b',label:'Library'}]}}};
 const a={id:'a',source:'x',type:'org.sflo.trail.answer.recorded',data:{sourceRefs:['reply'],links:[{relation:'answers',target:'q'}],payload:{completeness:'unknown'}}};
 const route=questionRoute({events:[q,a],sources:[{id:'reply',content:'I do not know yet.'}]})[0];
 expect(route.answerText).toBe('I do not know yet.');
 expect(route.routeAnswer).toBe(false);
 expect(route.hasSelection).toBe(false);
 expect(route.options.every(o=>!o.selected)).toBe(true);
 expect(route.completeness).toBe('unknown');
});

test('recorded rejected and deferred options retain their different dispositions',async()=>{
 const{questionRoute}=await import('../assets/model.js');
 const q={id:'q',source:'x',type:'org.sflo.trail.question.presented',data:{payload:{questionId:'q1',options:[{id:'a'},{id:'b'},{id:'c'}]}}};
 const a={id:'a',source:'x',type:'org.sflo.trail.answer.recorded',data:{links:[{relation:'answers',target:'q'}],payload:{selection:{questionId:'q1',selectedOptionIds:['a'],rejectedOptionIds:['b'],deferredOptionIds:['c']}}}};
 expect(questionRoute({events:[q,a],sources:[]})[0].options.map(o=>o.disposition)).toEqual(['Selected','Rejected','Deferred']);
});

test('default delivery is a host-themed inline fragment retaining exact source data',()=>{
 const packet=loadTrail(fixture().root,'markdown');
 const html=renderTrail(packet);
 expect(html).not.toMatch(/<!doctype|<html|<head>|<body/i);
 expect(html).toContain('var(--foreground)');
 expect(html).toContain('class="btn btn-primary"');
 expect(html).not.toMatch(/#[0-9a-f]{6}\b|fetch\s*\(|XMLHttpRequest|WebSocket/i);
 const embedded=JSON.parse(html.match(/<script id="trail-data" type="application\/json">([\s\S]*?)<\/script>/)![1]);
 expect(embedded).toEqual(packet);
 expect(html).toContain('window.openai');
 expect(html).toContain('function questionRoute(');
 expect(html).toContain('var(--green)');
 expect(html).toContain('var(--red)');
 expect(html).toContain('Verification status: ');
 expect(html).toContain('class="btn" data-slot="overview"');
});

test('inline template markers in retained source bodies are never substituted',()=>{
 const packet=loadTrail(fixture().root,'markdown');
 packet.sources[0].content='Original REPLAY_ROOT exact source /*REPLAY_APP*/ /*REPLAY_STYLE*/ /*REPLAY_DATA*/';
 packet.title='REPLAY_ROOT is source text too';
 const html=renderTrail(packet);
 const embedded=JSON.parse(html.match(/<script id="trail-data" type="application\/json">([\s\S]*?)<\/script>/)![1]);
 expect(embedded).toEqual(packet);
});

test('destination changes preserve exact before/after formulations at the reached step',async()=>{
 const{destinationBeat}=await import('../assets/model.js');
 const initial={id:'d1',data:{payload:{destinationId:'goal',revision:'r1',formulationSource:'s1',changeKind:'initial'}}};
 const revision={id:'d2',data:{payload:{destinationId:'goal',revision:'r2',formulationSource:'s2',changeKind:'refine'}}};
 const packet={events:[initial,{id:'q',data:{payload:{questionId:'q'}}},revision],sources:[{id:'s1',content:'Welcome 20 people.'},{id:'s2',content:'Welcome 12 people with time to speak.'}]};
 expect(destinationBeat(packet,0).before).toEqual([]);
 expect(destinationBeat(packet,1)).toBeNull();
 expect(destinationBeat(packet,2).before[0]).toMatchObject({text:'Welcome 20 people.',sourceId:'s1'});
 expect(destinationBeat(packet,2).after[0]).toMatchObject({text:'Welcome 12 people with time to speak.',sourceId:'s2'});
});

test('inline focus keeps destination and verbatim evidence visible after transport',()=>{
 const html=renderTrail(loadTrail(fixture().root,'markdown'));
 expect(html.indexOf('data-slot="play"')).toBeLessThan(html.indexOf('data-slot="goal"'));
 expect(html).toContain('<section aria-label="Recorded evidence">');
 expect(html).not.toContain('<details><summary>Evidence at this step');
 expect(html).toContain('data-slot="follow"');
 expect(html).toContain('data-slot="zoom-in"');
 expect(html).toContain('setPointerCapture');
 expect(html).toContain('@container(min-width:680px)');
 expect(html).toContain('Inspect question');
});

test('clarifications retain prior intent until replacement and never read future formulations',async()=>{
 const {destinationState,destinationBeat}=await import('../assets/model.js');
 const event=(revision,changeKind,predecessorRevision)=>({id:revision,data:{payload:{destinationId:'goal',revision,formulationSource:revision,changeKind,predecessorRevision}}});
 const packet={events:[event('r1','initial',undefined),event('r2','clarification','r1'),event('r3','clarification','r2'),event('r4','replacement','r3')],sources:['r1','r2','r3','r4'].map(id=>({id,content:'Verbatim '+id}))};
 expect(destinationState(packet,0)[0].formulations.map(d=>d.text)).toEqual(['Verbatim r1']);
 expect(destinationState(packet,2)[0].formulations.map(d=>d.text)).toEqual(['Verbatim r1','Verbatim r2','Verbatim r3']);
 expect(destinationBeat(packet,2).before.map(d=>d.text)).toEqual(['Verbatim r1','Verbatim r2']);
 expect(destinationBeat(packet,2).kind).toBe('clarification');
 expect(destinationState(packet,3)[0].formulations.map(d=>d.text)).toEqual(['Verbatim r4']);
 const missing={...packet,events:[event('r3','clarification','r2')]};
 expect(destinationState(missing,0)[0].gap).toContain('r2');
 expect(destinationState(missing,0)[0].formulations).toHaveLength(1);
});
