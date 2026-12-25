# Deterministic Physical Placement Plan (Stage 4A)

Generated from the immutable `src/data/circuitsnerd.json` by `src/utils/physicalPlacement.ts` (`buildPhysicalPlacement`). Calculations only — the rendered scene is unchanged. All coordinates and spans are millimeters (mm); Y = 0 is the backing underside, insertion plane Y = 9.5 mm.

## Coverage

26 objects resolved exactly once: 1 breadboard, 2 DIP-8 ICs, 10 resistors, 7 electrolytic capacitors, 3 ceramic capacitors, 1 KY-038, 1 four-AA holder, 1 loudspeaker. No preview samples or invented parts.

## Complete component placement table

`Original` = electrical endpoints from `mounted` or original wire records; `Selected` = physical insertion holes (or off-board pose). Component polarity is preserved. Elevation is the body base/disc-center height above the insertion plane; tilt is radians.

| ID | Type (value) | Original endpoints | Selected physical holes / pose | Elev. mm | Tilt rad | Rot | Lead span | Source |
|---|---|---|---|---:|---:|---:|---:|---|
| `c_1` | breadboard (—) | — | origin, Y = 0 backing underside | — | — | 0° | — | board |
| `c_2` | lm386 (—) | byp=E10, g1=F9, g8=E9, gnd=F12, inn=F10, inp=F11, out=E12, vs=E11 | byp=E10, g1=F9, g8=E9, gnd=F12, inn=F10, inp=F11, out=E12, vs=E11 | 3 | 0 | 0° | — | fixed-dip |
| `c_3` | opamp (—) | gnd=F28, n1=F26, n2=E27, out1=F25, out2=E26, p1=F27, p2=E28, vcc=E25 | gnd=F28, n1=F26, n2=E27, out1=F25, out2=E26, p1=F27, p2=E28, vcc=E25 | 3 | 0 | 0° | — | fixed-dip |
| `c_9` | resistor (10 kΩ) | p1=tp_2, p2=B3 | p1=tp_2, p2=B3 | 2.4 | 0 | 90° | 12.76 mm | mounted |
| `c_13` | resistor (10 kΩ) | p1=E3, p2=bn_1 | p1=E3, p2=bn_1 | 2.4 | 0 | 90° | 28.20 mm | wire-derived |
| `c_16` | capacitor (10 µF) | neg=C3, pos=C2 | neg=C3, pos=C2 | 3 | 0.15 | 0° | — | wire-derived |
| `c_18` | resistor (10 kΩ) | p1=H3, p2=bp_2 | p1=H3, p2=bp_2 | 5.2 | 0 | 90° | 12.76 mm | mounted |
| `c_20` | snd_ky038 (—) | ao=G5, gnd=tn_4, vcc=tp_3 | ao=H5, gnd=H6, vcc=H7, do=H8 | 3 | 0 | 0° | — | mounted |
| `c_27` | capacitor (10 µF) | neg=E5, pos=E4 | neg=E5, pos=E4 | 3 | 0 | 0° | — | mounted |
| `c_28` | resistor (100 kΩ) | p1=H4, p2=bp_3 | p1=H4, p2=bp_3 | 2.4 | 0 | 90° | 12.76 mm | mounted |
| `c_30` | resistor (47 kΩ) | p1=G26, p2=G25 | p1=G26, p2=J25 | 2.4 | 0 | 180° | 8.03 mm | equivalent-substitution |
| `c_33` | resistor (1 kΩ) | p1=I30, p2=H26 | p1=I30, p2=H26 | 2.4 | 0 | 180° | 10.47 mm | wire-derived |
| `c_36` | capacitor (10 µF) | neg=bn_28, pos=H30 | neg=bn_28, pos=H30 | 3 | 0 | 0° | — | wire-derived |
| `c_39` | capacitor (10 µF) | neg=I21, pos=I25 | neg=I21, pos=I25 | 3 | 0 | 0° | — | wire-derived |
| `c_41` | ceramic (unknown) | neg=F21, pos=F20 | neg=F21, pos=F20 | 5.4 | 0 | 0° | — | mounted |
| `c_43` | resistor (47 kΩ) | p1=bp_19, p2=H20 | p1=bp_19, p2=H20 | 2.4 | 0 | 270° | 12.76 mm | mounted |
| `c_44` | resistor (47 kΩ) | p1=G16, p2=G20 | p1=G16, p2=G20 | 2.4 | 0 | 0° | 10.16 mm | mounted |
| `c_45` | ceramic (10 nF) | neg=J16, pos=J15 | neg=J16, pos=J15 | 5.4 | 0.08 | 0° | — | mounted |
| `c_48` | resistor (10 kΩ) | p1=D27, p2=A26 | p1=D27, p2=A26 | 2.4 | 0 | 180° | 8.03 mm | wire-derived |
| `c_49` | resistor (10 kΩ) | p1=B26, p2=bp_21 | p1=B26, p2=bp_25 | 5.4 | 0 | 180° | 33.04 mm | equivalent-substitution |
| `c_54` | capacitor (10 µF) | neg=G11, pos=D26 | neg=-, pos=D26 | 3 | 0 | 0° | — | wire-derived |
| `c_60` | ceramic (unknown) | neg=B11, pos=D9 | neg=A11, pos=A9 | 5.4 | 0 | 180° | — | equivalent-substitution |
| `c_63` | capacitor (100 µF) | neg=A13, pos=A12 | neg=A13, pos=A12 | 3 | 0.13 | 0° | — | wire-derived |
| `c_64` | capacitor (100 µF) | neg=C13, pos=C12 | neg=E13, pos=D12 | 5.2 | -0.13 | 0° | — | equivalent-substitution |
| `c_65` | speaker (—) | neg=tn_19, pos=E13 | neg=-, pos=- | 3 | 0 | 0° | — | external-pose |
| `c_70` | aa_holder (—) | neg=tn_1, pos=tp_1 | neg=-, pos=- | 3 | 0 | 90° | — | external-pose |

