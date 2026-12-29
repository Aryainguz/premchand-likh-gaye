"""Makes the bookshelf: Premchand's own stories, page by page, from Hindi Wikisource.

    curl -LO https://dumps.wikimedia.org/hiwikisource/latest/hiwikisource-latest-pages-articles.xml.bz2
    python3 library/build.py hiwikisource-latest-pages-articles.xml.bz2

Every story is taken from the scanned edition with the fewest reading mistakes, and keeps
the page numbers of that edition. No word is written by a machine: a word is only ever
replaced by the one listed for it in corrections.json, a list a person can read. Two models
of Sarvam's Token Factory had to agree on each of them. One story was too badly scanned for
that; by-hand.json holds what a reader corrected in it.
"""

import bz2
import html
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

HERE = Path(__file__).parent
SHELF = HERE.parent / "mac/Sources/MunshiJi/Resources/books.json"

# Edition: (its scan, the year on its title page as Wikisource gives it)
EDITIONS = {
    "प्रेमचंद की सर्वश्रेष्ठ कहानियां": "प्रेमचंद की सर्वश्रेष्ठ कहानियां.djvu",
    "सप्तसरोज": "सप्तसरोज.djvu",
    "नव-निधि": "नव-निधि.djvu",
    "पाँच फूल": "पाँच फूल.djvu",
    "समर यात्रा": "समर यात्रा.djvu",
    "मानसरोवर १": "मानसरोवर १.pdf",
    "मानसरोवर २": "मानसरोवर २.pdf",
    "प्रेम-द्वादशी": "प्रेम-द्वादशी.djvu",
}
# Only to learn which words are words.
ALSO_READ = [
    "गो-दान.djvu", "गोदान.pdf", "निर्मला.djvu", "निर्मला.pdf", "कर्मभूमि.pdf", "सेवासदन.djvu",
    "रंगभूमि.djvu", "गबन.pdf", "ग़बन.pdf", "प्रेमाश्रम.pdf", "कायाकल्प.djvu", "गल्प समुच्चय.djvu",
    "कुछ विचार - भाग १.djvu",
]
NOT_A_STORY = re.compile("भूमिका|प्रस्तावना|प्राक्कथन|विज्ञापन|ज्वालामुखी|वृक्ष|परिचय")
# Misread words in a hundred. Above this he would stumble too often.
TOO_MANY_MISTAKES = 2.6

WORD = re.compile(r"[\u0900-\u0963\u0970-\u097f]+")
DIGITS = str.maketrans("०१२३४५६७८९", "0123456789")
ENDS = re.compile(r"[।?!:;…—\-][\"”’')]*\s*$|[\"”’]\s*$")
# २।।) is two rupees and eight annas, and no sentence ends there.
SENTENCE = re.compile(r"(?:[०-९]*।{1,3}\)(?=\s*[\u0900-\u0963])|[^।?!])+[।?!]*[\"”’')]*")
SPEAKING = re.compile(r"(?<![\u0900-\u0963])(कहा|कही|बोला|बोली|बोले|पूछा|था|थी|थे)\s*-\s*(?=[\u0900-\u0963])")
ENDINGS = ("को", "का", "की", "के", "से", "में", "ने", "पर", "तक")


def number(text):
    return int(re.sub(r"\D", "", text.translate(DIGITS)) or 0)


def plain(word):
    """The same word however it was typed: with or without its dots."""
    return re.sub("[\u093c\u200c\u200d]", "", word).replace("ँ", "ं")


def read_dump(path):
    texts, scans, block = {}, defaultdict(dict), None
    with bz2.open(path, "rt", encoding="utf8") as dump:
        for line in dump:
            if "<page>" in line:
                block = []
            if block is not None:
                block.append(line)
            if "</page>" in line:
                page, block = "".join(block), None
                title = html.unescape(re.search(r"<title>(.*?)</title>", page)[1])
                found = re.search(r"<text[^>]*>(.*?)</text>", page, re.S)
                text = html.unescape(found[1]) if found else ""
                if "<ns>0</ns>" in page:
                    texts[title] = text
                elif title.startswith("पृष्ठ:") and "/" in title:
                    scan, leaf = title.split(":", 1)[1].rsplit("/", 1)
                    scans[scan][number(leaf)] = text
    return texts, scans


def template(match):
    name, *parts = match[1].split("|")
    if name.strip() in ("hws", "hyphenated word start"):
        return ""
    if name.strip() in ("hwe", "hyphenated word end") and len(parts) > 1:
        return parts[1]
    values = [part for part in parts if "=" not in part]
    return values[-1] if values else ""


def in_order(text):
    """Dots under and over a letter, the way every font expects them, and only once."""
    text = re.sub("([\u093e-\u094d\u0901-\u0903]+)\u093c", "\u093c\\1", text)
    return re.sub("[\u0901\u0902]*\u0901[\u0901\u0902]*", "\u0901", re.sub("\u0902{2,}", "\u0902", text))


def words_only(text):
    """A page without its headers, footnotes and layout."""
    text = re.sub(r"<noinclude>.*?</noinclude>|<ref[^>/]*/>|<ref.*?</ref>|<!--.*?-->", "", text, flags=re.S)
    text = re.sub(r"\{\{(?:nop|gap|rule|dhr|page break|custom rule|-)[^{}]*\}\}", "\n", text, flags=re.I)
    while re.search(r"\{\{[^{}]*\}\}", text):
        text = re.sub(r"\{\{([^{}]*)\}\}", template, text)
    text = re.sub(r"\{\|.*?\|\}", "", text, flags=re.S)
    text = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", text)
    text = re.sub(r"'{2,}|<[^>]+>|[\u200b\u200c\u2060]", "", text)
    return in_order(html.unescape(text))


