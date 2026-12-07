#!/usr/bin/env python3
"""Compatibility entry point for the current school project PDFs.

Use the website's current source data for the checklist, handouts and research pack.
The old companion-game generator wrote stale requirements and is intentionally retired.
"""
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
for script in ('build-requirements-pdf.mjs', 'build-support-pdfs.mjs', 'build-research-pdf.mjs'):
    subprocess.run(['node', str(ROOT / 'tools' / script)], cwd=ROOT, check=True)
