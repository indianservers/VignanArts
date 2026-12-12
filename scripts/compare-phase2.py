from pathlib import Path

from PIL import Image, ImageDraw

workspace = Path("Mokcup Images")
result = Path("artifacts/phase2-screenshots")
targets = [
    ("Physics", "02_physics_studio_neon_interactive_lab.png", "physics-dashboard.png"),
    ("Light", "06_light_studio_optics_lab_dashboard.png", "light-dashboard.png"),
    ("Spacetime", "13_spacetime_studio_relativity_dashboard.png", "spacetime-dashboard.png"),
]
sheet = Image.new("RGB", (1520, 500 * len(targets)), "#f8f6fc")
draw = ImageDraw.Draw(sheet)
for row, (name, reference, dashboard) in enumerate(targets):
    for col, (label, path) in enumerate((("Reference", workspace / reference), ("Phase 2", result / dashboard))):
        with Image.open(path) as source:
            image = source.convert("RGB")
            image.thumbnail((737, 466), Image.Resampling.LANCZOS)
        x, y = 12 + col * 760, row * 500
        draw.text((x, y + 8), f"{name} Studio · {label}", fill="#271a41")
        sheet.paste(image, (x, y + 24))
sheet.save(result / "reference-comparison.jpg", quality=92)
