"""Towns, villages, named peaks and lakes for the 3D hero, from OpenStreetMap (Overpass API).
Usage: python3 tools/places.py src/data/zagros-places.json [Overpass URL]   (downloads about 3-6 MB once)
Area and projection match tools/heightmap.py and src/scripts/zagros-terrain.js: lon 41.95-46.4 E, lat 35.0-37.45 N,
in Web Mercator, so a place lands on the same spot of the terrain as in the elevation data. Positions are in the hero's
world units (1 unit = 1/50 degree of longitude, about 1.8 km): x from -111.25 (west) to 111.25 (east), z from about
-75.9 (north) to 75.9 (south).
The output is derived from OpenStreetMap: (c) OpenStreetMap contributors, available under the Open Database License
(https://www.openstreetmap.org/copyright). The site credits it in the footer."""
import json
import math
import sys
import urllib.parse
import urllib.request

LON0, LON1, LAT0, LAT1 = 41.95, 46.4, 35.0, 37.45
SX = (LON1 - LON0) * 50
SZ = SX * (math.log(math.tan(math.pi / 4 + math.radians(LAT1) / 2)) - math.log(math.tan(math.pi / 4 + math.radians(LAT0) / 2))) / math.radians(LON1 - LON0)
KIND = {"hamlet": 0, "village": 1, "town": 2, "city": 3}
QUERY = f"""[out:json][timeout:120];
(
  node["place"~"^(city|town|village|hamlet)$"]({LAT0},{LON0},{LAT1},{LON1});
  node["natural"="peak"]["name"]({LAT0},{LON0},{LAT1},{LON1});
  way["natural"="water"]["name"]({LAT0},{LON0},{LAT1},{LON1});
  relation["natural"="water"]["name"]({LAT0},{LON0},{LAT1},{LON1});
);
out tags center;"""


def merc(lat):
    return math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))


def world(lat, lon):  # the terrain's x, z for a latitude and longitude
    x = (lon - LON0) / (LON1 - LON0) * SX - SX / 2
    z = (merc(LAT1) - merc(lat)) / (merc(LAT1) - merc(LAT0)) * SZ - SZ / 2
    return round(x, 3), round(z, 3)


req = urllib.request.Request(sys.argv[2] if len(sys.argv) > 2 else "https://overpass-api.de/api/interpreter", data=urllib.parse.urlencode({"data": QUERY}).encode(),
                             headers={"User-Agent": "KurdishHeritageSiteResearch/1.0 (student project)"})
raw = urllib.request.urlopen(req, timeout=180).read()
elements = json.loads(raw)["elements"]

settlements, towns, peaks, lakes = [], [], [], []
for e in elements:
    t = e.get("tags", {})
    lat, lon = (e["lat"], e["lon"]) if "lat" in e else (e["center"]["lat"], e["center"]["lon"])
    if not (LAT0 <= lat <= LAT1 and LON0 <= lon <= LON1):
        continue
    x, z = world(lat, lon)
    names = {k: t[k] for k in ("name", "name:en", "name:ku", "name:ckb") if k in t}
    if t.get("place") in KIND:
        settlements.append([x, z, KIND[t["place"]]])
        if t["place"] in ("town", "city"):
            towns.append({**names, "x": x, "z": z, "kind": t["place"]})
    elif t.get("natural") == "peak":
        ele = t.get("ele", "").replace("m", "").strip()
        peaks.append({**names, "x": x, "z": z, "ele": float(ele) if ele.replace(".", "", 1).isdigit() else None})
    elif t.get("natural") == "water":
        lakes.append({**names, "x": x, "z": z})

out = {
    "attribution": "Derived from OpenStreetMap: (c) OpenStreetMap contributors, Open Database License, https://www.openstreetmap.org/copyright",
    "settlements": sorted(settlements), "towns": towns,
    "peaks": sorted(peaks, key=lambda p: -(p["ele"] or 0)), "lakes": lakes,
}
with open(sys.argv[1], "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
counts = {k: sum(1 for s in settlements if s[2] == v) for k, v in KIND.items()}
print(f"downloaded {len(raw) // 1024} KB | settlements {counts} | towns {len(towns)} | peaks {len(peaks)} | lakes {len(lakes)}")
assert len(settlements) > 100 and any(p.get("ele") and p["ele"] > 3400 for p in peaks), "expected villages and the highest peaks"
