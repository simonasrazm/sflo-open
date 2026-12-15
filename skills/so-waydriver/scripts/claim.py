"""Create one fresh local Waydriver claim. Existing records always require inspection."""

import argparse
import hashlib
from pathlib import Path
import re


def check_graph(unit):
    """Validate the local index before reserving either half of a fresh claim."""
    effort = unit.parent.parent
    index = effort / "map.md"
    delivery = effort / "delivery.md"
    issues = effort / "issues"

    def read(path):
        if path.is_symlink() or not path.is_file():
            raise ValueError(f"Expected local graph record at {path}")
        return path.read_text(encoding="utf-8-sig")

    def links(text):
        return set(re.findall(r"\[[^\]\n]+\]\((?:\./)?([^()\n]+)\)", text))

    def require_link(source, targets, path):
        relative = path.relative_to(effort).as_posix()
        if relative not in targets:
            raise ValueError(f"Link [{path.stem}]({relative}) from {source} before claiming")

    decisions = links(read(index))
    require_link(index, decisions, delivery)
    plan = read(delivery)
    targets = links(plan)
    require_link(delivery, targets, unit)
    units = {t for t in targets if re.fullmatch(r"delivery/\d\d-[a-z0-9-]+\.md", t)}
    if len(units) == 1 and not re.search(r"^(Planned|One unit):[ \t]+\S", plan, re.M | re.I):
        raise ValueError(
            f"{delivery} shows only one unit. Test the defining quality in one "
            "small interaction. Move separable behavior out of this claim and add "
            "'Planned: <next outcome, acceptance and dependencies>'. Only if truly "
            "inseparable, explain 'One unit: <why one outcome needs a run>'."
        )
    if issues.is_symlink():
        raise ValueError(f"Expected local decision directory at {issues}")
    decision_type = re.compile(r"^Type:[ \t]*(Grilling|Research|Prototype|Task)[ \t]*$", re.I | re.M)
    for issue in issues.glob("*.md"):
        require_link(index, decisions, issue)
        if not decision_type.search(read(issue)):
            raise ValueError(f"Use Type: Grilling, Research, Prototype or Task in {issue}")


def claim(root, effort, key, owner, acceptance):
    if root.resolve() != Path.cwd().resolve():
        raise ValueError("Run from the target root and supply its absolute path")
    if (
        not root.is_absolute()
        or not re.fullmatch(r"[a-z0-9][a-z0-9-]*", effort)
        or not re.fullmatch(r"\d\d-[a-z0-9][a-z0-9-]*", key)
    ):
        raise ValueError("Expected absolute root, plain effort and NN-slug")
    if not owner.strip() or "\n" in owner or not acceptance.strip():
        raise ValueError("Provide owner and accepted requirements")
    unit = Path(".scratch") / effort / "delivery" / (key + ".md")
    folder = Path(".scratch/.sflo") / key
    run = folder / "run.md"
    snapshot = folder / "contract.md"
    for path in (unit, folder):
        for part in (path, *path.parents):
            if part.is_symlink():
                raise ValueError("Linked record path requires manual review")
        if path.exists():
            raise FileExistsError(f"Inspect existing binding at {path}")
    check_graph(unit)
    unit.parent.mkdir(parents=True, exist_ok=True)
    # Serialize same-number claims even if two conductors chose different slugs.
    lock = unit.parent / ("." + key[:2] + ".claim")
    lock.mkdir(exist_ok=False)
    try:
        return write_pair(unit, folder, run, snapshot, key, owner, acceptance)
    finally:
        lock.rmdir()


def write_pair(unit, folder, run, snapshot, key, owner, acceptance):
    if list(unit.parent.glob(key[:3] + "*.md")):
        raise FileExistsError("Unit number already exists in this effort")
    folder.mkdir(parents=True, exist_ok=False)

    def create(path, body):
        with path.open("x", encoding="utf-8") as f:
            f.write(body)

    create(snapshot, acceptance)
    digest = hashlib.sha256(snapshot.read_bytes()).hexdigest()
    create(
        unit,
        f"# {key}\nStatus: active\nOwner: {owner}\nBlocked by: none\nAcceptance: {snapshot}\nRun: {run}\nCandidate: pending\nEvidence: pending\n",
    )
    create(
        run,
        f"""# {key}
Executor: markdown
Unit: {unit}
Contract: {digest} {snapshot}

## Execution
Status: active
Owner: {owner}
Candidate: not yet produced
Next: verify the binding and implement the accepted change
Resources: unknown

## Checks and repairs
Pending
""",
    )
    if (
        f"Run: {run}" not in unit.read_text(encoding="utf-8").splitlines()
        or f"Unit: {unit}" not in run.read_text(encoding="utf-8").splitlines()
        or f"Contract: {hashlib.sha256(snapshot.read_bytes()).hexdigest()} {snapshot}"
        not in run.read_text(encoding="utf-8").splitlines()
    ):
        raise RuntimeError(
            "Binding verification failed. Inspect partial claim before proceeding."
        )
    return unit, run


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path)
    for field in ("effort", "key", "owner", "acceptance"):
        parser.add_argument(field)
    args = parser.parse_args()
    try:
        paths = claim(**vars(args))
    except (ValueError, OSError) as exc:
        parser.exit(1, f"{exc}\n")
    for path in paths:
        print(path)
    print(
        "Claim active. Mark it active in delivery.md and remove it from the "
        "unclaimed frontier. Verify the pair from the target root. "
        "Stop here if only tracking was requested."
    )
