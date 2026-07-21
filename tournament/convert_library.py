"""Convert 歌单.txt to a JS module with year + category metadata."""
import re

with open("../歌单.txt", "r", encoding="utf-8") as f:
    lines = f.readlines()

songs = []  # list of { name, year, category }
current_year = ""
current_section = None   # 'original' or 'cover'
current_category = None  # 'myth', 'legend', 'hall', 'sub-hall', None
seen = set()

i = 0
while i < len(lines):
    line = lines[i].strip()

    # Year header
    ym = re.match(r'折叠 洛天依(\d{4})年歌曲', line)
    if ym:
        current_year = ym.group(1)
        current_section = None
        current_category = None
        i += 1
        continue

    # Section
    if line == '原创曲':
        current_section = 'original'
        current_category = None
        i += 1
        continue
    if line == '非原创曲':
        current_section = 'cover'
        current_category = None
        i += 1
        continue

    # Category
    if line == '神话曲':
        current_category = 'myth'
        i += 1
        continue
    if line == '传说曲':
        current_category = 'legend'
        i += 1
        continue
    if line == '殿堂曲':
        current_category = 'hall'
        i += 1
        continue
    if line == '非殿堂曲':
        current_category = 'sub-hall'
        i += 1
        continue

    # Sub-category markers (skip)
    if re.match(r'25万以上', line) or re.match(r'25万以下', line):
        i += 1
        continue

    # End markers
    if line == '部分':
        current_category = None
        i += 1
        continue

    # Skip noise
    if not line or line.startswith('折叠') or line.startswith('展开') or \
       line.startswith('查 ·') or line.startswith('阅读更多') or \
       line.startswith('本文引自') or line.startswith('Template') or \
       line.startswith('相关人物') or line == '洛天依':
        i += 1
        continue

    # Extract songs from current section + category
    if current_section == 'original' and current_category in ('myth', 'legend', 'hall', 'sub-hall'):
        cat_map = {'myth': 'myth', 'legend': 'legend', 'hall': 'hall', 'sub-hall': 'sub-hall'}
        cat = cat_map[current_category]
        # 神话也算传说
        pieces = re.split(r'[•·]', line)
        for piece in pieces:
            name = piece.strip()
            if not name or len(name) <= 1:
                continue
            if name in ('洛天依', '部分', 'Template'):
                continue
            key = f"{name}|{current_year}|{cat}"
            if key not in seen:
                seen.add(key)
                songs.append({"name": name, "year": int(current_year), "category": cat})

    i += 1

# ── 去重：同歌名保留最高等级、最早年份 ──
rank = {'myth': 0, 'legend': 1, 'hall': 2, 'sub-hall': 3}
best = {}
for s in songs:
    n = s['name']
    if n not in best:
        best[n] = s
    else:
        cur_r = rank.get(best[n]['category'], 99)
        new_r = rank.get(s['category'], 99)
        if new_r < cur_r or (new_r == cur_r and s['year'] < best[n]['year']):
            best[n] = s
songs = list(best.values())
print(f"After dedup: {len(songs)} songs")

# Write JS module
def js_str(s):
    return s.replace('\\', '\\\\').replace("'", "\\'")

lines_out = [
    "// Auto-generated from 歌单.txt — 洛天依原创曲库（带年份和分类）",
    f"// Total: {len(songs)} songs",
    "// category: 'myth' = 神话曲, 'legend' = 传说曲, 'hall' = 殿堂曲, 'sub-hall' = 非殿堂曲",
    "export const SONG_LIBRARY = [",
]
for s in songs:
    lines_out.append(f"  {{ name: '{js_str(s['name'])}', year: {s['year']}, category: '{s['category']}' }},")
lines_out.append("]")

# Also export helper maps
years = sorted(set(s['year'] for s in songs))
lines_out.append(f"export const YEARS = [{', '.join(str(y) for y in years)}]")
lines_out.append("export const CATEGORIES = { myth: '神话曲', legend: '传说曲', hall: '殿堂曲', 'sub-hall': '非殿堂曲' }")
lines_out.append(f"export const LIBRARY_SIZE = {len(songs)}")

with open("src/songLibrary.js", "w", encoding="utf-8") as f:
    f.write("\n".join(lines_out))

# Stats
from collections import Counter
cat_counts = Counter(s['category'] for s in songs)
print(f"Generated songLibrary.js: {len(songs)} songs")
for cat, label in [('myth','神话曲'), ('legend','传说曲'), ('hall','殿堂曲'), ('sub-hall','非殿堂曲')]:
    print(f"  {label}: {cat_counts[cat]} 首")
print(f"  Years: {years[0]}-{years[-1]}")