## Equivalent-hole substitutions

Every substitution preserves `terminalStripId()` (same column strip or same continuous rail) and is verified with `equivalentHoles()`; no connectivity is changed.

| Subject | Original → Selected | Reason |
|---|---|---|
| `w_46.from` | J15 → F15 | Frees J15 shared by mounted `c_45.pos` and jumper `w_46`; column 15 lower strip. |
| `w_66.to` | E13 → C13 | Frees E13 for `c_64.neg`; clears both 100 µF cans; column 13 upper strip. |
| `c_30.p2` (`w_32.to`) | G25 → J25 | Original G26/G25 span 2.54 mm < 7.6 mm minimum; G26/J25 = 8.03 mm; column 25 lower strip; F26 (DIP pin) untouched. |
| `c_49.p2` (`w_53.to`) | bp_21 → bp_25 | Moves resistor body clear of `c_39` 10 µF can; same continuous bp rail. |
| `c_60.pos` (`w_62.to`) | D9 → A9 | Moves ceramic disc clear of `c_64` 100 µF can; column 9 upper strip. |
| `c_60.neg` (`w_61.to`) | B11 → A11 | Same strip; balances disc at A9/A11 (5.08 mm). |
| `c_64.pos` (`w_77.to`) | C12 → D12 | Staggers 100 µF can clear of `c_63`; column 12 upper strip. |
| `c_64.neg` (`w_78.to`) | C13 → E13 | Staggers 100 µF can clear of `c_63`; column 13 upper strip. |

## Known constraints resolved

