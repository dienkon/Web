# ChemDex competition readiness and engineering handoff

**Working directory** — D:/VsCode/Web/MyWeb/ChemDex on main. HEAD at Round-1 intake was 985be7fb; HEAD during Round-2 verification is `4d135ae5543cd9ad1b39a2fd98c14c233cec4780` with local QA repairs applied on top (no commit, deployment, or publication was performed). Final candidate SW cache version: `chemdex-tools-b90014a54ca5f06065b0` (`outputs/qa-round2/provenance-final.txt`). Recheck the working tree before assuming any revision is current.

## Decision for the next agent

**Release sign-off is pending physical hardware rehearsal and independent chemistry specialist review.** All automated engineering, build provenance, 128-test single-pass Chromium verification, 4-engine × 6-route cross-browser checks, chemistry data-integrity repairs, and synthetic integration/resilience tests (`X10`, `R03`, `R05`) now pass cleanly on the exact final candidate `dist/`. Remaining release gates require: (1) human chemistry specialist sign-off on rule-derived reactions, chains, multistage chemistry, and safety branches (`K04`–`K07`, `A05`, `X04`), (2) NVDA screen-reader check (`UI08`), and (3) physical competition hardware, real Android/iOS Safari, and 3 venue projector rehearsals (`R04`–`R08`). Keep the UI Vietnamese where the language setting is Vietnamese. Keep the engineering handoff in English.

| Evidence | How to use it |
|---|---|
| [Visual report](outputs/qa59/Bao-cao.html) | Open locally in a browser. Regenerated after Round 2 (`verify.cjs` confirmed 59 rows, 33/33 images, search, zoom, 0 overflow at 390 & 1440 px). |
| [59-case tracking sheet](outputs/qa59/Ket-qua-59.csv) | Updated Vietnamese steps, acceptance criteria, Round-1 + Round-2 evidence and open items (11 Repaired, 46 Partial, 2 Equipment required). |
| [Round-2 provenance & logs](outputs/qa-round2/) | Exact final candidate SHA-256 manifest ([provenance-final.txt](outputs/qa-round2/provenance-final.txt)), [128/128 Chromium log](outputs/qa-round2/log/chromium-final-128.log), [4-engine × 6-route JSONs](outputs/qa-round2/log/), [archived original failure traces](outputs/qa-round2/traces/), and [captures](outputs/qa-round2/captures/). |
| [Original plan](outputs/audit-round/Ke-hoach.html) | Baseline and original user priorities. Its proposed color preview was temporary. The current report uses implemented styles. |
| [Round-1 raw logs](outputs/qa59/log) | Preserved intact alongside Round-2 logs and retries. Check timestamps and command arguments. |
| [Initial working tree](outputs/qa59/log/start-status.txt) | Distinguish pre-existing edits from this review. A tracked diff is available locally under .cache/qa59-before.patch. Untracked files were not included in that patch. |
| [Before](outputs/qa59/before) and [after](outputs/qa59/after) | Round-1 paired captures preserved intact; Round-2 expanded captures are under [outputs/qa-round2/captures](outputs/qa-round2/captures). |

ChemDex shares the repository with other applications. Stay on main unless instructed otherwise. Do not discard local work or stage unrelated files. Back up the tracked and untracked files you plan to change. Keep live competition results, student data and production services untouched. Use isolated profiles and synthetic data for all tests. No access credentials belong in evidence.

## Recommended execution sequence

1. Read the latest run summary and each open item below. Capture Git status, Node version, package locks, source data hashes and browser versions. Archive earlier traces before running Playwright in the default output directory.
2. Verify the exact packaged build. A standalone Lab 3D dev server omits the global sidebar and early theme bootstrap. Test both the Vite source and the integrated web build. Compare the packaged slug maps with the source before opening any content links.
3. Reproduce unresolved browser failures individually. Classify each as an application defect, obsolete selector, outdated expectation, missing fixture or timeout. Fix the owning component. Update a test only when the current behavior is independently justified. Preserve the original failing evidence.
4. Run one focused regression, the whole affected group, and then the full browser suite in a single quiet session. This workstation has about 12 GB RAM. Simultaneous WebGL, Vite and chemistry jobs caused paging and very long test times. Run heavy jobs sequentially. Increasing a timeout does not certify responsiveness.
5. Review P0 chemistry and data integrity before showcasing any lesson. P1 covers legibility and reliable gestures. P2 covers remaining presentation issues. Defer an unverified activity from the demo and record why. Keep the complete dataset available for further review.
6. Rehearse on the presentation laptop, projector and real target phones. Preserve a versioned offline fallback. After the last repair repeat all three demo runs and archive the exact build, logs and remaining limitations.

## Reproduction on this machine

These commands assume PowerShell in the project root. Node 22.24.0 was installed under the project cache because the system Node was 26.7.0. The package engine requests 22.x. Use equivalent paths on another machine. The private runtime cache is not part of the deliverable.

~~~powershell
$env:Path = (Resolve-Path .cache/qa-node/node_modules/node-win-x64/bin).Path + ';' + $env:Path
$env:TEMP = (New-Item -ItemType Directory -Force .cache/roundtmp).FullName
$env:TMP = $env:TEMP
$env:CHEMDEX_JOBS = '1'
$env:npm_execpath = 'D:/Apps/nodejs/node_modules/npm/bin/npm-cli.js'
node -v
git status --short --branch
node scripts/build-platform.mjs
$env:PORT = '5281'
node scripts/preview.mjs
~~~

Use a second terminal with the same Node and temporary directory settings. Verify that the server serves this checkout. The custom capture scripts assume port 5281. Before recapture, preserve existing artifacts or change the output paths.

~~~powershell
$env:CHEMDEX_TEST_URL = 'http://127.0.0.1:5281'
node node_modules/playwright/cli.js test --project=chromium --workers=1 --timeout=120000 --reporter=list
node outputs/qa59/integrated.cjs after
node outputs/qa59/cross.cjs
node outputs/qa59/chat.cjs after
node --test tests/chemical-names.test.mjs tests/library.test.mjs tests/reaction-lessons.test.mjs
node scripts/audit-reaction-catalog.mjs
node scripts/audit-library-editorial.mjs
python -X utf8 scripts/audit-periodic-table.py
python -X utf8 outputs/qa59/content.py
~~~

