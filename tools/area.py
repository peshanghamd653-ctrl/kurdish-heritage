"""The area the tools build for, and the helpers they share. Imported by tools/heightmap.py, places.py, cities.py and
atlas.py, so a change here reaches all of them.
Area: lon 41.95-46.4 E, lat 35.0-37.45 N, in Web Mercator. src/scripts/zagros-terrain.js holds the same numbers for the
3D hero (keep the two in step); the life maps read them from public/atlas/atlas.json, which tools/atlas.py writes.
World units are the hero's: 1 unit = 1/50 degree of longitude (about 1.8 km); x from -SX/2 (west) to SX/2 (east), z from
-SZ/2 (north) to SZ/2 (south)."""
import math

LON0, LON1, LAT0, LAT1 = 41.95, 46.4, 35.0, 37.45


def merc(lat):  # Web Mercator y, in radians
    return math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))


SX = (LON1 - LON0) * 50
SZ = SX * (merc(LAT1) - merc(LAT0)) / math.radians(LON1 - LON0)


def world(lat, lon):  # the terrain's x, z for a latitude and longitude
    return ((lon - LON0) / (LON1 - LON0) * SX - SX / 2, (merc(LAT1) - merc(lat)) / (merc(LAT1) - merc(LAT0)) * SZ - SZ / 2)


def simplify(pts, tol):  # Douglas-Peucker, iterative; a closed ring (first point = last) is measured from its start
    if len(pts) < 3:
        return pts
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        (x0, y0), (x1, y1) = pts[a], pts[b]
        dx, dy = x1 - x0, y1 - y0
        n = math.hypot(dx, dy)
        best, at = 0, None
        for i in range(a + 1, b):
            d = abs(dy * (pts[i][0] - x0) - dx * (pts[i][1] - y0)) / n if n else math.hypot(pts[i][0] - x0, pts[i][1] - y0)
            if d > best:
                best, at = d, i
        if at is not None and best > tol:
            keep[at] = True
            stack += [(a, at), (at, b)]
    return [p for p, k in zip(pts, keep) if k]
