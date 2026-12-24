# AGENTS.md — Hearing-Aid Circuit Simulator

## Goal
Interactive, physically realistic 3D simulator of the hearing-aid circuit in `src/data/circuitsnerd.json`. Stage 1 is the foundation only: tooling, typed data, validation, docs, and an empty R3F canvas.

## Source-of-truth rules
- `src/data/circuitsnerd.json` is immutable source data. Never edit it; derive everything from it.
- Pin names, component values, connections and hole IDs are authoritative only as present in the JSON. Never invent missing electrical specifications (e.g. `c_41`/`c_60` capacitance, op-amp model, speaker impedance). Mark anything unconfirmed as inferred in `docs/circuit-analysis.md`.
- `holeId` defines physical placement. JSON `x`/`y` and wire `waypoints` are 2D editor pixel hints with visible jitter/outliers; do not use them as physical coordinates.
- Physical reference: 30-column breadboard, KY-038 mic module, LM386, dual op-amp (exact model unconfirmed), 4 × 1.5 V AA (nominal 6 V), external speaker.
- **3D world units are millimeters (mm)**. `src/data/breadboardSpec.ts` defines the 2.54 mm pitch and nominal rail offsets; extend it rather than hardcoding geometry.

## Architecture
- `src/components/` — UI overlays/controls (keep minimal until later stages).
- `src/scene/` — R3F `<Canvas>`, lighting, camera, `OrbitControls`, scene composition.
- `src/models/` — 3D component geometry (none yet).
- `src/materials/` — shared Three.js materials/textures.
- `src/simulation/` — circuit math (not implemented yet).
- `src/data/` — immutable JSON, typed accessor (`circuitData.ts`), breadboard physical spec.
- `src/hooks/`, `src/store/` — React hooks and zustand state (add only when needed).
- `src/utils/` — pure helpers and `validateCircuit`; no side effects.
- `src/types/` — TypeScript interfaces mirroring the JSON (`circuit.ts`).
- `docs/circuit-analysis.md` — inventory, pin maps, netlist, placement, anomalies.
- `tests/` — Vitest unit tests (data validation, later simulation).

## Conventions
- Strict TypeScript (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`); use `import type` for types, no `any`, no non-null assertions.
- ESLint flat config with `typescript-eslint` strict type-checked rules; React 19 + `@react-three/fiber` v9 + `@react-three/drei` v10 + `three` + `tailwindcss` v4 + `zustand`.
- Keep pure logic in `src/utils/` or `src/simulation/` so it is unit-testable without WebGL.
- No default boilerplate, sample assets, or speculative abstractions.
- Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` before finishing a change; fix all failures.

## Token-efficient workflow
- Read `docs/circuit-analysis.md` before touching circuit data; it already contains the inventory, netlist and known inconsistencies.
- Avoid dumping `circuitsnerd.json`, full terminal logs or generated files into context; query targeted slices with `grep`/`python3` instead.
- Make small, focused diffs; do not reformat generated or original data.
- Do not commit or push unless explicitly asked.
