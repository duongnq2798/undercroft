# Four frames of the demo as one 2x2 picture for the README (docs/screenshots/video-strip.png).
#   SCALE=1 node scripts/stills.mjs 300 2090 2620 4890 && python -I scripts/strip.py
import sys
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent
frames = sys.argv[1:] or ["0300", "2090", "2620", "4890"]
W, H, GAP = 800, 450, 12
sheet = Image.new("RGB", (2 * W + 3 * GAP, 2 * H + 3 * GAP), (0x17, 0x21, 0x1D))
for i, f in enumerate(frames):
    im = Image.open(root / "out" / "stills" / f"f{f}.png").convert("RGB").resize((W, H), Image.LANCZOS)
    sheet.paste(im, (GAP + (i % 2) * (W + GAP), GAP + (i // 2) * (H + GAP)))
out = root.parent / "docs" / "screenshots" / "video-strip.png"
sheet.save(out, optimize=True)
print(out, sheet.size)
