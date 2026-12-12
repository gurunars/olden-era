"""Rebuilds src/game/roster.json, in Russian, from the Might and Magic Fandom wiki.

Run from the repository root: python3 scripts/fetch_game_data.py
Russian text comes from the wiki's Russian pages; scripts/roster_ru.json fills what they lack.
Portraits are linked from the wiki's image host, which refuses downloads by scripts.
A picture in public/portraits/, named by hero id (aeos.png) or as the wiki names it
(AeosTheExalted.png), is used instead of the link once this is run again.
Text on the wiki is CC BY-SA; portraits are the game publisher's art.
Starting armies and stats, with creature pictures linked at small size, come from heroes-olden-era.com's
Russian hero list, which holds every hero's in one page; starting spells come from each hero's page
there, fetched one a second, as do the subclasses each class leads to.
Campaign-only heroes, which the wiki lists in one category, are left out. Heroes that site lacks keep the wiki's spells and their class's stats.
"""

import difflib
from html import unescape
import json
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ENGLISH = "https://mightandmagic.fandom.com/api.php"
RUSSIAN = "https://mightandmagic.fandom.com/ru/api.php"
PORTRAIT_TYPES = (".webp", ".png", ".jpg")
PORTRAIT_WIDTH = 256
ICON_WIDTH = 96
HERO_LIST = "https://heroes-olden-era.com/ru/heroes"
HERO_SITE = "https://heroes-olden-era.com"
CREATURE_WIDTH = 96
# Heroes heroes-olden-era.com names differently from the wiki's Russian pages.
ARMY_NAMES = {"Букет глаз": "Сонм Очей"}
# Starting skills that raise morale or luck: +1 per skill level, from 0 otherwise.
# Heroes met only in the campaign: no multiplayer template, Jebus Outcast included, offers them.
CAMPAIGN_ONLY = "Olden Era campaign characters"
MORALE_SKILL = "Лидерство"
LUCK_SKILL = "Удача"
# Specialty texts whose Russian page left the game's {0} placeholders unfilled, with the numbers from the English page.
SPECIALTY_TEXTS = {
    "goldentongue": "Увеличивает боевой дух существ героя на 1 и даёт за каждую единицу боевого духа +2% к вероятности"
    " выполнения дополнительного хода. Этот бонус увеличивается на 1% за уровни героя: каждые 4.",
    "gorel-spearhead": "Существа в его армии наносят +10% урона обычными атаками и ещё +1% за уровни героя: каждые 2."
    " Кроме того, они наносят +1% урона в дальнем бою и на расстоянии за уровни героя: каждые 2.",
    "curson": "Его удар героя наносит +10 базового урона и ещё +5 за уровни героя: каждые 6."
    " Дополнительно уменьшает инициативу цели на 1 до конца следующего раунда.",
    "oriax": "Владеет заклинанием «Искусный скачок». Эту версию заклинания можно применять на существ противника."
    " Стоимость использования этого заклинания снижена на 1 ману за уровни героя: каждые 2.",
    "pauper": "Даёт +1 к скорости всех существ в её армии и ещё +1 за уровни героя: каждые 8.",
    "xirr": "Неуязвим для отрицательных эффектов в бою и на карте приключений. Существа в его армии получают –10%"
    " магического урона и ещё –2% за уровни героя: каждые 3.",
}
# Specialties that add a flat amount to the morale or luck of the hero's army, by hero id, as their texts say.
SPECIALTY_SPIRIT = {
    "aeos": {"morale": 1},
    "goldentongue": {"morale": 1},
    "octavia": {"luck": 1},
    "rhea": {"luck": 1},
}

# Castles in the game's own order; each has one might class and one magic class.
CASTLES = [
    ("temple", "Храм", {"might": ("Knight", "Рыцарь"), "magic": ("Cleric", "Клерик")}),
    ("necropolis", "Некрополь", {"might": ("Death Knight", "Рыцарь смерти"), "magic": ("Necromancer", "Некромант")}),
    ("grove", "Роща", {"might": ("Warden", "Страж"), "magic": ("Druid", "Друид")}),
    ("dungeon", "Подземелье", {"might": ("Overlord", "Повелитель"), "magic": ("Warlock", "Чернокнижник")}),
    ("hive", "Рой", {"might": ("Enforcer", "Надзиратель"), "magic": ("Herald", "Глашатай")}),
    ("schism", "Раскол", {"might": ("Oathkeeper", "Хранитель клятвы"), "magic": ("Riftspeaker", "Вестник Разлома")}),
]

