"""Builds the game's 3D meshes mathematically and writes them as compact data for the browser.

    python3 tools/gen_models.py gen/meshes.js

Every mesh is y-up, sits on y=0 and (for vehicles) faces +z, like the rest of the game.
Each vertex has a position, a normal, a colour and a material:
    0 matte   1 glass   2 light (glows at night)   3 gloss paint      +8 = takes the tint colour at run time
"""
import base64
import json
import sys

import numpy as np

MATTE, GLASS, LIGHT, PAINT, TINT = 0, 1, 2, 3, 8
rng = np.random.default_rng(7)


def rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


class Mesh:
    def __init__(self):
        self.rows = []  # one row per triangle corner: px py pz nx ny nz r g b mat

    def part(self, V, F, color, mat=MATTE, smooth=False, normals=None):
        V = np.asarray(V, float)
        F = np.asarray(F, int)
        C = np.broadcast_to(rgb(color) if isinstance(color, str) else color, V.shape)
        fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
        keep = np.linalg.norm(fn, axis=1) > 1e-9
        F, fn = F[keep], fn[keep]
        if normals is None and smooth:
            normals = np.zeros_like(V)
            for k in range(3):
                np.add.at(normals, F[:, k], fn)
            normals = unit(normals)
        for f, n in zip(F, unit(fn)):
            for i in f:
                self.rows.append([*V[i], *(n if normals is None else normals[i]), *C[i], mat])
        return self


# ---------------------------------------------------------------- primitives
def outward(V, F):
    """Flip a closed surface if it came out inside-out (negative signed volume)."""
    a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]
    vol = np.einsum("ij,ij->i", a, np.cross(b, c)).sum()
    return F[:, ::-1] if vol < 0 else F


def loft(sections, caps=True):
    """Skin a list of cross-sections (each k points, same order) into a closed solid."""
    S = np.asarray(sections, float)
    n, k = S.shape[:2]
    V = S.reshape(-1, 3)
    F = []
    for i in range(n - 1):
        for j in range(k):
            a, b = i * k + j, i * k + (j + 1) % k
            F += [[a, b, b + k], [a, b + k, a + k]]
    if caps:
        for i, flip in ((0, True), (n - 1, False)):
            for j in range(1, k - 1):
                t = [i * k, i * k + j, i * k + j + 1]
                F.append(t[::-1] if flip else t)
    F = np.array(F)
    return V, outward(V, F)


def rect(z, half, y0, y1, r=0.18):
    """Cross-section for a lofted vehicle body: a rectangle with bevelled corners, in the xy plane."""
    r = min(r, half * 0.6, (y1 - y0) * 0.45)
    return [[-half + r, y0, z], [half - r, y0, z], [half, y0 + r, z], [half, y1 - r, z],
            [half - r, y1, z], [-half + r, y1, z], [-half, y1 - r, z], [-half, y0 + r, z]]


def body(mesh, stations, color, mat=PAINT, r=0.18):
    V, F = loft([rect(z, w, a, b, r) for z, w, a, b in stations])
    return mesh.part(V, F, color, mat)


def box(mesh, x, y, z, w, h, d, color, mat=MATTE, r=0.05):
    V, F = loft([rect(z - d / 2, w / 2, y, y + h, r), rect(z + d / 2, w / 2, y, y + h, r)])
    V = V + [x, 0, 0]
    return mesh.part(V, F, color, mat)


def ring(center, radius, n, axis="y", phase=0.0):
    a = np.linspace(0, 2 * np.pi, n, endpoint=False) + phase
    u, v = np.cos(a) * radius, np.sin(a) * radius
    o = np.zeros(n)
    pts = {"y": (u, o, v), "x": (o, u, v), "z": (u, v, o)}[axis]
    return np.stack(pts, 1) + center


def cylinder(mesh, p0, p1, r0, r1, n, color, mat=MATTE, smooth=False, axis="y"):
    V, F = loft([ring(p0, max(r0, 1e-3), n, axis), ring(p1, max(r1, 1e-3), n, axis)])
    return mesh.part(V, F, color, mat, smooth)


