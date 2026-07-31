#!/usr/bin/env python3
"""
Alpha mascot — pose library builder.

Generates every pose in mascot/ from one parametric rig, so the whole set
shares a single identity: same shell, same visor arc, same antenna, same
proportions, same light direction.

    python3 build.py

Writes  source/svg/*.svg  ->  ../*.png  plus ../contact-sheet.png
Requires: pillow, cairosvg  (see README).
"""

import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rig import (  # noqa: E402
    STAGE, CX, BODY_TOP, BODY_BOT, VISOR_CX, VISOR_CY, VISOR_RI, VISOR_RO,
    VISOR_HALF, ANTENNA_C, ANTENNA_R,
    INK, VISOR_RIM,
    body_outline, offset_polygon, blob, shrink, arc_band, inset, mirror_pt,
    path_d, vadd, vmul,
)

HERE = os.path.dirname(os.path.abspath(__file__))
SVG_DIR = os.path.join(HERE, "svg")
OUT_DIR = os.path.abspath(os.path.join(HERE, ".."))

# global key light, upper-left
LIGHT = (-0.48, -0.88)


# --------------------------------------------------------------------------
# limb authoring
# --------------------------------------------------------------------------

def flip(circles):
    """Mirror a limb across the body centre line. Only the geometry mirrors —
    the light is authored in stage space, so it never flips with it."""
    return [(mirror_pt(c), r) for c, r in circles]


# --------------------------------------------------------------------------
# svg pieces
# --------------------------------------------------------------------------

_uid = [0]


def _next_id(prefix):
    _uid[0] += 1
    return f"{prefix}{_uid[0]}"


def shell(base_pts, core_pts, stroke=4.6, step=9.0):
    """
    The material model, used for every white part:
      grey base  +  white core shifted towards the light  +  contour line.
    The offset core is what produces the soft dimensional crescent; it is the
    same trick the official render uses, so every pose stays on-material.
    The base outline is emitted once and re-used for the contour.
    """
    pid = _next_id("s")
    # the shared path carries no paint of its own — a <use> cannot override
    # fill or stroke that the referenced element sets directly
    return (
        f'<defs><path id="{pid}" d="{path_d(base_pts, True, step)}"/></defs>'
        f'<use href="#{pid}" xlink:href="#{pid}" fill="url(#gShade)"/>'
        f'<path d="{path_d(core_pts, True, step)}" fill="url(#gShell)"/>'
        f'<use href="#{pid}" xlink:href="#{pid}" fill="none" stroke="{INK}"'
        f' stroke-width="{stroke}" stroke-linejoin="round"/>'
    )


def limb_part(circles, rim=0.28, stroke=4.6):
    """
    A limb plus its inner highlight. Rim thickness scales with the limb's own
    girth, so a slim pointing arm and a fat resting flipper carry the same
    proportional shading.
    """
    rmax = max(r for _c, r in circles)
    d = min(rim * rmax, 24.0)
    off = vmul(LIGHT, 0.82 * d)
    # denser sampling on small parts, where a coarse chord would be visible
    step = 5.0 if rmax < 40 else 10.0
    return shell(blob(circles), blob(shrink(circles, d, off)),
                 stroke=stroke, step=step)


def body_fill():
    """Shell without its contour — the contour is redrawn after the visor so a
    turned visor can run right up to the head edge and still be clipped by it."""
    base = body_outline()
    core = inset(base, 0.942, vmul(LIGHT, 11.0),
                 about=(CX, (BODY_TOP + BODY_BOT) / 2))
    return (f'<use href="#shell" xlink:href="#shell" fill="url(#gShade)"/>'
            f'<path d="{path_d(core, True, 12.0)}" fill="url(#gShell)"/>')


def body_line():
    return ('<use href="#shell" xlink:href="#shell" fill="none"'
            f' stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>')


NECK = [((CX, BODY_TOP + 16), 22.0), ((CX, 212.0), 14.0)]


def neck_part():
    """Drawn behind the shell so only the short stalk shows."""
    return limb_part(NECK, rim=0.22, stroke=4.2)


def ball_part():
    return limb_part([(ANTENNA_C, ANTENNA_R)], rim=0.20, stroke=4.4)