STATS = {"Attack": "attack", "Defence": "defence", "Spell Power": "spellPower", "Knowledge": "knowledge"}
SKILL_LEVELS = {"2": " (продвинутый уровень)", "3": " (экспертный уровень)"}
SKILL_LEVEL_ICONS = {"1": "Basic", "2": "Advanced", "3": "Expert"}

# The Russian name of each skill and the name its icon files carry on the wiki.
SKILL_ICONS = {
    "Арканная магия": "ArcaneMagic",
    "Боевая магия": "BattleMagic",
    "Боевой порядок": "Battlecraft",
    "Вербовка": "Recruitment",
    "Вознесение": "Righteousness",
    "Волшебство": "Sorcery",
    "Дипломатия": "Diplomacy",
    "Интеллект": "Intelligence",
    "Лидерство": "Leadership",
    "Логистика": "Logistics",
    "Магия дня": "DaylightMagic",
    "Магия ночи": "NightshadeMagic",
    "Нападение": "Offence",
    "Некромантия": "Necromancy",
    "Оборона": "Defence",
    "Первородная магия": "PrimalMagic",
    "Призыв аватара": "SummonAvatar",
    "Призыв роя": "SummonSwarm",
    "Причастие к Бездне": "AbyssalCommunion",
    "Проницательность": "Insight",
    "Разведка": "Scouting",
    "Сила Триумвирата": "TriumviratesStrength",
    "Сопротивление": "Resistance",
    "Тактика": "Tactics",
    "Удача": "Luck",
    "Чародейство": "Thaumaturgy",
    "Шёпот стихий": "Murmuring",
    "Экономика": "Economy",
}


def call(api, **params):
    query = urllib.parse.urlencode({**params, "format": "json"})
    request = urllib.request.Request(f"{api}?{query}", headers={"User-Agent": "roster-import/1.0"})
    with urllib.request.urlopen(request, timeout=60) as response:
        return json.load(response)


def fetched_text(url, waits=(5, 20)):
    """The page at url; a dropped connection is tried again after each wait in turn."""
    request = urllib.request.Request(url, headers={"User-Agent": "roster-import/1.0"})
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            return response.read().decode("utf-8")
    except urllib.error.URLError:
        if not waits:
            raise
        time.sleep(waits[0])
        return fetched_text(url, waits[1:])


def page_payload(html):
    """The data a Next.js page streams to the browser, as one string."""
    pieces = re.findall(r'self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)', html)
    return "".join(json.loads(f'"{piece}"') for piece in pieces)


def json_array_at(text, start):
    """The JSON array that opens at text[start]."""
    depth = 0
    for end in range(start, len(text)):
        depth += {"[": 1, "]": -1}.get(text[end], 0)
        if depth == 0:
            return json.loads(text[start : end + 1])
    raise ValueError("unclosed array")


def creature_picture(path):
    query = urllib.parse.urlencode({"url": path, "w": CREATURE_WIDTH, "q": 75})
    return f"{HERO_SITE}/_next/image?{query}" if path else None


def name_key(name):
    """A hero's name with case, ё and punctuation set aside, as the two sites spell them differently."""
    return re.sub(r"[^а-яa-z0-9]", "", name.lower().replace("ё", "е"))


def site_stats(listed):
    stats = {stat["key"]: stat["value"] for stat in listed}
    return {"attack": stats["attack"], "defence": stats["defense"], "spellPower": stats["spellPower"], "knowledge": stats["knowledge"]}


