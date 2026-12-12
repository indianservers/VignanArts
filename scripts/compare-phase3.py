from pathlib import Path
from PIL import Image, ImageDraw

mockups = Path("Mokcup Images")
output = Path("artifacts/phase3-screenshots")
targets = [
    ("Chemistry", "03_chemistry_studio_dashboard.png", "chemistry-dashboard.png"),
    ("Biology", "15_biology_studio_exploration_lab.png", "biology-dashboard.png"),
    ("Quantum", "16_quantum_studio_workspace.png", "quantum-dashboard.png"),
]
sheet = Image.new("RGB", (1520, 1490), "#f8f6fc")
draw = ImageDraw.Draw(sheet)
for row, (name, reference, dashboard) in enumerate(targets):
    for col, (label, path) in enumerate((("Reference", mockups / reference), ("Phase 3", output / dashboard))):
        with Image.open(path) as source:
            image = source.convert("RGB")
            image.thumbnail((738, 465), Image.Resampling.LANCZOS)
        x, y = 12 + col * 760, row * 496
        draw.text((x, y + 7), f"{name} Studio · {label}", fill="#271a41")
        sheet.paste(image, (x, y + 24))
sheet.save(output / "reference-comparison.jpg", quality=90)
