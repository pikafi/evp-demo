"""
Alpha mascot — geometry rig.

Pure-geometry helpers used by build.py. No pose data lives here.

Everything is expressed in a 1024 x 1024 "canonical stage". The body, visor and
antenna measurements were traced from the official mascot PNG
(../../friendly_white_robot_mascot.png) so every generated pose inherits the
same proportions, the same visor arc and the same material logic.
"""

import math

# --------------------------------------------------------------------------
# canonical proportions (traced from the official PNG, scaled to the stage)
# --------------------------------------------------------------------------

STAGE = 1024

CX = 512.0          # body centre line
BODY_TOP = 232.0
BODY_BOT = 769.0
BODY_HW = 173.0     # max half width
BODY_TP = 0.455     # where the widest point sits (0 = top, 1 = bottom)
BODY_K_TOP = 1.80   # shoulder falloff exponent
BODY_K_BOT = 1.55   # hip falloff exponent  (bottom tapers harder than an ellipse)

# visor is a true annulus segment; its centre of curvature sits above the head
VISOR_CX, VISOR_CY = 512.0, 177.0
VISOR_RI, VISOR_RO = 186.5, 257.0
VISOR_HALF = math.radians(34.0)

ANTENNA_C = (512.0, 184.0)
ANTENNA_R = 31.0
NECK_TOP_Y = 214.0
NECK_TOP_HW = 14.0
NECK_BOT_HW = 20.0

# rig anchors — where limbs are rooted (all sit hidden inside the body)
SH_L = (424.0, 398.0)
SH_R = (600.0, 398.0)
HIP_L = (455.0, 686.0)
HIP_R = (569.0, 686.0)

# --------------------------------------------------------------------------
# palette — sampled from the official PNG
# --------------------------------------------------------------------------

INK = "#8A9094"          # contour line, keeps the white body legible on white
SHELL_HI = "#FFFFFF"
SHELL_LO = "#F1F3F4"
SHADE_HI = "#DCDFE1"
SHADE_LO = "#C0C6C9"
VISOR_HI = "#1573C1"
VISOR_LO = "#0B5391"
VISOR_RIM = "#08406F"
VISOR_GLINT = "#8FC4EA"


# --------------------------------------------------------------------------
# small vector helpers
# --------------------------------------------------------------------------

def vadd(a, b):
    return (a[0] + b[0], a[1] + b[1])


def vsub(a, b):
    return (a[0] - b[0], a[1] - b[1])


def vmul(a, k):
    return (a[0] * k, a[1] * k)


def vlen(a):
    return math.hypot(a[0], a[1])


def vnorm(a):
    n = vlen(a) or 1e-9
    return (a[0] / n, a[1] / n)


def bezier(ctrl, u):
    """de Casteljau, any degree."""
    p = list(ctrl)
    while len(p) > 1:
        p = [vadd(vmul(p[i], 1 - u), vmul(p[i + 1], u)) for i in range(len(p) - 1)]
    return p[0]


def bezier_tangent(ctrl, u, h=1e-4):
    """dC/du (not merely a difference — the magnitude is used as curve speed)."""
    u0, u1 = max(0.0, u - h), min(1.0, u + h)
    return vmul(vsub(bezier(ctrl, u1), bezier(ctrl, u0)), 1.0 / (u1 - u0))