def icosphere(level):
    t = (1 + 5 ** 0.5) / 2
    V = [(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t),
         (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]
    V = [unit(np.array(v, float)) for v in V]
    F = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6),
         (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10),
         (8, 6, 7), (9, 8, 1)]
    for _ in range(level):
        mid, G = {}, []

        def half(a, b):
            key = (min(a, b), max(a, b))
            if key not in mid:
                mid[key] = len(V)
                V.append(unit(V[a] + V[b]))
            return mid[key]

        for a, b, c in F:
            ab, bc, ca = half(a, b), half(b, c), half(c, a)
            G += [(a, ab, ca), (b, bc, ab), (c, ca, bc), (ab, bc, ca)]
        F = G
    return np.array(V), np.array(F)


def noise(P, freq, seed):
    """Smooth pseudo-noise from a few random sine waves, roughly in [-1, 1]."""
    g = np.random.default_rng(seed)
    out = 0
    for _ in range(4):
        d = unit(g.normal(size=3)) * freq * g.uniform(0.7, 1.4)
        out = out + np.sin(P @ d + g.uniform(0, 6.283))
    return out / 2.2


# ---------------------------------------------------------------- plants and rocks
def canopy(mesh, blobs, color, centre, seed):
    """Leaf clumps: lumpy spheres, shaded as one soft volume, darker inside and underneath."""
    base = rgb(color)
    for i, (pos, r, level) in enumerate(blobs):
        V, F = icosphere(level)
        V = V * (r * (1 + 0.22 * noise(V, 3.2, seed + i)))[:, None] * [1, 0.86, 1] + pos
        height = np.clip((V[:, 1] - centre[1]) / 1.8 * 0.5 + 0.5, 0, 1)
        shade = 0.62 + 0.5 * height + 0.09 * noise(V, 2.6, seed + 40)
        for j, (p2, r2, _) in enumerate(blobs):
            if j != i:
                shade *= np.where(np.linalg.norm(V - p2, axis=1) < r2 * 0.92, 0.82, 1)
        warm = np.clip(noise(V, 1.7, seed + 9), 0, 1)[:, None] * [26, 14, -12]
        C = np.clip(base * shade[:, None] + warm, 0, 255)
        normals = unit(unit(V - centre) * 0.65 + unit(V - pos) * 0.35)
        mesh.part(V, F, C, MATTE, normals=normals)


def broadleaf(color, seed, tall=1.0):
    m = Mesh()
    cylinder(m, (0, 0, 0), (0.05, 1.7 * tall, 0), 0.3, 0.17, 6, "#7b5438")
    cylinder(m, (0.02, 1.2 * tall, 0), (0.7, 2.2 * tall, 0.2), 0.11, 0.05, 4, "#7b5438")
    cylinder(m, (0.02, 1.0 * tall, 0), (-0.55, 2.1 * tall, -0.35), 0.1, 0.05, 4, "#7b5438")
    c = np.array([0, 2.75 * tall, 0])
    blobs = [(c, 1.18, 1)]
    for k, a in enumerate(np.linspace(0, 2 * np.pi, 5, endpoint=False) + seed):
        off = np.array([np.cos(a) * 0.95, -0.35 + 0.75 * (k % 2), np.sin(a) * 0.95])
        blobs.append((c + off, 0.72 + 0.08 * (k % 3), 0))
    blobs.append((c + [0.1, 1.05, -0.1], 0.78, 0))
    canopy(m, blobs, color, c, seed)
    return m