def site_heroes():
    """Each hero's starting army and stats, keyed by the hero's Russian name as name_key spells it."""
    payload = page_payload(fetched_text(HERO_LIST))
    found = {}
    for hero in re.finditer(r'\{"id":"[^"]*","slug":"([^"]+)","name":"([^"]+)","href":"[^"]+"', payload):
        army = json_array_at(payload, payload.index("[", payload.index('"startingArmy":', hero.start())))
        stats = json_array_at(payload, payload.index("[", payload.index('"stats":', hero.start())))
        found.setdefault(name_key(hero.group(2)), {
            "slug": hero.group(1),
            "army": [
                {"name": troop["name"], "count": troop["count"].replace(" - ", "–"), "icon": creature_picture(troop.get("imageSrc"))}
                for troop in army
            ],
            "stats": site_stats(stats),
        })
    return found


def site_image(path, width=ICON_WIDTH):
    """A picture from heroes-olden-era.com, resized by the site to width."""
    return f"{HERO_SITE}/_next/image?{urllib.parse.urlencode({'url': path, 'w': width, 'q': 75})}"


def page_html(path):
    """A page of heroes-olden-era.com as the browser renders it, without its scripts."""
    return re.sub(r"<script.*?</script>", "", fetched_text(f"{HERO_SITE}{path}"), flags=re.DOTALL)


def starting_spells(html):
    """The spells a hero starts with, as their page lists them, each with its icon."""
    start = html.find("Стартовые заклинания")
    if start < 0:
        return []
    section = html[start : html.find("</section>", start)]
    icons = re.findall(r'src="(/_next/image\?url=[^"]*%2Fspell%2F[^"]*)"', section)
    names = re.findall(r'text-accent underline[^>]*>([^<]+)<', section)
    if len(icons) != len(names):
        raise ValueError(f"{len(names)} spell names but {len(icons)} icons")
    return [{"name": unescape(name), "icon": HERO_SITE + unescape(icon)} for name, icon in zip(names, icons)]


def class_subclasses(html):
    """The subclasses a hero's class leads to, as their page names them: slug, name and effect."""
    found = re.findall(
        r'class="hero-class-subclass-trigger" href="/ru/subclass/([^"]+)">([^<]+)</a><span>:\s*(?:<!-- -->)?(.*?)</span></small>', html
    )
    return [{"slug": slug, "name": unescape(name), "description": unescape(re.sub(r"<[^>]+>", "", text)).strip()} for slug, name, text in found]


def hero_page(slug):
    html = page_html(f"/ru/hero/{slug}")
    return {"spells": starting_spells(html), "subclasses": class_subclasses(html)}


def subclass_page(slug):
    """A subclass's icon and the expert skills it requires, each with its icon."""
    html = page_html(f"/ru/subclass/{slug}")
    icon = re.search(r'og:image" content="https://heroes-olden-era\.com(/assets/[^"]+)"', html)
    start = html.find("Требуемые навыки")
    section = html[start : html.find("</section>", start)] if start >= 0 else ""
    skills = re.findall(r'src="/_next/image\?url=([^"&]+)&amp;[^"]*"/></span><span class="min-w-0"><span class="[^"]*">([^<]+)</span>', section)
    return {
        "icon": site_image(icon.group(1)) if icon else None,
        "requires": [{"name": unescape(name), "icon": site_image(urllib.parse.unquote(path))} for path, name in skills],
    }


def politely(fetch, keys, pause=1.0):
    """fetch(key) for each key, a pause apart, so the site is asked one page at a time."""
    found = {}
    for key in keys:
        found[key] = fetch(key)
        time.sleep(pause)
    return found


def starting_spirit(hero, skill, kind):
    from_skills = sum(int(known["level"]) for known in hero["startingSkills"] if known["name"] == skill)
    return from_skills + SPECIALTY_SPIRIT.get(hero["id"], {}).get(kind, 0)


def chunks(items, size):
    return [items[i : i + size] for i in range(0, len(items), size)]


def pages(api, titles, **params):
    return [
        page
        for batch in chunks(titles, 40)
        for page in call(api, action="query", titles="|".join(batch), **params)["query"]["pages"].values()
    ]


