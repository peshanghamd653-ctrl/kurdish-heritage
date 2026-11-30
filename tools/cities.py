"""Streets of the cities the 3D hero flies over, and the main roads between them, from OpenStreetMap (Overpass API).
Usage: python3 tools/cities.py public/terrain/cities.bin src/data/zagros-cities.json [Overpass URL]   (downloads about 70 MB once)
       ADD=Akre,Bardarash python3 tools/cities.py ...   adds only those cities' streets to the existing files (a few MB)
Same area and world units as tools/places.py. Writes:
  cities.bin: the streets, for the hero to load only when the 3D view runs. Little-endian Int16, one record per street:
    [point count, kind, x0, z0, x1, z1, ...], positions in steps of 1/250 world unit (about 7 m). Kind 0: a main road,
    1: a street.
  zagros-cities.json: each city's name, centre and radius (world units), and the outlines of its citadel, if any.
The output is derived from OpenStreetMap: (c) OpenStreetMap contributors, Open Database License
(https://www.openstreetmap.org/copyright). The site credits it in the footer."""
import json
import math
import os
import struct
import sys
import urllib.parse
import urllib.request

LON0, LON1, LAT0, LAT1 = 41.95, 46.4, 35.0, 37.45
SX = (LON1 - LON0) * 50
merc = lambda lat: math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))
SZ = SX * (merc(LAT1) - merc(LAT0)) / math.radians(LON1 - LON0)
STEP = 250  # Int16 steps per world unit
URL = sys.argv[3] if len(sys.argv) > 3 else "https://overpass-api.de/api/interpreter"
# OSM English name: how far its streets reach, in km (from the built-up area on the map, generous)
CITIES = {"Cizre": 4, "Al-Malikiya": 2.5, "Erbil": 13, "Sulaymaniyah": 9, "Kirkuk": 10, "Duhok": 7, "Zakho": 5, "Halabja": 3.5, "Koy Sanjaq": 3.5,
          "Soran": 4.5, "Ranya": 3.5, "Mahabad": 4.5, "Baneh": 3.5, "Marivan": 4, "Penjwen": 2, "Dukan": 2.5, "Qaladiza": 3,
          "Akre": 3, "Bardarash": 2.5}
ADD = [n for n in os.environ.get("ADD", "").split(",") if n]
WANT = {n: CITIES[n] for n in ADD or CITIES}
MAIN = "motorway|trunk|primary|secondary"
STREET = "tertiary|unclassified|residential|living_street"


def world(lat, lon):
    return ((lon - LON0) / (LON1 - LON0) * SX - SX / 2, (merc(LAT1) - merc(lat)) / (merc(LAT1) - merc(LAT0)) * SZ - SZ / 2)


def overpass(query):
    req = urllib.request.Request(URL, data=urllib.parse.urlencode({"data": query}).encode(),
                                 headers={"User-Agent": "KurdishHeritageSiteResearch/1.0 (student project)"})
    raw = urllib.request.urlopen(req, timeout=600).read()
    return len(raw), json.loads(raw)["elements"]


def simplify(pts, tol):  # Douglas-Peucker
    if len(pts) < 3:
        return pts
    (ax, az), (bx, bz) = pts[0], pts[-1]
    L = math.hypot(bx - ax, bz - az) or 1e-9
    d = [abs((bx - ax) * (az - z) - (ax - x) * (bz - az)) / L for x, z in pts[1:-1]]
    i = max(range(len(d)), key=d.__getitem__)
    if d[i] <= tol:
        return [pts[0], pts[-1]]
    return simplify(pts[:i + 2], tol)[:-1] + simplify(pts[i + 1:], tol)


names = "|".join(WANT)
_, nodes = overpass(f'[out:json][timeout:120];(node["place"~"^(city|town)$"]["name:en"~"^({names})$"]({LAT0},{LON0},{LAT1},{LON1});'
                    f'node["place"~"^(city|town)$"]["name"~"^({names})$"]({LAT0},{LON0},{LAT1},{LON1}););out;')
centre = {}
for e in nodes:  # a name can be on more than one node; keep the city's (the bigger place)
    n = e["tags"].get("name:en", e["tags"]["name"])  # OSM has no English name for some (Cizre)
    if n not in centre or e["tags"]["place"] == "city":
        centre[n] = (e["lat"], e["lon"])
assert set(centre) == set(WANT), set(WANT) - set(centre)

# when adding, the main roads are in the file already (they are fetched for the whole area)
classes, roads = (STREET, "") if ADD else (f"{MAIN}|{STREET}", f'way["highway"~"^({MAIN})$"]({LAT0},{LON0},{LAT1},{LON1});')
parts = "".join(f'way(around:{WANT[n] * 1000},{la},{lo})["highway"~"^({classes})(_link)?$"];'
                f'wr(around:{WANT[n] * 1000},{la},{lo})["historic"~"^(castle|citadel|fort)$"];' for n, (la, lo) in centre.items())
size, elements = overpass(f'[out:json][timeout:600];({parts}{roads});out geom qt;')

streets, citadels, seen = [], {}, set()
for e in elements:
    if e["id"] in seen or "geometry" not in e and "members" not in e:
        continue
    seen.add(e["id"])
    t = e.get("tags", {})
    if "historic" in t:
        ring = e.get("geometry") or next((m["geometry"] for m in e.get("members", []) if m.get("role") == "outer"), None)
        name = t.get("name:en") or t.get("name")
        if ring and name:
            pts = [world(p["lat"], p["lon"]) for p in ring]
            near = min(centre, key=lambda c: math.dist(world(*centre[c]), pts[0]))
            citadels.setdefault(near, []).append({"name": name, "ring": [[round(x, 4), round(z, 4)] for x, z in pts]})
        continue
    kind = 0 if t["highway"].split("_")[0] in MAIN.split("|") else 1
    pts = simplify([world(p["lat"], p["lon"]) for p in e["geometry"]], 0.004)
    q = [(round(x * STEP), round(z * STEP)) for x, z in pts]
    q = [p for i, p in enumerate(q) if i == 0 or p != q[i - 1]]
    if len(q) > 1:
        streets.append((kind, q))

with open(sys.argv[1], "ab" if ADD else "wb") as f:
    for kind, q in streets:
        f.write(struct.pack(f"<{2 + 2 * len(q)}h", len(q), kind, *[v for p in q for v in p]))
cities = [{"name": n, "x": round(world(*centre[n])[0], 3), "z": round(world(*centre[n])[1], 3),
           "r": round(CITIES[n] / 1.8, 2), "citadels": citadels.get(n, [])} for n in WANT]
if ADD:
    cities = [c for c in json.load(open(sys.argv[2], encoding="utf-8"))["cities"] if c["name"] not in WANT] + cities
with open(sys.argv[2], "w", encoding="utf-8") as f:
    json.dump({"attribution": "Derived from OpenStreetMap: (c) OpenStreetMap contributors, Open Database License, "
                              "https://www.openstreetmap.org/copyright", "cities": cities}, f, ensure_ascii=False, indent=1)
points = sum(len(q) for _, q in streets)
print(f"downloaded {size // 1024} KB | streets {len(streets)} ({sum(k == 0 for k, _ in streets)} main), {points} points, "
      f"{(points * 4 + len(streets) * 4) // 1024} KB | citadels {[(c, [x['name'] for x in v]) for c, v in citadels.items()]}")
assert len(streets) > (100 if ADD else 5000) and all(abs(v) < 32767 for _, q in streets for p in q for v in p), "expected the cities' streets"