def visor_svg(rot=0.0, dy=0.0):
    """Annulus-segment visor. `rot` swings it around the head to aim the gaze."""
    a = math.radians(rot)
    cy = VISOR_CY + dy
    band = arc_band(VISOR_CX, cy, VISOR_RI, VISOR_RO, -VISOR_HALF + a, VISOR_HALF + a)
    glint = arc_band(VISOR_CX, cy, VISOR_RI + 9, VISOR_RI + 27,
                     -VISOR_HALF + a + 0.10, VISOR_HALF + a - 0.06, corner=8)
    deep = arc_band(VISOR_CX, cy, VISOR_RO - 20, VISOR_RO - 3,
                    -VISOR_HALF + a + 0.05, VISOR_HALF + a - 0.05, corner=8)
    vid = _next_id("v")
    return (
        f'<defs><path id="{vid}" d="{path_d(band, smooth=False)}"/></defs>'
        '<g clip-path="url(#head)">'
        f'<use href="#{vid}" xlink:href="#{vid}" fill="none"'
        f' stroke="#E9ECEE" stroke-width="10" stroke-linejoin="round"/>'
        f'<use href="#{vid}" xlink:href="#{vid}" fill="url(#gVisor)"'
        f' stroke="{VISOR_RIM}" stroke-width="5" stroke-linejoin="round"/>'
        f'<path d="{path_d(deep, smooth=False)}" fill="url(#gVisorDeep)"/>'
        f'<path d="{path_d(glint, smooth=False)}" fill="url(#gGlint)"/>'
        '</g>'
    )


HEAD_CLIP = path_d(offset_polygon(body_outline(), 11.0), True, 14.0)
SHELL_D = path_d(body_outline(), True, 12.0)

DEFS = f"""<defs>
  <path id="shell" d="{SHELL_D}"/>
  <clipPath id="head"><path d="{HEAD_CLIP}"/></clipPath>
  <linearGradient id="gShell" gradientUnits="userSpaceOnUse" x1="0" y1="150" x2="0" y2="900">
    <stop offset="0" stop-color="#FFFFFF"/><stop offset="0.62" stop-color="#FAFBFB"/>
    <stop offset="1" stop-color="#EDEFF0"/>
  </linearGradient>
  <linearGradient id="gShade" gradientUnits="userSpaceOnUse" x1="0" y1="150" x2="0" y2="900">
    <stop offset="0" stop-color="#DCE0E2"/><stop offset="1" stop-color="#B3BABE"/>
  </linearGradient>
  <linearGradient id="gVisor" gradientUnits="userSpaceOnUse" x1="0" y1="330" x2="0" y2="470">
    <stop offset="0" stop-color="#1470BE"/><stop offset="1" stop-color="#0D5E9F"/>
  </linearGradient>
  <linearGradient id="gVisorDeep" gradientUnits="userSpaceOnUse" x1="0" y1="380" x2="0" y2="450">
    <stop offset="0" stop-color="#08416F" stop-opacity="0"/>
    <stop offset="1" stop-color="#08416F" stop-opacity="0.34"/>
  </linearGradient>
  <linearGradient id="gGlint" gradientUnits="userSpaceOnUse" x1="330" y1="0" x2="700" y2="0">
    <stop offset="0" stop-color="#8FC4EA" stop-opacity="0.12"/>
    <stop offset="0.55" stop-color="#B7DAF3" stop-opacity="0.42"/>
    <stop offset="0.92" stop-color="#DCEDFB" stop-opacity="0.80"/>
    <stop offset="1" stop-color="#DCEDFB" stop-opacity="0.30"/>
  </linearGradient>
</defs>"""


# --------------------------------------------------------------------------
# poses
# --------------------------------------------------------------------------

# Every limb is a chain of circles: (centre, radius), root first. The root
# always sits fully hidden inside the shell, so a limb reads as a rounded form
# emerging from behind the body — the way the official render is built — and
# never as a shape stuck on top. Left side only; right sides are flip()ed.

# used only by extended gestures, where the limb has to bridge open space
ARM_ROOT = ((430, 470), 58)

