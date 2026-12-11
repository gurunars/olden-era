"""Rebuilds src/game/roster.json, in Russian, from the Might and Magic Fandom wiki.

Run from the repository root: python3 scripts/fetch_game_data.py
Russian text comes from the wiki's Russian pages; scripts/roster_ru.json fills what they lack.
Portraits are linked from the wiki's image host, which refuses downloads by scripts.
A picture in public/portraits/, named by hero id (aeos.png) or as the wiki names it
(AeosTheExalted.png), is used instead of the link once this is run again.
Text on the wiki is CC BY-SA; portraits are the game publisher's art.
"""

import difflib
import json
import re
import sys
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

ENGLISH = "https://mightandmagic.fandom.com/api.php"
RUSSIAN = "https://mightandmagic.fandom.com/ru/api.php"
PORTRAIT_TYPES = (".webp", ".png", ".jpg")
PORTRAIT_WIDTH = 256
ICON_WIDTH = 96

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


def english_background(wikitext):
    texts = template_bodies(wikitext, "text")
    return plain(texts[0]) if texts else None


def english_spells(wikitext):
    named = re.findall(r"[Ss]tarts with the [\"“]?(\[\[[^\]]+\]\]|[^\"”]+)[\"”]? spell", wikitext)
    return [plain(name).strip('"“” ').removeprefix("Masterful ") for name in named]


def english_hero(title, wikitext, castle_id, class_id):
    return {
        "id": slug(title),
        "name": infobox_field(wikitext, "name") or re.sub(r"\s*\(.*\)$", "", title),
        "castle": castle_id,
        "class": class_id,
        "startingSkills": [],
        "specialty": english_specialty(wikitext),
        "specialtyFile": english_specialty_file(wikitext),
        "background": english_background(wikitext),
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


def russian_background(wikitext):
    section = re.search(r"==\s*Описание\s*==\n(.*?)(?=\n==[^=]|\Z)", wikitext, re.DOTALL)
    if not section:
        return None
    return plain(re.sub(r"^===.*===$", "", section.group(1), flags=re.MULTILINE)) or None


def from_russian_page(wikitext):
    if wikitext is None:
        return {}
    text = uncommented(wikitext)
    fields = {
        "name": infobox_field(text, "Имя"),
        "startingSkills": russian_skills(text),
        "specialty": russian_specialty(text),
        "background": russian_background(text),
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
    heroes, titles = [], {}
    for hero_class in classes:
        category = category_pages(f"Olden Era {hero_class.pop('english')}s")
        texts = wikitexts(ENGLISH, category)
        playable = [title for title in category if "==Gameplay==" in texts[title]]
        heroes += [english_hero(title, texts[title], hero_class["castle"], hero_class["id"]) for title in playable]
        titles.update({slug(title): title for title in playable})

    russian = russian_titles(list(titles.values()))
    russian_texts = wikitexts(RUSSIAN, list(russian.values()))
    by_hand = json.loads((root / "scripts" / "roster_ru.json").read_text())
    portraits = root / "public" / "portraits"
    linked = linked_images([hero["portraitFile"] for hero in heroes if hero["portraitFile"]], PORTRAIT_WIDTH)
    icons = spell_icons()

    def translated_hero(hero):
        page = from_russian_page(russian_texts.get(russian.get(titles[hero["id"]])))
        return {**hero, **by_hand.get(hero["id"], {}), **page}

    translated_heroes = [translated_hero(hero) for hero in heroes]
    skill_files = {skill_icon_file(skill) for hero in translated_heroes for skill in hero["startingSkills"]} - {None}
    skill_icons = linked_images(sorted(skill_files), ICON_WIDTH)

    specialty_files = sorted({hero["specialtyFile"] for hero in heroes if hero["specialtyFile"]})
    specialty_icons = linked_images(specialty_files, ICON_WIDTH)

    def shown_specialty(hero):
        icon = specialty_icons.get((hero["specialtyFile"] or "").replace("_", " "))
        return {**hero["specialty"], "icon": icon} if hero["specialty"] else None

    def shown(translated):
        hero = translated
        wiki_file = hero["portraitFile"]
        portrait = local_portrait(portraits, hero["id"], wiki_file) or linked.get((wiki_file or "").replace("_", " "))
        return {
            **{field: value for field, value in translated.items() if field not in ("englishSpells", "specialtyFile")},
            "specialty": shown_specialty(translated),
            "startingSkills": [shown_skill(skill, skill_icons) for skill in translated["startingSkills"]],
            "spells": spells(translated, icons),
            "portrait": portrait,
        }

    roster = {
        "source": "https://mightandmagic.fandom.com (text CC BY-SA)",
        "castles": [{"id": castle_id, "name": name} for castle_id, name, _ in CASTLES],
        "classes": classes,
        "heroes": [shown(hero) for hero in translated_heroes],
    }
    (root / "src" / "game" / "roster.json").write_text(json.dumps(roster, ensure_ascii=False, indent=2) + "\n")
    print(f"{len(roster['heroes'])} heroes, {sum(1 for hero in roster['heroes'] if hero['portrait'])} portraits")


if __name__ == "__main__":
    main(Path(sys.argv[1]) if len(sys.argv) > 1 else Path.cwd())
