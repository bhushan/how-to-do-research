"""Checks for the built deck. Run: python3 build.py && python3 -m unittest discover -s tests"""
import re
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INDEX = ROOT / "dist" / "index.html"
INVITE = "https://app.alfredscholar.com/invite/y2Q64Ylh_GiH"


def page():
    return INDEX.read_text(encoding="utf-8")


def slides(html):
    return re.findall(r'<section class="slide[^"]*"(.*?)</section>', html, re.S)


class Structure(unittest.TestCase):
    def test_slide_count_fits_one_hour(self):
        n = len(slides(page()))
        self.assertGreaterEqual(n, 35)
        self.assertLessEqual(n, 60)

    def test_every_slide_has_time_and_notes(self):
        for i, s in enumerate(slides(page()), 1):
            self.assertRegex(s, r'data-time="\d+"', f"slide {i} has no data-time")
            self.assertIn('<aside class="notes">', s, f"slide {i} has no speaker notes")

    def test_planned_time_is_one_hour(self):
        total = sum(int(t) for t in re.findall(r'data-time="(\d+)"', page()))
        self.assertGreaterEqual(total, 3540, total)
        self.assertLessEqual(total, 3660, total)

    def test_every_slide_feeds_the_game_hud(self):
        for i, s in enumerate(slides(page()), 1):
            self.assertRegex(s, r'data-hud="[^"]+"', f"slide {i} has no data-hud")

    def test_seven_levels_plus_bonus_and_final_have_level_up_screens(self):
        self.assertEqual(len(re.findall(r'<section class="slide levelup', page())), 9)

    def test_title_slide_names_the_audience(self):
        self.assertIn("TIT", slides(page())[0])

    def test_branches_of_research_are_covered(self):
        html = page().lower()
        for word in ["basic", "applied", "action research", "quantitative", "qualitative",
                     "mixed", "exploratory", "descriptive", "explanatory", "correlational",
                     "experimental", "case study", "survey", "ethnograph", "historical",
                     "longitudinal", "cross-sectional", "primary", "secondary",
                     "systematic review", "meta-analysis", "field", "simulation",
                     "theoretical", "empirical", "design"]:
            self.assertIn(word, html, word)


class Theme(unittest.TestCase):
    def test_fonts_are_inlined(self):
        html = page()
        for family in ["Unbounded", "Silkscreen", "Geist"]:
            self.assertIn(f"font-family: '{family}'", html)

    def test_reduced_motion_turns_animation_off(self):
        self.assertIn("prefers-reduced-motion: reduce", page())

    def test_slides_have_signature_animations(self):
        html = page()
        for cls in ["confetti", "burst", "xp-fill", "bar-grow", "dart", "coin-spin", "qr-ring"]:
            self.assertIn(cls, html, cls)


class Content(unittest.TestCase):
    def test_no_em_or_en_dashes(self):
        for path in [INDEX, *ROOT.glob("src/*"), ROOT / "README.md"]:
            text = path.read_text(encoding="utf-8")
            self.assertNotIn("—", text, path)
            self.assertNotIn("–", text, path)

    def test_no_placeholders(self):
        self.assertNotRegex(page(), r"\[(TODO|TBD|name|date)\]|\{\{")

    def test_no_network_requests(self):
        html = page()
        self.assertNotRegex(html, r'(src|href)="https?://')
        self.assertNotRegex(html, r"url\(['\"]?https?://")
        self.assertNotIn("@import", html)
        self.assertIn("default-src 'none'", html)


class Invite(unittest.TestCase):
    def test_last_slide_has_qr_and_url(self):
        last = slides(page())[-1]
        self.assertIn('id="QRcode"', last)
        self.assertIn(INVITE.replace("https://", ""), last)

    def test_last_slide_uses_the_real_logo_and_wordmark(self):
        last = slides(page())[-1]
        self.assertIn('class="as-logo"', last)
        self.assertIn('class="as-wordmark"', last)

    @unittest.skipUnless(shutil.which("zbarimg"), "zbarimg not installed")
    def test_qr_decodes_to_invite(self):
        out = subprocess.run(["zbarimg", "--raw", "-q", str(ROOT / "assets" / "qr.png")],
                             capture_output=True, text=True, check=True).stdout.strip()
        self.assertEqual(out, INVITE)


class Workflow(unittest.TestCase):
    def test_deploy_is_manual_only(self):
        wf = (ROOT / ".github" / "workflows" / "deploy.yml").read_text()
        on_block = re.search(r"^on:\n((?:\s+.*\n)+)", wf, re.M).group(1)
        self.assertIn("workflow_dispatch", on_block)
        for trigger in ["push", "pull_request", "schedule"]:
            self.assertNotRegex(on_block, rf"^\s+{trigger}:", trigger)


CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"


def selftest(width, height):
    import json
    out = subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--force-prefers-reduced-motion",
                          f"--window-size={width},{height}", "--virtual-time-budget=30000", "--dump-dom",
                          INDEX.as_uri() + "?selftest"], capture_output=True, text=True, timeout=120).stdout
    m = re.search(r'data-selftest="([^"]*)"', out)
    return json.loads(m.group(1).replace("&quot;", '"')) if m else None


@unittest.skipUnless(Path(CHROME).exists(), "Google Chrome not installed")
class Browser(unittest.TestCase):
    def test_keys_walk_every_slide_and_step_and_back(self):
        for size in [(1920, 1080), (1366, 768), (1024, 768)]:
            r = selftest(*size)
            self.assertIsNotNone(r, f"{size}: selftest did not run")
            self.assertEqual(r["forwardEnd"], r["slides"], size)
            self.assertEqual(r["forwardPresses"], r["slides"] - 1 + r["steps"], size)
            self.assertEqual(r["backEnd"], 1, size)
            self.assertEqual(r["backPresses"], r["forwardPresses"], size)
            self.assertEqual(r["overflow"], [], size)


if __name__ == "__main__":
    unittest.main()