def pine(color, seed):
    m = Mesh()
    cylinder(m, (0, 0, 0), (0, 1.0, 0), 0.24, 0.18, 6, "#6d4a33")
    base = rgb(color)
    for i, (y, r, h) in enumerate([(0.8, 1.55, 1.5), (1.7, 1.28, 1.4), (2.6, 0.98, 1.3), (3.45, 0.66, 1.2)]):
        n = 12
        a = np.linspace(0, 2 * np.pi, n, endpoint=False) + i * 0.4 + seed
        rad = r * np.where(np.arange(n) % 2 == 0, 1.0, 0.72) * (1 + 0.08 * np.sin(a * 3 + i))
        rim = np.stack([np.cos(a) * rad, y - 0.18 * (np.arange(n) % 2 == 0), np.sin(a) * rad], 1)
        V = np.vstack([rim, [[0, y + h, 0]], [[0, y + 0.2, 0]]])
        F = []
        for j in range(n):
            F.append([j, n, (j + 1) % n])
            F.append([j, (j + 1) % n, n + 1])
        shade = 0.78 + 0.09 * i
        C = np.vstack([np.tile(base * shade, (n, 1)), [np.minimum(base * (shade + 0.35), 255)], [base * 0.45]])
        m.part(V, outward(V, np.array(F)), C)
    return m


def palm(seed):
    m = Mesh()
    t = np.linspace(0, 1, 6)
    spine = np.stack([0.9 * t ** 2, 4.6 * t, 0.15 * np.sin(t * 3)], 1)
    V, F = loft([ring(p, 0.26 - 0.13 * k + 0.035 * (i % 2), 6) for i, (p, k) in enumerate(zip(spine, t))])
    m.part(V, F, "#9a7350")
    top = spine[-1]
    for i, a in enumerate(np.linspace(0, 2 * np.pi, 7, endpoint=False) + seed):
        d = np.array([np.cos(a), 0, np.sin(a)])
        side = np.array([-d[2], 0, d[0]])
        pts = []
        for s, width in ((0, 0.12), (0.3, 0.55), (0.65, 0.42), (1.0, 0.02)):
            mid = top + d * (2.3 * s) + [0, 0.95 * s - 1.55 * s * s + 0.1 * (i % 2), 0]
            pts += [mid + side * width - [0, width * 0.35, 0], mid, mid - side * width - [0, width * 0.35, 0]]
        F = []
        for k in range(3):
            for j in range(2):
                p = k * 3 + j
                F += [[p, p + 1, p + 4], [p, p + 4, p + 3]]
        C = "#3f9a46" if i % 2 else "#55ab45"
        m.part(pts, F, C)
        m.part(pts, np.array(F)[:, ::-1], C)
    for a in (0.3, 2.4, 4.5):
        V, F = icosphere(0)
        m.part(V * 0.19 + top + [np.cos(a) * 0.22, -0.2, np.sin(a) * 0.22], F, "#7a4f2a")
    return m


def bush(seed):
    m = Mesh()
    c = np.array([0, 0.35, 0])
    canopy(m, [(c, 0.62, 0), (c + [0.45, -0.05, 0.15], 0.46, 0), (c + [-0.4, -0.08, -0.2], 0.48, 0)], "#57a947", c, seed)
    return m


def rock(seed):
    m = Mesh()
    V, F = icosphere(1)
    V = V * (1 + 0.38 * noise(V, 2.3, seed))[:, None] * [1.25, 0.7, 1.0]
    V[:, 1] = np.maximum(V[:, 1], -0.25) + 0.25
    C = rgb("#9a978c") * (0.82 + 0.3 * np.clip(V[:, 1:2], 0, 1)) + 10 * noise(V, 5, seed + 3)[:, None]
    m.part(V, F, np.clip(C, 0, 255))
    return m


# ---------------------------------------------------------------- vehicles
TYRE, RIM, TRIM, PANE = "#1d2125", "#c9ced2", "#2b3238", "#34566a"


def wheel(m, x, z, r, w=0.3):
    s = 1 if x > 0 else -1
    cylinder(m, (x - w / 2, r, z), (x + w / 2, r, z), r, r, 10, TYRE, axis="x")
    cylinder(m, (x + s * w * 0.5, r, z), (x + s * (w * 0.5 + 0.035), r, z), r * 0.6, r * 0.5, 8, RIM, PAINT, axis="x")
    cylinder(m, (x + s * (w * 0.5 + 0.035), r, z), (x + s * (w * 0.5 + 0.07), r, z), r * 0.18, r * 0.12, 6, "#70787f", axis="x")