# Resting limbs, matched to the official PNG's silhouette. They overlap the
# shell directly, so no root circle is needed — exactly like the original,
# where the limbs are rounded forms half-hidden behind the egg.
NEUTRAL_ARM = [((350, 512), 130)]
NEUTRAL_LEG = [((360, 748), 90)]
# slimmer resting arm, for the side that is not gesturing
RELAXED_ARM = [((364, 510), 120)]
TUCKED_LEG = [((380, 740), 84)]


def pose_neutral():
    return dict(
        arms_back=[NEUTRAL_ARM, flip(NEUTRAL_ARM)],
        legs=[NEUTRAL_LEG, flip(NEUTRAL_LEG)],
    )


def pose_presenting():
    # both arms sweep wide and open, low, framing the space beside the mascot
    left = [ARM_ROOT, ((262, 524), 80)]
    return dict(
        arms_back=[left, flip(left)],
        legs=[NEUTRAL_LEG, flip(NEUTRAL_LEG)],
    )


def pose_guiding_left():
    # the lead arm reaches out at chest height, well clear of the visor
    lead = [ARM_ROOT, ((228, 516), 72)]
    return dict(
        arms_back=[lead, flip(RELAXED_ARM)],
        legs=[NEUTRAL_LEG, flip(NEUTRAL_LEG)],
        tilt=-4.0,
        visor_rot=-9.0,
    )


def pose_guiding_right():
    # geometry mirrored, lighting is not: the gradients and the offset core
    # are authored in stage space, so the key light stays upper-left.
    lead = flip([ARM_ROOT, ((228, 516), 72)])
    return dict(
        arms_back=[RELAXED_ARM, lead],
        legs=[NEUTRAL_LEG, flip(NEUTRAL_LEG)],
        tilt=4.0,
        visor_rot=9.0,
    )


def pose_peeking():
    # cropped at the canvas bottom so the mascot reads as rising from behind a
    # section edge, hands up on either side just above that edge
    left = [ARM_ROOT, ((312, 522), 72)]
    return dict(
        height=620,
        arms_back=[left, flip(left)],
        legs=[],
        tilt=-4.0,
        visor_rot=-2.0,
    )


def pose_thinking():
    # one hand up beside the visor, weight settled onto one side, gaze tipped
    hand = [ARM_ROOT, ((318, 496), 48), ((330, 362), 62)]
    return dict(
        arms_back=[hand, flip(RELAXED_ARM)],
        legs=[NEUTRAL_LEG, flip(TUCKED_LEG)],
        tilt=-4.5,
        visor_rot=-5.0,
        visor_dy=6.0,
    )


def pose_celebrating():
    left = [ARM_ROOT, ((296, 318), 76)]
    return dict(
        arms_back=[left, flip(left)],
        legs=[TUCKED_LEG, flip(TUCKED_LEG)],
        lift=-14.0,          # subtle hop
    )


POSES = [
    ("neutral", pose_neutral, "calm front-facing default"),
    ("presenting", pose_presenting, "opens both arms toward adjacent content"),
    ("guiding-left", pose_guiding_left, "directs attention to its left"),
    ("guiding-right", pose_guiding_right, "directs attention to its right"),
    ("peeking", pose_peeking, "rises from behind a section edge"),
    ("thinking", pose_thinking, "hand up beside the visor, reflective"),
    ("celebrating", pose_celebrating, "restrained arms-up moment"),
]


# --------------------------------------------------------------------------
# assembly
# --------------------------------------------------------------------------

def build_svg(pose):
    h = pose.get("height", STAGE)
    tilt = pose.get("tilt", 0.0)
    lift = pose.get("lift", 0.0)

    def limbs(specs):
        return "".join(limb_part(s) for s in specs)

    parts = [
        limbs(pose.get("legs", [])),
        limbs(pose.get("arms_back", [])),
        neck_part(),
        body_fill(),
        visor_svg(pose.get("visor_rot", 0.0), pose.get("visor_dy", 0.0)),
        body_line(),
        ball_part(),
        limbs(pose.get("arms_front", [])),
    ]

    inner = "".join(parts)
    g = f'<g transform="translate(0 {lift:g}) rotate({tilt:g} {CX:g} 700)">{inner}</g>'
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg"'
        f' xmlns:xlink="http://www.w3.org/1999/xlink" width="{STAGE}" height="{h}" '
        f'viewBox="0 0 {STAGE} {h}">{DEFS}{g}</svg>'
    )


