import json
import re
from pathlib import Path

import pymupdf
from PIL import Image
from io import BytesIO

ROOT = Path(__file__).parent
PDF = ROOT / '1.1 PERFUMERÍA_.pdf'
OUT = ROOT / 'assets' / 'products'
OUT.mkdir(parents=True, exist_ok=True)
doc = pymupdf.open(PDF)
products = []
issues = []

BRAND_PAGES = {
    'Carolina Herrera': [*range(3,10)], 'Calvin Klein': [11], 'Thierry Mugler': [13],
    'Juicy Couture': [14], 'Yves Saint Laurent': [15,29], 'Arsenal': [16],
    'Clinique': [17], 'Viktor & Rolf': [18], 'Victorinox': [19], 'Lapidus': [20],
    'Touch Beverly Hills': [21], 'Jean Paul Gaultier': [*range(23,27)],
    'Paris Hilton': [28], 'Escada': [30], 'Tous': [31], 'Prada': [32],
    'Katy Perry': [33], 'Mercedes-Benz': [34], 'Antonio Banderas': [35],
    'Gucci': [36], 'Burberry': [37], 'Diesel': [38], 'Issey Miyake': [39],
    'Louis Vuitton': [40], 'Victoria’s Secret': [42,43], 'Valentino': [45,46],
    'Moschino': [48,49], 'Ariana Grande': [50,51], 'Lancôme': [52],
    'Perry Ellis 360': [54], 'Bvlgari': [56,57], 'Dolce & Gabbana': [59,60],
    'Versace': [62,63,64], 'Creed': [66,67], 'Givenchy': [68],
    'Paco Rabanne': [*range(70,77)], 'Lacoste': [78,79], 'Dior': [81],
    'Chanel': [83], 'Ralph Lauren': [85,86], 'Hugo Boss': [88,89],
    'Montblanc': [91], 'Giorgio Armani': [93,94,95], 'Hermès': [96],
    'Le Labo': [97], 'Ilmin': [98], 'Dumont': [99], 'Xerjoff': [100],
    'Montale': [103,104], 'Hawas': [105,106], 'Ahli': [107],
    'Parfums de Marly': [108], 'Nusuk': [109], 'Game of Spades': [110],
    'Maison Francis Kurkdjian': [111], 'Bond No. 9': [112], 'French Avenue': [113],
    'Kayali': [115], 'Tom Ford': [116], 'Al Haramain': [118,119],
    'Orientica': [121,122,123], 'Bharara': [125,126,127], 'Afnan': [129,130],
    'Odyssey': [132,133,134,135], 'Club de Nuit': [137,138], 'Armaf': [140,141],
    'Lattafa': [*range(143,158)], 'Floraïku Paris': [158],
    'Karl Lagerfeld': [159], 'Lorenzo Pazzaglia': [160],
}

def brand_for(page, name):
    if page == 12: return 'Nautica' if 'NAUTICA' in name else 'Tommy Hilfiger'
    if page == 101: return 'Sabrina Carpenter' if 'Sabrina' in name else 'Le Labo'
    if page == 114: return 'Ducci Giardini' if 'Ducci' in name else 'Paris Corner'
    for brand, pages in BRAND_PAGES.items():
        if page in pages: return brand
    return 'Otras fragancias'


def price_number(s):
    digits = re.sub(r'\D', '', s)
    return int(digits) if digits else None