- **c_30:** G26/J25 = 8.032 mm ≥ 7.6 mm. Body clearance: 0.43 mm to `c_33`, 1.95 mm to `c_39`, and clear of the `c_3` DIP exclusion box. F26 is reserved by the DIP pin `c_3.n1`.
- **c_63 / c_64:** original centers 5.08 mm apart with 6.3 mm cans overlap. Selected `c_63` A12/A13 (elevation 3 mm, tilt +0.13 rad) and `c_64` D12/E13 (elevation 5.2 mm, tilt -0.13 rad) give 7.62 mm center separation (1.32 mm clearance) and vertical clearance above the LM386 lid (base at Y = 14.7 mm vs. lid top 13.34 mm). Tilt alone cannot fix adjacent-column overlap because mid-height centers remain 5.08 mm apart.
- **c_20 (direct upright mount):** header order AO/G/+/DO maps to H5/H6/H7/H8, matching `headerAnchors()` and the photographed silkscreen. Pose translation (-22.86, 11.9, 5.09) mm; pin tips reach Y = 5.9 mm (3.6 mm insertion into 4.8 mm deep sockets). H4 is avoided (`c_28.H4`); H5–H8/I6/I7 are single-occupancy.
  - AO at H5 shares column 5 lower strip with G5, so `w_26` is realized internally with **no redundant insulated wire** (trace `c_w_26`, kind `internal-strip`).
  - GND at H6 shares column 6 lower strip with I6; jumper `j_w_25` I6→tn_4 realizes `w_25`.
  - VCC at H7 shares column 7 lower strip with I7; jumper `j_w_24` I7→tp_3 realizes `w_24`.
  - DO at H8 is inserted in an isolated column 8 lower strip with no wire or jumper.
  - Mechanical: PCB x [-30.16, -15.56], z [3.84, 5.09], y [11.9, 45.9] mm; 0.24 mm z-gap to LM386 exclusion box (2.34 mm x-overlap, 1.44 mm y-overlap); header housing z [5.15, 7.67]; trimmer y [24.83, 34.77]; capsule center (-22.86, 40.54, 10.14), radius 4.8 mm. No body intersections reported.
  - The 24 mm header-pin spacing (4 × 2.54 mm) and upright orientation follow `ky038/spec.ts`; no module rotation is applied.
- **c_27:** mounted E4/E5 retained; w_81 (E4→F5) and w_82 (E5→F4) flagged `c27-trough-crossing` for Stage 5 insulated over/under routing.
- **c_54:** pos at D26; neg lead terminates at elevated splice anchor (22.51, 10.8, -6.35) mm above the board, where insulated extension `w_56` will join in Stage 5 to reach G11 (40.16 mm radial stretch avoided). One additional physical conductor `ext_c_54_neg_lead` records the cap-lead-to-splice segment.
- **c_45 / J15:** `c_45.pos` stays at mounted J15; `w_46` moved to F15, eliminating shared physical occupancy (J15 now single occupant).
- **c_18 / c_13 / c_28:** `c_18` elevated 5.2 mm to clear the long resistor bodies of `c_13` and `c_28` vertically (0.36 mm gap).
- **c_49:** B26 + bp_25 at elevation 5.4 mm clears `c_39` (3.90 mm horizontal) and passes over the `c_3` DIP lid (0.34 mm vertical).

## Conductor classification (43 source wires + 1 extension)

| Kind | Count | Traceability |
|---|---:|---|
| Breadboard jumpers | 10 | `j_w_12`, `j_w_17`, `j_w_29`, `j_w_46` (F15), `j_w_47`, `j_w_57`, `j_w_58`, `j_w_59`, `j_w_68`, `j_w_69` |
| Direct component leads | 23 | `c_w_*` for mounted passives, DIP pins, and unmounted passives (including `c_54.pos`) |
| External device cables | 4 | `c_65.pos`→C13, `c_65.neg`→tn_19, `c_70.pos`→tp_1, `c_70.neg`→tn_1 |
| KY-038 board jumpers | 2 | `j_w_25` I6→tn_4, `j_w_24` I7→tp_3 |
| Internal-strip traces | 1 | `c_w_26` (`w_26`): AO at H5 reaches G5 via column 5 lower strip (no physical insulated conductor) |
| Mounted component extensions | 2 | `c_27` w_81 E4→F5, w_82 E5→F4 (crossing group) |
| Extensions | 2 | `c_w_56` (`c_54.neg`→G11) + additional `ext_c_54_neg_lead` (elevated cap lead splice) |
| **Total conductor records** | **44** | All 43 source wire IDs accounted for +1 `ext_c_54_neg_lead`; 43 physical conductors (`w_26` internal strip) |

