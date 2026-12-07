"""Towns, villages, named peaks and lakes for the 3D hero, from OpenStreetMap (Overpass API).
Usage: python3 tools/places.py src/data/zagros-places.json [Overpass URL]   (downloads about 3-6 MB once)
Area, projection and world units: tools/area.py (shared with tools/heightmap.py), so a place lands on the same spot of
the terrain as in the elevation data: x from -111.25 (west) to 111.25 (east), z from about -75.9 (north) to 75.9 (south).
The output is derived from OpenStreetMap: (c) OpenStreetMap contributors, available under the Open Database License
(https://www.openstreetmap.org/copyright). The site credits it in the footer."""
import json
import sys
import urllib.parse
import urllib.request
from area import LAT0, LAT1, LON0, LON1, world

KIND = {"hamlet": 0, "village": 1, "town": 2, "city": 3}
QUERY = f"""[out:json][timeout:120];
(
  node["place"~"^(city|town|village|hamlet)$"]({LAT0},{LON0},{LAT1},{LON1});
  node["natural"="peak"]["name"]({LAT0},{LON0},{LAT1},{LON1});
  way["natural"="water"]["name"]({LAT0},{LON0},{LAT1},{LON1});
  relation["natural"="water"]["name"]({LAT0},{LON0},{LAT1},{LON1});
);
out tags center;"""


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
    x, z = (round(v, 3) for v in world(lat, lon))
    names = {k: t[k] for k in ("name", "name:en", "name:ckb") if k in t}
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
