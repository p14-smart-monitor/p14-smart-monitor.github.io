
from PIL import Image, ImageDraw, ImageFont

image = Image.new("RGB", (512, 512), "#0f172a")
draw = ImageDraw.Draw(image)

draw.rounded_rectangle(
    (35, 35, 477, 477),
    radius=100,
    fill="#164e63",
    outline="#38bdf8",
    width=5
)

font = ImageFont.truetype("arialbd.ttf", 135)

draw.text(
    (256, 200),
    "P14",
    font=font,
    fill="#38bdf8",
    anchor="mm"
)

points = [
    (100, 340),
    (160, 340),
    (190, 295),
    (225, 385),
    (260, 275),
    (295, 385),
    (330, 310),
    (360, 340),
    (412, 340)
]

draw.line(
    points,
    fill="#38bdf8",
    width=12,
    joint="curve"
)

image.save("icon-512.png")

image.resize(
    (192, 192),
    Image.Resampling.LANCZOS
).save("icon-192.png")

print("P14 icons created successfully!")
