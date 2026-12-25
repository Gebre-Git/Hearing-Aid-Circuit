# Hearing-Aid Circuit Analysis (Stage 1)

Source of truth: `src/data/circuitsnerd.json` (schema `v: "1"`, `n: 83`, 26 components, 43 wires). This file is copied verbatim from `~/Downloads/circuitsnerd.json` and must not be edited. All values below are read from that file unless explicitly marked **inferred**.

## 1. Confirmed vs. inferred

| Category | Confirmed (in JSON / physical reference) | Inferred / unconfirmed |
|---|---|---|
| Topology | All 26 component IDs, 43 wire IDs, 84 referenced breadboard holes, 10 mounted pin sets | Electrical intent of several wires (see §6) |
| Passive values | Resistances (Ω), electrolytic capacitances (`capacitanceUf`), `c_45.nf = 10` | `c_41` and `c_60` ceramic capacitance (absent) |
| Active parts | Type tags `lm386`, `opamp`, `snd_ky038`, `speaker`, `aa_holder`, `breadboard` | Exact dual op-amp part number; LM386 variant; KY-038 `lvl`/`th` semantics; speaker impedance; cell wiring |
| Power | 4 × 1.5 V AA cells, nominal 6 V (physical reference) | Actual loaded voltage, battery holder series taps |
| Geometry | 30-column breadboard (physical reference); hole IDs `A1–J30`, `tp_1–tp_30`, `tn_1–tn_30`, `bp_1–bp_30`, `bn_1–bn_30` | Exact physical rail offset; 2.54 mm pitch and rail gaps are nominal 3D modeling conventions (mm) |

## 2. Complete component inventory

| ID | Type | Confirmed properties | Mounted holes (board `c_1`) | Editor x, y, rotation |
|---|---|---|---|---|
| `c_1` | breadboard | 30 columns; `props: {}` | — | 550, 310 |
| `c_2` | lm386 | LM386 DIP-8; `props: {}` | `g1→F9`, `inn→F10`, `inp→F11`, `gnd→F12`, `out→E12`, `vs→E11`, `byp→E10`, `g8→E9` | 460, 310 |
| `c_3` | opamp | Dual op-amp, exact model unconfirmed; `props: {}` | `out1→F25`, `n1→F26`, `p1→F27`, `gnd→F28`, `p2→E28`, `n2→E27`, `out2→E26`, `vcc→E25` | 748, 310 |
| `c_9` | resistor | 10 000 Ω (10 kΩ) | `p1→tp_2`, `p2→B3` | 325, 202, 90° |
| `c_13` | resistor | 10 000 Ω (10 kΩ) | — | 216, 324, 90° |
| `c_16` | capacitor | 10 µF | — | 270, 27 |
| `c_18` | resistor | 10 000 Ω (10 kΩ) | `p1→H3`, `p2→bp_2` | 325, 400, 90° |
| `c_20` | snd_ky038 | KY-038 microphone module; `lvl: 0.1`, `th: 0.56` | — | 360, 45 |
| `c_27` | capacitor | 10 µF | `pos→E4`, `neg→E5` | 352, 256 |
| `c_28` | resistor | 100 000 Ω (100 kΩ) | `p1→H4`, `p2→bp_3` | 343, 400, 90° |
| `c_30` | resistor | 47 000 Ω (47 kΩ) | — | 702, 513, 180° |
| `c_33` | resistor | 1 000 Ω (1 kΩ) | — | 810, 531, 180° |
| `c_36` | capacitor | 10 µF | — | 909, 306 |
| `c_39` | capacitor | 10 µF | — | 702, 549 |
| `c_41` | ceramic | **value missing** | `pos→F20`, `neg→F21` | 640, 301 |
| `c_43` | resistor | 47 000 Ω (47 kΩ) | `p1→bp_19`, `p2→H20` | 631, 400, 270° |
| `c_44` | resistor | 47 000 Ω (47 kΩ) | `p1→G16`, `p2→G20` | 595, 346 |
| `c_45` | ceramic | `nf: 10` (10 nF) | `pos→J15`, `neg→J16` | 550, 373 |
| `c_48` | resistor | 10 000 Ω (10 kΩ) | — | 774, 117, 180° |
| `c_49` | resistor | 10 000 Ω (10 kΩ) | — | 684, 117, 180° |
| `c_54` | capacitor | 10 µF | — | 729, 54 |
| `c_60` | ceramic | **value missing** | — | 459, 72 |
| `c_63` | capacitor | 100 µF | — | 495, 81 |
| `c_64` | capacitor | 100 µF | — | 927, 90 |
| `c_65` | speaker | External speaker; `props: {}` | — | 585, 54 |
| `c_70` | aa_holder | 4 × 1.5 V AA, nominal 6 V (physical reference); `props: {}` | — | 117, 162, 90° |

