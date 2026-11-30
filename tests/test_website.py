import re
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SCRIPT = (ROOT / "script.js").read_text()
INDEX = (ROOT / "index.html").read_text()
STYLES = (ROOT / "styles.css").read_text()


class VideoRegressionTests(unittest.TestCase):
    def test_one_consistent_playback_path(self):
        self.assertEqual(SCRIPT.count("loadVideoById(playlistVideos[videoIndex])"), 1)
        self.assertNotIn("cueVideoById", SCRIPT)
        self.assertNotIn("playVideoAt", SCRIPT)
        self.assertIn("selectVideo(videoIndex)", SCRIPT)

    def test_initial_load_does_not_autoplay(self):
        self.assertRegex(SCRIPT, r"playerVars:\s*\{[\s\S]*?autoplay:\s*0,")
        self.assertNotIn("autoplay: 1", SCRIPT)

    def test_player_is_initialized_once_and_api_script_is_guarded(self):
        self.assertEqual(SCRIPT.count("new YT.Player("), 1)
        self.assertIn("if (mainPlayer || playerInitializing || !mainVideoElement) return;", SCRIPT)
        self.assertIn("script[src=\"https://www.youtube.com/iframe_api\"]", SCRIPT)

    def test_thumbnail_list_is_not_rebuilt_on_normal_selection(self):
        selection = SCRIPT[SCRIPT.index("const selectVideo"):SCRIPT.index("const onYouTubeIframeAPIReady")]
        self.assertEqual(selection.count("renderPlaylistThumbnails()"), 1)
        self.assertIn("if (orderChanges)", selection)
        self.assertIn("updateSelectedThumbnail();", selection)

    def test_across_the_sea_is_appended_once(self):
        self.assertIn("hasSelectedOtherVideo", SCRIPT)
        self.assertIn("[...playlistVideos.slice(1), playlistVideos[0]]", SCRIPT)
        self.assertEqual(SCRIPT.count("playlistVideos[0]"), 1)

    def test_audio_state_is_preserved(self):
        self.assertIn("getVolume()", SCRIPT)
        self.assertIn("isMuted()", SCRIPT)
        self.assertIn("restoreAudioState();", SCRIPT)
        self.assertNotIn("event.target.setVolume(100)", SCRIPT)

    def test_expected_video_order_has_no_duplicate_ids(self):
        match = re.search(r"const playlistVideos = \[(.*?)\];", SCRIPT, re.S)
        self.assertIsNotNone(match)
        ids = re.findall(r"'([A-Za-z0-9_-]{11})'", match.group(1))
        self.assertEqual(len(ids), 12)
        self.assertEqual(len(ids), len(set(ids)))
        self.assertEqual(ids[0], "ZRBR51esUcw")

    def test_mobile_and_desktop_share_thumbnail_scroller(self):
        self.assertIn("overflow-x: auto", STYLES)
        self.assertIn("touch-action: pan-x pan-y", STYLES)
        self.assertIn("@media (max-width: 650px)", STYLES)
        self.assertIn(".playlist-arrow { display: none; }", STYLES)
        self.assertNotIn("mobileAccordionQuery.matches", SCRIPT[SCRIPT.index("const selectVideo"):SCRIPT.index("const onYouTubeIframeAPIReady")])

    def test_page_has_no_known_page_level_horizontal_overflow_source(self):
        self.assertIn("width: calc(100% - 40px)", STYLES)
        self.assertIn("width: 100%", STYLES)
        self.assertIn(".playlist-thumbnails {", STYLES)
        self.assertIn("overflow-x: auto", STYLES)
        self.assertNotIn("overflow-x: 100%", STYLES)


class WebsiteBaselineTests(unittest.TestCase):
    def test_all_pages_load_shared_script_and_year_target(self):
        for page in ROOT.glob("*.html"):
            contents = page.read_text()
            self.assertIn('src="script.js"', contents, page.name)
            self.assertIn('id="year"', contents, page.name)

    def test_homepage_player_contract_is_present(self):
        for element_id in (
            "main-video-player",
            "playlist-thumbnails-viewport",
            "playlist-thumbnails-list",
            "playlist-pagination",
        ):
            self.assertIn(f'id="{element_id}"', INDEX)

    def test_no_unrelated_page_scripts_were_introduced(self):
        self.assertEqual(INDEX.count('src="script.js"'), 1)
        self.assertNotIn("document.write", SCRIPT)


if __name__ == "__main__":
    unittest.main(verbosity=2)
