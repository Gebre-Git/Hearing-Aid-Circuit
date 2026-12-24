# Reference Photographs

Physical prototypes of the hearing-aid circuit. **Visual references only** — `src/data/circuitsnerd.json` remains the electrical source of truth. All repository copies are lossless JPEG metadata-stripped (`jpegtran -copy none`, zero pixel difference from originals); no EXIF/GPS data was present. Originals in `~/Downloads/` are unmodified.

| File (`docs/assets/prototype/`) | Size | Dimensions | Content | Intended use |
|---|---|---|---|---|
| `breadboard-overhead-two-dip-ics-and-capacitors.jpg` | 123,744 B | 960×1280 | Overhead view of the 30-column breadboard: both DIP ICs straddling the trough, 100 µF electrolytics, jumper wiring, power rails. | Breadboard proportions, IC placement, cap orientation, wiring routes for 3D modeling. |
| `breadboard-angle-speaker-and-capacitors.jpg` | 130,399 B | 1280×960 | Oblique view showing the blue-backed round speaker at lower left, blue-side KY-038 module, both ICs and central capacitors. | Speaker form factor and blue module backside/potentiometer detail for 3D modeling. |
| `breadboard-front-ky038-mic-module-and-ics.jpg` | 115,655 B | 960×1280 | Low-angle front view with the red KY-038 microphone module upright (silver electret capsule, `AO`/`G`/`+5`/`DO` pins), blue speaker housing, two ICs and electrolytics. | KY-038 red PCB, capsule, pin header and component height reference for 3D modeling; candidate hero image for future README. |
| `breadboard-rotated-ky038-module-and-rails.jpg` | 113,355 B | 960×1280 | Rotated overhead view showing the blue-side KY-038 module with mic capsule, two central 100 µF caps, ICs, resistors and red/blue power rails. | Top-down layout and rail/capacitor placement cross-check for 3D modeling. |

## Excluded

- `~/Downloads/circuit2.jpg` is **not** included in this repository: a recognizable bystander's face appears blurred in the background. It is retained only in Downloads as a private original.

## Privacy / publishing checks

- No faces, names, ID badges, documents or readable private information appear in the four included photos; background people are cropped or out of focus (hands/torso only).
- No EXIF, GPS or device metadata in any repository copy (JFIF only).
- Component markings and jumper colors remain at full original resolution for visual modeling.