Totals by type: 10 resistors, 7 electrolytic capacitors, 3 ceramics, 1 breadboard, 1 LM386, 1 dual op-amp, 1 KY-038, 1 speaker, 1 AA holder.

## 3. Pin mappings

Pin identifiers are taken verbatim from the JSON; no additional pins are invented.

| Type | Pin IDs | Physical mapping / status |
|---|---|---|
| `breadboard` | `A1–J30`, `tp_1–tp_30`, `tn_1–tn_30`, `bp_1–bp_30`, `bn_1–bn_30` | A–E and F–J are split by the center trough; columns connect vertically within each half. `tp`/`tn` are top +/− rails, `bp`/`bn` bottom +/− rails. **Inferred** standard breadboard connectivity. |
| `lm386` | `g1`, `inn`, `inp`, `gnd`, `out`, `vs`, `byp`, `g8` | Matches DIP-8 pin order 1=GAIN, 2=IN−, 3=IN+, 4=GND, 5=OUT, 6=VCC, 7=BYPASS, 8=GAIN (**confirmed** order, standard LM386 pinout). |
| `opamp` | `out1`, `n1`, `p1`, `gnd`, `p2`, `n2`, `out2`, `vcc` | Matches standard dual op-amp DIP-8 order 1=1OUT, 2=1IN−, 3=1IN+, 4=GND/V−, 5=2IN+, 6=2IN−, 7=2OUT, 8=VCC (**inferred** pinout; exact model unconfirmed, LM358/LM324-class layout). |
| `resistor` | `p1`, `p2` | Non-polarized. |
| `capacitor` | `pos`, `neg` | Polarized electrolytic. |
| `ceramic` | `pos`, `neg` | Non-polarized part, but JSON uses polarized-style pin names. |
| `snd_ky038` | `vcc`, `gnd`, `ao` | Only these 3 pins are wired; the module's digital output `do` is not present in the JSON. |
| `speaker` | `pos`, `neg` | `neg` on GND, `pos` on output coupling caps. |
| `aa_holder` | `pos`, `neg` | 2 terminals only; no individual cell taps. |

## 4. Connection table (all 43 wires)

`From` / `To` show `component.pin` with value and mounted breadboard hole (`—` = not mounted on the board).

