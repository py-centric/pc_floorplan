# pc_floorplan - Persona UX & Production Readiness Gap Backlog

- **Layer / Bucket**: `layer1_core_platform` (`L1_core_platform`)
- **Routing Tier**: `proprietary` | **External Model**: `openai/gpt-6.2-sol-fast` (`ses_da2ae24daffev42r2K2y46k9ot`)
- **Baseline**: `pc audit` compliant=`True` | tests passed=`True`

## ENG-PC_FLOORPLAN-001: Reject malformed imports before opening a plan [P1] [OPEN]

- **Priority**: `P1` | **Size**: `5 SP` | **Labels**: `AI`, `ai:autonomous`
- **Location**: `web/src/core/serialization.ts:55`
- **Description**: The Web decoder accepts schema 1.0.0 payloads with grid: {} or assignments: [null] and returns them as valid floorplans. Flutter rejects those inputs.
- **Rationale**: Enterprise hosts need predictable validation, and first-run users need a useful import error instead of a broken editor.
- **Acceptance Criteria**:
  - Both SDKs reject the same malformed grid, zone, table, and assignment fixtures with INVALID_SCHEMA and a field-specific message.
  - A failed import leaves the active plan unchanged, and valid 1.0.0 fixtures still round-trip on both platforms.
- **Tea Verification Snippet**:
  ```tea
  EXEC task test:fast
Expect: 0
  ```

## ENG-PC_FLOORPLAN-002: Keep undo and redo within the active plan [P1] [OPEN]

- **Priority**: `P1` | **Size**: `3 SP` | **Labels**: `AI`, `ai:autonomous`
- **Location**: `web/src/components/FloorplanEditor.tsx:50`
- **Description**: Both editors retain undo and redo stacks when the host replaces the floorplan. Undo can emit a previous venue's plan and guest assignments through the current change callback.
- **Rationale**: An enterprise host that saves changes against the active venue could overwrite its records with another venue's data.
- **Acceptance Criteria**:
  - After editing plan A and switching to plan B in the same editor instance, undo and redo cannot emit plan A on either platform.
  - Normal host updates that echo an editor change preserve undo and redo for the active plan.
- **Tea Verification Snippet**:
  ```tea
  EXEC task test:fast
Expect: 0
  ```

## UX-PC_FLOORPLAN-001: Make touch dragging accurate at every zoom [P1] [OPEN]

- **Priority**: `P1` | **Size**: `3 SP` | **Labels**: `AI`, `ai:autonomous`
- **Location**: `web/src/components/FloorplanEditor.tsx:137`
- **Description**: The editor snaps raw screen-pixel drag distances against the unscaled grid, even though the canvas scales the tables. It also leaves drag state active after pointer cancellation.
- **Rationale**: At 390px, an SME operator who zooms out to see the venue can move a table fewer cells than intended or trigger a stale move after scrolling.
- **Acceptance Criteria**:
  - At a 390px touch viewport, dragging by one visible cell moves exactly one grid cell at 50%, 100%, and 200% zoom.
  - A cancelled gesture leaves the plan unchanged, and the next gesture starts from a clean state.
- **Tea Verification Snippet**:
  ```tea
  EXEC npm --prefix web test
Expect: 0
  ```

## ENG-PC_FLOORPLAN-003: Align SDK licensing evidence [P1] [OPEN]

- **Priority**: `P1` | **Size**: `2 SP` | **Labels**: `AI`, `ai:autonomous`
- **Location**: `deploy/release-package.toml:38`
- **Description**: The Flutter release entry says Proprietary, the npm manifest says UNLICENSED, and the README declares both SDKs dual-licensed.
- **Rationale**: An SA public-sector SCM evaluator cannot verify which usage and redistribution terms apply from inconsistent package evidence.
- **Acceptance Criteria**:
  - Reconcile both SDK manifests, the release contract, and the README with the approved licensing terms.
  - Both packaged artifacts include the applicable license notices, and release verification flags contradictory metadata.
- **Tea Verification Snippet**:
  ```tea
  EXEC task audit
Expect: 0
  ```

## ENG-PC_FLOORPLAN-004: Verify first-run installation from the npm artifact [P1] [OPEN]

- **Priority**: `P1` | **Size**: `3 SP` | **Labels**: `AI`, `ai:autonomous`
- **Location**: `deploy/release-package.toml:25`
- **Description**: The release contract calls npm --prefix web run build, but web/package.json has no build script. The smoke test only lists tasks, so it misses the broken release command.
- **Rationale**: Enterprise integrators need an installable internal artifact, and a first-time consumer needs to verify the documented import in a clean project.
- **Acceptance Criteria**:
  - The declared release build succeeds from a clean checkout and produces a packable SDK.
  - Release smoke verification installs that artifact into a clean React 19 consumer and renders the documented quick-start component.
- **Tea Verification Snippet**:
  ```tea
  EXEC npm --prefix web run build
Expect: 0
  ```
