"""Build the 3D hero's terrain from AWS Terrain Tiles (Mapzen 'terrarium' encoding, SRTM-based), zoom 10.
Usage: python3 tools/heightmap.py <tile cache dir> public/terrain/zagros.webp   (downloads 96 tiles, about 8 MB, once)
Area: lon 41.95–46.4 E, lat 35.0–37.45 N (Dêrik, Cizîr, Zakho, Duhok, Hewlêr, Kerkûk, Silêmanî, Helebce, Mehabad, Helgurd / Cheekha Dar).
Output: 2048x2048 lossless WebP (cells about 195 m east-west, 135 m north-south). Row 0 = north, column 0 = west.
  R, G: metres as uint16 (R = high byte, G = low byte).
  B: water, 0–255. Lakes are the dead-flat areas of the elevation data (SRTM flattens water: Dukan, Zrêbar);
     rivers follow the drainage of the elevation itself (where more than RIVER_KM2 drains through), so they are traced
     from the real terrain, not drawn by hand. Both are softened, so the shader can draw smooth banks at any distance."""
import heapq
import math
import sys
import urllib.request
from pathlib import Path
import numpy as np
from PIL import Image

cache, out = Path(sys.argv[1]), Path(sys.argv[2])
cache.mkdir(parents=True, exist_ok=True)
Z, N = 10, 2048
LON0, LON1, LAT0, LAT1 = 41.95, 46.4, 35.0, 37.45
RIVER_KM2 = 150  # catchment above which a stream is drawn as a river
CELL_KM2 = (LON1 - LON0) * 111.32 * math.cos(math.radians((LAT0 + LAT1) / 2)) / (N - 1) * (LAT1 - LAT0) * 110.57 / (N - 1)