| Wire | From | To | Color | Waypoints |
|---|---|---|---|---|
| w_12 | c_1.tn_29 (breadboard, tn_29) | c_1.bn_29 (breadboard, bn_29) | `#1e293b` | 3 |
| w_14 | c_13.p1 (resistor 10000Ω, —) | c_1.E3 (breadboard, E3) | `#22c55e` | 1 |
| w_15 | c_13.p2 (resistor 10000Ω, —) | c_1.bn_1 (breadboard, bn_1) | `#1e293b` | 2 |
| w_17 | c_1.D3 (breadboard, D3) | c_1.bp_1 (breadboard, bp_1) | `#ef4444` | 3 |
| w_24 | c_20.vcc (snd_ky038, —) | c_1.tp_3 (breadboard, tp_3) | `#ef4444` | 0 |
| w_25 | c_20.gnd (snd_ky038, —) | c_1.tn_4 (breadboard, tn_4) | `#1e293b` | 0 |
| w_26 | c_20.ao (snd_ky038, —) | c_1.G5 (breadboard, G5) | `#22c55e` | 4 |
| w_29 | c_1.G4 (breadboard, G4) | c_1.G27 (breadboard, G27) | `#eab308` | 3 |
| w_31 | c_30.p1 (resistor 47000Ω, —) | c_1.G26 (breadboard, G26) | `#22c55e` | 4 |
| w_32 | c_30.p2 (resistor 47000Ω, —) | c_1.G25 (breadboard, G25) | `#a855f7` | 4 |
| w_34 | c_33.p2 (resistor 1000Ω, —) | c_1.H26 (breadboard, H26) | `#a855f7` | 3 |
| w_35 | c_33.p1 (resistor 1000Ω, —) | c_1.I30 (breadboard, I30) | `#1e293b` | 2 |
| w_37 | c_36.pos (capacitor 10µF, —) | c_1.H30 (breadboard, H30) | `#22c55e` | 1 |
| w_38 | c_36.neg (capacitor 10µF, —) | c_1.bn_28 (breadboard, bn_28) | `#1e293b` | 2 |
| w_40 | c_39.pos (capacitor 10µF, —) | c_1.I25 (breadboard, I25) | `#22c55e` | 7 |
| w_42 | c_39.neg (capacitor 10µF, —) | c_1.I21 (breadboard, I21) | `#eab308` | 3 |
| w_46 | c_1.J15 (breadboard, J15) | c_1.bn_14 (breadboard, bn_14) | `#1e293b` | 3 |
| w_47 | c_1.F16 (breadboard, F16) | c_1.D28 (breadboard, D28) | `#eab308` | 4 |
| w_50 | c_48.p1 (resistor 10000Ω, —) | c_1.D27 (breadboard, D27) | `#22c55e` | 6 |
| w_51 | c_48.p2 (resistor 10000Ω, —) | c_1.A26 (breadboard, A26) | `#22c55e` | 4 |
| w_52 | c_49.p1 (resistor 10000Ω, —) | c_1.B26 (breadboard, B26) | `#22c55e` | 4 |
| w_53 | c_49.p2 (resistor 10000Ω, —) | c_1.bp_21 (breadboard, bp_21) | `#ef4444` | 4 |
| w_55 | c_54.pos (capacitor 10µF, —) | c_1.D26 (breadboard, D26) | `#eab308` | 6 |
| w_56 | c_54.neg (capacitor 10µF, —) | c_1.G11 (breadboard, G11) | `#eab308` | 5 |
| w_57 | c_1.G12 (breadboard, G12) | c_1.bn_11 (breadboard, bn_11) | `#1e293b` | 0 |
| w_58 | c_1.G10 (breadboard, G10) | c_1.bn_9 (breadboard, bn_9) | `#1e293b` | 0 |
| w_59 | c_1.D11 (breadboard, D11) | c_1.tp_10 (breadboard, tp_10) | `#ef4444` | 3 |
| w_61 | c_60.neg (ceramic ?, —) | c_1.B11 (breadboard, B11) | `#ef4444` | 0 |
| w_62 | c_60.pos (ceramic ?, —) | c_1.D9 (breadboard, D9) | `#22c55e` | 3 |
| w_66 | c_65.pos (speaker, —) | c_1.E13 (breadboard, E13) | `#ef4444` | 2 |
| w_67 | c_65.neg (speaker, —) | c_1.tn_19 (breadboard, tn_19) | `#1e293b` | 2 |
| w_68 | c_1.D25 (breadboard, D25) | c_1.tp_23 (breadboard, tp_23) | `#ef4444` | 3 |
| w_69 | c_1.G28 (breadboard, G28) | c_1.bn_27 (breadboard, bn_27) | `#1e293b` | 0 |
| w_71 | c_70.pos (aa_holder, —) | c_1.tp_1 (breadboard, tp_1) | `#ef4444` | 1 |
| w_72 | c_70.neg (aa_holder, —) | c_1.tn_1 (breadboard, tn_1) | `#1e293b` | 1 |
| w_75 | c_16.neg (capacitor 10µF, —) | c_1.C3 (breadboard, C3) | `#ef4444` | 3 |
| w_76 | c_16.pos (capacitor 10µF, —) | c_1.C2 (breadboard, C2) | `#22c55e` | 3 |
| w_77 | c_64.pos (capacitor 100µF, —) | c_1.C12 (breadboard, C12) | `#22c55e` | 4 |
| w_78 | c_1.C13 (breadboard, C13) | c_64.neg (capacitor 100µF, —) | `#38bdf8` | 3 |
| w_79 | c_63.pos (capacitor 100µF, —) | c_1.A12 (breadboard, A12) | `#22c55e` | 4 |
| w_80 | c_63.neg (capacitor 100µF, —) | c_1.A13 (breadboard, A13) | `#38bdf8` | 0 |
| w_81 | c_27.pos (capacitor 10µF, E4) | c_1.F5 (breadboard, F5) | `#22c55e` | 2 |
| w_82 | c_27.neg (capacitor 10µF, E5) | c_1.F4 (breadboard, F4) | `#22c55e` | 2 |