def lamps(m, front, rear, half, y):
    for s in (-1, 1):
        box(m, s * (half - 0.3), y, front, 0.34, 0.2, 0.07, "#fff4c8", LIGHT)
        box(m, s * (half - 0.28), y, rear, 0.3, 0.17, 0.07, "#e8392c", LIGHT)


def cabin(m, stations, glass_w, roof_color, mat):
    """Greenhouse: dark glass all round with a painted roof panel on top."""
    body(m, stations, PANE, GLASS, r=0.22)
    zs = [s for s in stations if s[3] >= max(t[3] for t in stations) - 1e-6]
    z0, z1 = min(s[0] for s in zs), max(s[0] for s in zs)
    top = zs[0][3]
    box(m, 0, top - 0.02, (z0 + z1) / 2, glass_w * 2 - 0.2, 0.09, z1 - z0 + 0.12, roof_color, mat, r=0.05)


def sedan():
    m = Mesh()
    black = "#22262c"
    body(m, [(-2.22, 0.7, 0.42, 0.82), (-2.05, 0.86, 0.3, 0.96), (-1.0, 0.9, 0.28, 0.98), (0.8, 0.9, 0.28, 0.96),
             (1.8, 0.86, 0.3, 0.82), (2.14, 0.76, 0.34, 0.7), (2.24, 0.6, 0.42, 0.6)], black, r=0.2)
    cabin(m, [(-1.55, 0.74, 0.92, 1.0), (-0.95, 0.76, 0.92, 1.44), (0.35, 0.76, 0.92, 1.46), (1.1, 0.75, 0.92, 0.98)],
          0.74, black, PAINT)
    for s in (-1, 1):
        box(m, s * 0.77, 0.94, -0.3, 0.07, 0.5, 0.1, black, PAINT)
        box(m, s * 0.97, 0.94, 0.95, 0.18, 0.14, 0.2, black, PAINT)
        box(m, s * 0.9, 0.6, 0, 0.03, 0.05, 3.4, RIM, PAINT)
        for z in (1.45, -1.45):
            wheel(m, s * 0.82, z, 0.37)
    box(m, 0, 0.44, 2.23, 0.66, 0.18, 0.05, RIM, PAINT)
    lamps(m, 2.2, -2.21, 0.86, 0.6)
    return m


def van():
    m = Mesh()
    white = "#f6f7f5"
    body(m, [(-2.25, 0.9, 0.42, 2.38), (-2.1, 0.98, 0.4, 2.48), (0.9, 0.98, 0.4, 2.48), (1.35, 0.95, 0.4, 2.2),
             (1.85, 0.92, 0.4, 1.55), (2.3, 0.9, 0.42, 1.28), (2.42, 0.78, 0.5, 1.02)], white, r=0.24)
    body(m, [(0.93, 0.92, 1.55, 2.34), (1.38, 0.9, 1.4, 2.24), (1.89, 0.86, 1.36, 1.6)], PANE, GLASS, r=0.14)
    for s in (-1, 1):
        box(m, s * 0.985, 1.55, 0.62, 0.03, 0.62, 0.72, PANE, GLASS)
        box(m, s * 0.985, 1.12, -0.75, 0.025, 0.4, 2.8, "#e8881f", PAINT)
        box(m, s * 1.1, 1.5, 1.45, 0.14, 0.3, 0.16, TRIM)
        for z in (1.62, -1.45):
            wheel(m, s * 0.9, z, 0.4)
    box(m, 0, 0.36, 0.05, 1.9, 0.18, 4.6, TRIM)
    lamps(m, 2.42, -2.26, 0.86, 0.72)
    return m