def tile_xy(lon, lat):  # fractional Web Mercator tile coordinates at zoom Z
    n = 2 ** Z
    r = math.radians(lat)
    return (lon + 180) / 360 * n, (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * n


# 1. elevation: the tiles, cropped to the area and resampled with a proper filter
x0, y0 = tile_xy(LON0, LAT1)  # north-west corner
x1, y1 = tile_xy(LON1, LAT0)  # south-east corner
tx, ty = range(int(x0), int(x1) + 1), range(int(y0), int(y1) + 1)
mosaic = np.zeros((256 * len(ty), 256 * len(tx)), np.float32)
for i, x in enumerate(tx):
    for j, y in enumerate(ty):
        f = cache / f"{Z}-{x}-{y}.png"
        if not f.exists():
            req = urllib.request.Request(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png",
                                         headers={"User-Agent": "heightmap-builder/1.0"})
            f.write_bytes(urllib.request.urlopen(req, timeout=30).read())
        a = np.asarray(Image.open(f).convert("RGB")).astype(np.float32)
        mosaic[j * 256:(j + 1) * 256, i * 256:(i + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
box = ((x0 - tx[0]) * 256, (y0 - ty[0]) * 256, (x1 - tx[0]) * 256, (y1 - ty[0]) * 256)
h = np.asarray(Image.fromarray(mosaic, "F").resize((N, N), Image.LANCZOS, box=box))
h = np.clip(np.rint(h), 0, 65535).astype(np.int32)

# 2. lakes: connected areas of one exact height with at least 15 cells whose 8 neighbours all share it. Flat farmland
# (the plains south of Lake Urmia) has the same height only in thin patches, with few or none such cells.
same = np.zeros((N, N), bool)
same[1:-1, 1:-1] = np.logical_and.reduce([h[1 + dy:N - 1 + dy, 1 + dx:N - 1 + dx] == h[1:-1, 1:-1]
                                          for dy in (-1, 0, 1) for dx in (-1, 0, 1)])
lake = np.zeros((N, N), bool)
seen = np.zeros((N, N), bool)
for start in zip(*np.nonzero(same)):
    if seen[start]:
        continue
    part, stack, level = [], [start], h[start]
    seen[start] = True
    while stack:
        r, c = stack.pop()
        part.append((r, c))
        for rr in range(max(r - 1, 0), min(r + 2, N)):
            for cc in range(max(c - 1, 0), min(c + 2, N)):
                if not seen[rr, cc] and h[rr, cc] == level:  # the shore cells at lake level belong to the lake too
                    seen[rr, cc] = True
                    stack.append((rr, cc))
    if sum(same[cell] for cell in part) >= 15:
        lake[tuple(np.array(part).T)] = True

# 3. rivers: priority-flood from the edges (Barnes et al. 2014) fills pits and gives every cell a downstream
# neighbour (the one it was reached from); then each cell passes its catchment downstream, highest first
flat = h.ravel().astype(np.float64)
down = np.full(N * N, -1, np.int64)
done = np.zeros(N * N, bool)
heap, order = [], []
for k in range(N * N):
    r, c = divmod(k, N)
    if r in (0, N - 1) or c in (0, N - 1):
        heapq.heappush(heap, (flat[k], k))
        done[k] = True
while heap:
    z, k = heapq.heappop(heap)
    order.append(k)
    r, c = divmod(k, N)
    for rr in (r - 1, r, r + 1):
        for cc in (c - 1, c, c + 1):
            if 0 <= rr < N and 0 <= cc < N:
                j = rr * N + cc
                if not done[j]:
                    done[j] = True
                    down[j] = k
                    heapq.heappush(heap, (max(flat[j], z + 1e-4), j))
acc = np.ones(N * N)
for k in reversed(order):
    if down[k] >= 0:
        acc[down[k]] += acc[k]
acc = acc.reshape(N, N) * CELL_KM2
river = np.where(acc > RIVER_KM2, 0.5 + 0.3 * np.clip(np.log(acc / RIVER_KM2) / np.log(acc.max() / RIVER_KM2), 0, 1), 0)


def soften(a):  # [1 2 1] / 4 in both directions
    a = np.pad(a, 1, mode="edge")
    a = (a[:-2] + 2 * a[1:-1] + a[2:]) / 4
    return (a[:, :-2] + 2 * a[:, 1:-1] + a[:, 2:]) / 4


# A straight one-cell river keeps half its value through the softening, so doubling gives back its value in the middle
# and half of it one cell out. The shader draws water above 0.45: bigger rivers (0.8) come out about 1.7 cells wide,
# the smallest (0.5) under half a cell; lakes (1) keep their shore.
water = np.clip(2 * np.maximum(soften(lake.astype(np.float64)), soften(river)), 0, 1)

rgb = np.zeros((N, N, 3), np.uint8)
rgb[..., 0], rgb[..., 1], rgb[..., 2] = h >> 8, h & 255, np.rint(water * 255)
out.parent.mkdir(parents=True, exist_ok=True)
Image.fromarray(rgb).save(out, "WEBP", lossless=True, quality=100, method=6)

lon = lambda c: LON0 + (LON1 - LON0) * c / (N - 1)
lat = lambda r: math.degrees(math.atan(math.sinh(merc1 - (merc1 - merc0) * r / (N - 1))))  # rows are even in Web Mercator
merc0, merc1 = (math.log(math.tan(math.pi / 4 + math.radians(a) / 2)) for a in (LAT0, LAT1))
r, c = divmod(int(h.argmax()), N)
print(f"min {h.min()} m, max {h.max()} m at lon {lon(c):.3f}, lat {lat(r):.3f} "
      f"| lakes {lake.sum()} cells | rivers {(river > 0).sum()} cells | {out.stat().st_size // 1024} KB")
back = np.asarray(Image.open(out).convert("RGB")).astype(np.int32)  # self-checks: lossless, and Cheekha Dar where it is
assert np.array_equal(back[..., 0] * 256 + back[..., 1], h) and np.array_equal(back[..., 2], rgb[..., 2])
near = [(h[r, c], r, c) for r in range(N) for c in range(N) if abs(lon(c) - 44.92) < 0.1 and abs(lat(r) - 36.77) < 0.1]
_, r, c = max(near)
assert abs(lon(c) - 44.92) < 0.02 and abs(lat(r) - 36.77) < 0.02 and 3500 < h[r, c] < 3700, (lon(c), lat(r), h[r, c])
