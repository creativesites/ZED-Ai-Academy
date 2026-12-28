# Refined directions

Second round of art directions for the student app: Daylight, Object and After Hours. Muted, minimal, adult.
Open `index.html` through any static server. Three.js r160 loads from jsDelivr.

| File | Holds |
| --- | --- |
| `kit.js` | Materials, reflections, geometry helpers, poses |
| `people.rig.js` | Skinned character rig, expressions, clothing materials |
| `people.js` | Eight baked adults (generated, do not edit) |
| `worlds.js` | The three campuses |
| `ui.js`, `app.js`, `style.css` | App screens, interaction, tokens |
| `tools/` | Python that generated `people.js` |

## Character data

Bodies, clothes, hair and skin come from MakeHuman, released under CC0 1.0. `tools/mh.py` reads two packages:
`ara3d-data` 1.4.0 (npm, `assets/` only) and `anny` 0.6.2 (PyPI, `data/mpfb2/` only, CC0). No code or motion capture
from either package is used. Unpack them to `n/ara3d-data/` and `an/` beside the scripts, then run `python3 cast.py`
(needs numpy, Pillow and fast-simplification).

These are concept models. The Godot build needs lighter versions: they are 28k to 45k triangles each, against a 6k to 12k target.
People, classes and academies other than CreativeSites are samples.
