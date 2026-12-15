"""Check a local Markdown claim without writing files."""

from pathlib import Path
import argparse
import hashlib
import re


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def field(text, label):
    values = re.findall(
        r"^" + label + r":[ \t]*(.*)$", text, re.MULTILINE | re.IGNORECASE
    )
    require(len(values) == 1, f"Expected one {label} field")
    return values[0].strip().strip("`")


def local_file(root, path):
    resolved = path.resolve()
    require(resolved.is_relative_to(root) and resolved.is_file(), "Expected local file")
    return resolved


def read(path):
    return path.read_text(encoding="utf-8-sig")


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def fingerprint(root, files):
    paths = [local_file(root, path) for path in files]
    require(paths and len(paths) == len(set(paths)), "Expected unique candidate files")
    entries = []
    for path in paths:
        name = path.relative_to(root).as_posix()
        require(
            not name.startswith(".scratch/") and not re.search(r"[\r\n|]", name),
            "Expected maintained files only",
        )
        entries.append(f"{name} {digest(path)}")
    return " | ".join(entries)


def check_review(report, candidate):
    reviewer = field(report, "Reviewer").lower()
    require(reviewer not in ("", "none", "pending", "unassigned"), "Missing reviewer")
    require(field(report, "Verdict").lower() == "pass", "Missing passing verdict")
    require(field(report, "Candidate") == candidate, "Review candidate mismatch")


def check(unit, run, snapshot, state="active", files=()):
    root = Path.cwd().resolve()
    unit, run, snapshot = (local_file(root, p) for p in (unit, run, snapshot))

    def resolve(value, source):
        link = re.fullmatch(r"\[[^]]*\]\(([^)]+)\)", value)
        value = link.group(1) if link else value
        for base in (root, source.parent):
            path = base / value
            if path.is_file():
                return local_file(root, path)
        raise ValueError(f"Missing file: {value}")

    u, r = read(unit), read(run)
    require(
        unit != run
        and resolve(field(u, "Run"), unit) == run
        and resolve(field(r, "Unit"), run) == unit,
        "Broken reciprocal links",
    )
    for record in (u, r):
        require(field(record, "Status").lower() == state, f"Both records must be {state}")
    require(field(u, "Blocked by").lower() in ("none", "-", ""), "Resolve blockers first")
    owner = field(r, "Owner")
    require(field(u, "Owner") == owner, "Different owners")
    if state == "active":
        require(owner.lower() not in ("", "none", "unassigned"), "Run is unowned")
    else:
        released = ("none", "unassigned") if state == "paused" else ("none",)
        require(owner.lower() in released, "Release ownership first")
    sha = digest(snapshot)
    contract = field(r, "Contract").split(maxsplit=1)
    require(
        len(contract) == 2
        and contract[0].lower() == sha
        and resolve(contract[1], run) == snapshot,
        "Wrong contract path or digest",
    )

    lines = []
    if files or state in ("waiting", "accepted"):
        candidate = fingerprint(root, files)
        if state == "active":
            lines.append(f"Candidate: {candidate}")
        if state in ("waiting", "accepted"):
            require(field(r, "Candidate") == candidate, "Candidate mismatch")
        if state == "accepted":
            check_review(read(resolve(field(u, "Evidence"), unit)), candidate)
    lines.append(f"{state.capitalize()} pair verified. Contract SHA-256 {sha}")
    return "\n".join(lines)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("unit", "run", "snapshot"):
        parser.add_argument(name, type=Path)
    states = ("active", "paused", "waiting", "accepted")
    parser.add_argument("--state", choices=states, default="active")
    parser.add_argument("--files", type=Path, nargs="+", default=[])
    try:
        print(check(**vars(parser.parse_args())))
    except (OSError, ValueError) as error:
        parser.exit(1, f"{error}\n")
