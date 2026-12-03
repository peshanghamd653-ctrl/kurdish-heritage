"""Build the life maps' drawn atlas: land, lakes, rivers and mountain ranges from Natural Earth (public domain), and a
shaded relief of the Zagros from the hero's own heightmap.
Usage: python3 tools/atlas.py <cache dir> public/atlas   (downloads four Natural Earth files, about 7.6 MB, once)
Output: public/atlas/atlas.json (simplified lines and rings, each [lon, lat, lon, lat, ...] in hundredths of a degree
        (about 1 km), the first pair whole and every next one as the difference from the one before)
        public/atlas/relief.webp (the heightmap's area, lon 41.95–46.4 E, lat 35.0–37.45 N, rows in Web Mercator like
        the heightmap itself, so a map overlay places it exactly; its edges fade out)."""
import json
import math
import sys
import urllib.request
from pathlib import Path
import numpy as np
from PIL import Image

cache, out = Path(sys.argv[1]), Path(sys.argv[2])
cache.mkdir(parents=True, exist_ok=True)
out.mkdir(parents=True, exist_ok=True)
NE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/"
NEAR = (-15, 15, 82, 66)  # lon0, lat0, lon1, lat1: where the lives go; rivers, lakes and ranges are kept only here
TOL_LAND, TOL_NEAR, ISLAND = 0.04, 0.02, 0.35  # ISLAND: degrees across, below which land is left out  # degrees: Douglas-Peucker tolerance (the map's closest view is about 1 km a pixel)
# the ranges named on the map, with their names in each language (Natural Earth's own name: en, ckb, ar)
RANGES = {
    "ZAGROS MOUNTAINS": ("Zagros", "زاگرۆس", "جبال زاغروس"), "CAUCASUS MTS.": ("Caucasus", "قەوقاز", "القوقاز"),
    "ELBURZ MTS.": ("Alborz", "ئەلبورز", "جبال البرز"), "PONTIC MOUNTAINS": ("Pontic Mountains", "چیاکانی پۆنتیک", "جبال البنطس"),
}


def load(name):
    f = cache / f"{name}.geojson"
    if not f.exists():
        req = urllib.request.Request(NE + f.name, headers={"User-Agent": "atlas-builder/1.0"})
        f.write_bytes(urllib.request.urlopen(req, timeout=60).read())
    return json.loads(f.read_text(encoding="utf-8"))["features"]


def simplify(pts, tol):  # Douglas-Peucker, iterative
    if len(pts) < 3:
        return pts
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        (x0, y0), (x1, y1) = pts[a], pts[b]
        dx, dy = x1 - x0, y1 - y0
        n = math.hypot(dx, dy) or 1e-12
        best, at = 0, None
        for i in range(a + 1, b):
            d = abs(dy * (pts[i][0] - x0) - dx * (pts[i][1] - y0)) / n if (dx or dy) else math.hypot(pts[i][0] - x0, pts[i][1] - y0)
            if d > best:
                best, at = d, i
        if at is not None and best > tol:
            keep[at] = True
            stack += [(a, at), (at, b)]
    return [p for p, k in zip(pts, keep) if k]


def flat(ring, tol, closed=True):
    r = simplify(ring, tol)
    if closed and len(r) < 4:
        return None
    q = [round(v * 100) for p in r for v in p]
    return q[:2] + [q[i] - q[i - 2] for i in range(2, len(q))]


def near(geom):
    pts = [pt for ring in (rings(geom) if geom else []) for pt in ring]
    if not pts:
        return False
    xs, ys = [pt[0] for pt in pts], [pt[1] for pt in pts]
    return max(xs) >= NEAR[0] and min(xs) <= NEAR[2] and max(ys) >= NEAR[1] and min(ys) <= NEAR[3]


def rings(geom):
    t, c = geom["type"], geom["coordinates"]
    if t == "Polygon":
        return c
    if t == "MultiPolygon":
        return [r for poly in c for r in poly]
    if t == "LineString":
        return [c]
    if t == "MultiLineString":
        return c
    return []


def polygons(geom, tol):  # [[outer, hole, ...], ...], each ring flattened
    polys = [geom["coordinates"]] if geom["type"] == "Polygon" else geom["coordinates"]
    res = []
    for poly in polys:
        rs = [flat(r, tol) for r in poly]
        if rs and rs[0]:
            res.append([r for r in rs if r])
    return res