## 5. Derived electrical nets (21 connected nets with pins; 52 total nets)

Assumes standard continuous breadboard strips (`A–E`, `F–J`) and rails (§3). N1–N21 are calculated by `src/utils/circuitConnectivity.ts` from mounted pins, wires, and internal breadboard connections; they are **inferred** from topology, not stated in the JSON.

| Net | Connected component pins | Key breadboard holes |
|---|---|---|
| N1 | c_2.byp | A10, B10, C10, D10, E10 |
| N2 | c_2.vs, c_20.vcc, c_3.vcc, c_60.neg, c_70.pos, c_9.p1 | A11, A25, B11, B25 … (40 holes) |
| N3 | c_2.out, c_63.pos, c_64.pos | A12, B12, C12, D12, E12 |
| N4 | c_63.neg, c_64.neg, c_65.pos | A13, B13, C13, D13, E13 |
| N5 | c_16.pos | A2, B2, C2, D2, E2 |
| N6 | c_3.out2, c_48.p2, c_49.p1, c_54.pos | A26, B26, C26, D26, E26 |
| N7 | c_3.n2, c_48.p1 | A27, B27, C27, D27, E27 |
| N8 | c_3.p2, c_44.p1, c_45.neg | A28, B28, C28, D28, E28, F16, G16, H16, I16, J16 |
| N9 | c_13.p1, c_16.neg, c_18.p2, c_28.p2, c_43.p1, c_49.p2, c_9.p2 | A3, B3, C3, D3 … (35 holes) |
| N10 | c_20.ao, c_27.pos | A4, B4, C4, D4, E4, F5, G5, H5, I5, J5 |
| N11 | c_27.neg, c_28.p1, c_3.p1 | A5, B5, C5, D5 … (15 holes) |
| N12 | c_2.g8, c_60.pos | A9, B9, C9, D9, E9 |
| N13 | c_13.p2, c_2.gnd, c_2.inn, c_20.gnd, c_3.gnd, c_36.neg, c_45.pos, c_65.neg, c_70.neg | F10, F12, F15, F28 … (80 holes) |
| N14 | c_2.inp, c_54.neg | F11, G11, H11, I11, J11 |
| N15 | c_41.pos, c_43.p2, c_44.p2 | F20, G20, H20, I20, J20 |
| N16 | c_39.neg, c_41.neg | F21, G21, H21, I21, J21 |
| N17 | c_3.out1, c_30.p2, c_39.pos | F25, G25, H25, I25, J25 |
| N18 | c_3.n1, c_30.p1, c_33.p2 | F26, G26, H26, I26, J26 |
| N19 | c_18.p1 | F3, G3, H3, I3, J3 |
| N20 | c_33.p1, c_36.pos | F30, G30, H30, I30, J30 |
| N21 | c_2.g1 | F9, G9, H9, I9, J9 |

Functional interpretation (**inferred**): `tp_*` + `c_2.vs`/`c_3.vcc`/`c_20.vcc`/`c_70.pos`/`c_9.p1` form the +6 V supply (N2). `tn_*` + `bn_*` (joined by `w_12`) + `c_2.gnd`/`c_2.inn`/`c_3.gnd`/`c_20.gnd`/`c_70.neg`/`c_65.neg` form ground (N13). `c_9` (10 kΩ) and `c_13` (10 kΩ) create a divider between +6 V and GND; its midpoint at column 3 is wired by `w_17` to the `bp_*` rail (N9), making `bp_*` a ~3 V mid-supply bias rail rather than a second +6 V rail. `c_20.ao` couples through `c_27` (10 µF) into op-amp half 1 (`c_3.p1`), whose feedback is `c_30` (47 kΩ) with `c_33` (1 kΩ) + `c_36` (10 µF) to ground. Op-amp half 2 drives `c_54` (10 µF) into LM386 `inp`; LM386 `out` couples via `c_63`/`c_64` (100 µF each) to `c_65` (speaker).

## 6. Breadboard placement

