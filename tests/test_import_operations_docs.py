import importlib.util
import json
import os
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("importer", Path(__file__).resolve().parents[1] / "scripts/import_operations_docs.py")
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class ImportTest(unittest.TestCase):
    def test_member_names_are_safe(self):
        member = module.safe_member("123", "../../bad\\name.pdf")
        self.assertNotIn("/", member)
        self.assertNotIn("\\", member)
        self.assertTrue(member.startswith("123_"))

    def test_verified_files_are_packaged_and_indexed(self):
        records = [
            {"id": "2", "originalName": "a.pdf", "size": 6, "categoryId": "a", "enabled": True},
            {"id": "1", "originalName": "b.pdf", "size": 6, "categoryId": "a", "enabled": True},
            {"id": "3", "originalName": "hidden.pdf", "size": 6, "categoryId": "a", "enabled": False},
        ]
        def read(_opener, path, data=None):
            if "verify-download" in path:
                self.assertEqual(data, {"code": "test-only"})
                return {"success": True}
            return {"success": True, "data": [{"id": "a", "name": "广告类"}] if "categories" in path else records}
        def download(_opener, identifier, target, size):
            target.write_bytes(identifier.encode() * size)
        with tempfile.TemporaryDirectory() as folder, patch.dict(os.environ, {
            "AMZLINK_DOWNLOAD_CODE": "test-only", "DOC_RELEASE_TAG": "operations-docs-1-1", "DOC_IMPORT_DIR": folder
        }), patch.object(module, "read_json", side_effect=read), patch.object(module, "download", side_effect=download), \
             patch.object(module.time, "sleep"), patch.object(module, "MAX_ARCHIVE", 10):
            module.main()
            manifest = json.loads((Path(folder) / "manifest.json").read_text())
            self.assertEqual(len(manifest["files"]), 2)
            for file in manifest["files"]:
                with zipfile.ZipFile(Path(folder) / file["archive"]) as archive:
                    self.assertEqual(archive.read(file["member"]), file["id"].encode() * 6)

    def test_no_code_stops_before_network(self):
        with patch.dict(os.environ, {"AMZLINK_DOWNLOAD_CODE": "", "DOC_RELEASE_TAG": "operations-docs-1-1"}), \
             patch.object(module, "read_json") as read:
            with self.assertRaises(SystemExit):
                module.main()
            read.assert_not_called()


if __name__ == "__main__":
    unittest.main()