def smoothstep(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def profile_at(prof, u):
    """prof is [(u, radius), ...] sorted by u; smooth interpolation between."""
    if u <= prof[0][0]:
        return prof[0][1]
    for (u0, r0), (u1, r1) in zip(prof, prof[1:]):
        if u0 <= u <= u1:
            t = 0.0 if u1 == u0 else (u - u0) / (u1 - u0)
            return r0 + (r1 - r0) * smoothstep(t)
    return prof[-1][1]


# --------------------------------------------------------------------------
# shape builders
# --------------------------------------------------------------------------

def body_half_width(y):
    """Half width of the shell at a given y. Returns 0 outside the body."""
    t = (y - BODY_TOP) / (BODY_BOT - BODY_TOP)
    if t <= 0.0 or t >= 1.0:
        return 0.0
    if t < BODY_TP:
        s = (BODY_TP - t) / BODY_TP
        k = BODY_K_TOP
    else:
        s = (t - BODY_TP) / (1 - BODY_TP)
        k = BODY_K_BOT
    return BODY_HW * math.sqrt(max(0.0, 1 - s ** k))


def body_outline(n=180):
    """The egg shell, sampled with cosine spacing so the poles stay smooth."""
    right, left = [], []
    for i in range(n + 1):
        t = (1 - math.cos(math.pi * i / n)) / 2          # dense at both poles
        y = BODY_TOP + (BODY_BOT - BODY_TOP) * t
        hw = body_half_width(y)
        right.append((CX + hw, y))
        left.append((CX - hw, y))
    return right + list(reversed(left))


def offset_polygon(pts, m):
    """Move every vertex `m` inward along its own normal. Used to build the
    head clip, so a turned visor wraps at the shell edge instead of spilling
    past it."""
    n = len(pts)

    def shifted(sign):
        out = []
        for i, p in enumerate(pts):
            a, b = pts[(i - 1) % n], pts[(i + 1) % n]
            t = vnorm(vsub(b, a))
            out.append((p[0] + sign * t[1] * m, p[1] - sign * t[0] * m))
        return out

    def area(poly):
        return abs(sum(poly[i][0] * poly[(i + 1) % len(poly)][1]
                       - poly[(i + 1) % len(poly)][0] * poly[i][1]
                       for i in range(len(poly)))) / 2

    a, b = shifted(1), shifted(-1)
    return a if area(a) < area(b) else b


def circle(c, r, n=72):
    return [(c[0] + r * math.cos(2 * math.pi * i / n),
             c[1] + r * math.sin(2 * math.pi * i / n)) for i in range(n)]


def convex_hull(pts):
    """Andrew's monotone chain."""
    p = sorted(set((round(a, 4), round(b, 4)) for a, b in pts))
    if len(p) < 3:
        return p

    def half(seq):
        out = []
        for q in seq:
            while len(out) >= 2:
                (ax, ay), (bx, by) = out[-2], out[-1]
                if (bx - ax) * (q[1] - ay) - (by - ay) * (q[0] - ax) <= 0:
                    out.pop()
                else:
                    break
            out.append(q)
        return out

    return half(p)[:-1] + half(reversed(p))[:-1]


def blob(circles, n=110):
    """
    Outline of a limb described as a chain of circles: the convex hull of
    them all. Gives the mascot's rounded mitten limbs with tangent sides and
    no possibility of a self-intersecting envelope.
    """
    pts = []
    for c, r in circles:
        if r > 0.1:
            pts += circle(c, r, n)
    return convex_hull(pts)


def shrink(circles, d, offset):
    """The same chain, thinned by `d` and nudged into the light — the inner
    highlight. Circles that thin away entirely simply drop out."""
    out = [(vadd(c, offset), r - d) for c, r in circles if r - d > 2.0]
    return out or [(vadd(circles[0][0], offset), max(circles[0][1] * 0.4, 2.0))]


def _cap(centre, r, a, b, tangent, direction, n=20):
    """Arc around `centre` from point a to point b, bulging along tangent*direction."""
    if r < 0.5:
        return []
    a0 = math.atan2(a[1] - centre[1], a[0] - centre[0])
    a1 = math.atan2(b[1] - centre[1], b[0] - centre[0])
    t = vnorm(tangent)
    tm = math.atan2(t[1] * direction, t[0] * direction)
    sweep = (a1 - a0) % (2 * math.pi)
    if (tm - a0) % (2 * math.pi) > sweep:
        sweep -= 2 * math.pi
    return [(centre[0] + r * math.cos(a0 + sweep * i / n),
             centre[1] + r * math.sin(a0 + sweep * i / n)) for i in range(1, n)]


def limb(ctrl, prof, n=90):
    """
    Outline of a tapered limb: the true envelope of circles of radius prof(u)
    swept along the bezier `ctrl`. Gives clean mitten / flipper silhouettes with
    no kinks where the limb thickens or thins.
    """
    us = [i / (n - 1) for i in range(n)]
    C = [bezier(ctrl, u) for u in us]
    T = [bezier_tangent(ctrl, u) for u in us]
    R = [profile_at(prof, u) for u in us]

    sides = {}
    for s in (1, -1):
        pts = []
        for i, _u in enumerate(us):
            t = vnorm(T[i])
            speed = vlen(T[i]) or 1e-9
            nrm = (-t[1] * s, t[0] * s)
            if i == 0:
                dr = (R[1] - R[0]) / (us[1] - us[0])
            elif i == n - 1:
                dr = (R[-1] - R[-2]) / (us[-1] - us[-2])
            else:
                dr = (R[i + 1] - R[i - 1]) / (us[i + 1] - us[i - 1])
            sp = max(-0.98, min(0.98, dr / speed))
            cp = math.sqrt(1 - sp * sp)
            pts.append((C[i][0] + R[i] * (nrm[0] * cp - t[0] * sp),
                        C[i][1] + R[i] * (nrm[1] * cp - t[1] * sp)))
        sides[s] = pts

    out = list(sides[1])
    out += _cap(C[-1], R[-1], sides[1][-1], sides[-1][-1], T[-1], +1)
    out += list(reversed(sides[-1]))
    out += _cap(C[0], R[0], sides[-1][0], sides[1][0], T[0], -1)
    return out


def _quad(p0, pc, p1, n=10):
    return [bezier([p0, pc, p1], i / n) for i in range(1, n)]


def arc_band(cx, cy, ri, ro, a0, a1, corner=13.0, n=70):
    """
    Annulus segment with rounded corners — the visor.
    Angles are measured from straight down, positive towards +x.
    """
    def P(r, a):
        return (cx + r * math.sin(a), cy + r * math.cos(a))

    dao, dai = corner / ro, corner / ri
    pts = []
    for i in range(n + 1):
        pts.append(P(ro, a0 + dao + (a1 - a0 - 2 * dao) * i / n))
    pts += _quad(P(ro, a1 - dao), P(ro, a1), P(ro - corner, a1))
    pts.append(P(ri + corner, a1))
    pts += _quad(P(ri + corner, a1), P(ri, a1), P(ri, a1 - dai))
    for i in range(n + 1):
        pts.append(P(ri, a1 - dai - (a1 - a0 - 2 * dai) * i / n))
    pts += _quad(P(ri, a0 + dai), P(ri, a0), P(ri + corner, a0))
    pts.append(P(ro - corner, a0))
    pts += _quad(P(ro - corner, a0), P(ro, a0), P(ro, a0 + dao))
    return pts


# --------------------------------------------------------------------------
# transforms on point lists
# --------------------------------------------------------------------------

def centroid(pts):
    return (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))