- Logical board: **30 columns**, rows `A–E` (upper strip), `F–J` (lower strip), four continuous 30-hole power rails `tp`, `tn`, `bp`, `bn`. Each column joins all five rows within its upper strip (`A–E`) and all five rows within its lower strip (`F–J`); e.g. `J16`, `G16`, `F16` share one terminal strip.
- 3D coordinate convention: **millimeters (mm)**, nominal 2.54 mm hole pitch, center trough 7.62 mm (see `src/data/breadboardSpec.ts`).
- `x`, `y` in the JSON are 2D editor coordinates in pixels, **not** millimeters; `holeId` is the authority for physical placement.
- Observed 2D grid (editor pixels, approximate): main `A–J` holes follow `x ≈ 271 + 18·column`; rail holes follow `x ≈ 289 + 18·column` (one-column offset). Row `y` values cluster near `tp≈162`, `tn≈180`, `A≈207`, `B≈234`, `C≈243`, `D≈270`, `E≈306`, `F≈315`, `G≈342`, `H≈369`, `I≈378`, `J≈400`, `bp≈441`, `bn≈459` with ±9–18 px routing jitter.
- IC placements straddle the trough: `c_2` (LM386) on columns 9–12 (`F9–F12`, `E12–E9`); `c_3` (dual op-amp) on columns 25–28 (`F25–F28`, `E28–E25`).
- Mounted passives occupy columns 2–5, 15–16, 20–21, 3–4, and 19–20 as listed in §2.
- 84 distinct hole IDs are referenced; all fall within `1–30` and valid row names. Structural validation passes with zero errors.

## 7. Potential wiring inconsistencies

1. **Isolated terminals (4 total, confirmed by `getIsolatedPins`):** `c_16.pos` → `C2` (column 2 upper strip, N5) has no other connection while `c_16.neg` → `C3` (mid-supply bias node N9), so the 10 µF cap is single-ended and its polarity is opposite to a +6 V-to-bias decoupling cap; `c_18.p1` → `H3` (column 3 lower strip, N19) is an unconnected resistor leg while `c_18.p2` → `bp_2`; `c_2.g1` (LM386 pin 1, N21) and `c_2.byp` (pin 7, N1) are floating.
2. **Corrected `c_45` (10 nF) connectivity:** *not* floating. `pos` → `J15` shares column 15 lower strip with `F15` and is tied to GND by `w_46` (`J15→bn_14`, N13); `J15` carries one mounted lead (`c_45.pos`) plus one jumper endpoint (`w_46`), which is normal breadboard sharing, not a component collision. `neg` → `J16` shares column 16 lower strip (`F16`, `G16`, `H16`, `I16`, `J16`) with `c_44.p1` and `c_3.p2` (N8), so `c_45` is a 10 nF capacitor from op-amp non-inverting input 2 to GND. Earlier analysis omitted the `I–J` strip link and mistakenly reported it as floating. Note also `nf` (nF) vs. `capacitanceUf` (µF) used for other capacitors.
3. **Missing capacitance values:** `c_41` and `c_60` (ceramic) have empty `props`; `c_41` sits in the op-amp interstage feedback/coupling path (N15–N16) and `c_60` connects LM386 pin 8 to +6 V (N12–N2), so their values affect gain/frequency response.
4. **LM386 gain pins:** `c_2.g1` (pin 1, N21) and `c_2.byp` (pin 7, N1) are floating (see item 1). Pin 8 (`g8`, N12) connects to +6 V through the unspecified `c_60`. Default gain 20 is likely, but cannot be confirmed from the data.
5. **Double 100 µF output capacitor:** `c_63` and `c_64` are wired in parallel with the same polarity between LM386 `out` (N3) and speaker `+` (N4); likely a duplicated/redundant part.
6. **Electrolytic polarity uncertainty:** `c_27` (10 µF) has `pos` on KY-038 `ao` (N10) and `neg` on `c_3.p1` (N11, biased near 3 V via `c_28` 100 kΩ). If the module's AO DC level is below the bias node, the capacitor is reverse-biased. `c_39` (10 µF, `pos` on `c_3.out1`, `neg` on N16) depends on `c_41` (unknown) and op-amp DC offset. `c_54` (10 µF, `pos` on `c_3.out2`, `neg` on LM386 `inp`) is consistent with a ~3 V-to-0 V drop.
7. **Second op-amp stage topology:** `c_3.n2` (pin 6, N7) connects only to `c_3.out2` via `c_48` (10 kΩ), giving a unity-gain follower; `c_49` (10 kΩ) biases `out2` to N9 (~3 V). `c_3.p2` is fed from N15 through `c_44` (47 kΩ). Verify against the physical circuit before simulating.
8. **Rail naming conflicts with topology:** `bp_*` ("bottom positive") is tied by red wire `w_17` to the ~3 V divider midpoint (N9), not to +6 V; `tn_*` and `bn_*` are shorted together by `w_12` (ground common). Wire colors are not reliable net indicators: red (`#ef4444`) appears on `c_60.neg` → +6 V (`w_61`), `c_16.neg` → bias (`w_75`), and `c_49.p2` → bias (`w_53`); yellow (`#eab308`) appears on `c_54.neg` → LM386 input (`w_56`) and `c_39.neg` (`w_42`); green (`#22c55e`) on `c_27.neg` (`w_82`).
9. **Waypoint/coordinate outliers (editor artifacts):** `w_17` starts at `D3` `(270, 274)` vs. expected `x≈325` (−55 px); `w_62` ends at `D9` `(433, 153)` vs. expected `y≈270`; `w_12` starts at `tn_29` `(837, 184)` vs. expected rail `x≈811`; `w_75`/`w_14` at `C3`/`E3` `x=315` vs. `≈325`; `w_68` at `D25` `(711, 274)` vs. `≈721`. `c_70` is placed at `(117, 162)` while its wire leads terminate at `x=307`, ~190 px away. Treat `waypoints` and component `x`/`y` as editor layout hints, never as exact hole centers.
10. **Unused pins:** KY-038 `do` (digital output) is absent; isolated pins are `c_16.pos`, `c_18.p1`, `c_2.g1`, `c_2.byp`.