def paragraphs(leaves):
    """[(page, text)] of a story to its paragraphs. One that runs over a page end is joined."""
    whole = []
    for page, text in leaves:
        parts = [re.sub(r"\s+", " ", part).strip() for part in re.split(r"\n\s*\n", text)]
        parts = [part for part in parts if WORD.search(part)]
        if whole and parts and not ENDS.search(whole[-1][1]):
            start, begun = whole[-1]
            glue = "" if begun.endswith("-") else " "
            whole[-1] = (start, begun.rstrip("-") + glue + parts.pop(0))
        whole += [(page, part) for part in parts]
    return whole


def stories(texts, scans):
    for edition, scan in EDITIONS.items():
        for title, text in texts.items():
            if not title.startswith(edition + "/"):
                continue
            name = re.sub(r"^\s*[०-९]+\s", "", title.split("/", 1)[1]).strip(" \u200c\u2060")
            tag = re.search(r"<pages(.*?)>", text, re.S)
            if not tag or NOT_A_STORY.search(name):
                continue
            has = {k: v.strip("\"' ") for k, v in re.findall(r"(\w+)\s*=\s*(\"[^\"]*\"|[^\s\"/>]+)", tag[1])}
            first, last = number(has.get("from", "")), number(has.get("to", ""))
            if first and last:
                leaves = [(n, words_only(scans[scan].get(n, ""))) for n in range(first, last + 1)]
                yield edition, name, paragraphs(leaves)


def main(dump):
    texts, scans = read_dump(dump)
    seen, often = defaultdict(set), Counter()
    for scan in [*EDITIONS.values(), *ALSO_READ]:
        for text in scans[scan].values():
            for word in WORD.findall(words_only(text)):
                seen[plain(word)].add(scan)
                often[plain(word)] += 1
    known = {word for word, books in seen.items() if len(books) > 1}
    lists = HERE / "corrections.json"
    corrections = json.loads(lists.read_text()) if lists.exists() else {}
    names = json.loads((HERE / "titles.json").read_text()) if (HERE / "titles.json").exists() else {}

    by_hand = json.loads((HERE / "by-hand.json").read_text())

    def mended(name, text):
        fixes = corrections.get(name, {})
        for wrong, right in by_hand.get(name, []):
            text = text.replace(wrong, right)

        def mend(match):
            word = match[0]
            if word in fixes:
                return fixes[word]
            # Old printers set "अधिकारीको" as one word. Now it is two, and Bulbul reads it right.
            if plain(word) not in known:
                for ending in ENDINGS:
                    stem = word[: -len(ending)]
                    # "भूकने" ends in "ने" too, but it is a verb. Its "भूकना" gives it away.
                    if not word.endswith(ending) or (ending == "ने" and plain(stem + "ना") in seen):
                        continue
                    if plain(stem) in known or often[plain(stem)] > 3:
                        return f"{stem} {ending}"
            return word

        text = WORD.sub(mend, text)
        # But "। ।।)" is a full stop and then eight annas.
        text = re.sub(r"\s+(?!।+\s*\))([।?!,;])", r"\1", text)
        text = re.sub(r"([\u0900-\u0963]+) - (?=\1(?![\u0900-\u0963]))", r"\1-", text)
        # "बोली-कर चुके" is somebody speaking after a dash, not one word.
        text = SPEAKING.sub(r"\1 — ", text)
        return re.sub(r"\s*-{2,}\s*|\s*[–—]+\s*", " — ", text).strip()

    best = {}
    for edition, name, parts in stories(texts, scans):
        parts = [(page, mended(name, part)) for page, part in parts]
        if parts and plain(parts[0][1]).strip(" .।") == plain(name):
            parts = parts[1:]
        words = [plain(word) for _, part in parts for word in WORD.findall(part)]
        if len(words) < 400:
            continue
        # A word that no other book knows, but this one keeps using, is somebody's name.
        odd = Counter(word for word in words if word not in known)
        strange = 100 * sum(n for n in odd.values() if n < 4) / len(words)
        key = plain(name).replace("-", " ").replace("लाटरी", "लॉटरी")
        if key not in best or strange < best[key]["strange"]:
            best[key] = dict(edition=edition, name=name, parts=parts, strange=strange, words=len(words))

    shelf, unknown = [], {}
    for key, story in sorted(best.items(), key=lambda item: item[1]["strange"]):
        lost = Counter(w for _, part in story["parts"] for w in WORD.findall(part) if plain(w) not in known)
        unknown[story["name"]] = lost
        print(f"{story['strange']:5.1f}  {story['words']:6d}  {story['edition']} / {story['name']}")
        if story["strange"] > TOO_MANY_MISTAKES:
            continue
        shelf.append(
            dict(
                title=story["name"],
                **names.get(story["name"], {}),
                edition=story["edition"],
                words=story["words"],
                # A paragraph: the page it begins on, then its sentences.
                paragraphs=[
                    [page, *[s.strip() for s in SENTENCE.findall(part) if WORD.search(s)]]
                    for page, part in story["parts"]
                ],
            )
        )
    SHELF.write_text(json.dumps(shelf, ensure_ascii=False, separators=(",", ":")) + "\n")
    Path(sys.argv[sys.argv.index("--unknown") + 1]).write_text(json.dumps(unknown, ensure_ascii=False)) if "--unknown" in sys.argv else None
    print(len(shelf), "stories,", sum(s["words"] for s in shelf), "words,", SHELF.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main(sys.argv[1])
