"""Cuts M PLUS 3 into the files the blog serves.

M PLUS 3 (https://github.com/coz-m/MPLUS_FONTS, SIL Open Font License 1.1)
ships as one variable font of 1.7 MB. This script keeps only the weights the
blog draws (400 to 500) and splits the font by the character ranges
@fontsource/line-seed-jp already uses for Japanese, so a page loads only the
files that hold its characters. It writes the WOFF2 files and the stylesheet
that names them into src/shared/fonts/mplus3/.

Run it from the repository root, with fonttools and brotli installed:

    python3 scripts/subset-mplus3.py path/to/MPLUS3[wght].woff2
"""

import io
import json
import pathlib
import sys

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

WEIGHTS = (400, 500)
RANGES = pathlib.Path("node_modules/@fontsource/line-seed-jp/unicode.json")
OUT = pathlib.Path("src/shared/fonts/mplus3")


def code_points(ranges: str) -> set[int]:
    points: set[int] = set()
    for token in ranges.split(","):
        start, _, end = token.strip().removeprefix("U+").partition("-")
        points.update(range(int(start, 16), int(end or start, 16) + 1))
    return points


def main(source: str) -> None:
    font = TTFont(source)
    instancer.instantiateVariableFont(
        font, {"wght": WEIGHTS}, inplace=True, updateFontNames=False
    )
    buffer = io.BytesIO()
    font.save(buffer)
    covered = set(TTFont(io.BytesIO(buffer.getvalue())).getBestCmap())

    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("*.woff2"):
        old.unlink()
    faces = []
    for key, ranges in json.loads(RANGES.read_text()).items():
        wanted = code_points(ranges) & covered
        if not wanted:
            continue
        name = "mplus3-" + key.strip("[]") + ".woff2"
        options = subset.Options()
        options.flavor = "woff2"
        options.layout_features = ["*"]
        options.name_IDs = ["*"]
        subsetter = subset.Subsetter(options)
        part = TTFont(io.BytesIO(buffer.getvalue()))
        subsetter.populate(unicodes=wanted)
        subsetter.subset(part)
        part.flavor = "woff2"
        part.save(OUT / name)
        faces.append(
            "@font-face {\n"
            '  font-family: "M PLUS 3";\n'
            "  font-style: normal;\n"
            "  font-display: swap;\n"
            f"  font-weight: {WEIGHTS[0]} {WEIGHTS[1]};\n"
            f'  src: url("./{name}") format("woff2");\n'
            f"  unicode-range: {ranges};\n"
            "}\n"
        )
    header = (
        "/* Written by scripts/subset-mplus3.py from M PLUS 3, which is\n"
        "   licensed under the SIL Open Font License 1.1 (OFL.txt). */\n"
    )
    (OUT / "mplus3.css").write_text(header + "\n".join(faces))
    print(f"{len(faces)} files in {OUT}")


if __name__ == "__main__":
    main(sys.argv[1])