## 8. Missing or uncertain electrical properties

- `c_41`, `c_60` ceramic capacitance (and voltage ratings for all capacitors).
- Dual op-amp exact model (affects supply range, input bias current, bandwidth, output swing); LM386 variant (e.g. -1/-3/-4 gain variant, though external gain pins are not configured).
- KY-038 `lvl: 0.1` and `th: 0.56`: module/editor-specific parameters with no physical unit or confirmed meaning in the JSON.
- AA holder internal cell wiring (assumed 4 series cells = 6 V nominal from physical reference; no per-cell nodes), cell internal resistance and state of charge.
- Speaker impedance and power rating; `c_65` has `props: {}`.
- LED/indicator presence on KY-038 and its current draw; module quiescent current.
- Wire resistance and breadboard contact resistance (both omitted from JSON).
- Top-level `n: 83`: editor metadata integer; exact semantics unconfirmed (not a component/wire count).

### Stage 2 physical mapping (supplement to §6)

The overhead and angled photos show five groups of five sockets per rail, with
a missing pitch between groups. The model centers these at X = −14…14 pitches,
omitting −9, −3, 3 and 9. Logical IDs 6, 12, 18, 24 and 30 on each rail
alias their preceding socket for placement only. None of those IDs is used
in this circuit. Future layouts must check for overlapping physical anchors.
All 30 logical IDs per continuous rail remain in the netlist.

With column 1 at left the photos show J above A, red above blue on both strips.
The simulator retains its A-to-J order along +Z and existing rail polarities
(tp, tn, bp, bn) for the JSON pin layout. Thus the lettering differs from
the photographed board. The stripes have no clearly legible +/- symbols.
The 83 × 55 × 9.5 mm envelope excluding tabs, 1 mm backing, rail offsets,
channel, sockets and latch details are inferred from proportions. Y=0 is the
backing underside. Use insertionPosition(holeId) at Y=9.5 mm. The terminal
span is eight ordinary intervals plus 7.62 mm, centered on Z=0.

### Stage 3A package assumptions

Only c_2 and c_3 are mounted in production. Both notches face column 1.
The dimple identifies pin 1 at F9 and F25 respectively. The generic dual
op-amp legend describes function only. No vendor or exact model is inferred.
Development-only passive samples were removed in Stage 4B; all rendered
passives now derive from the deterministic plan in docs/physical-placement.md.

