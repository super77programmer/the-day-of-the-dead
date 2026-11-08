These three original school-project illustrations were retained from the existing project artwork: avatar, marigold and candle. They are used as illustrations in the brochure and are not documentary photographs. The editable GIMP cover originals remain in public/project.

Rebuild documents with:

    python tools/build-requirement-media.py --documents-only

Rebuild the captioned interview animations and documents with:

    python tools/build-requirement-media.py

Requires Node.js, Python Pillow, ReportLab, PyMuPDF, DejaVu Sans fonts and FFmpeg. The renderer reads the canonical project requirement and interview data from src. It makes no external generation or network calls.

The original research PDF and presentation files are retained solely to reproduce the targeted language-status updates without changing the rest of the existing project work.