def category_pages(category, namespace=0):
    members = call(ENGLISH, action="query", list="categorymembers", cmtitle=f"Category:{category}", cmlimit=500, cmnamespace=namespace)
    return [member["title"] for member in members["query"]["categorymembers"]]


def wikitexts(api, titles):
    found = pages(api, titles, prop="revisions", rvprop="content", rvslots="main")
    return {page["title"]: page["revisions"][0]["slots"]["main"]["*"] for page in found if "revisions" in page}


def russian_titles(titles):
    found = pages(ENGLISH, titles, prop="langlinks", lllang="ru", lllimit=500)
    return {page["title"]: page["langlinks"][0]["*"] for page in found if page.get("langlinks")}


def linked_images(files, width):
    found = pages(ENGLISH, [f"File:{name}" for name in files], prop="imageinfo", iiprop="url", iiurlwidth=width)
    return {page["title"].removeprefix("File:"): page["imageinfo"][0]["thumburl"] for page in found if "imageinfo" in page}


def letters(text):
    return re.sub(r"[^a-z0-9]", "", text.lower())


def spell_icons():
    """Links to the wiki's spell icons, keyed by the letters of the spell's English name."""
    files = [title.removeprefix("File:") for title in category_pages("Olden Era spell icons", namespace=6)]
    links = linked_images(files, ICON_WIDTH)
    return {letters(name.removeprefix("Spell ").removesuffix(".png").removesuffix(" OE")): link for name, link in links.items()}


def spell_icon(icons, english_name):
    """The icon of the spell; the wiki spells a few names differently on hero pages than on icon files."""
    closest = difflib.get_close_matches(letters(english_name), list(icons), n=1, cutoff=0.8)
    return icons[closest[0]] if closest else None


def local_portrait(folder, hero_id, wiki_file):
    """The site path of the hero's picture in the folder, or None when there is none."""
    by_id = [hero_id + extension for extension in PORTRAIT_TYPES]
    by_wiki_name = [wiki_file, wiki_file.replace(" ", "_")] if wiki_file else []
    present = [name for name in by_id + by_wiki_name if (folder / name).is_file()]
    return f"portraits/{urllib.parse.quote(present[0])}" if present else None


def plain(text):
    text = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", text)
    text = re.sub(r"\{\{[^{}]*\}\}", "", text)
    text = re.sub(r"<[^>]+>", "", text)
    text = text.replace("'''", "").replace("''", "")
    text = re.sub(r"[ \t]+", " ", text)
    return re.sub(r"\n{3,}", "\n\n", text).strip()


def infobox_field(wikitext, field):
    match = re.search(rf"^\|\s*{field}\s*=\s*(.+)$", wikitext, re.MULTILINE)
    return plain(match.group(1)) if match else None


def template_bodies(wikitext, name):
    bodies = []
    for start in [m.end() for m in re.finditer(r"\{\{" + name + r"\s*\|", wikitext)]:
        depth, position = 2, start
        while depth > 0 and position < len(wikitext):
            pair = wikitext[position : position + 2]
            if pair == "{{" or pair == "[[":
                depth, position = depth + 2, position + 2
            elif pair == "}}" or pair == "]]":
                depth, position = depth - 2, position + 2
            else:
                position += 1
        bodies.append(wikitext[start : position - 2])
    return bodies


def named_argument(body, name):
    match = re.search(rf"(?:^|\|)\s*{name}\s*=(.*?)(?=\|\s*\w+\s*=|\Z)", body, re.DOTALL)
    return plain(match.group(1)) if match else None


def slug(title):
    name = re.sub(r"\s*\(.*\)$", "", title)
    ascii_name = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", ascii_name.lower()).strip("-")


def english_specialty(wikitext):
    traits = template_bodies(wikitext, "traitOE")
    if not traits:
        return None
    return {"name": named_argument(traits[0], "name"), "description": named_argument(traits[0], "desc")}


def english_specialty_file(wikitext):
    traits = template_bodies(wikitext, "traitOE")
    return named_argument(traits[0], "file") if traits else None


