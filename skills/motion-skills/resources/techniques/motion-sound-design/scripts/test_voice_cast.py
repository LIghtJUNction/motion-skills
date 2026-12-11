import argparse
from collections import Counter
from pathlib import Path
import tempfile
import unittest
from unittest.mock import Mock, patch
from voice_cast import catalog, find, profile, ready, render


class CastTests(unittest.TestCase):
    def setUp(self):
        self.rows = catalog()
        self.ids = {r["id"]: r for r in self.rows}

    def test_catalog(self):
        self.assertEqual(len(self.ids), len(self.rows))
        self.assertEqual(Counter(k[0] for k in self.ids), {"D": 32, "K": 54, "Q": 9})
        self.assertEqual(len({r["voice"] for r in self.rows if "voice" in r}), 63)
        self.assertEqual(len({r["design"] for r in self.rows if "design" in r}), 32)
        for r in self.rows:
            self.assertTrue(r["text"].strip())
            self.assertEqual("design" in r, r["model"] == "qwen-voice-design-1.7B")
            self.assertEqual("voice" in r, "design" not in r)

    def test_filters(self):
        self.assertEqual(len(list(find(self.rows, language="zh"))), 45)
        self.assertEqual(len(list(find(self.rows, gender="F", engine="D"))), 16)
        self.assertEqual([r["id"] for r in find(self.rows, "河南 乡邻")], ["D22"])
        self.assertEqual([r["id"] for r in find(self.rows, "serena")], ["Q02"])
        self.assertTrue(list(find(self.rows, language="en-GB", engine="K")))
        self.assertFalse(list(find(self.rows, language="zh", query="Ono_Anna")))

    def test_profiles_are_idempotent(self):
        profiles = []
        api = Mock(side_effect=lambda _, data: dict(data, id="custom-id"))
        r = self.ids["D02"]
        with self.assertRaisesRegex(ValueError, "register"):
            profile(r, profiles, api)
        for _ in range(2):
            self.assertEqual(profile(r, profiles, api, True), "custom-id")
        api.assert_called_once()
        self.assertEqual(profiles[0]["design_prompt"], r["design"])
        self.assertNotIn("direction", profiles[0])
        profiles[0]["design_prompt"] = "different"
        with self.assertRaisesRegex(ValueError, "conflicts"):
            profile(r, profiles, api, True)
        api.assert_called_once()

    def test_preset_uses_qualified_id(self):
        api = Mock()
        self.assertEqual(profile(self.ids["Q03"], [], api), "qwen_custom_voice:Uncle_Fu")
        self.assertEqual(profile(self.ids["K47"], [], api), "kokoro:zf_xiaobei")
        api.assert_not_called()

    def test_missing_engine_no_synthesis(self):
        self.assertFalse(ready({"downloaded": True, "available": False}))
        self.assertFalse(ready({"downloaded": False, "loaded": False}))
        api = Mock(return_value={"models": []})
        with tempfile.TemporaryDirectory() as root:
            args = argparse.Namespace(output=Path(root)/"take.wav", port=17493, direction="轻声")
            with self.assertRaisesRegex(ValueError, "ignores"):
                render(self.ids["K47"], args, api, "你好。")
            api.assert_not_called()
            with self.assertRaisesRegex(ValueError, "availability"):
                render(self.ids["D01"], args, api, "你好。")
            self.assertFalse(args.output.exists())

    @patch("voice_cast.subprocess.run")
    def test_direction_is_separate(self, run):
        api = Mock(return_value={"models": [{"model_name": "qwen-custom-voice-1.7B", "loaded": True}]})
        with tempfile.TemporaryDirectory() as root:
            args = argparse.Namespace(output=Path(root)/"new take.wav", port=17493, direction="轻声")
            render(self.ids["Q02"], args, api, "等一下。")
            self.assertEqual(run.call_args.kwargs["input"], "等一下。")
            self.assertIn("轻声", run.call_args.args[0])
            self.assertNotIn("等一下。", run.call_args.args[0])
            args.output.touch()
            with self.assertRaises(ValueError):
                render(self.ids["Q02"], args, api, "再来一句。")
            run.assert_called_once()