for page_no, page in enumerate(doc, 1):
    words = page.get_text('words')
    amounts = []
    for w in words:
        if '$' not in w[4]:
            continue
        nearby = [n for n in words if n[0] >= w[0] and n[0] < w[0] + 130 and abs(n[1] - w[1]) < 6 and re.search(r'\d', n[4])]
        if not nearby:
            continue
        current_overprint = [v for v in nearby if price_number(v[4]) and 10000 <= price_number(v[4]) <= 100000]
        n = max(current_overprint, key=lambda v: v[0]) if any(price_number(v[4]) == 250000 for v in nearby) and current_overprint else min(nearby, key=lambda v: v[0] - w[0])
        amount = price_number(n[4])
        if amount and 10000 <= amount <= 300000:
            amounts.append((w[0], w[1], amount, n[0]))

    # Some Arabic pages print an old $250.000 behind the actual catalog price.
    # Keep the rightmost amount in each overlapping price position.
    clusters = []
    for a in sorted(amounts, key=lambda a: (a[1], a[0])):
        match = next((c for c in clusters if abs(c[0][0] - a[0]) < 40 and abs(c[0][1] - a[1]) < 20), None)
        if match is None:
            clusters.append([a])
        else:
            match.append(a)
    prices = [max(c, key=lambda a: a[3]) for c in clusters]
    prices.sort(key=lambda a: (a[1], a[0]))

    images = []
    for img in page.get_images(full=True):
        xref, width, height = img[0], img[2], img[3]
        if width < 200 or height < 200:
            continue
        for rect in page.get_image_rects(xref):
            if rect.width > 650 or rect.height > 750 or rect.y0 < 100 or rect.y1 > 1800:
                continue
            images.append((xref, rect))

    for idx, (x, y, base, _) in enumerate(prices, 1):
        col = 0 if x < 550 else 1
        x0, x1 = (90, 550) if col == 0 else (570, 1040)
        # Text is printed beside the bottle and immediately above its price.
        label_words = [w for w in words if x0 <= w[0] < x1 and y - 190 <= w[1] <= y + 25 and '$' not in w[4] and not re.fullmatch(r'[\d.,]+', w[4])]
        label_words.sort(key=lambda w: (round(w[1] / 12), w[0]))
        lines = []
        for w in label_words:
            if not lines or abs(lines[-1][0] - w[1]) > 9:
                lines.append((w[1], [w[4]]))
            else:
                lines[-1][1].append(w[4])
        raw = [' '.join(v) for _, v in lines]
        detail_text = ' '.join(raw)
        volume_match = re.search(r'\b(\d{2,3})\s*ml\b', detail_text, re.I)
        concentration_match = re.search(r'E(?:au|ue) de (Parfum|Toilette|perfum)', detail_text, re.I)
        concentration = None
        if concentration_match:
            concentration = 'Eau de Toilette' if concentration_match.group(1).lower() == 'toilette' else 'Eau de Parfum'
        raw = [s for s in raw if not re.search(r'^(Eau de|Eue de|\*|100ml|75ml|50ml|Cliente Exclusivo|PERFUMES)', s, re.I)]
        name = ' '.join(raw).strip()
        name = re.sub(r'\s+', ' ', name)
        if not name:
            issues.append(f'Page {page_no}: missing name at {x:.0f},{y:.0f}')
            name = f'Referencia página {page_no}'

        # Match product photo in the same column and nearest vertical position.
        candidates = []
        for xref, rect in images:
            if (((rect.x0 + rect.x1) / 2 < 550) != (col == 0)):
                continue
            dist = abs((rect.y0 + rect.y1) / 2 - (y + 10))
            if dist < 650:
                candidates.append((dist, xref, rect))
        image_path = None
        if candidates:
            _, xref, rect = min(candidates)
            try:
                raw_img = doc.extract_image(xref)['image']
                im = Image.open(BytesIO(raw_img)).convert('RGBA')
                im.thumbnail((650, 650))
                image_path = f'assets/products/p{page_no:03d}-{idx}.webp'
                im.save(ROOT / image_path, 'WEBP', quality=84)
            except Exception as exc:
                issues.append(f'Page {page_no}: image extraction error: {exc}')
        else:
            issues.append(f'Page {page_no}: missing image for {name}')

        products.append({
            'id': f'p{page_no:03d}-{idx}', 'name': name, 'basePrice': base,
            'price': base + 25000, 'image': image_path, 'page': page_no,
            'section': 'Árabe' if page_no >= 118 else 'Clásica',
            'brand': brand_for(page_no, name),
            'volumeMl': int(volume_match.group(1)) if volume_match else None,
            'concentration': concentration,
        })

# The page also lists smaller cap variants for Toy 2 White beside its main price.
for p in products:
    if p['page'] == 49 and p['name'].startswith('TAPA GRANDE'):
        p['name'] = 'MOSCHINO TOY 2 WHITE - TAPA MEDIANA' if p['basePrice'] == 40000 else 'MOSCHINO TOY 2 WHITE - TAPA PEQUEÑA'
        p['image'] = next((q['image'] for q in products if q['page'] == 49 and 'TOY WHITE' in q['name']), None)
    if p['page'] == 48 and p['id'] in ('p048-7', 'p048-8'):
        p['name'] = 'MOSCHINO TOY BOY - TAPA MEDIANA' if p['basePrice'] == 40000 else 'MOSCHINO TOY BOY - TAPA PEQUEÑA'
        p['image'] = next((q['image'] for q in products if q['id'] == 'p048-5'), None)
    if p['page'] == 48 and p['id'] in ('p048-9', 'p048-10'):
        p['name'] = 'MOSCHINO TOY 2 BUBBLEGUM - TAPA MEDIANA' if p['basePrice'] == 40000 else 'MOSCHINO TOY 2 BUBBLEGUM - TAPA PEQUEÑA'
        p['image'] = next((q['image'] for q in products if q['id'] == 'p048-6'), None)
    if p['page'] == 157:
        p['name'] = {'p157-1': 'Lattafa Art of Nature II - La Collection', 'p157-2': 'Lattafa Antiquités 1910 - La Collection', 'p157-3': 'Lattafa Antiquités 1886 - La Collection'}[p['id']]
    if p['page'] == 158:
        p['name'] = 'Floraïku Paris The Mountain Standing Still' if p['id'] == 'p158-1' else 'Floraïku Paris Young at Heart'
    if p['page'] == 156 and p['name'] == 'GHALA':
        p['name'] = 'Lattafa Ghala'

(ROOT / 'products.json').write_text(json.dumps(products, ensure_ascii=False, indent=2), encoding='utf-8')
(ROOT / 'products.js').write_text('window.PRODUCTS = ' + json.dumps(products, ensure_ascii=False, separators=(',', ':')) + ';', encoding='utf-8')
(ROOT / 'catalog-audit.txt').write_text(f'{len(products)} productos extraídos de {len(doc)} páginas.\n' + '\n'.join(issues), encoding='utf-8')
print(len(products), 'products,', len(issues), 'issues')
for p in products[:12] + products[-12:]:
    print(p['page'], p['name'], p['basePrice'], p['image'])
print('\n'.join(issues[:30]))