def english_spells(wikitext):
    named = re.findall(r"[Ss]tarts with the [\"“]?(\[\[[^\]]+\]\]|[^\"”]+)[\"”]? spell", wikitext)
    return [plain(name).strip('"“” ').removeprefix("Masterful ") for name in named]


def english_hero(title, wikitext, castle_id, class_id, class_ids):
    """The hero as the English page has it. Where the page's infobox names another class than the category it sits in, the infobox is right: the hero's stats are that class's."""
    stated = slug(infobox_field(wikitext, "class") or "")
    return {
        "id": slug(title),
        "name": infobox_field(wikitext, "name") or re.sub(r"\s*\(.*\)$", "", title),
        "castle": castle_id,
        "class": stated if stated in class_ids else class_id,
        "startingSkills": [],
        "specialty": english_specialty(wikitext),
        "specialtyFile": english_specialty_file(wikitext),
        "portraitFile": infobox_field(wikitext, "image"),
        "englishSpells": english_spells(wikitext),
    }


def uncommented(wikitext):
    return re.sub(r"<!--.*?-->", "", wikitext, flags=re.DOTALL)


def russian_skills(wikitext):
    skills = re.findall(r"\{\{Навык Olden Era\|([^|}]+)\|?(\d)?", wikitext)
    return [{"name": name.strip(), "level": level or "1"} for name, level in skills]


def skill_icon_file(skill):
    name = SKILL_ICONS.get(skill["name"])
    return name and f"OE {name}{SKILL_LEVEL_ICONS[skill['level']]}.png"


def shown_skill(skill, icons):
    return {"name": skill["name"] + SKILL_LEVELS.get(skill["level"], ""), "icon": icons.get(skill_icon_file(skill))}


def russian_specialty(wikitext):
    name = infobox_field(wikitext, "Специализация")
    described = name and re.search(r"'''" + re.escape(name) + r"'''\s*:\s*(.+)", wikitext)
    return {"name": name, "description": plain(described.group(1))} if described else None


def from_russian_page(wikitext):
    if wikitext is None:
        return {}
    text = uncommented(wikitext)
    fields = {
        "name": infobox_field(text, "Имя"),
        "startingSkills": russian_skills(text),
        "specialty": russian_specialty(text),
    }
    return {field: value for field, value in fields.items() if value}


def spells(hero, icons):
    """The spells the specialty grants, each with its icon where the English page names the same spell."""
    described = (hero["specialty"] or {}).get("description") or ""
    names = re.findall(r"заклинани\w+ «([^»]+)»", described)
    english = hero["englishSpells"] + [None] * len(names)
    return [{"name": name, "icon": english[index] and spell_icon(icons, english[index])} for index, name in enumerate(names)]


def class_stats(wikitext):
    found = re.findall(r"OE (Attack|Defence|Spell Power|Knowledge) stat\.png\|link=[^\]]*\]\]\s*(\d+)", wikitext)
    return {STATS[name]: int(value) for name, value in found}


def hero_classes():
    described = [
        {"id": slug(english), "name": russian, "castle": castle_id, "kind": kind, "english": english}
        for castle_id, _, both in CASTLES
        for kind, (english, russian) in both.items()
    ]
    titles = category_pages("Olden Era Might classes") + category_pages("Olden Era Magic classes")
    texts = {slug(title): text for title, text in wikitexts(ENGLISH, titles).items()}
    return [{**described_class, "stats": class_stats(texts[described_class["id"]])} for described_class in described]


