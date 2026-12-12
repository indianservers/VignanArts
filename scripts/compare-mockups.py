from pathlib import Path
import json

from PIL import Image, ImageDraw

root = Path("artifacts/screenshots")
studios = json.loads(Path("catalogue/studios.json").read_text(encoding="utf-8"))
names = ["portal-desktop"] + [studio["slug"] for studio in studios]
references = sorted(Path("Mokcup Images").glob("*.png"))

for start in range(0, len(names), 5):
    sheet = Image.new("RGB", (960, 298 * 5), "#f7f5fb")
    draw = ImageDraw.Draw(sheet)
    for row, name in enumerate(names[start : start + 5]):
        sources = (references[start + row], root / f"{name}.png")
        for column, (label, source) in enumerate(zip(("Reference", "Implementation"), sources)):
            with Image.open(source) as original:
                reduced = original.convert("RGB")
                reduced.thumbnail((472, 266))
            x = 4 + column * 480
            sheet.paste(reduced, (x, row * 298 + 22))
            draw.text((x, row * 298 + 5), f"{label} / {name}", fill="#36244d")
    sheet.save(root / f"comparison-{start // 5 + 1}.jpg", quality=90)