All dimensions below are inferred in mm. DIP bodies are approximately
9.7 × 6.4 with 2.54 pin pitch and 7.62 between rows. Axial bodies are
6.32 × 2.44 with 0.45 leads. Horizontal leads need at least 7.6 span.
The gold fourth band illustrates ±5% for appearance only. No tolerance
is specified by the JSON. The 10 and 100 µF samples use 4.9 × 9 and
6.3 × 11.6 cans respectively. The sleeve stripe faces the negative lead.
Vent patterns, sleeve printing and tilt are illustrative. Voltage ratings
cannot be matched reliably to individual parts and are omitted. Only
c_45 has a confirmed ceramic value (10 nF, code 103). Unknown ceramics
remain unmarked. Contact shading is approximated with soft footprints.

### Stage 3B microphone module

With the capsule above the header and components facing the viewer, the
close-ups read AO, G, +, DO from left to right. For c_20 these are ao
(w_26 to G5), gnd (w_25 to tn_4), vcc (w_24 to tp_3) and do (unconnected).
The JSON supplies no mounted holes. The development preview uses H4–H7
as mechanical anchors only, facing J near the low-numbered end. This does
not change the nets. The ceramic sample moves to H23–H24 for clearance.

Inferred from the 2.54 mm header pitch and the supplied close-ups, in mm:
14.6 × 34 × 1.25 PCB, 3.4 bore, 5.4 annulus OD, 0.6 square right-angle
pins extending 6 below the board with 3.6 insertion, 9.6 × 6.65 electret
capsule inclined about 11° from vertical, and roughly 5 × 10 × 10 trimmer.
The prototype shows the rear obliquely. Masked traces, via positions,
solder profiles and small package details are visual approximations only.
No board artwork is a source of circuit connectivity or component ratings.

The six clearly visible small chip outlines carry R1–R6 designators.
The shared SMD footprint supports ceramic bodies, but the preview adds
no unverified capacitor location. The screw and LED1/LED2 are separately
named scene objects. The development camera allows extra vertical room
for the capsule. Production framing and production parts are unchanged.

### Stage 3C external devices

The development composition uses Y = 0 for the ground. The holder center
is at X = −86 mm and the speaker center at X = 78 mm, both at Z = 0.
No external wire routes are modeled. All package dimensions are visual
estimates. The battery reference image was unavailable during modeling,
so the wrapper and alternating polarity follow the supplied description.

- c_70 uses four 14.5 × 50.5 mm AA cells, 15.25 mm apart, in an
  approximately 59 × 63 × 14.8 mm holder excluding ribs and exits.
  From −Z to +Z, buttons point +X, −X, +X, −X. Three bridges illustrate
  the specified series arrangement (4 × 1.5 V = 6 V nominal). Internal
  routing to the right-side exits is omitted. Red pos goes to tp_1 and
  black neg to tn_1 according to w_71/w_72.
- c_65 is a generic inferred 40 mm round speaker, about 16 mm deep,
  with no assumed impedance, rating or part number. The positive lug
  corresponds to E13 and negative to tn_19 (w_66/w_67). The cone and
  dust cap share a local +Y displacement axis and 9.2 mm rest height
  before uniform scaling. No motion or signal behavior is implemented.

The anchor helpers accept rigid local-to-world transforms. Supply the
speaker diameter separately to scale its anchors once. The inspection
poses and terminal positions have no effect on the circuit netlist.

## Stage 6 — audio demonstration

### What the original circuit establishes

The signal path exists even though several terminals float. The four isolated JSON pins
are c_16.pos, c_18.p1, c_2.g1 and c_2.byp. The direct-mounted KY-038 adds an isolated DO
at H8. No jumper or component is added to complete these branches. c_16 cannot stabilize
the divider and c_18 supplies no DC return. An unused bypass pin and an open gain pin
can be legitimate on an LM386. The unusual connection is c_60 from pin 8 to supply.
There is no confirmed gain-setting capacitor between pins 1 and 8. The polarity concerns
in §7 remain unresolved. The two 100 µF output capacitors act in parallel.

The following small-signal analysis uses the pin groups in §5. Frequencies assume ideal
sources and negligible op-amp input current.

1. The 10 kΩ divider c_9/c_13 gives an unloaded bias of 3 V at nominal 6 V, with
   5 kΩ Thevenin resistance. The bp rail is this reference. KY-038 AO (N10) passes
   through c_27 into N11. c_28 supplies a bias return. The input high-pass corner is
   1/(2π × 100 kΩ × 10 µF) = 0.159 Hz.