def main(root):
    classes = hero_classes()
    campaign_only = set(category_pages(CAMPAIGN_ONLY))
    heroes, titles = [], {}
    for hero_class in classes:
        category = category_pages(f"Olden Era {hero_class.pop('english')}s")
        texts = wikitexts(ENGLISH, category)
        playable = [title for title in category if "==Gameplay==" in texts[title] and title not in campaign_only]
        class_ids = {known["id"] for known in classes}
        heroes += [english_hero(title, texts[title], hero_class["castle"], hero_class["id"], class_ids) for title in playable]
        titles.update({slug(title): title for title in playable})

    russian = russian_titles(list(titles.values()))
    russian_texts = wikitexts(RUSSIAN, list(russian.values()))
    by_hand = json.loads((root / "scripts" / "roster_ru.json").read_text())
    portraits = root / "public" / "portraits"
    linked = linked_images([hero["portraitFile"] for hero in heroes if hero["portraitFile"]], PORTRAIT_WIDTH)
    icons = spell_icons()
    listed = site_heroes()
    site_pages = politely(hero_page, sorted(hero["slug"] for hero in listed.values()))
    class_stats_of = {hero_class["id"]: hero_class.pop("stats") for hero_class in classes}

    def subclasses_of(class_id):
        named = next(
            (site_pages[site["slug"]]["subclasses"] for hero in translated_heroes if hero["class"] == class_id
             for site in [listed.get(name_key(ARMY_NAMES.get(hero["name"], hero["name"])))] if site),
            [],
        )
        return [{**{k: v for k, v in sub.items() if k != "slug"}, **subclass_pages[sub["slug"]]} for sub in named]

    def translated_hero(hero):
        page = from_russian_page(russian_texts.get(russian.get(titles[hero["id"]])))
        return {**hero, **by_hand.get(hero["id"], {}), **page}

    translated_heroes = [translated_hero(hero) for hero in heroes]
    subclass_slugs = sorted({sub["slug"] for page in site_pages.values() for sub in page["subclasses"]})
    subclass_pages = politely(subclass_page, subclass_slugs)
    skill_files = {skill_icon_file(skill) for hero in translated_heroes for skill in hero["startingSkills"]} - {None}
    skill_icons = linked_images(sorted(skill_files), ICON_WIDTH)

    specialty_files = sorted({hero["specialtyFile"] for hero in heroes if hero["specialtyFile"]})
    specialty_icons = linked_images(specialty_files, ICON_WIDTH)

    def shown_specialty(hero):
        icon = specialty_icons.get((hero["specialtyFile"] or "").replace("_", " "))
        if not hero["specialty"]:
            return None
        described = SPECIALTY_TEXTS.get(hero["id"], hero["specialty"]["description"])
        return {**hero["specialty"], "description": described, "icon": icon}

    def shown(translated):
        site = listed.get(name_key(ARMY_NAMES.get(translated["name"], translated["name"])), {})
        hero = translated
        wiki_file = hero["portraitFile"]
        portrait = local_portrait(portraits, hero["id"], wiki_file) or linked.get((wiki_file or "").replace("_", " "))
        return {
            **{field: value for field, value in translated.items() if field not in ("englishSpells", "specialtyFile")},
            "specialty": shown_specialty(translated),
            "startingSkills": [shown_skill(skill, skill_icons) for skill in translated["startingSkills"]],
            "spells": site_pages[site["slug"]]["spells"] if site else spells(translated, icons),
            "morale": starting_spirit(translated, MORALE_SKILL, "morale"),
            "luck": starting_spirit(translated, LUCK_SKILL, "luck"),
            "army": site.get("army", []),
            "stats": site.get("stats", class_stats_of[translated["class"]]),
            "portrait": portrait,
        }

    roster = {
        "source": "https://mightandmagic.fandom.com (text CC BY-SA); starting armies: https://heroes-olden-era.com",
        "castles": [{"id": castle_id, "name": name} for castle_id, name, _ in CASTLES],
        "classes": [{**hero_class, "subclasses": subclasses_of(hero_class["id"])} for hero_class in classes],
        "heroes": [shown(hero) for hero in translated_heroes],
    }
    (root / "src" / "game" / "roster.json").write_text(json.dumps(roster, ensure_ascii=False, indent=2) + "\n")
    print(f"{len(roster['heroes'])} heroes, {sum(1 for hero in roster['heroes'] if hero['portrait'])} portraits")
    print("no starting army (expected none):", [hero["name"] for hero in roster["heroes"] if not hero["army"]])
    print("stats unlike their class:", [hero["name"] for hero in roster["heroes"] if hero["stats"] != class_stats_of[hero["class"]]])


if __name__ == "__main__":
    main(Path(sys.argv[1]) if len(sys.argv) > 1 else Path.cwd())