atlas = {"land": [], "lakes": [], "rivers": [], "ranges": []}
for f in load("ne_50m_land"):
    for poly in polygons(f["geometry"], TOL_LAND):
        xs, ys = np.cumsum(poly[0][0::2]) / 100, np.cumsum(poly[0][1::2]) / 100
        if ys.max() > -60 and max(xs.max() - xs.min(), ys.max() - ys.min()) >= ISLAND:  # not Antarctica, nor the smallest islands
            atlas["land"].append(poly)
for f in load("ne_50m_lakes"):
    if near(f["geometry"]):
        atlas["lakes"] += polygons(f["geometry"], TOL_NEAR)
for f in load("ne_50m_rivers_lake_centerlines"):
    if near(f["geometry"]):
        atlas["rivers"] += [r for r in (flat(line, TOL_NEAR, closed=False) for line in rings(f["geometry"])) if r and len(r) >= 4]
for f in load("ne_50m_geography_regions_polys"):
    p = f["properties"]
    if p.get("FEATURECLA", p.get("featurecla")) != "Range/mtn" or not near(f["geometry"]):
        continue
    name = (p.get("NAME") or p.get("name") or "").upper()
    entry = {"poly": polygons(f["geometry"], TOL_NEAR)}
    if name in RANGES:
        en, ckb, ar = RANGES[name]
        entry["name"] = {"en": en, "ckb": ckb, "ar": ar}
        outer = max((poly[0] for poly in entry["poly"]), key=len)  # the label at the middle of its largest part
        entry["at"] = [round(float(np.cumsum(outer[0::2]).mean()) / 100, 2), round(float(np.cumsum(outer[1::2]).mean()) / 100, 2)]
    atlas["ranges"].append(entry)
named = sorted(r["name"]["en"] for r in atlas["ranges"] if "name" in r)
print("ranges:", len(atlas["ranges"]), "named:", named)
assert len(named) == len(RANGES), f"a named range is missing from Natural Earth: {set(n[0] for n in RANGES.values()) - set(named)}"
(out / "atlas.json").write_text(json.dumps(atlas, separators=(",", ":")), encoding="utf-8")

# the relief: hillshade of the heightmap, lit from the north-west, its water darker, its edges fading out
src = np.asarray(Image.open("public/terrain/zagros.webp").convert("RGB")).astype(np.float32)
h, water = src[..., 0] * 256 + src[..., 1], src[..., 2] / 255
W = 1400
lon0, lon1, lat0, lat1 = 41.95, 46.4, 35.0, 37.45
my = lambda lat: math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))
H = round(W * (my(lat1) - my(lat0)) / math.radians(lon1 - lon0))
h = np.asarray(Image.fromarray(h, "F").resize((W, H), Image.LANCZOS))
water = np.asarray(Image.fromarray(water, "F").resize((W, H), Image.LANCZOS))
cell = (lon1 - lon0) * 111320 * math.cos(math.radians((lat0 + lat1) / 2)) / W  # metres a pixel
gy, gx = np.gradient(h, cell)
slope = np.arctan(np.hypot(gx, gy) * 1.6)
aspect = np.arctan2(-gx, gy)
az, alt = math.radians(315), math.radians(42)
shade = np.clip(np.sin(alt) * np.cos(slope) + np.cos(alt) * np.sin(slope) * np.cos(az - aspect), 0, 1)
height = np.clip(h / 3600, 0, 1)
light = np.clip(0.18 + 0.75 * shade + 0.25 * height, 0, 1)
rgb = np.stack([0.95 * light, 0.75 * light, 0.48 * light], -1)  # warm, like old paper in lamplight
rgb = rgb * (1 - 0.7 * water[..., None]) + np.array([0.06, 0.09, 0.11]) * 0.7 * water[..., None]
yy, xx = np.mgrid[0:H, 0:W]
oval = np.hypot((xx - W / 2) / (W / 2), (yy - H / 2) / (H / 2))  # an oval vignette, so no edge of the box shows
alpha = np.clip((1 - oval) / 0.55, 0, 1) ** 1.4 * 0.95
img = np.dstack([np.clip(rgb * 255, 0, 255), alpha * 255]).astype(np.uint8)
Image.fromarray(img, "RGBA").save(out / "relief.webp", "WEBP", quality=78, method=6)
for f in ("atlas.json", "relief.webp"):
    print(f, (out / f).stat().st_size // 1024, "KB")
