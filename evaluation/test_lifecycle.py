"""Exercise the local tracker across separate CLI invocations."""

import hashlib
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPTS = Path(__file__).resolve().parents[1] / "skills/so-waydriver/scripts"


class LifecycleTests(unittest.TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.root = Path(work.name).resolve()
        self.effort = self.root / ".scratch/labels"
        self.effort.mkdir(parents=True)
        (self.effort / "map.md").write_text("[Delivery](delivery.md)")
        (self.effort / "delivery.md").write_text("[Label](delivery/01-button.md)\nOne unit: One label outcome under a durable decision.")
        self.claim = ("claim.py", self.root, "labels", "01-button", "builder", "Fix label")
        receipt = self.invoke(*self.claim)
        self.assertIn("delivery.md", receipt)
        self.assertIn("unclaimed frontier", receipt)
        self.unit = self.root / ".scratch/labels/delivery/01-button.md"
        self.run = self.root / ".scratch/.sflo/01-button/run.md"
        self.snapshot = self.run.with_name("contract.md")
        self.verify = ("verify_pair.py", self.unit, self.run, self.snapshot)

    def invoke(self, script, *args, succeeds=True):
        result = subprocess.run(
            [sys.executable, SCRIPTS / script, *args],
            cwd=self.root, capture_output=True, text=True,
        )
        self.assertEqual(result.returncode == 0, succeeds, result.stderr or result.stdout)
        return result.stdout

    def replace(self, path, old, new):
        text = path.read_text(encoding="utf-8")
        self.assertIn(old, text)
        path.write_text(text.replace(old, new), encoding="utf-8")

    def status(self, old, new, owner="none"):
        for path in self.unit, self.run:
            self.replace(path, f"Status: {old}", f"Status: {new}")
            previous = "builder" if old == "active" else "none"
            self.replace(path, f"Owner: {previous}", f"Owner: {owner}")

    def test_disconnected_maps_prevent_new_claim(self):
        second = ("claim.py", self.root, "labels", "02-next", "builder", "Next")
        delivery = self.effort / "delivery.md"
        self.invoke(*second, succeeds=False)
        delivery.write_text("[Label](delivery/01-button.md)\n[Next](delivery/02-next.md)")
        issues = self.effort / "issues"
        issues.mkdir()
        decision = issues / "01-target.md"
        decision.write_text("Type: decision")
        self.invoke(*second, succeeds=False)
        index = self.effort / "map.md"
        index.write_text("[Delivery](delivery.md) [Target](issues/01-target.md)")
        self.invoke(*second, succeeds=False)
        decision.write_text("Type: Research")
        delivery.rename(self.root / "delivery.md")
        self.invoke(*second, succeeds=False)
        self.assertFalse((self.root / ".scratch/.sflo/02-next").exists())
        (self.root / "delivery.md").rename(delivery)
        self.invoke(*second)

    def test_unexplained_single_unit_does_not_create_a_run(self):
        delivery = self.effort / "delivery.md"
        second = ("claim.py", self.root, "labels", "02-next", "builder", "Next")
        link = "[Next](delivery/02-next.md)"
        delivery.write_text(link + "\n" + link)
        self.invoke(*second, succeeds=False)
        self.assertFalse((self.root / ".scratch/.sflo/02-next").exists())
        delivery.write_text(link + "\nPlanned: Show order history once entries can be saved.")
        self.invoke(*second)

    def test_interruption_preserves_evidence_and_binding(self):
        self.assertIn("Active pair verified", self.invoke(*self.verify))
        self.replace(self.run, "Pending", "FAIL: advertised input ignored")
        self.status("active", "paused")
        before = self.run.read_bytes()
        self.invoke(*self.claim, succeeds=False)
        self.assertIn("Paused pair verified", self.invoke(*self.verify, "--state", "paused"))
        self.assertEqual(self.run.read_bytes(), before)
        self.status("paused", "active", "builder")
        self.invoke(*self.verify)
        self.assertIn("FAIL:", self.run.read_text())
        self.replace(self.unit, "Blocked by: none", "Blocked by: decision")
        self.invoke(*self.verify, succeeds=False)
        self.snapshot.write_bytes(b"changed")
        self.replace(self.unit, "Blocked by: decision", "Blocked by: none")
        self.invoke(*self.verify, succeeds=False)

    def test_acceptance_needs_current_pass(self):
        product = self.root / "label.txt"
        product.write_bytes(b"Play")
        candidate = "Candidate: label.txt " + hashlib.sha256(b"Play").hexdigest()
        files = ("--files", "label.txt")
        self.assertIn(candidate, self.invoke(*self.verify, *files))
        self.replace(self.run, "Candidate: not yet produced", candidate)
        self.status("active", "waiting")
        self.invoke(*self.verify, "--state", "waiting", *files)
        self.status("waiting", "accepted")
        self.replace(self.unit, "Evidence: pending", "Evidence: review.md")
        accepted = (*self.verify, "--state", "accepted", *files)
        self.invoke(*accepted, succeeds=False)
        receipt = self.root / "review.md"
        for verdict in ("open", "fail", "pass"):
            receipt.write_text(f"Reviewer: qa\nVerdict: {verdict}\n{candidate}\n")
            self.invoke(*accepted, succeeds=verdict == "pass")
        product.write_bytes(b"Paly")
        self.invoke(*accepted, succeeds=False)
