"""Generate the public font from the bundled, OFL-licensed Mona Sans source."""

from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont


directory = Path(__file__).resolve().parents[1] / "public" / "fonts"
font = TTFont(directory / "MonaSansVF.woff2")
font = instantiateVariableFont(font, {"wdth": 100, "opsz": 16, "ital": 0})

for record in font["name"].names:
    if record.nameID not in {0, 13, 14}:
        name = record.toUnicode().replace("Mona Sans", "Tacivora Editorial").replace("MonaSans", "TacivoraEditorial")
        record.string = name.encode(record.getEncoding(), errors="replace")

options = subset.Options()
options.name_IDs = ["*"]
characters = subset.Subsetter(options=options)
characters.populate(unicodes=[
    *range(0x20, 0x250), *range(0x1E00, 0x1F00), *range(0x2000, 0x2071),
    *range(0x2190, 0x2200), 0x20AC, 0x2212, 0x2713,
])
characters.subset(font)
font.flavor = "woff2"
font.save(directory / "Tacivora-Editorial.woff2")