2. N17 feeds N18 through c_30. c_33 and c_36 form a series path to ground.
   The non-inverting response is 1 + 47 sτ/(1 + sτ), τ = 10 ms, rising from unity
   at DC to 48 V/V (33.6 dB) with a pole at 15.9 Hz.
3. c_39 and c_41 are in series through N16. Their equivalent C feeds N15,
   with R = c_43 to bias, S = c_44 to N8 and D = c_45 to ground.
   Including loading between sections, H(s) = sRC / [1 + s(RC + (R+S)D) + s²RCSD].
   c_48 alone returns out2 to n2, so half 2 is a unity follower. c_49 loads its
   output against bias. Neither resistor establishes a second voltage gain.
4. N6 drives the grounded-reference LM386 input through c_54. Output N3 feeds
   c_65 through c_63 || c_64 (200 µF). The return is N13.

### Functional approximation and unknowns

The model in `src/simulation/circuit.ts` reads the known R and C values from the typed
source. All of the following are demo assumptions. None establishes a hardware rating.

- Nominal 6 V, stiff AC bias, ideal buffer and unlimited op-amp bandwidth. Output loading
  through c_49, bias modulation, offsets, contact resistance, battery sag, capacitor ESR,
  noise and stability are omitted. The exact dual op-amp and LM386 variant remain unknown.
- c_41 is unknown. A **100 nF scenario** gives interstage poles near 30.8 and 376 Hz.
  c_60 remains unknown and its effect is omitted. Use the nominal LM386 gain of 20 V/V
  and typical 50 kΩ input resistance from the [TI datasheet](https://www.ti.com/lit/ds/symlink/lm386.pdf).
  The c_54 corner is then 0.318 Hz. An assumed resistive 8 Ω load gives a 99.5 Hz output
  corner. A different c_41, gain network or speaker changes these results.
- Multiplying stage gains gives a 960 V/V ceiling before filtering. The analog model
  at zero trim predicts roughly 673 V/V at 200 Hz, 303 at 1 kHz and 107 at 3 kHz.
  This bass-heavy response may attenuate speech detail. These are calculated small-signal
  voltage ratios. No acoustic calibration, intelligibility or clinical benefit is claimed.
- The AudioWorklet uses trapezoidal RC sections at the browser sample rate. Samples
  represent AC volts around each local bias. Symmetric tanh saturation uses 80% of the
  smaller preamp bias-to-rail distance and 35% of supply for the LM386 peak swing.
  The output high-pass precedes a final clamp at ±1 relative to that swing.
- The mono browser input uses a nominal 8 mV peak per unit digital amplitude, with
  echo cancellation and noise suppression requested. Microphone sensitivity and browser
  processing are device dependent. Demo generates repeatable swept harmonic bursts and
  seeded noise with pauses. The −18 to +12 dB input trim is a simulation control.
- RMS bars and peak ticks use approximately 33 ms windows. Input is relative to digital
  full scale before trim. Output is relative to the modeled speaker voltage limit before
  listening volume. The limiting indicator activates at 95% of that limit. Neither meter
  measures room SPL. A 260 Hz low-pass of signed output drives the local +Y cone and cap
  with up to 0.32 mm travel. This display-rate proxy cannot reproduce audio-rate motion.
- LED1 denotes power and LED2 indicates an input peak over a user threshold, held for
  four windows. Color, mapping, screw travel and the initial 14% threshold are illustrative.
  JSON lvl/th have no calibrated units. The screw changes only the comparator display.
  DO stays isolated. The original lens materials are dark at rest.
- Gain and volume have 35 ms smoothing. Playback peaks are bounded to 0.16 digital
  full scale for Demo and 0.045 for Mic, before scaling by Volume. Mic starts muted.
  Six consecutive hot windows (input RMS > 0.30 or output RMS > 0.65) during monitoring
  latch mute and stop the session. Shutdown fades the master and closes the context.
  This guard cannot identify every feedback tone or control downstream hardware levels.
  Use headphones at low system volume. The demo is not a fitted hearing aid.

### Running the demonstration

Run `npm run dev` and open the localhost URL in a browser with AudioWorklet support.
Select Demo and Power on. Compare the meters at different gains and change Volume
independently. Zoom to the KY-038 and click its screw or use LED threshold. Select Mic
to stop Demo, then Power on to request a device. Monitoring requires a separate click.
Switching source or powering off stops tracks and resets indicators. Remote deployment
requires HTTPS. Audio stays in the browser.
