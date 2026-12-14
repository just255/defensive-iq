"""Fetch 900px thumbnails of Wikimedia Commons reference photos (views from behind home plate) into this folder,
and write sources.md with each file's page URL, author and license."""
import json, os, re, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
TITLES = [
    "File:Home Plate View of New Britain Stadium, September 2012.jpg",
    "File:Blue Sox Swamp Bats Behind HP1.JPG",
    "File:JokerMarchant behind home plate.jpg",
    "File:Dodger Stadium.jpg",
    "File:Cooley Law School Stadium (8713299166).jpg",
    "File:Hagerstown Municipal Stadium.jpg",
    "File:St. Louis Cardinals 0, Los Angeles Dodgers 0, Dodger Stadium, Los Angeles, California (14331296150).jpg",
]
UA = {"User-Agent": "ref-lookup/1.0"}

def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read()

q = urllib.parse.urlencode({"action": "query", "titles": "|".join(TITLES), "prop": "imageinfo",
                            "iiprop": "url|extmetadata", "iiurlwidth": 900, "format": "json"})
pages = json.loads(get("https://commons.wikimedia.org/w/api.php?" + q))["query"]["pages"]
lines = ["# Reference photos (Wikimedia Commons, 900px thumbnails)", ""]
for i, p in enumerate(sorted(pages.values(), key=lambda p: p["title"])):
    if "imageinfo" not in p:
        continue
    ii = p["imageinfo"][0]
    meta = ii.get("extmetadata", {})
    name = "ref-%d-%s.jpg" % (i + 1, re.sub(r"[^a-z0-9]+", "-", p["title"][5:].lower())[:40].strip("-"))
    with open(os.path.join(HERE, name), "wb") as f:
        f.write(get(ii["thumburl"]))
    artist = re.sub("<[^>]+>", "", meta.get("Artist", {}).get("value", "?")).strip()
    lic = meta.get("LicenseShortName", {}).get("value", "?")
    lines.append("- %s - %s - %s, %s" % (name, ii["descriptionurl"], artist, lic))
open(os.path.join(HERE, "sources.md"), "w", encoding="utf-8").write("\n".join(lines) + "\n")
print("\n".join(lines))
