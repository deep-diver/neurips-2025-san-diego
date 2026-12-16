"""Export complete PDF pages. Do not crop the figures or strip attribution."""
import json
import sys
from pathlib import Path
import pymupdf

doc = pymupdf.open(sys.argv[1])
folder = Path(sys.argv[2])
assert doc.is_pdf and not doc.needs_pass and 1 <= len(doc) <= 175
folder.mkdir(parents=True, exist_ok=True)
first = ' '.join(doc[0].get_text().split())[:155]
print(json.dumps(dict(length=len(doc), first=first), ensure_ascii=False))
if '--check' in sys.argv:
    sys.exit(0)
for i, page in enumerate(doc, 1):
    scale = min(2304 / page.rect.width, 1584 / page.rect.height)
    page.get_pixmap(matrix=pymupdf.Matrix(scale, scale), colorspace=pymupdf.csRGB, alpha=False).save(folder / f'{i}.png')