## Collision diagnostics

`validatePlacement()` reports **0 errors and 0 warnings**: duplicate physical sockets and rail aliases, minimum resistor spans (≥7.6 mm), capacitor body clearance (0.3 mm margin), DIP exclusion boxes (9.66 × 6.34 × 3.84 mm + margin), oriented KY-038 PCB/header/trimmer/capsule boxes, lead-vs-unrelated-body intersections, external-box/breadboard clearance, body-below-board, and finite anchors/transforms.

Mechanical checks: `c_64` base Y = 14.7 mm clears LM386 lid (13.34 mm) by 1.36 mm and its pos lead D12 is 2.54 mm from LM386 pin E12 on the same N3 strip; `c_30` body clears `c_33` by 0.43 mm, `c_39` by 1.95 mm, and the `c_3` DIP box; `c_54.neg` has no direct socket insertion and joins `w_56` above the board; `c_49` 33.04 mm span gives ~13.36 mm straight leads (≤45 mm threshold) and 0.34 mm vertical clearance over the `c_3` lid. All reserved jumper sockets (F15, C13, I6, I7) are single-occupancy.

Approximations: tilted-cylinder and capsule separations are sampled at 13 points along the body axis (1 mm steps); resistor bodies use the 6.32 mm envelope from `passives.ts`, electrolytics use radii 2.45/3.15 mm and heights 9/11.6 mm, ceramics use a 2.66 mm radius disc; KY-038 parts use axis-aligned boxes in the mount frame (capsule approximated as a box). Insulated jumper mutual intersections and the exact `c_54` splice tube are deferred to Stage 5.

## Electrical equivalence

`electricalEquivalence()` independently reconstructs pin groups from the physical plan (breadboard strips/rails, selected direct holes, jumpers, internal strip trace, extensions) and compares exact pin memberships with `buildNetlist(circuitData)` plus the direct-mounted 4th header pin: **64 physical pins (16 DIP + 40 passive + 4 KY-038 + 2 battery + 2 speaker), 0 mismatches**. Earlier 63-pin count omitted `c_20.do` because that pin is not present in `circuitsnerd.json`; it is now included as an isolated singleton (`c_20.do` at H8). Intentionally isolated pins: `c_16.pos`, `c_18.p1`, `c_2.g1`, `c_2.byp`, `c_20.do`. No new shorts, lost connections, polarity reversals, or unintended joins.

Pre-existing electrical design issues remain documented, not repaired: those five isolated pins; unknown `c_41`/`c_60` capacitance; possible `c_27` electrolytic polarity uncertainty; `bp_*` is a ~3 V bias rail.

## Remaining uncertainties

- The upright KY-038 PCB rests on its bent header pins inserted into H5–H8; mechanical stability of the tall PCB/capsule is inferred from the prototype photo (no bracket modeled).
- The 0.24 mm z-gap between the KY-038 PCB and LM386 exclusion box is tight; final tube/body detailing should preserve it.
- `c_27` trough-crossing jumpers require insulated crossing geometry in Stage 5.
- Long direct leads (`c_13` 28.20 mm, `c_49` 33.04 mm) are within the 45 mm feasibility threshold but should be formed with realistic bends in Stage 5.
- The 0.34 mm vertical clearance between `c_49` and the `c_3` DIP lid, and 0.54 mm horizontal clearance between `c_60` and `c_63`, are tight; final wire/lead tubes may need local route refinement.

## Stage 5 — rendered wiring

The placement tables above describe the Stage 4A plan. Stage 5 reuses the assembly's plan and poses.
The 19 insulated routes comprise the ten board jumpers listed above, two KY-038 jumpers,
four external cables, two mounted extensions and one splice extension. The 23 direct leads,
internal AO strip and existing elevated metal lead are excluded. Each merged finish retains
face ranges with the original conductor, source IDs and resolved physical terminals.