Firefox from the primary Playwright installation failed to launch on Windows with a mozglue side-by-side error. The isolated fallback in .cache/qa-ff uses Playwright 1.56.1. For outputs/qa59/ff.cjs only, set PLAYWRIGHT_BROWSERS_PATH to the absolute path of .cache/qa-ff and restore it afterward. Chrome and Edge used installed browser channels. WebKit on Windows cannot establish Safari compatibility on iOS.

### Lab 3D commands

~~~powershell
Push-Location lab-3d
node node_modules/typescript/bin/tsc --noEmit
node node_modules/vitest/vitest.mjs run --exclude tests/auto_experiment.test.ts --maxWorkers=2 --testTimeout=120000
node node_modules/vitest/vitest.mjs run tests/auto_experiment.test.ts --maxWorkers=1 --reporter=verbose
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5278 --strictPort
~~~

In another terminal inside lab-3d, set LAB_AUDIT_ORIGIN to http://127.0.0.1:5278. Run scripts/auditOnboardingBrowser.mjs with Node and a fresh LAB_AUDIT_OUTPUT. Next run scripts/auditAutoWorkspaceBrowser.mjs with a different output. Run scripts/auditLabOperationsBrowser.mjs with LAB_OPERATIONS_OUTPUT. The workspace audit imports the mounted Vite module to observe the director. Keep this instrumentation out of production. Avoid editing watched files while a tour is running. A Vite reload interrupted the first attempt. Verify the integrated build with tests/browser/lab-theme.spec.mjs.


## Repairs and regression boundaries

### Theme, interactions and text

- lab-3d/src/App.tsx exposes four inventory controls as a labeled group with aria-pressed. lab-3d/src/index.css defines opaque surfaces, focus, hover and selected indicators. The dark lesson and readings surfaces use explicit color pairs. See [before](outputs/qa59/before/detail.png) and [after](outputs/qa59/after/detail.png).
- In Chrome at 1440 × 900, the inactive Chemicals tab increased from 1.34 to 6.00, the selected Lessons label from 13.86 to 14.89, the Quick samples heading from 1.40 to 10.44 and its supporting text from 1.74 to 10.44. Ratios use computed foreground and composited ancestor colors. Verify real projection and video overlays independently.
- platform/sidebar.js and scripts/build-platform.mjs handle invalid theme preferences, legacy keys, blocked storage, cross-tab updates and interrupted transitions. A skipped View Transition can reject its ready promise even without a custom animation callback. Check page errors while quickly changing elements.
- lab-3d/src/data/reactionQuickStarts.ts marks the authored Vietnamese text with uiText. scripts/chemical-names.mjs protects the Vietnamese term “đồng phân” and the known route names and IDs. Normalization runs on JSON values under dynamic keys. The old build could silently alter dong-ii-sunfat-cuso4 into dong-ii-sulfate-cuso4. Compare route maps, direct URL navigation and embedded readers after rebuilding. tests/chemical-names.test.mjs now checks generated mappings.
- platform/sidebar.css and dau-truong/src/components/layout/ArenaNavigation.tsx address pointer interception between the global drawer and the practice menu. Verify the 767 px breakpoint and orientation changes with both drawers.
- js/chatbot.js keeps a failed prompt and exposes the actual error instead of replacing it with an unrelated local reaction list. Explicit suggestions remain available. Exercise 429, 503, empty data, timeout and stale answers after navigation with mock routes.

### Chemistry and reference data