def inset(pts, k, offset=(0.0, 0.0), about=None):
    """
    Shrink a shape towards its centroid and nudge it along the light direction.
    Painting the base shape in grey and this one in white is the whole material
    model: it produces the soft crescent that reads as a 3D shell.
    """
    c = about or centroid(pts)
    return [(c[0] + (p[0] - c[0]) * k + offset[0],
             c[1] + (p[1] - c[1]) * k + offset[1]) for p in pts]


def mirror(pts, axis=CX):
    return [(2 * axis - p[0], p[1]) for p in reversed(pts)]


def mirror_pt(p, axis=CX):
    return (2 * axis - p[0], p[1])


def translate(pts, d):
    return [vadd(p, d) for p in pts]


# --------------------------------------------------------------------------
# path emission
# --------------------------------------------------------------------------

def _resample_closed(pts, step=7.0):
    """Uniform arc-length resampling — keeps the smoothing pass from overshooting."""
    ring = list(pts) + [pts[0]]
    seg = [vlen(vsub(ring[i + 1], ring[i])) for i in range(len(ring) - 1)]
    total = sum(seg)
    count = max(16, int(round(total / step)))
    out, target, acc, i = [], 0.0, 0.0, 0
    for _ in range(count):
        while i < len(seg) and acc + seg[i] < target:
            acc += seg[i]
            i += 1
        if i >= len(seg):
            break
        t = (target - acc) / (seg[i] or 1e-9)
        out.append(vadd(ring[i], vmul(vsub(ring[i + 1], ring[i]), t)))
        target += total / count
    return out


def path_d(pts, smooth=True, step=7.0, decimals=1):
    """Closed path. `smooth` runs a Catmull-Rom pass for compact, clean curves."""
    def f(v):
        return f"{round(v, decimals):g}"

    if not smooth:
        d = f"M{f(pts[0][0])} {f(pts[0][1])}"
        d += "".join(f"L{f(p[0])} {f(p[1])}" for p in pts[1:])
        return d + "Z"

    p = _resample_closed(pts, step)
    n = len(p)
    d = f"M{f(p[0][0])} {f(p[0][1])}"
    for i in range(n):
        p0, p1 = p[i], p[(i + 1) % n]
        pm, pp = p[(i - 1) % n], p[(i + 2) % n]
        c1 = vadd(p0, vmul(vsub(p1, pm), 1 / 6))
        c2 = vsub(p1, vmul(vsub(pp, p0), 1 / 6))
        d += f"C{f(c1[0])} {f(c1[1])} {f(c2[0])} {f(c2[1])} {f(p1[0])} {f(p1[1])}"
    return d + "Z"