def truck_cab(m, z, paint, mat, half=1.08):
    """A forward-control cab whose back wall is at z."""
    body(m, [(z, half, 0.62, 2.72), (z + 0.15, half + 0.05, 0.6, 2.84), (z + 1.45, half + 0.05, 0.6, 2.84),
             (z + 1.82, half, 0.6, 2.5), (z + 2.0, half - 0.04, 0.62, 1.6), (z + 2.06, half - 0.16, 0.7, 1.34)], paint, mat, r=0.22)
    body(m, [(z + 1.5, half - 0.08, 1.72, 2.6), (z + 1.86, half - 0.12, 1.68, 2.44), (z + 2.05, half - 0.16, 1.66, 1.82)],
         PANE, GLASS, r=0.1)
    for s in (-1, 1):
        box(m, s * (half + 0.055), 1.75, z + 1.02, 0.03, 0.72, 0.86, PANE, GLASS)
        box(m, s * (half + 0.2), 1.6, z + 1.8, 0.1, 0.5, 0.14, TRIM)
        box(m, s * (half + 0.02), 0.45, z + 1.0, 0.14, 0.14, 0.9, RIM, PAINT)
    box(m, 0, 0.55, z + 2.04, half * 2 - 0.1, 0.34, 0.16, TRIM)
    box(m, 0, 1.0, z + 2.07, 1.1, 0.36, 0.05, RIM, PAINT)


def box_truck():
    m = Mesh()
    green = "#1f8a70"
    truck_cab(m, 1.3, green, PAINT, 1.02)
    box(m, 0, 0.98, -1.0, 2.34, 2.5, 4.4, "#f4ecda", MATTE, r=0.1)
    for s in (-1, 1):
        box(m, s * 1.175, 1.65, -1.0, 0.03, 0.62, 4.1, green, PAINT)
        for z in (-3.1, -1.9, -0.7, 0.5):
            box(m, s * 1.175, 1.05, z + 0.55, 0.025, 2.36, 0.05, "#cfc6b2")
        for z in (2.4, -2.1):
            wheel(m, s * 0.95, z, 0.46, 0.34)
    box(m, 0, 0.6, -0.4, 1.5, 0.4, 5.2, TRIM)
    lamps(m, 3.38, -3.22, 0.98, 0.72)
    return m


def tractor():
    """Semi-truck tractor unit plus the trailer chassis; the cab takes the tint."""
    m = Mesh()
    truck_cab(m, 2.6, "#ffffff", PAINT + TINT, 1.14)
    V, F = loft([rect(2.7, 0.95, 2.84, 2.9, 0.02), rect(3.0, 0.95, 2.84, 3.45, 0.1), rect(4.0, 0.95, 2.84, 3.0, 0.05)])
    m.part(V, F, "#ffffff", PAINT + TINT)
    box(m, 0, 0.6, -0.7, 1.5, 0.34, 8.6, TRIM)
    for s in (-1, 1):
        cylinder(m, (s * 0.95, 0.72, 1.95), (s * 0.95, 0.72, 2.75), 0.3, 0.3, 10, RIM, PAINT, axis="z")
        cylinder(m, (s * 0.86, 1.0, 2.46), (s * 0.86, 3.2, 2.46), 0.09, 0.09, 6, RIM, PAINT)
        for z in (3.9, 1.3, -3.3, -4.35):
            wheel(m, s * 0.96, z, 0.46, 0.36)
    lamps(m, 4.68, -5.02, 1.1, 0.74)
    return m


def trailer():
    m = Mesh()
    box(m, 0, 1.02, -1.45, 2.42, 2.85, 7.3, "#f4f5f3", MATTE, r=0.14)
    for s in (-1, 1):
        box(m, s * 1.215, 2.0, -1.45, 0.03, 0.6, 7.0, "#2f6fc4", PAINT)
        for z in np.linspace(-4.6, 1.7, 7):
            box(m, s * 1.215, 1.1, z, 0.025, 2.7, 0.06, "#d5d9da")
        box(m, s * 0.55, 1.1, -5.11, 0.06, 2.6, 0.03, "#8b9499", PAINT)
    return m


