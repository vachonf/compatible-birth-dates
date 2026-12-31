#!/usr/bin/env python3
"""Put a fingerprint of each script and stylesheet in its address in index.html.

Browsers keep files for 10 minutes. A changed file gets a new address, so an
updated page never runs with an older copy. Run after any change to these files:

    python3 version.py          update index.html
    python3 version.py --check  only report, exit 1 if index.html is out of date
"""
import hashlib
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent
PAGE = ROOT / "index.html"
LINK = re.compile(r'((?:<script src|<link rel="stylesheet" href)=")([\w-]+\.(?:js|css))(?:\?v=\w*)?(")')


def stamp(m):
    digest = hashlib.sha256((ROOT / m[2]).read_bytes()).hexdigest()[:10]
    return f"{m[1]}{m[2]}?v={digest}{m[3]}"


old = PAGE.read_bytes().decode("utf-8")
new, count = LINK.subn(stamp, old)
if not count:
    sys.exit("No script or stylesheet found in index.html.")
if new == old:
    print("index.html is up to date.")
elif "--check" in sys.argv[1:]:
    sys.exit("index.html is out of date: run python3 version.py")
else:
    PAGE.write_bytes(new.encode("utf-8"))
    print("index.html updated.")