- The only additional socket choices are D4 for the E4 positive strip of `c_27` (`w_81` to F5)
  and D5 for its E5 negative strip (`w_82` to F4). The capacitor stays in E4/E5. The violet
  run rises to Y = 13.8 mm over the green run at Y = 11.35 mm in the trough.
- `w_56` leaves the existing elevated `c_54.neg` anchor inside a 2.2 mm heat-shrink sleeve
  and steps above `w_47` before entering G11. `w_46` starts at F15. The long orange jumper
  passes above the return lead of `c_49` on the bias side.
- I6 → tn_4 and I7 → tp_3 thread between header tails beneath the PCB. H5/G5 and
  isolated H8 retain their original roles. No extra wires go to AO or DO.
- Holder outputs enter tp_1 (+) and tn_1 (−). Internal returns follow the molded base and
  walls. Speaker pads feed C13 (+, same strip as E13) and tn_19 (−). The braid attachments
  sit beneath the paper face at rest. Both device pairs use red for positive and black for negative.

The prototype guides the low straight runs and rounded corners. Wire colors, bends, slack,
0.90–1.02 mm jumper jackets, 1.38 mm cable jackets, 0.44 mm cores, 3.2 mm insertions,
solder and sleeve dimensions are visual estimates. Colors do not assign nets. The bp rail
retains its bias function. No component moved.

### Verification limits

Vitest checks finite segment distances between swept paths and triangle clearances against
the assembled passive, DIP, sensor and external device meshes. The test uses the same
polyline rings as the renderer, a 0.06 mm margin and local contact allowances at the two
types of device terminal and the splice. The board check uses a solid top envelope for
jackets and checks centered vertical core depth and unique sockets separately. Socket spring
deformation, solder fillet shape, wire self-contact, moving diaphragm travel and real assembly
tolerances are outside this static check. Cable sag is art-directed. Board shadows are baked
soft footprints. The mesh acceleration library is used only in tests.

## Stage 5.2 — final clearances

These measured elevations and gaps supersede the Stage 4A estimates above. All sockets, pin
assignments, the KY-038 mount and the elevated splice retain their Stage 5 positions.

| Pair | At 95f3351 | Revised minimum gap (mm) |
|---|---|---:|
| c_49 lead / c_54 can | Intersecting | 2.387 |
| c_49 lead / c_48 body | Intersecting | 0.518 |
| c_33 lead / c_30 body | Intersecting | 0.316 |
| j_w_25 / KY-038 | 0.457 mm clear | 0.512 |

The B26 lead of c_49 turns 0.58 mm above the board, runs 2.98 mm toward +X under
c_48, rises clear of its body, then returns around the outside of c_54. Its other end
still uses bp_25. The c_30 axis rises from 2.4 to 3.45 mm above the board and c_49
from 5.4 to 6.25 mm, leaving 0.362 mm between their bodies. The orange j_w_29 run
rises from Y = 16.4 to 16.8 mm to clear the higher lead. The green j_w_25 drops from
Y = 10.99 to 10.72 mm between Z = 7 and 2 mm, maintaining 0.76 mm below its jacket
over this span. The closest feature shifts from the PCB edge to a header pin.

The test-only mesh audit measures triangle distances across distinct components and wires,
including bare leads. It removes degenerate lathe faces. At zero distance (1e-6 mm tolerance),
a transverse intersection segment indicates penetration. A tangent or coplanar touch is
reported separately. Both fail verification. Surface tests do not prove containment for
fully nested solids or check attachments within one component. The existing swept-wire
checks still cover the full routes with localized joint allowances.

Five other positive clearances below 0.2 mm are warnings, unchanged from Stage 5.
They are c_2/c_20 (0.106 mm), c_20/c_w_81 (0.118 mm), c_33/c_36 (0.119 mm),
c_60/j_w_59 (0.141 mm) and c_60/c_63 (0.178 mm).