def engine():
    m = Mesh()
    orange = "#e0861e"
    body(m, [(-3.9, 1.14, 0.72, 3.14), (-3.7, 1.24, 0.7, 3.3), (2.4, 1.24, 0.7, 3.3), (3.3, 1.2, 0.7, 3.02),
             (4.0, 1.08, 0.72, 2.1), (4.2, 0.9, 0.78, 1.7)], orange, r=0.34)
    body(m, [(2.45, 1.12, 2.2, 3.18), (3.34, 1.08, 2.14, 2.92), (3.98, 0.94, 2.06, 2.22)], PANE, GLASS, r=0.14)
    for s in (-1, 1):
        box(m, s * 1.245, 1.25, -0.8, 0.03, 0.36, 5.9, "#f7f7f3", PAINT)
        for z in np.linspace(-2.9, 1.3, 5):
            box(m, s * 1.245, 1.9, z, 0.025, 0.9, 0.5, "#8a5314")
        for z in (-3.0, -1.8, 1.6, 2.8):
            wheel(m, s * 0.86, z, 0.42, 0.22)
    for z in (-2.2, -0.6):
        cylinder(m, (0, 3.28, z), (0, 3.44, z), 0.62, 0.54, 12, "#4c585e")
    box(m, 0, 3.26, 1.0, 1.3, 0.26, 1.4, "#c9ced2")
    box(m, 0, 0.42, 0, 2.0, 0.34, 7.6, TRIM)
    lamps(m, 4.2, -3.92, 0.9, 1.2)
    return m


# ---------------------------------------------------------------- street furniture
def streetlamp():
    m = Mesh()
    dark = "#3d4a50"
    cylinder(m, (0, 0, 0), (0, 0.35, 0), 0.24, 0.18, 8, dark)
    cylinder(m, (0, 0.35, 0), (0, 4.3, 0), 0.12, 0.08, 6, dark, smooth=True)
    for s in (-1, 1):
        cylinder(m, (0, 4.25, 0), (s * 0.35, 4.55, 0), 0.055, 0.05, 5, dark)
        cylinder(m, (s * 0.35, 4.55, 0), (s * 0.72, 4.56, 0), 0.05, 0.045, 5, dark)
        box(m, s * 0.72, 4.46, 0, 0.44, 0.13, 0.34, dark)
        box(m, s * 0.72, 4.4, 0, 0.34, 0.07, 0.26, "#fff0c2", LIGHT)
    return m


# ---------------------------------------------------------------- export
def pack(mesh):
    R = np.array(mesh.rows, float)
    scale = np.abs(R[:, :3]).max() / 32000
    P = np.round(R[:, :3] / scale).astype("<i2")
    N = np.round(R[:, 3:6] * 127).astype("i1")
    C = np.clip(np.round(R[:, 6:9]), 0, 255).astype("u1")
    M = R[:, 9].astype("u1")
    packed = np.concatenate([P.view("u1"), N.view("u1"), C, M[:, None]], axis=1)  # 13 bytes per vertex
    unique, index = np.unique(packed, axis=0, return_inverse=True)
    assert len(unique) < 65536
    b64 = lambda a: base64.b64encode(a.tobytes()).decode()
    return {"s": float(scale), "v": b64(unique), "i": b64(index.astype("<u2"))}, len(unique), len(R) // 3


def main(out):
    meshes = {
        "oak": broadleaf("#57a63f", 1), "maple": broadleaf("#79b544", 4, 1.14), "pine": pine("#2f7d4f", 2),
        "palm": palm(1), "bush": bush(3), "rock": rock(5), "blossom": broadleaf("#dd7fa4", 6, 0.95),
        "sedan": sedan(), "van": van(), "boxtruck": box_truck(), "tractor": tractor(),
        "trailer": trailer(), "engine": engine(), "lamp": streetlamp(),
    }
    data, total = {}, 0
    for name, mesh in meshes.items():
        data[name], verts, tris = pack(mesh)
        total += tris
        print(f"  {name:9s} {tris:5d} triangles {verts:5d} vertices", file=sys.stderr)
    text = "/* made by tools/gen_models.py - do not edit by hand */\nconst MESH=" + json.dumps(data, separators=(",", ":")) + ";\n"
    with open(out, "w") as f:
        f.write(text)
    print(f"{len(meshes)} meshes, {total} triangles, {len(text) // 1024} KB -> {out}", file=sys.stderr)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "gen/meshes.js")
