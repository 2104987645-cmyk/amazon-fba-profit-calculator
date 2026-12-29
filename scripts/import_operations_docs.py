#!/usr/bin/env python3
"""Import authorized downloads into bounded release archives. Never executes downloads."""
import email.utils
import http.cookiejar
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path

BASE = "https://amzlink.top"
MAX_ARCHIVE = 400 * 1024 * 1024


def safe_member(identifier, name):
    clean = re.sub(r'[\\/:*?"<>|\x00-\x1f]', "_", str(name)).strip(" .")[:180] or "document"
    return f"{identifier}_{clean}"


def open_with_backoff(opener, request, timeout, operation):
    for attempt in range(5):
        try:
            return opener.open(request, timeout=timeout)
        except urllib.error.HTTPError as exc:
            if exc.code != 429:
                raise
            retry_after = exc.headers.get("Retry-After", "")
            try:
                delay = int(retry_after)
            except ValueError:
                try:
                    delay = int(email.utils.parsedate_to_datetime(retry_after).timestamp() - time.time())
                except (ValueError, TypeError, OverflowError):
                    delay = 60 * (2 ** attempt)
            if attempt == 4 or delay > 900:
                raise
            delay = max(1, delay)
            print(f"{operation}: HTTP 429; waiting {delay}s before retry", flush=True)
            time.sleep(delay)


def read_json(opener, path, data=None):
    headers = {"User-Agent": "AuthorizedOperationsLibraryImporter/1.0", "Accept": "application/json"}
    if data is not None:
        headers["Content-Type"] = "application/json"
    request = urllib.request.Request(BASE + path, data=None if data is None else json.dumps(data).encode(), headers=headers)
    with open_with_backoff(opener, request, 90, "Source API") as response:
        return json.load(response)


def download(opener, identifier, target, expected):
    path = "/api/files?" + urllib.parse.urlencode({"action": "download", "id": identifier})
    request = urllib.request.Request(BASE + path, headers={"User-Agent": "AuthorizedOperationsLibraryImporter/1.0"})
    with open_with_backoff(opener, request, 180, "Document download") as response, target.open("wb") as output:
        size = 0
        while chunk := response.read(1024 * 1024):
            size += len(chunk)
            if size > expected:
                raise ValueError("Downloaded size exceeds catalog size")
            output.write(chunk)
    if size != expected:
        raise ValueError("Downloaded size differs from catalog")


def main():
    code = os.environ.get("AMZLINK_DOWNLOAD_CODE", "")
    tag = os.environ.get("DOC_RELEASE_TAG", "")
    out = Path(os.environ.get("DOC_IMPORT_DIR", "/tmp/operations-import"))
    if not code or not re.fullmatch(r"operations-docs-[0-9]+-[0-9]+", tag):
        raise SystemExit("Missing authorized verification code or valid release tag")
    out.mkdir(parents=True, exist_ok=True)
    opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    verification = read_json(opener, "/api/files?action=verify-download", {"code": code})
    if not verification.get("success"):
        raise SystemExit("Source verification failed; no files imported")
    catalog = read_json(opener, "/api/files")
    categories = read_json(opener, "/api/files?type=categories")
    if not catalog.get("success") or not categories.get("success"):
        raise SystemExit("Catalog unavailable")
    groups = {str(c["id"]): c["name"] for c in categories["data"]}
    records = [x for x in catalog["data"] if x.get("enabled") is True]
    if not records or len({str(x["id"]) for x in records}) != len(records):
        raise SystemExit("Empty or duplicate catalog")
    records.sort(key=lambda x: (groups.get(str(x.get("categoryId")), "未分类"), str(x["id"])))
    manifest = {"tag": tag, "files": []}
    archive = None
    archive_size = 0
    part = 0
    current_group = None
    temp = out / "current-download.tmp"
    try:
        for item in records:
            identifier = str(item["id"])
            expected = int(item["size"])
            group = groups.get(str(item.get("categoryId")), "未分类")
            if not identifier.isdigit() or expected <= 0 or expected > MAX_ARCHIVE:
                raise ValueError("Invalid catalog identifier or size")
            if archive is None or archive_size + expected > MAX_ARCHIVE or group != current_group:
                if archive is not None:
                    archive.close()
                part += 1
                archive_name = f"operations-{part:04d}.zip"
                archive = zipfile.ZipFile(out / archive_name, "w", compression=zipfile.ZIP_STORED, allowZip64=True)
                archive_size = 0
                current_group = group
            title = str(item.get("originalName") or item.get("filename") or identifier)
            member = safe_member(identifier, title)
            download(opener, identifier, temp, expected)
            archive.write(temp, member)
            temp.unlink()
            archive_size += expected
            manifest["files"].append({"id": identifier, "title": title, "group": group,
                "archive": archive_name, "member": member, "size": expected,
                "uploadedAt": str(item.get("uploadTime") or "")[:10]})
            if len(manifest["files"]) % 50 == 0:
                print(f"Verified {len(manifest['files'])}/{len(records)} files", flush=True)
            time.sleep(1)
    finally:
        if archive is not None:
            archive.close()
        temp.unlink(missing_ok=True)
    if len(manifest["files"]) != len(records):
        raise SystemExit("Incomplete import")
    (out / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Prepared {len(records)} verified files in {part} archives")


if __name__ == "__main__":
    try:
        main()
    except urllib.error.HTTPError as exc:
        print(f"Source returned HTTP {exc.code}; import stopped", file=sys.stderr)
        sys.exit(1)
    except Exception as exc:
        print(f"Import stopped: {type(exc).__name__}", file=sys.stderr)
        sys.exit(1)
