import { readFileSync, readdirSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, join, dirname, relative } from "node:path";
import { createHash } from "node:crypto";
export type Event = {
  id: string;
  source: string;
  type: string;
  time?: string;
  data: any;
};
const digest = (text: string) =>
  createHash("sha256").update(text).digest("hex");
const identity = (event: Event) => `${event.source}#${event.id}`;
export function loadTrail(input: string, format: string) {
  const home = resolve(input),
    events: Event[] = [];
  if (!["markdown", "jsonl"].includes(format))
    throw Error("Format must be markdown or jsonl");
  for (const file of readdirSync(home).sort()) {
    if (format === "markdown" && file.endsWith(".event.md")) {
      const match = readFileSync(join(home, file), "utf8").match(
        /```json\s*\n([\s\S]*?)\n```/,
      );
      if (!match) throw Error(`Missing canonical JSON in ${file}`);
      events.push(JSON.parse(match[1]));
    }
    if (format === "jsonl" && file.endsWith(".jsonl")) {
      const text = readFileSync(join(home, file), "utf8");
      if (text && !text.endsWith("\n"))
        throw Error(`Incomplete journal tail: ${file}`);
      for (const line of text.split("\n").filter(Boolean))
        events.push(JSON.parse(line));
    }
  }
  if (!events.length) throw Error("No supported event records found");
  const unique = new Map<string, Event>();
  for (const event of events) {
    if (!event.id || !event.source || !event.data?.recordedAt)
      throw Error("Missing event identity or recording time");
    const key = identity(event),
      prior = unique.get(key);
    if (prior && JSON.stringify(prior) !== JSON.stringify(event))
      throw Error(`Conflicting identity ${key}`);
    unique.set(key, event);
  }
  const all = [...unique.values()];
  const erased = new Set(
    all
      .filter(
        (e) =>
          e.data.payload?.retentionAction === "erase-content-retain-tombstone",
      )
      .map((e) => e.data.payload.sourceId),
  );
  const manifest = JSON.parse(readFileSync(join(home, "sources.json"), "utf8"));
  const sources = manifest.map((source: any) => {
    const path = resolve(home, source.path);
    if (relative(home, path).startsWith(".."))
      throw Error("Source path escapes trail");
    const content = readFileSync(path, "utf8");
    if (digest(content) !== source.sha256)
      throw Error(`Source hash mismatch ${source.id}`);
    return {
      id: source.id,
      sha256: source.sha256,
      content: erased.has(source.id) ? null : content,
      erased: erased.has(source.id),
    };
  });
  const sourceIds = new Set(sources.map((s: any) => s.id));
  const warnings: string[] = [];
  for (const event of all)
    for (const ref of event.data.sourceRefs || [])
      if (!sourceIds.has(ref))
        warnings.push(`${event.id}: missing source ${ref}`);
  const links: { from: string; to: string; relation: string }[] = [];
  const prerequisites = new Map(
    all.map((e) => [identity(e), new Set<string>()]),
  );
  const causal = new Set([
    "caused-by",
    "answers",
    "revises",
    "corrects",
    "supersedes",
    "reopens",
    "split-from",
    "merged-from",
  ]);
  for (const event of all)
    for (const link of event.data.links || []) {
      const target = `${link.targetSource || event.source}#${link.target}`;
      if (!unique.has(target)) {
        warnings.push(
          `${event.id}: missing ${link.relation} target ${link.target}`,
        );
        continue;
      }
      links.push({
        from: target,
        to: identity(event),
        relation: link.relation,
      });
      if (causal.has(link.relation))
        prerequisites.get(identity(event))!.add(target);
    }
  const sessions = new Map<string, Event[]>();
  for (const event of all) {
    const session = event.data.sessionId;
    const list = sessions.get(session) || [];
    list.push(event);
    sessions.set(session, list);
  }
  for (const list of sessions.values()) {
    const known = list
      .filter((e) => Number.isInteger(e.data.seq))
      .sort((a, b) => a.data.seq - b.data.seq);
    for (let i = 1; i < known.length; i++)
      if (known[i].data.seq > known[i - 1].data.seq)
        prerequisites.get(identity(known[i]))!.add(identity(known[i - 1]));
  }
  const ordered: Event[] = [],
    remaining = new Set(all.map(identity));
  while (remaining.size) {
    const ready = all
      .filter(
        (e) =>
          remaining.has(identity(e)) &&
          [...prerequisites.get(identity(e))!].every((p) => !remaining.has(p)),
      )
      .sort(
        (a, b) =>
          a.data.recordedAt.localeCompare(b.data.recordedAt) ||
          identity(a).localeCompare(identity(b)),
      );
    if (!ready.length) throw Error("Causal or session-order cycle");
    const next = ready[0];
    ordered.push(next);
    remaining.delete(identity(next));
  }
  return {
    title: "Journey replay",
    label: "Captured trail",
    format,
    events: ordered,
    sources,
    links,
    warnings,
    generatedAt: new Date().toISOString(),
    orderNote:
      "Session sequence and explicit dependencies first. Recording time breaks unrelated ties for presentation only.",
  };
}
export function renderTrail(packet: ReturnType<typeof loadTrail>, delivery: "inline" | "standalone" = "inline") {
  const asset = resolve(import.meta.dir, "../assets");
  const base = delivery === "inline" ? "inline" : "replay";
  const html = readFileSync(join(asset, base + ".html"), "utf8");
  const data = JSON.stringify(packet)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
  return html
    .replace("/*REPLAY_STYLE*/", () =>
      readFileSync(join(asset, base + ".css"), "utf8"),
    )
    .replace("/*REPLAY_APP*/", () =>
      readFileSync(join(asset, "model.js"), "utf8").replaceAll("export function", "function") + "\n" + (delivery === "inline" ? readFileSync(join(asset,"playback.js"),"utf8").replaceAll("export function","function") + "\n" : "") + readFileSync(join(asset, base + ".js"), "utf8"),
    ).replaceAll("REPLAY_ROOT", "journey-" + digest(data).slice(0,12))
    .replace("/*REPLAY_DATA*/", () => data);
}
if (import.meta.main) {
  const args = process.argv.slice(2),
    option = (name: string) => args[args.indexOf(name) + 1];
  if (
    !args.includes("--input") ||
    !args.includes("--format") ||
    !args.includes("--output")
  )
    throw Error(
      "Usage: bun replay.ts --input TRAIL --format markdown|jsonl --output VIEW.html",
    );
  const packet = loadTrail(option("--input"), option("--format")),
    output = resolve(option("--output"));
  packet.title = args.includes("--title") ? option("--title") : packet.title;
  packet.label = args.includes("--label") ? option("--label") : packet.label;
  mkdirSync(dirname(output), { recursive: true });
  const delivery = args.includes("--standalone") ? "standalone" : "inline";
  writeFileSync(output, renderTrail(packet, delivery));
  console.log(
    JSON.stringify(
      {
        output,
        delivery,
        presentation: delivery === "inline" ? `visualize${JSON.stringify({path:output})}` : null,
        format: packet.format,
        events: packet.events.length,
        sources: packet.sources.length,
        warnings: packet.warnings,
        sha256: digest(readFileSync(output, "utf8")),
      },
      null,
      2,
    ),
  );
}
