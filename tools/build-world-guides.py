"""Rebuild current screenshot-aligned requirements and teacher guides.

The existing maths calculation PDF is retained; the canonical six equations are
verified by tests/world-learning.test.mjs and tests/learning-trail.test.mjs.
"""
from pathlib import Path
import runpy
module=runpy.run_path(str(Path(__file__).with_name('build-requirement-media.py')))
module['guides']()
