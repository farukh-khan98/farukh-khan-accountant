#!/usr/bin/env bash
# Rebuilds public/farukh-khan-cv.pdf from scripts/cv/cv.html (needs Google Chrome on macOS).
# Edit cv.html, run this, commit both files; the "Download CV" button serves the PDF.
set -euo pipefail
cd "$(dirname "$0")/../.."
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --no-pdf-header-footer \
  --allow-file-access-from-files --print-to-pdf=public/farukh-khan-cv.pdf "file://$PWD/scripts/cv/cv.html"
