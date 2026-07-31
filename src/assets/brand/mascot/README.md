# Alpha — mascot pose library

Seven poses of the Alpha mascot, generated from one parametric rig so the whole
set reads as the same character rather than seven drawings of a similar robot.

The canonical identity reference is `../friendly_white_robot_mascot.png`. The
body curve, visor arc, antenna and limb silhouettes here were measured off it —
`neutral.png` reproduces its silhouette closely and is the anchor the other six
hang off. Keep the original where it is; it stays the reference the set is
checked against.

![contact sheet](contact-sheet.png)

## The set

| Asset | Reads as | Use for |
| --- | --- | --- |
| `neutral.png` | calm, front-facing, arms at rest | quiet guidance, general welcome, low-intensity informational moments |
| `presenting.png` | both arms swept wide and open | employer contribution, major account value, milestone or benefit reveal |
| `guiding-left.png` | one arm reaching out to its left, head turned to follow | recommendations, next steps, explanatory content, CTA guidance — for content sitting to the **left** of the mascot |
| `guiding-right.png` | the same gesture aimed right | as above, for content sitting to the **right** |
| `peeking.png` | rising from behind a horizontal edge, hands up either side | section transitions, playful reveals, empty states, onboarding |
| `thinking.png` | one hand up beside the visor, weight settled, gaze tipped down | assumptions, planning tools, calculations, loading / processing |
| `celebrating.png` | arms up and open, a small hop | onboarding complete, milestone reached, successful calculation or plan update |

## Using them

**Canvas.** Every pose is 1024 × 1024 with the mascot's *body* in the same
place, so you can swap one for another and nothing jumps. Gesturing arms extend
into the surrounding margin, which is why the poses are not individually
trimmed — trimming them would break that alignment.

`peeking.png` is the exception: 1024 × 620, deliberately cut flat at the bottom
edge. Set it flush against a section boundary (`display:block` at the bottom of
the section above, or as the top of the section below) and the crop reads as
intentional. Do not centre it in a box with space underneath.

**Size.** Tuned to hold up between 120 px and 220 px wide, which is the range
these are most likely to be used at. They stay clean well above that. Below
about 100 px the visor gaze and the hand positions stop reading — use `neutral`
there, or the SVG at a larger size.

**Backgrounds.** Transparent, no baked shadow, no container. They are drawn with
a soft grey contour and internal shading, so the white body stays legible on
white and on light greys as well as on saturated brand colour. Nothing was added
behind the character to solve contrast.

**Nothing is baked in.** No numbers, charts, labels, UI chrome or backgrounds
appear in any asset. `presenting` opens toward a space; whatever fills that
space is the interface's job.

## Identity rules

Every pose shares, unchanged:

- the rounded white egg body, at fixed proportions
- the blue visor — a true annulus segment, same radii and thickness in all seven
- the antenna: same ball, same stalk, same position
- the same material logic — grey base, white core shifted toward a key light at
  upper-left, soft grey contour
- the same limb vocabulary: rounded forms half-hidden behind the shell

Things to keep true if the set is ever extended:

- **Never mirror a whole pose.** `guiding-right` is `guiding-left` with the
  *geometry* mirrored only; the light and the shading offsets are authored in
  stage space and stay upper-left. Flipping the finished PNG would light the
  character from the wrong side.
- **Keep gestures clear of the visor.** The visor is nearly as wide as the head.
  Extended arms sit at chest height or sweep wide past the head — never across
  the face.
- **Body tilt stays under ~5°.** Beyond that the character stops looking like
  itself.
- **No face, no fingers, no clothing, no accessories, no recolouring.** The
  visor is the whole expression; gaze is conveyed by rotating it within the head
  (it clips at the head edge, which reads as wrapping), not by adding features.

## Rebuilding / adding poses

`source/` holds the generator. The PNGs and SVGs are outputs — edit the
generator, not them.

```bash
python3 -m venv .venv && .venv/bin/pip install pillow cairosvg
.venv/bin/python source/build.py
```

- `source/rig.py` — traced proportions, the palette, and the geometry
  primitives (egg shell, annulus-segment visor, convex-hull limbs, path output).
- `source/build.py` — the material model, the SVG assembly, and one small
  function per pose. Adding a pose means adding a `pose_*()` function and an
  entry in `POSES`.
- `source/svg/` — generated SVGs, one per pose. Use these if you need a pose at
  arbitrary size or want to animate it; they carry the same geometry as the PNGs.

A pose is described almost entirely by circles. Each limb is a chain of
`((x, y), radius)`, hulled together; the first circle sits hidden inside the
shell so the limb reads as emerging from behind the body rather than stuck on
top. That constraint is what keeps new poses on-model.
