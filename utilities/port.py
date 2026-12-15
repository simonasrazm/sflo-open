"""Generate namespaced distributions of upstream-only skills. No source checkout writes."""

import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
LOCK = ROOT / "utilities/port.lock.json"
NAMES = json.loads((ROOT / "utilities/port-names.json").read_text())
IDS = {k: v["name"] for k, v in NAMES.items()}
TITLES = {v["title"]: v["display"] for v in NAMES.values()}


def pattern(table):
    return re.compile(
        r"(?<![\w-])(?:"
        + "|".join(map(re.escape, sorted(table, key=len, reverse=True)))
        + r")(?![\w-])"
    )


id_re = pattern(IDS)
title_re = re.compile(r"(?<!SO )" + pattern(TITLES).pattern + r"(?! Open\b)")


def render(text):
    def replace(m):
        key = m.group()
        if key == "retrospective" and m.string[m.end() :].startswith(" revision"):
            return key
        return IDS[key]

    return title_re.sub(lambda m: TITLES[m.group()], id_re.sub(replace, text))


def checksum(data):
    return hashlib.sha256(data).hexdigest()


def files(directory):
    for p in directory.rglob("*"):
        if "__pycache__" in p.parts or p.name == ".DS_Store":
            continue
        if p.is_symlink():
            raise ValueError(f"Linked source: {p}")
        if p.is_file():
            yield p


def tracked(directory):
    listing = subprocess.check_output(
        [
            "git",
            "--no-optional-locks",
            "ls-files",
            "-co",
            "--exclude-standard",
            "-z",
            "--",
            "skills",
        ],
        cwd=directory,
    )
    return {f.decode() for f in listing.split(b"\0") if f}


def snapshot(source):
    inputs = tracked(source)
    result = {}
    for old, v in NAMES.items():
        if v["mode"] != "vendor":
            continue
        prefix = "skills/" + old + "/"
        selected = sorted(f for f in inputs if f.startswith(prefix))
        if prefix + "SKILL.md" not in selected:
            raise ValueError(f"Missing {old}")
        for f in selected:
            p = source / f
            if p.resolve() != p or not p.is_file():
                raise ValueError(f"Invalid source {f}")
            data = p.read_bytes()
            target = "skills/" + v["name"] + "/" + f[len(prefix) :]
            out = (
                render(data.decode()).encode()
                if p.suffix in (".md", ".yaml", ".ts", ".js", ".html", ".json", ".py")
                else data
            )
            result[target] = (
                out,
                dict(
                    source=f,
                    sha256=checksum(data),
                    generated=checksum(out),
                    executable=bool(p.stat().st_mode & 0o111),
                ),
            )
    return result


def check():
    lock = json.loads(LOCK.read_text())
    actual = {
        p.relative_to(ROOT).as_posix()
        for v in NAMES.values()
        if v["mode"] == "vendor"
        for p in files(ROOT / "skills" / v["name"])
    }
    if set(lock) != actual:
        raise ValueError(f"Vendor file set changed: {set(lock) ^ actual}")
    for f, meta in lock.items():
        p = ROOT / f
        if (
            checksum(p.read_bytes()) != meta["generated"]
            or bool(p.stat().st_mode & 0o111) != meta["executable"]
        ):
            raise ValueError(
                f"Local vendor edit: {f}. Preserve or promote it before refreshing."
            )
    if {p.parent.name for p in (ROOT / "skills").glob("*/SKILL.md")} != set(
        IDS.values()
    ):
        raise ValueError("Skill inventory mismatch")
    for p in files(ROOT / "skills"):
        if (
            p.suffix in (".md", ".yaml", ".ts", ".py", ".js", ".html")
            and render(body := p.read_text(encoding="utf-8")) != body
        ):
            raise ValueError(f"Stale name in {p}")
    check_dependencies(ROOT / "skills")
    print(f"{len(IDS)} names checked, {len(lock)} vendored files verified")


def check_dependencies(root):
    """Complement catalog link checks with plain-text skill calls."""
    names = {p.parent.name for p in root.glob("*/SKILL.md")}
    for p in root.rglob("*.md"):
        body = p.read_text(encoding="utf-8")
        missing = (
            set(re.findall(r"\b(?:so-[a-z0-9-]+|smart-shot-open|sflo-open)\b", body))
            - names
        )
        if missing:
            raise ValueError(f"{p}: missing skill dependencies {sorted(missing)}")


def refresh(source):
    if LOCK.exists():
        check()
    new = snapshot(source.resolve())
    old = json.loads(LOCK.read_text()) if LOCK.exists() else {}
    if set(old) - set(new):
        raise ValueError(
            "Upstream removed files. Review removals manually: "
            + str(set(old) - set(new))
        )
    for f, (data, meta) in new.items():
        p = ROOT / f
        if p.is_symlink() or p.resolve() != p:
            raise ValueError(f"Linked target: {f}")
        if f not in old and p.exists() and p.read_bytes() != data:
            raise ValueError(f"Unexpected file {f}")
        if old.get(f) == meta:
            continue
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(data)
        p.chmod(0o755 if meta["executable"] else 0o644)
    LOCK.write_text(
        json.dumps({f: m for f, (_, m) in new.items()}, indent=2, sort_keys=True) + "\n"
    )
    check()


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "refresh":
        refresh(Path(sys.argv[2]))
    elif len(sys.argv) == 1:
        check()
    else:
        raise SystemExit("usage: python3 utilities/port.py [refresh ../skills]")