# --------------------------------------------------------------------------
# contact sheet
# --------------------------------------------------------------------------

FONTS = ["/System/Library/Fonts/Supplemental/Arial.ttf",
         "/System/Library/Fonts/Helvetica.ttc",
         "/Library/Fonts/Arial.ttf"]
FONTS_BOLD = ["/System/Library/Fonts/Supplemental/Arial Bold.ttf",
              "/System/Library/Fonts/Helvetica.ttc"]


def _font(size, bold=False):
    from PIL import ImageFont
    for path in (FONTS_BOLD if bold else FONTS):
        try:
            return ImageFont.truetype(path, size)
        except OSError:
            continue
    return ImageFont.load_default()


def _scaled(name, sc):
    from PIL import Image
    art = Image.open(os.path.join(OUT_DIR, name + ".png")).convert("RGBA")
    return art.resize((round(art.width * sc), round(art.height * sc)),
                      Image.LANCZOS)


def contact_sheet():
    """One sheet showing every pose on light and on brand blue."""
    from PIL import Image, ImageDraw

    cols, cell, pad = 4, 380, 40
    head, strip = 130, 250
    rows = (len(POSES) + cols - 1) // cols
    W = cols * cell
    H = head + rows * cell + strip

    sheet = Image.new("RGB", (W, H), (255, 255, 255))
    d = ImageDraw.Draw(sheet)
    d.text((pad, 44), "Alpha — mascot pose library", font=_font(38, True),
           fill=(24, 32, 40))
    d.text((pad, 92), "one rig, one identity, seven roles",
           font=_font(21), fill=(122, 132, 140))

    for i, (name, fn, desc) in enumerate(POSES):
        cropped = fn().get("height", STAGE) != STAGE
        cx, cy = (i % cols) * cell, head + (i // cols) * cell
        card = (cx + 14, cy + 6, cx + cell - 14, cy + cell - 92)
        d.rounded_rectangle(card, 22, fill=(246, 248, 249))
        # one scale for every pose, so the character is the same size throughout
        sc = min(card[2] - card[0] - 40, card[3] - card[1] - 40) / STAGE
        art = _scaled(name, sc)
        # a cropped pose is meant to sit flush against a boundary — show it so
        top = (card[3] - art.height if cropped
               else card[1] + (card[3] - card[1] - art.height) // 2)
        sheet.paste(art, (card[0] + (card[2] - card[0] - art.width) // 2, top), art)
        d.text((cx + 22, cy + cell - 78), name, font=_font(23, True),
               fill=(24, 32, 40))
        d.text((cx + 22, cy + cell - 46), desc, font=_font(18),
               fill=(122, 132, 140))

    # contrast check: the same set on a saturated brand background
    y0 = head + rows * cell
    d.rectangle((0, y0, W, H), fill=(15, 105, 180))
    slot = W // len(POSES)
    sc = min(slot - 34, strip - 60) / STAGE
    for i, (name, fn, _desc) in enumerate(POSES):
        cropped = fn().get("height", STAGE) != STAGE
        art = _scaled(name, sc)
        top = H - art.height if cropped else y0 + (strip - art.height) // 2
        sheet.paste(art, (i * slot + (slot - art.width) // 2, top), art)

    path = os.path.join(OUT_DIR, "contact-sheet.png")
    sheet.save(path)
    print("built contact-sheet.png")
    return path


def main():
    import cairosvg
    os.makedirs(SVG_DIR, exist_ok=True)
    for name, fn, _desc in POSES:
        pose = fn()
        svg = build_svg(pose)
        with open(os.path.join(SVG_DIR, name + ".svg"), "w") as f:
            f.write(svg)
        png_path = os.path.join(OUT_DIR, name + ".png")
        cairosvg.svg2png(bytestring=svg.encode(), write_to=png_path,
                         output_width=STAGE, output_height=pose.get("height", STAGE))
        print("built", name + ".png")
    contact_sheet()


if __name__ == "__main__":
    main()
