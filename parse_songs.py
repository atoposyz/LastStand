import re

with open("歌单.txt", "r", encoding="utf-8") as f:
    lines = f.readlines()

# State machine
# States: 'seeking_year', 'in_original', 'in_cover'
# Within 'in_original', track current category: myth/legend/hall/none

result = {
    "神话曲": [],
    "传说曲": [],
    "殿堂曲": [],
    "非殿堂曲": [],
}

current_section = None  # 'original' or 'cover'
current_category = None  # 'myth', 'legend', 'hall', 'none', None
current_year = ""

# Categories we care about
category_keywords = {
    "神话曲": "神话曲",
    "传说曲": "传说曲",
    "殿堂曲": "殿堂曲",
}

i = 0
while i < len(lines):
    line = lines[i].strip()

    # Detect year
    year_match = re.match(r'折叠 洛天依(\d{4})年歌曲', line)
    if year_match:
        current_year = year_match.group(1)
        current_section = None
        current_category = None
        i += 1
        continue

    # Detect section: 原创曲 vs 非原创曲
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

    # Detect category within section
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

    # Sub-categories under 殿堂曲 (25万以上/25万以下) - still hall
    if re.match(r'25万以上', line) or re.match(r'25万以下', line):
        i += 1
        continue

    # Detect end of category (only '部分' or next section ends it)
    if line == '部分':
        current_category = None
        i += 1
        continue

    # Skip empty lines, headers, footers
    if not line or line.startswith('折叠') or line.startswith('展开') or \
       line.startswith('查 · 论') or line.startswith('阅读更多') or \
       line.startswith('本文引自') or line.startswith('Template') or \
       line.startswith('相关人物') or line == '洛天依':
        i += 1
        continue

    # If we're in original section with a valid category, parse song names
    if current_section == 'original' and current_category in ('myth', 'legend', 'hall', 'sub-hall'):
        # Split by • or · to get individual songs
        # Songs may contain spaces but not • or ·
        songs_raw = re.split(r'[•·]', line)
        for song in songs_raw:
            song = song.strip()
            if not song:
                continue
            # Remove trailing markers like * (for covers) but keep original versions
            # Actually in 原创曲 section, there shouldn't be * markers
            # But some might be marked as remakes
            song = song.strip()
            if not song:
                continue
            # Filter out non-song content
            if len(song) > 1 and song not in ('洛天依', '部分', 'Template'):
                # Skip if it looks like a header
                if re.match(r'^(折叠|展开|查|阅读|本文|相关)', song):
                    continue
                cat_name = {"myth": "神话曲", "legend": "传说曲", "hall": "殿堂曲", "sub-hall": "非殿堂曲"}[current_category]
                if song not in result[cat_name]:
                    result[cat_name].append(song)

    i += 1

# Write output
with open("歌单_精选.txt", "w", encoding="utf-8") as f:
    f.write("# 洛天依 原创曲 精选歌单\n")
    f.write("# 来源：萌娘百科 Template:洛天依\n")
    f.write("# 筛选条件：原创曲 + 神话曲/传说曲/殿堂曲\n\n")

    for cat, songs in result.items():
        f.write(f"## {cat}（共 {len(songs)} 首）\n\n")
        for song in songs:
            f.write(f"- {song}\n")
        f.write("\n")

print(f"神话曲: {len(result['神话曲'])} 首")
print(f"传说曲: {len(result['传说曲'])} 首")
print(f"殿堂曲: {len(result['殿堂曲'])} 首")
print(f"总计: {sum(len(v) for v in result.values())} 首")
print("输出文件: 歌单_精选.txt")