- lab-3d/src/engine/aqueousProjection.ts uses the actual dissolved magnesium hydroxide inventory at vessel temperature. The previous projection could overwrite the finite dissolution model with its 25 °C endpoint. lab-3d/tests/magnesium_phase.test.ts repeats 100 projections at each of 25 and 40 °C and checks recovery of an incorrect pH. The original conservation checks remain.
- scripts/generate-structure-catalog.mjs filters out ionic candidates for a neutral gas. NO₂ previously inherited CID 946 and nitrite coordinates. Neutral gas now has a composition representation. Do not imply experimental coordinates. Verify [NIST nitrogen dioxide](https://webbook.nist.gov/cgi/cbook.cgi?ID=C10102440) and [ChEBI nitrite](https://www.ebi.ac.uk/chebi/CHEBI%3A16301).
- scripts/build-library.mjs displays charges for seven curated ions. Atom accounting uses the underlying sum formula. Free ions must not inherit neutral molecular reactions from a formula-only join. A future charge-aware matcher should include species identity and phase. scripts/build-study-references.mjs separates NO2 and NO2-. Test both the map and the rendered URLs.
- scripts/audit-library.mjs compares tags. The fifteen mismatches were reconciled from article data into the reference index. tests/library.test.mjs and tests/reaction-lessons.test.mjs enforce separate identities and exclude inappropriate molecular examples for free ions.
- **Regeneration caveat.** scripts/build-library.mjs recreates the entire reference output directory. Use a disposable copy containing all editorial photos and source indexes. A partial copy here completed reference generation but its final editorial step stopped due to missing copied images. Selected records and relevant links were merged back. The main checkout passed the library tests and editorial audit. Do not treat one-off scripts in outputs/qa59 as a general regeneration pipeline. Verify the generated nitrite caption still contains the charge when recreating the media block.
- [Reaction ledger](outputs/qa59/Phan-ung.csv), [chain ledger](outputs/qa59/Chuoi.csv), [document ledger](outputs/qa59/Thu-vien.csv) and [identity ledger](outputs/qa59/Dinh-danh.csv) include individual keys for further review. The scope is 1,540 core articles and 2,034 total indexed documents. The two indirect subject links flagged in Round 1 were resolved in Round 2 (see below: now 1,561/1,561 direct links). The internal article-count target is still unmet.
- 11,094 molecular records, 2,997 net ionic transformations, 15,000 chains and 1,561 subjects were covered by automated validation. Of the molecular records, 10,775 are family-rule entries and 319 have a different evidence classification. The checks covered identifiers, structure, conservation and adjacent chain steps. They do not establish physical feasibility, reaction rate or teaching suitability.

### Round-2 concrete repairs and candidate provenance

All Round-2 fixes below were implemented, rebuilt cleanly into `dist/` under Node `v22.24.0` (`CHEMDEX_JOBS=1`), and verified on the exact final candidate (`chemdex-tools-b90014a54ca5f06065b0`):

1. **Build pipeline & anti-FOUC bootstrap (`UI05`, `UI07`, `R01`):**
   - `vite.config.mjs`: injected `<script id="chemdex-theme-boot">` (`head-prepend`) and `/css/offline-fonts.css` into every Vite HTML build output so `40/40` shell HTML entry points in `dist/` boot theme and offline fonts before first paint (previously `23/40` omitted them because `build-platform.mjs` ran `cleanHtml(output)` before copying Vite output).
   - `scripts/build-platform.mjs`: added `renameWithRetry()` with Windows `EPERM`/`EBUSY` backoff and lock diagnostics naming `scripts/preview.mjs`.
   - Verified via `outputs/qa-round2/scripts/verify-final-dist.cjs` (`outputs/qa-round2/build-verify-final.json`): `40/40` shell HTMLs contain `chemdex-theme-boot` and `/platform/sidebar.js`, `618/618` offline manifest files exist in `dist/` with **0 missing and 0 SHA-256 mismatches** against `dist/sw.js` (`85,002,576` bytes), and `dist/platform/structures.js` preserves `dong-ii-sunfat-cuso4` (`mangled=false`).
2. **Chemistry & chemical identity integrity (`K01`, `K03`, `K04`, `X03`, `X06`):**
   - `shared/compounds.json`: corrected `crystal-cscl` (`CsCl`) `molarMass` from `36.45` (HCl) to `168.36` g/mol and deduplicated repeated aliases across 55 compound entries.
   - `scripts/generate-structure-catalog.mjs`: hardened neutral-vs-ion filtering to `row.kind === 'ion' ? c.kind === 'ion' : c.kind !== 'ion'`.
   - `scripts/build-study-references.mjs`: separated all 7 curated ions (`HCO₃⁻`, `CO₃²⁻`, `SO₄²⁻`, `NH₄⁺`, `OH⁻`, `NO₃⁻`, `NO₂⁻`) onto explicit charged keys and stopped registering uncharged Hill keys (`CHO3`, `CO3`, `O4S`, `H4N`, `HO`, `NO3`).
   - `trung-tam/src/utils/remarkStudyLinks.ts`: added charge-aware formula matching (`[⁰¹²³⁴⁵⁶⁷⁸⁹]*[⁺⁻]|\^\d*[+-]`) and `canonicalFormulaKey()` so charged ions strictly link to ion dossiers and never fall back to neutral molecules (`NO₂⁻` → `ion-nitrit-no2`, `NO₂` → `nito-dioxit-no2`).
   - `scripts/build-library.mjs`, `scripts/substance-narratives.mjs`, `shared/library-photos.generated.json`, `trung-tam/src/data/reference/ion-*/index.json`, and `trung-tam/src/data/reference-index.generated.json`: replaced uncharged Hill labels with charged ion formulas in captions and `editorialEvidence`.
   - `trung-tam/src/data/index.json`, `docs/metan-ch4/index.json`, `docs/hydrogen-h/index.json`: added `lab3d-label-CH4` to `chat-metan` and `atom-H` to `001_H`, eliminating the final 2 indirect subject links (**1,561/1,561 direct links**).
   - `shared/chemistry/structure-generator.mjs`: stripped molarity parentheticals (`0.1 M`, etc.) in `structureFormula()`, reducing rejected lab labels in `shared/structure-generation-report.json` from `16` to **0**.
   - `dau-truong/src/data/questionCleaner.ts` & `chemistryPureGenerators.ts`: replaced `.mjs` imports (`formula.mjs`, `precipitates.mjs`) with pure TS equivalents so Vercel CommonJS `api/dispatch.ts` loads cleanly (`tests/api-dispatch.test.mjs` and `tools-unit` 44/44 pass).
   - Added regression tests in `tests/library.test.mjs` and `tests/library-equation-links.test.mjs`; deep audit (`outputs/qa-round2/chemistry-audit-deep.json`, `curated-reactions-audit.json`) confirmed 0 GCD/overlap/conservation/sign errors across 11,094 molecular reactions, 184/184 byte-identical Lab 2D & Lab 3D `reactions.vi.json` entries, and 118/118 elements with 0 zero-for-unknown errors.
3. **WebGL context loss/restore recovery (`R05`):**
   - `platform/viewer.js`: bound `webglcontextlost` and `webglcontextrestored` directly to 3Dmol's internal WebGL canvas (`this.viewer.getRenderer()?.getContext()?.canvas`, distinct from `this.viewer.getCanvas()`), displaying `"Ngữ cảnh WebGL tạm gián đoạn — đang chờ khôi phục mô hình…"` during loss, reopening cleanly on restore (`isContextLostAfterRestore: false`), rendering before PNG export, and detaching listeners in `dispose()`. Verified alongside the no-WebGL 2D software fallback (`outputs/qa-round2/captures/r05-nowebgl-fallback.png`).
4. **Quick Search sync reopen & closing-dialog race (`UI08`):**
   - Run 2 of the 128-test Chromium suite caught a genuine race in `tests/browser/workspace.spec.mjs:3` (original trace preserved at `outputs/qa-round2/traces/workspace-search-run2/`): after `Escape`, `#quick-search` stayed laid out for 240 ms via CSS `display 0.24s allow-discrete` while `Ctrl+K` awaited an uncached dynamic `import('./search.js')`, allowing `fill("29")` to land before `openSearch()` reset `input.value = ""`.
   - Fixed in `platform/sidebar.js` (cached `searchModule` for synchronous reopen after first load), `platform/search.js` (`dialog.inert = true` on close, `dialog.inert = false` on open), `platform/common.js` (guard queued `close` focus return with `if (!dialog.open)`), and `platform/sidebar.css` (`pointer-events: none` on `:not([open])`). Verified 30/30 in 3× repeat (`outputs/qa-round2/log/workspace-fixed-repro.log`) and 128/128 in the final clean Chromium run.

#### Final candidate provenance (`outputs/qa-round2/provenance-final.txt`)

| Artifact | Size (bytes) | SHA-256 |
|---|---:|---|
| `dist/sw.js` (`chemdex-tools-b90014a54ca5f06065b0`) | 99,243 | `897c03539c3a4b4d65a8c6780c84ff72c6ab024f7b14e0db7c2a201908e55575` |
| `dist/index.html` | 1,633 | `e2898bc15004fb508652ec45e731f97896417ef2011ddda2b94dfefaae352c26` |
| `dist/tien-ich/hoa-ly/tinh-ph/index.html` | 2,000 | `94c0d7d02f3afdd8c2807eecf805f4f0c85fa9d45e03cffbddf7a334b809bd4c` |
| `dist/tien-ich/cau-truc-3d/index.html` | 1,519 | `b00e69a64ab02305b4e4ad0eadf697f878ee83fcfcf5e8696796dc03666e1185` |
| `dist/trung-tam/index.html` | 1,339 | `21a15453db6d43b7993de8a3dbdbef206e15ba712f6b24e364edbbfc8b11b940` |
| `dist/lab-2d/index.html` | 1,746 | `abfd7ddd214d211b2aa1ac3a5c18c8e7c643dab59f0649c6d8a0f377db6612cb` |
| `dist/lab-3d/index.html` | 2,881 | `b76343cc3ae8de80eccf3535b37e99864ec221b747f615f89cafc259923dafce` |
| `dist/dau-truong/index.html` | 2,345 | `a15da25f9e6007778a63280ebe5e4063694b8b1e91a379c3bdaa091c62bc2718` |
| `dist/platform/sidebar.js` | 116 | `8a1bd4dd068b761e21091cf3bc23b28802c82d8a50a04f47ff7326607cee61e8` |
| `dist/platform/sidebar.css` | 44,555 | `17ba1ca7be574d6a247296cd039820db5799e961c7dd8a9cc4ad26872bbca869` |
| `dist/platform/viewer.js` | 221 | `e82d81d49070f1385d239984fba36281a22da010faf3d53179570d623dce8a66` |
| `dist/platform/structures.js` | 742,954 | `e3105d781973e0607b4c45404a424a0adc6f2eb12bb499c2f3ed6d4e00a4c47d` |
| `shared/compounds.json` | 48,336 | `c3a64cf574ad364a928c00f385713a4fc7fec6a62bb86146c50571bac6da0f2d` |
| `shared/study-references.generated.json` | 85,345 | `092676a78942766e6398cb5541261209634374bdfe7df8ba610851198c5db35c` |
| `shared/library-coverage.generated.json` | 1,803,748 | `2b014f684c637dce7f48f91067e6432c7b4b691bf7f468ee47a0a667626c6be7` |

### Evidence interpretation

Lab 3D covered 5,282 tests across multiple invocations. The main batch passed 4,931 of 4,937 and the separate automatic file passed 343 of 345 on the first attempt. Eight timeouts passed on targeted reruns. Review log/lab.log, log/auto.log, log/lab-retry.log, log/targeted.log and log/mgso4.log under outputs/qa59. Lab 2D passed 222 of 222 with the timeout adjusted. Lab 3D and API TypeScript checks passed. These combined results do not certify a single clean run or real-device performance.

The onboarding check completed 29 actions per viewport at 1440 × 960 and 390 × 844. Nine additional checks covered stale filters, real picking, pause recovery, narrow layout, landscape confirmation, automatic recovery, focus isolation, blocking outside clicks and cleanup. Read the [tour report](outputs/qa59/Onboarding/report.json), [automatic workspace report](outputs/qa59/AutoWorkspace2/workspace-browser.json) and [operations report](outputs/qa59/operations/report.json). The operation suite checks wiping, mass accounting, crystal recovery and cold/warm conditions. The workspace test starts with a prepared tour state. The onboarding test uses a fresh profile.

The initial Chromium suite passed 109 of 128. The summary at the end of this document reconciles targeted reruns. Older tests referenced retired labels, changed article headings, a historical drawing date or network routes missing trailing slashes. Intercept only the intended calls with fixtures. Keep the published drawing schedule and results untouched. The test clock belongs exclusively in the survey test context.

## Execution cards for all 59 original cases

Each card retains its original priority. A local repair only closes the specific defect described. Use the CSV for the original acceptance wording and the latest logs for execution status.

### UI01 · P1 · Inventory tab contrast

- **Procedure** — Select each tab, hover and focus it, then toggle both themes. Measure text against the rendered strip and compare screenshots.
- **Acceptance** — At least 4.5 to 1 for normal text. Selection also has an underline and aria-pressed.
- **Evidence and next action** — Implemented. Verify every tab over the projector.

### UI02 · P1 · Quick sample content

- **Procedure** — Open every quick sample. Compare labels, formula, source, details and launch messages in success and error states.
- **Acceptance** — Each visible control remains readable during loading, disabled and selected states.
- **Evidence and next action** — Heading and description verified. Complete the full sample matrix.

### UI03 · P1 · Floating controls

- **Procedure** — Move the readings panel over wall, glass and bench. Toggle shortcuts and burner controls. Dismiss with Escape.
- **Acceptance** — Readings stay visible and focus returns to the trigger.
- **Evidence and next action** — Surface fix and Escape tested. Check color over high-glare backgrounds.

### UI04 · P1 · Lesson navigation

- **Procedure** — Search NaOH, choose a topic, inspect a lesson, switch to chains and back, then enter an unknown query.
- **Acceptance** — Query and selection persist. Empty and loading states explain recovery.
- **Evidence and next action** — Filter persistence covered. Test delayed and missing data.

### UI05 · P1 · Theme persistence

- **Procedure** — Check cold start, two windows, refresh and navigation through the home page, both labs, the library and tools.
- **Acceptance** — The icon, root classes and saved preference agree without an initial flash.
- **Evidence and next action** — Four browser smoke checks completed. Review first-frame recording on cold cache.

### UI06 · P1 · Repeated switching

- **Procedure** — Toggle ten times with a lesson selected. Repeat mid-pour and while a panel is dragged.
- **Acceptance** — No orphaned overlay, scene reset, duplicate transfer or change in chemical colors.
- **Evidence and next action** — Ten switches passed with the lesson open. Repeat during motion.

### UI07 · P2 · Storage faults

- **Procedure** — Seed obsolete, invalid and malformed preferences. Prevent storage access and reload.
- **Acceptance** — Readable defaults, no uncaught error and local toggling still works.
- **Evidence and next action** — Four browser checks passed on the pH utility. Extend to every entry point.

### UI08 · P1 · Keyboard accessibility

- **Procedure** — Zoom to 125, 150 and 200 percent. Navigate with Tab, Shift+Tab, Enter, Space, Escape and a screen reader.
- **Acceptance** — Visible focus, proper dialog trapping, focus return and reachable actions.
- **Evidence and next action** — Keyboard paths partially covered. Run with NVDA and real zoom.

### UI09 · P1 · Mobile layout

- **Procedure** — Rotate an open panel with a long reaction name and software keyboard. Inspect narrow and landscape captures.
- **Acceptance** — No document overflow. Controls remain tappable at both edges. Aim for 44 px touch targets.
- **Evidence and next action** — Six viewport widths passed the document overflow check. Physical keyboard overlay remains.

### UI10 · P2 · Alternative presentation

- **Procedure** — Enable reduced motion, OS high contrast and grayscale. Disable View Transition support independently.
- **Acceptance** — Errors and selection remain distinguishable without color. Actions do not require waiting for transitions.
- **Evidence and next action** — Reduced motion and fallback tested. Verify forced colors.

### M01 · P1 · First visit

- **Procedure** — Pause and resume the guide, refresh, perform a wrong action and open a direct lesson link.
- **Acceptance** — No trapped mask or duplicated vessel. Recovery resumes the correct step.
- **Evidence and next action** — Desktop and narrow tours passed. Verify invalid deep links.

### M02 · P1 · Resizable side panels

- **Procedure** — Open both panels, resize to their limits using drag and keys, dismiss and reopen, then change workspace.
- **Acceptance** — Hit testing and visible viewport align. Panel state and camera remain coherent.
- **Evidence and next action** — Workspace automation passed. Check touch resizing at minimum width.

### M03 · P0 · Dragging and locking

- **Procedure** — Move a vessel, lock it, retry movement and cancel a drag with Escape, blur and pointer loss.
- **Acceptance** — Exactly one vessel remains. Lock is respected and camera controls return.
- **Evidence and next action** — Lock paths passed. Cover pointer loss on physical hardware.

### M04 · P0 · Solid samples

- **Procedure** — Cut a sample twice, drop pieces inside and outside vessels, undo and redo. Log specimen IDs and mass.
- **Acceptance** — Visible pieces track inventory. No silent disappearance or duplicate material.
- **Evidence and next action** — Carrier and recovery checks passed. Reproduce the complete two-cut gesture.

### M05 · P0 · Pipette transfer

- **Procedure** — Aspirate, dispense partially and change target while a drop travels. Repeat near capacity and with an empty donor.
- **Acceptance** — Debited, airborne, received and spilled totals balance. Each arrival is applied once.
- **Evidence and next action** — Unit coverage for droppers and measurements. Record edge drops.

### M06 · P0 · Pouring

- **Procedure** — Tilt slowly, pause, change angle, leave the rim, cancel and repeat at different speeds.
- **Acceptance** — Stream, sound, source and destination stop coherently with no duplicate transfer.
- **Evidence and next action** — Transport and gesture suites passed. Listen on presentation hardware.

### M07 · P1 · Stirring

- **Procedure** — Insert and withdraw the rod, cross a rim and move to a second vessel with mouse, pen and touch.
- **Acceptance** — Only a contacted vessel responds. No unintended camera movement.
- **Evidence and next action** — Rod gesture tests passed. Real stylus remains.

### M08 · P0 · Titration

- **Procedure** — Read initial level, deliver drops near endpoint, close valve and reset. Compare several frame rates.
- **Acceptance** — Readings match delivered volume and a separate answer key within stated tolerance.
- **Evidence and next action** — Burette and curve tests passed. Verify external answer keys.

### M09 · P0 · Heating

- **Procedure** — Toggle heat, move the vessel, pause and reset during a phase change.
- **Acceptance** — One simulation clock controls temperature and visual state. No pending timer after reset.
- **Evidence and next action** — Heating tests passed. Repeat while backgrounding the app.

### M10 · P0 · Gas handling

- **Procedure** — Connect, disconnect and reroute the virtual gas delivery line. Trace the receiver and vented quantity.
- **Acceptance** — Disconnected targets stop receiving. Distinguish contained, released and remaining gas.
- **Evidence and next action** — Gas delivery and replay tests passed. Check every routing variant.

### M11 · P1 · Measurements

- **Procedure** — Change vessel while pH, temperature, mass and history are shown.
- **Acceptance** — Every readout refers to the same vessel ID. Missing measurements are explicit.
- **Evidence and next action** — Volume and projection covered. Compare all instruments simultaneously.

### M12 · P0 · Reaction replay

- **Procedure** — Wait after completion, reopen the panel, toggle theme and resume repeatedly.
- **Acceptance** — No additional gas, precipitate, points or reaction replay without new reactants.
- **Evidence and next action** — Replay unit tests passed. Repeat visually for each reaction family.

### A01 · P1 · Deep links

- **Procedure** — Enter the same activity from the periodic table and library, then try missing and malformed IDs.
- **Acceptance** — Correct preset or explicit recovery. No silent substitution.
- **Evidence and next action** — Link tests exist. Verify direct URLs after route normalization.

### A02 · P0 · Automatic catalog

- **Procedure** — Execute every available director ID and log its phases, elapsed time, inputs, destination and final state.
- **Acceptance** — Complete without NaN, missing equipment, scene hangs or manual-state mutation.
- **Evidence and next action** — All tests in the automatic file passed across runs. Recheck visual timelines.

### A03 · P1 · Playback

- **Procedure** — Double-click play, pause in transfer, change speed, seek where available and restart three times.
- **Acceptance** — One director. Narration, subtitles and motion follow the same step.
- **Evidence and next action** — Automatic and narration tests passed. Listen to every demo cue.

### A04 · P1 · Camera and workspace

- **Procedure** — Switch close view, open timeline, change to manual and return.
- **Acceptance** — No camera clipping, hidden audio or transfer of materials between workspaces.
- **Evidence and next action** — Workspace automation passed. Audit background audio.

### A05 · P0 · Multistage chemistry

- **Procedure** — Compare amphoteric behavior, excess reagent, precipitation and redissolution step by step.
- **Acceptance** — Each change has a documented model assumption and an independent chemistry reference.
- **Evidence and next action** — Model tests exist. Specialist review is pending.

### A06 · P1 · Instrument realism

- **Procedure** — Inspect glassware, scale, electrodes, temperature and solids at low and high graphics settings.
- **Acceptance** — Marks and levels remain legible. Illustration limits are documented.
- **Evidence and next action** — Selected captures exist. Complete the graphics and device matrix.

### A07 · P0 · Practice and exam

- **Procedure** — Skip a step, submit a wrong answer, retry, download and reopen each result format.
- **Acceptance** — Score, session ID, language and actions agree. No double scoring or premature disclosure.
- **Evidence and next action** — Report unit tests passed. Manually verify exported files.

### K01 · P0 · Gas versus ion

- **Procedure** — Trace NO₂ and nitrite from ID to article, model and back. Add near-match tests for other charged pairs.
- **Acceptance** — Distinct identity and charge. No neutral reactions inside the nitrite dossier.
- **Evidence and next action** — Repaired and covered. Obtain a validated neutral geometry before claiming one.

### K02 · P1 · Metadata

- **Procedure** — Compare article fields and indexes including tags, aliases, formulas, slug and file paths.
- **Acceptance** — No metadata conflicts or duplicate records.
- **Evidence and next action** — Fifteen discrepancies corrected. Keep both audit commands in CI.

### K03 · P0 · Identity coverage

- **Procedure** — Follow both directions of each of 1,561 subjects. Classify ambiguous names, hydrates, isomers and shared articles.
- **Acceptance** — Each ID resolves to the right substance or an explicitly documented relation.
- **Evidence and next action** — Automated mapping complete. Review the two indirect links and semantic matches.

### K04 · P0 · Reaction validation

- **Procedure** — Validate atom counts, charge, coefficients, state, direction and spectators against rendered formulas.
- **Acceptance** — Balanced expressions with supported conditions and justified exclusions.
- **Evidence and next action** — Structure checks passed. Individual scientific approval pending.

### K05 · P0 · Evidence quality

- **Procedure** — Group all 11,094 records by source and family. Record exceptions, limiting conditions and provenance per ID.
- **Acceptance** — Each claim has a source, reviewer, date, assumptions and verdict.
- **Evidence and next action** — Ledger exported. Family-level citations alone are insufficient.

### K06 · P0 · Three-step chains

- **Procedure** — Trace each product into the next input and inspect reagents and workup.
- **Acceptance** — All 45,000 transitions match. Independent conditions are documented.
- **Evidence and next action** — Automated adjacency passed. Feasibility still needs review.

### K07 · P0 · Editorial and safety

- **Procedure** — Read each lesson, rubric, caption, narration and warning against a primary source. Escalate high-risk claims to a second qualified reviewer.
- **Acceptance** — Citations identify edition and section. Conflicting claims stay out of the demo.
- **Evidence and next action** — Automated editorial checks only.

### K08 · P1 · Element data

- **Procedure** — Audit all 118 cells, isotope details, configurations, masses, units and model links.
- **Acceptance** — Document rounding, exceptions and unknown fields. No missing value is displayed as zero.
- **Evidence and next action** — Automated profiles and isotope checks passed. Verify individual references.

### K09 · P1 · Vietnamese and English

- **Procedure** — Switch language through lists, difficulty, hints, errors and reports. Try accent-free searches.
- **Acceptance** — Terminology consistent in full sentences. Formulas, proper names, IDs and URLs preserved.
- **Evidence and next action** — Quick sample copy fixed. Review remaining translated UI.

### K10 · P1 · Media and credits

- **Procedure** — Check images, models, attribution, license and source links. Repeat without internet.
- **Acceptance** — Missing assets explain recovery. Every reused asset has a suitable credit.
- **Evidence and next action** — Local cover files checked. External link and license review remains.

### X01 · P1 · Periodic table

- **Procedure** — Switch heat maps and filters. Open each element, its isotopes and linked lesson. Go back using keyboard and touch.
- **Acceptance** — Correct element, units, colors and focus. No rejected transitions.
- **Evidence and next action** — 118 profiles audited. Repeat rapid changes after the sidebar repair.

### X02 · P1 · Structure viewers

- **Procedure** — Rotate and zoom a molecule, isomer, mineral and crystal. Cycle 20 models. Simulate missing geometry.
- **Acceptance** — Validate centers and bonds against references. Explain absent data and release WebGL resources.
- **Evidence and next action** — Crystal checks passed. Recheck the unavailable-model fixture and GPU usage.

### X03 · P0 · Lab parity

- **Procedure** — Use the same lesson in 2D, 3D and the library. Reverse order after reset. Compare quantities and conditions.
- **Acceptance** — Consistent equation and explanation under identical conditions. Disclose simulation limits.
- **Evidence and next action** — 2D suite passed. Prepare a side-by-side teaching review.

### X04 · P0 · Safety academy

- **Procedure** — Walk every virtual decision branch including wrong answers and retries. Compare warnings in both labs.
- **Acceptance** — No points for unsafe decisions. Readable warnings reviewed by a qualified educator.
- **Evidence and next action** — Startup sampled. Independent review required before live teaching.

### X05 · P0 · OCR

- **Procedure** — Load synthetic clear, blurred, rotated and unsupported samples including charges. Correct a character and rebalance.
- **Acceptance** — Flag uncertain recognition. Require confirmation. Keep species intact and allow retries.
- **Evidence and next action** — Verification suite available. Expand the image corpus.

### X06 · P0 · Equation tools

- **Procedure** — Use independent answers for balancing, net ionic forms, oxidation, electrons, chains and limiting reagents. Include impossible inputs.
- **Acceptance** — Compare steps, coefficients, units and final results. Reject unsolvable problems.
- **Evidence and next action** — Internal tests and ledgers available. Obtain external answers.

### X07 · P0 · Calculators

- **Procedure** — Cover pH, solution, yield, mole, equilibrium, electrochemistry, kinetics and thermodynamics. Probe zero, negative, decimal comma, exponents and unit changes.
- **Acceptance** — Document domains and tolerances. Round last. Clear stale results and reject invalid values.
- **Evidence and next action** — pH browser smoke and calculator tests. Verify offline recovery and boundary answers.

### X08 · P1 · Reference tools

- **Procedure** — Search by synonym and Unicode formula. Omit one input in solubility, color, naming, potential, condition and spectrum tools.
- **Acceptance** — Correct units and target. Explain ambiguity. Follow links to the exact record.
- **Evidence and next action** — Route fixes implemented. Review incomplete queries per utility.

### X09 · P1 · Library and media

- **Procedure** — Search, bookmark, inspect history, reload and follow a deep link. Block a video or document asset.
- **Acceptance** — Retain progress. Provide image descriptions, matching captions and fallback summaries.
- **Evidence and next action** — Route and media checks. Verify actual subtitles before presentation.

### X10 · P0 · Arena

- **Procedure** — Run practice locally then two isolated staging clients. Submit twice, let time expire, disconnect and reconnect.
- **Acceptance** — One score per accepted answer. Both timers and final states agree.
- **Evidence and next action** — Mobile navigation repaired. Two-client staging proof pending.

### X11 · P1 · Assistant

- **Procedure** — Use synthetic incomplete prompts, abort and retry. Simulate service refusal and a delayed stale response.
- **Acceptance** — Keep the prompt, isolate responses and show actionable errors. Validate sources.
- **Evidence and next action** — Error fallback repaired. Test cancellation races separately.

### X12 · P1 · Editor and survey

- **Procedure** — Create a synthetic draft, undo, reopen, import invalid data and round trip a valid export. Recompute fixture charts.
- **Acceptance** — No draft loss or live writes. Exact totals, denominators, percentages and labels.
- **Evidence and next action** — Use an isolated clock for historical fixtures. Recheck the published view separately.

### R01 · P0 · Build provenance

- **Procedure** — Copy the full working tree to a disposable location. Record revision, dirty patch, untracked inputs, Node, lock and data hashes. Build from scratch.
- **Acceptance** — Match every package to its manifest. Record warnings separately from runtime defects.
- **Evidence and next action** — Integrated local build available. Reproduce cleanly with all assets.

### R02 · P0 · Projection stability

- **Procedure** — Run magnesium_phase alone, then all Lab tests. Compare 100 iterations at each temperature including pH, model, quantity and render count.
- **Acceptance** — An unchanged projection returns null. Repair stale pH once. Preserve mass and temperature.
- **Evidence and next action** — Regression passed. Retain the original assertion and profile renders on hardware.

### R03 · P1 · Cache and offline

- **Procedure** — Cold start, reload, throttle, interrupt loading, reconnect and upgrade an older cached release.
- **Acceptance** — Advertised offline features work. Network features explain recovery. No mixed versions or lost work.
- **Evidence and next action** — Offline tests cover selected flows. Test a real upgrade.

### R04 · P1 · Performance

- **Procedure** — After warmup cycle 2D, 3D and viewers 20 times and run 30 minutes. Log FPS, p95 frame time, heap, textures and listeners every minute.
- **Acceptance** — Target 30 FPS on the presentation laptop. Investigate sustained resource growth, freezes and shader errors.
- **Evidence and next action** — Workstation timings are load-sensitive. Hardware trace pending.

### R05 · P1 · Lifecycle

- **Procedure** — Background, lock and resume. Simulate WebGL loss and restoration. Launch with low settings and without WebGL.
- **Acceptance** — Recover or guide the user. No catch-up burst, duplicate audio or lost saved progress.
- **Evidence and next action** — Pause checks passed. Physical lifecycle and GPU tests pending.

### R06 · P1 · Browser coverage

- **Procedure** — Run desktop Chromium, Chrome, Edge, Firefox and WebKit. Repeat critical touch flows on Android and iOS Safari.
- **Acceptance** — Record versions, devices and trace on failure. Keep emulation separate.
- **Evidence and next action** — Five pH theme checks per Chrome, Edge, Firefox and WebKit. Actual phones pending.

### R07 · P1 · Installable packages

- **Procedure** — If used in competition, clean install and upgrade Windows and Android packages on dedicated devices. Check deep links, export and offline launch.
- **Acceptance** — Record permissions and versions. Preserve data and verify rollback.
- **Evidence and next action** — Device and package sign-off pending. Record applicability with the presenter.

### R08 · P0 · Competition rehearsal

- **Procedure** — Run periodic table to lesson to 3D to measurement to exercise to result three times. Disconnect after warmup once. Photograph from the last row.
- **Acceptance** — All three runs finish without developer tools. Record duration, incidents and backup readiness.
- **Evidence and next action** — Requires venue, projector and exact competition hardware.

## Latest run and recovery record

- The 59 plan entries and 128 Chromium tests are different units. After Round 2, the [CSV](outputs/qa59/Ket-qua-59.csv) marks **11** entries with a verified repair (`UI01`, `UI02`, `UI03`, `UI05`, `UI07`, `K01`, `K02`, `K09`, `X11`, `R01`, `R02`), **46** partially verified, and **2** awaiting physical equipment (`R07`, `R08`). Even repaired entries may retain physical-hardware or venue acceptance steps. No competition sign-off has been issued.
- **Round-2 final single-pass Chromium verification (`outputs/qa-round2/log/chromium-final-128.log`):** **128/128 passed in 12.6 minutes** (`--project=chromium --workers=1 --timeout=120000`, exit 0, zero failures, zero retries) against the exact final candidate `dist/` (`chemdex-tools-b90014a54ca5f06065b0`). Earlier Round-2 runs and failure traces are preserved intact: Run 1 (`outputs/qa-round2/log/chromium-full-run1.log`, 127/128, transient SwiftShader close on `ionic-components.spec.mjs:4`, archived in `outputs/qa-round2/traces/ionic-components-run1/`, 12/12 on 3× repeat) and Run 2 (`outputs/qa-round2/log/chromium-final-candidate.log`, 127/128, Quick Search `workspace.spec.mjs:3` async-reopen race, archived in `outputs/qa-round2/traces/workspace-search-run2/`, fixed and verified 30/30 in `workspace-fixed-repro.log` before the clean 128/128 pass).
- **Round-2 4-engine × 6-route cross-browser matrix (`outputs/qa-round2/log/cross-matrix-primary.json`, `cross-matrix-firefox.json`):** Chrome `159.0.8154.113`, Edge `159.0.4402.78`, WebKit `27.2`, and Firefox `142.0.1` (via `.cache/qa-ff` Playwright 1.56.1) all passed across 6 routes (`/`, `/tien-ich/hoa-ly/tinh-ph/`, `/trung-tam/tai-lieu-so/?doc=ion-nitrit-no2`, `/tien-ich/cau-truc-3d/?compound=chem-cuso4`, `/lab-2d/`, `/dau-truong/practice/`): `hasBoot=true`, 0 desktop & 390 px mobile overflow, `UI05` cross-tab sync, `UI07` blocked `localStorage` on 3 routes, `UI10` `forced-colors` + `reduced-motion` + disabled `startViewTransition`, `K01` live `CsCl` (`168.36`) and `SO₄²⁻` rendering, **0 pageErrors**.
- **Round-2 deep Chrome UI audit (`outputs/qa-round2/log/ui-deep-audit.json`):** All 16 Quick Samples + launch CTA (17 controls) achieved minimum contrast **5.36:1** in both dark and light modes (`captures/ui02-quicksamples-dark.png`, `light.png`); `UI04` lesson search/filter/empty, `UI06` 10× rapid theme switching with active Lab 3D canvas, `UI08` 125%/150%/200% zoom (`0` overflow) + Tab focus, and `X01` 10× rapid element clicks all passed with 0 pageErrors.
- **Round-2 synthetic integration & resilience QA (`outputs/qa-round2/log/integration-resilience-final-v3.log`):**
  - `X10`: Two isolated browser contexts against real `server/routes/arena.ts` `command()` + transactional in-memory Firestore mock — simultaneous duplicate submissions awarded positive points once (`40` pts), offline submission failed cleanly, reconnect completed round 1 into synchronized `roundBreak`.
  - `R03`: Seeded legacy `chemdex-tools-legacy-v0` on `/404.html` before SW registration → SW preserved legacy cache (`ready: true, update: true`), upgraded all 618 files (`85,002,576` bytes, `update: false`), purged legacy cache, and served `/tien-ich/hoa-ly/tinh-ph/` offline.
  - `R05`: Exercised `WEBGL_lose_context` on 3Dmol's internal WebGL canvas → displayed Vietnamese loss notice, recovered cleanly (`isContextLostAfterRestore: false`), and verified no-WebGL 2D software fallback (`captures/r05-nowebgl-fallback.png`).
- **Round-2 unit & audit suites (all exit 0, zero failures):** `test:platform` **82/82** (`outputs/qa-round2/log/platform-final.log`), `test:library` **22/22** (`library-pass2.log`), `tools-unit` (13 files incl. `api-dispatch`, `stoichiometry`, `physical-calculators`, `ocr-verification`, `arena-round`, `editor-drafts`, `survey-upgrades`) **44/44** (`tools-unit-pass3.log`), `lab-2d` Vitest **222/222** (`lab2d-vitest.log`), `lab-3d` `tsc --noEmit` + `magnesium_phase.test.ts` **5/5** (`lab3d-mgso4.log`), `test:reactions`, `test:crystals`, `catalog:audit`, `library:audit-editorial`, `periodic:audit`, and `lint:api` all passed. (Groups may overlap; do not sum into a single test count.)
- **Round-1 baseline record (preserved):** [Chromium baseline](outputs/qa59/log/browser.log) passed 109 of 128; targeted retries (`retry-browser.log`, `qa59-third.log`, `qa59-fourth.log`, `qa59-cid.log`) closed those gaps locally; the Round-1 `build2` `EPERM` lock was resolved permanently in Round 2 via `renameWithRetry()` and clean rebuild (`build-final-candidate-v3.log`).
- Check the actual 3D viewer anchor for chem-cuso4 and follow it to the article. Comparing standalone JSON alone missed the embedded bundle. Attempt the missing SDF with service workers blocked and a new browser context. A cached model is valid when the network fails, so verify warm-cache recovery in a separate scenario.
- Lab 2D intentionally starts with the desktop shelf visible and the mobile shelf closed. The test now asserts both defaults and exercises reopening. Lab 3D panel checks use an initialized tour profile. Validate first visits separately with the onboarding audit.
- The methanol article currently starts with reversible ester hydrolysis. The updated browser assertion checks the equilibrium arrow, methanol, linked substances, absence of a Lab shortcut in that paragraph and formula rendering. An educator should still review the examples and phase labels.

## Next delivery plan

| Order | Owner and inputs | Work and stopping condition | Status & evidence |
|---|---|---|---|
| 1 | Build engineer with the complete checkout | Stop the preview. Recreate the build with Node 22. Check all generated routes including aliases, the embedded viewer, nitrite caption, offline manifest and article media. Resolve any inconsistent file before proceeding. | **DONE (Round 2).** Clean build (`build-final-candidate-v3.log`), `40/40` shell HTMLs with `chemdex-theme-boot`, `618/618` SW SHA-256 checksums matched (`0` mismatches), `1,561/1,561` direct subject links, `0` rejected structure labels, `provenance-final.txt`. |
| 2 | Browser QA on the exact candidate | Run the full suite once with one worker. Record all failures before retrying. Repeat the four-engine theme matrix and expand beyond pH to the Lab, library, structure viewer and Arena. | **DONE (Round 2).** Single-pass **128/128** Chromium (`chromium-final-128.log`), 4-engine × 6-route matrix (`cross-matrix-primary.json`, `cross-matrix-firefox.json`), 17-control Quick Sample contrast (`min 5.36:1`), original failure traces preserved in `outputs/qa-round2/traces/`. |
| 3 | Chemistry reviewer using the CSV ledgers | Review every demonstration reaction first. Check identity, conditions, state, conservation, observations and uncertainty against independent references. Track rule-derived entries separately. Escalate discrepancies before including the lesson. | **PENDING (Specialist review).** Automated data/conservation/identity defects repaired (`CsCl`, all 7 ions, charge-aware links, 184/184 Lab 2D/3D parity). Human sign-off still required for `K04`–`K07`, `A05`, `X04`. |
| 4 | Integration QA with synthetic accounts | Use two isolated staging clients for Arena. Verify reconnect and duplicate submission. Test assistant cancellation and survey fixtures without live writes. Exercise cold, warm and upgraded offline profiles. | **DONE (Round 2 synthetic).** Verified `X10` 2-client Arena against real `server/routes/arena.ts` (`40` pts once, offline + reconnect → `roundBreak`), `R03` legacy cache upgrade (`618` assets), and `R05` WebGL context loss/restore (`integration-resilience-final-v3.log`). Repeat against live staging server before deployment. |
| 5 | Device QA with the presentation team | Perform R04 through R08 on actual hardware. Repeat UI01 and UI02 under venue lighting. Record whether packaged clients are in scope. Check the offline fallback without tools. | **PENDING (Physical hardware).** Requires presentation laptop (30-min endurance), NVDA screen reader (`UI08`), real Android & iOS Safari (`R06`), Windows/Android packages if used (`R07`), and 3 timed venue rehearsals with projector back-row photos (`R08`). |
| 6 | Release owner | Match the candidate hash to the rehearsed build. Review open P0 items individually. Keep any unverified demo path out of the presentation. After a change repeat affected tests and the complete rehearsal. | **PENDING (Final go/hold).** Match `dist/sw.js` (`897c0353…`) and `provenance-final.txt` to the rehearsed build after Steps 3 & 5. |

### Evidence format for the next run

Create a separate dated directory. Keep the original photos and failure logs. Store one record per case and environment with the following fields.

~~~text
case ID | priority | build hash | browser and OS | hardware or emulation
viewport and scale | theme | locale | network and cache | initial state
actions | expected | observed | first failure | suspected cause
source change | regression test | before photo | after photo | trace
remaining limitation | reviewer | date | disposition
~~~

Use the same seed, selected lesson and camera for paired photos. Take an uncropped screenshot before capturing a detail. When a failure disappears on a retry, retain the original trace and describe what changed. For the Vietnamese report, edit outputs/qa59/notes.txt and summary.html, regenerate with python -X utf8 outputs/qa59/report.py, then run node outputs/qa59/verify.cjs. Confirm 59 unique rows, no broken images, working search, image zoom and no page-level horizontal overflow at 390 and 1440 pixels.
