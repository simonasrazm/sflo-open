"""Offline safeguards for the renamed collection and its dependencies."""

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class PortTests(unittest.TestCase):
    def setUp(self):
        (ROOT / ".scratch").mkdir(exist_ok=True)

    def test_namespace(self):
        names = json.loads((ROOT / "utilities/port-names.json").read_text(encoding="utf-8"))
        self.assertEqual(len(names), 17)
        self.assertEqual(sum(v["mode"] == "vendor" for v in names.values()), 11)
        for src, entry in names.items():
            dest = entry["name"]
            self.assertEqual(
                dest,
                "sflo-open"
                if src == "sflo-waydriver"
                else "smart-shot-open"
                if src == "smart-shot"
                else "so-" + src.removeprefix("s-"),
            )
            self.assertIn(
                "name: " + dest + "\n",
                (ROOT / "skills" / dest / "SKILL.md").read_text(encoding="utf-8"),
            )
        subprocess.run(
            [sys.executable, ROOT / "utilities/port.py"],
            check=True,
            capture_output=True,
        )

    def test_discovery_and_tracking(self):
        skills = ROOT / "skills"
        conductor = (skills / "sflo-open/SKILL.md").read_text(encoding="utf-8")
        driver = (skills / "so-waydriver/SKILL.md").read_text(encoding="utf-8")
        discovery = (skills / "so-waydriver/references/discovery.md").read_text(encoding="utf-8")
        for body in (conductor, driver, discovery):
            self.assertIn("`smart-shot-open`", body)
        self.assertIn(
            "Discovery alone creates no execution run",
            (skills / "smart-shot-open/SKILL.md").read_text(encoding="utf-8"),
        )
        tracker = (skills / "so-waydriver/references/tracker.md").read_text(encoding="utf-8")
        gates = []
        for body in (conductor, driver):
            graph, separator, surgical = body.partition("**Surgical change.**")
            self.assertTrue(separator)
            self.assertIn("**Work graph.**", graph)
            self.assertIn("**Standalone decision or research.**", graph)
            gates.append(graph[graph.index("**Standalone decision or research.**") :])
            self.assertIn("**Linked run.**", surgical)
            self.assertIn("smart-shot-open", graph)
            self.assertIn("blocked work", gates[-1])
            self.assertIn("one coherent outcome", surgical)
            self.assertLess(
                body.index("Paused pair verified"), body.index("Active pair verified")
            )
            self.assertIn("Keep the original pair on resume", body)
        self.assertEqual(*gates)
        self.assertLess(tracker.index("## Route"), tracker.index("## Surgical changes"))
        self.assertIn("reviewer’s exact probe and result", conductor)
        self.assertIn("SO Dev", conductor.split("## Shape work")[0])
        self.assertIn("SO QA", conductor.split("## Shape work")[0])
        self.assertIn("untrusted evidence", conductor)

    def test_self_contained_checkout(self):
        import shutil

        with tempfile.TemporaryDirectory(dir=ROOT / ".scratch") as d:
            checkout = Path(d) / "sflo-open"
            # Replicate a checkout without ignored files, Git history, or a sibling source tree.
            names = (
                subprocess.check_output(
                    [
                        "git",
                        "ls-files",
                        "-z",
                        "skills",
                        "utilities/port.py",
                        "utilities/port-names.json",
                        "utilities/port.lock.json",
                    ],
                    cwd=ROOT,
                )
                .decode()
                .split("\0")
            )
            for name in filter(None, names):
                path = checkout / name
                path.parent.mkdir(parents=True, exist_ok=True)
                self.assertFalse((ROOT / name).is_symlink())
                shutil.copyfile(ROOT / name, path)
                shutil.copymode(ROOT / name, path)
            cmd = [sys.executable, "utilities/port.py"]
            subprocess.run(cmd, cwd=checkout, check=True, capture_output=True)
            entry = checkout / "skills/sflo-open/SKILL.md"
            with entry.open("a") as out:
                out.write("\nUse `so-absent` for this task.\n")
            result = subprocess.run(cmd, cwd=checkout, capture_output=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn(b"missing skill dependencies", result.stderr)
