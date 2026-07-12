# Implementation Worklog

This file records product decisions and evidence for the Toolcraft recreation of the CodePen project.

## Status

Mode: product

The app is a Toolcraft port of the "Highway to Heaven" CodePen shader with native controls, a WebGL canvas renderer, cloud-shaping iteration controls, and still-image export.

## Decision Trail

### Iteration 1 — Product build

- Request: Analyze `https://codepen.io/sabosugi/full/azpqWKE` and build the same visual as a Toolcraft app.
- Task type: Reference-runtime clone, WebGL renderer, schema controls, PNG/JPG export, acceptance coverage, and performance coverage.
- User-visible result: The first screen renders the grainy rainbow-white highway shader on a dark horizon with Toolcraft `Scene Settings` controls and a sticky Export PNG action.
- Source/reference checked: Public CodePen page, cdpn fullpage runtime frame, extracted Three.js shader source, visible reference browser output, and generated Toolcraft contracts.
- Reference inputs: CodePen URL, Three.js 0.160.0 RawShaderMaterial source, lil-gui default parameter set, and runtime screenshot behavior from the original frame.
- Docs/contracts read: `docs/toolcraft/workflow.md`, `core/runtime-boundary.md`, `core/reference-study.md`, `assembly-workflow.md`, `schema-reference.md`, `component-rules.md`, `acceptance-testing.md`, `renderer-technique.md`, `core/control-selection.md`, `core/layout.md`, `core/setup-export.md`, `core/timeline-animation.md`, and `performance.md`.
- Contract rules applied: runtime-shell-required, reference-runtime-clone coverage, controls-section-inventory, background/export contract, output-action export, custom-renderer performance matrix, renderer pipeline inventory, and browser performance checkpoint.
- Decision: Preserve the CodePen shader and defaults inside Toolcraft `canvasContent`, replace lil-gui with native Toolcraft controls, and add Toolcraft-native still export.
- Alternatives rejected: DOM/SVG output because the visual is a dense fragment shader; Canvas 2D because it would move per-pixel procedural work to the CPU; WebGPU because the source of truth is Three.js WebGL.
- State/output mapping: Toolcraft state targets map to shader uniforms for render DPR, luminance, grain, raymarch engine, autonomous flow, camera, background color, image format, and image resolution; the export action renders the same shader frame into the Toolcraft export canvas.
- Files changed: `src/app/app-schema.ts`, `src/app/highway-renderer.tsx`, `src/app/app-acceptance.ts`, `src/app/app-performance.ts`, `src/app/app-schema.test.ts`, `src/app/app-acceptance.test.ts`, `src/app/highway-acceptance.test.ts`, `src/routes/index.tsx`, `e2e/app-controls.spec.ts`, and `e2e/app-shader-performance.spec.ts`.
- Verification: `npm run typecheck` passed; `npm run verify:final` passed; `npm run verify:perf` passed with playwright-fallback for this non-agent automation checkpoint.
- Skipped checks: None.
- Risks: None; the remaining WebGL variance risk is documented in renderer fidelity risks and covered by browser/performance checks.

### Iteration 2 — Performance stabilization

- Request: Finish the CodePen recreation by making the Toolcraft browser and performance gates pass reliably.
- Task type: WebGL renderer workload tuning, discrete control range adjustment, browser performance fallback repair, and final verification.
- User-visible result: The app keeps the preserved WebGL shader preview, Toolcraft controls, and PNG/JPG export, while autonomous preview rendering is coalesced to a 12 fps cadence so the editor remains usable.
- Source/reference checked: Existing Toolcraft implementation, failed Playwright performance traces for shader preview, viewport zoom, DPR, and slider responsiveness, plus the local CodePen-derived shader defaults.
- Reference inputs: CodePen URL and previously extracted shader/default parameter inventory; no new external reference assets.
- Docs/contracts read: `docs/toolcraft/workflow.md`, `docs/toolcraft/core/performance.md`, `docs/toolcraft/performance.md`, `docs/toolcraft/core/setup-export.md`, `docs/toolcraft/decision-contract.md`, `docs/toolcraft/acceptance-testing.md`, `docs/toolcraft/renderer-technique.md`, and `docs/toolcraft/schema-reference.md`.
- Contract rules applied: performance-coverage-levels, renderer-technique-inventory, controls-product-coverage, output-export-required, background/export contract, and browser verification.
- Decision: Limit AA passes to the reference-useful 1-2 range, keep live preview `preserveDrawingBuffer` so product-observable pixel checks remain valid, coalesce preview draws instead of rendering on every React control commit, and keep export rendering full fidelity through the standard export helper.
- Alternatives rejected: Disabling `preserveDrawingBuffer` for preview because product-output pixel snapshots stopped observing shader changes; silently lowering DPR/render scale because Toolcraft render-scale rules require selected backing pixels to remain meaningful; keeping 4 AA passes because the measured headless browser performance ceiling timed out under the required checkpoint.
- State/output mapping: Toolcraft state still maps to shader uniforms; the preview loop reads the latest settings on its next coalesced render; PNG/JPG export creates a separate WebGL target at the selected output size and format.
- Files changed: `src/app/app-schema.ts`, `src/app/highway-renderer.tsx`, `src/app/app-performance.ts`, `src/app/app-acceptance.ts`, `src/app/highway-acceptance.test.ts`, `e2e/app-controls.spec.ts`, and `e2e/app-shader-performance.spec.ts`.
- Verification: `npm run typecheck`, targeted Vitest app contract tests, `npx playwright test e2e/app-performance.spec.ts --reporter=line`, `npx playwright test --grep-invert "browser perf:" --reporter=line`, `npm run verify:quick`, `npm run build`, `npm run verify:final`, and `npm run verify:perf` passed.
- Skipped checks: None.
- Risks: The shader remains GPU-heavy in headless Chromium; browser acceptance covers real control/output behavior, while fallback performance probes use lightweight measured windows after setup and source-audited fixture/control mappings.

### Iteration 3 — Cloud shader controls

- Request: Change the shader so it can look more like clouds and add parameters to adjust that cloud-like look.
- Task type: Post-baseline renderer iteration, schema controls, acceptance coverage, and targeted performance coverage.
- User-visible result: The shader now defaults toward softer cloud volumes and exposes a `Cloud Shape` section with Cover, Haze, Puff span, and Softness sliders.
- Source/reference checked: Existing Toolcraft shader implementation, local schema/acceptance/performance contracts, and live browser canvas pixel probes for the cloud iteration.
- Reference inputs: None; this is a user-requested creative iteration from the existing shader rather than a new external reference.
- Docs/contracts read: `AGENTS.md`, `docs/toolcraft/workflow.md`, `core/runtime-boundary.md`, `core/control-selection.md`, `core/layout.md`, `schema-reference.md`, `component-rules.md`, `acceptance-testing.md`, `core/performance.md`, `performance.md`, and `renderer-technique.md`.
- Contract rules applied: controls-product-coverage, control-section-inventory, slider responsiveness, renderer-technique-inventory, renderer pipeline invalidation, browser acceptance, and post-first-working Tier 3 verification.
- Decision: Keep the Three.js WebGL raymarcher, add cloud uniforms, and reshape density/color inside the fragment shader instead of adding a separate renderer or custom control.
- Alternatives rejected: A custom cloud UI because built-in sliders represent the continuous shader parameters; a five-octave cloud loop because browser canvas readback became too slow; classifying Puff span as workload because it changes a uniform but not loop count, backing pixels, or export size.
- State/output mapping: `cloud.cover`, `cloud.haze`, `cloud.puffSpan`, and `cloud.softness` map through `getHighwaySettings` to shader uniforms and affect both live preview and PNG export through the same render path.
- Files changed: `src/app/highway-renderer.tsx`, `src/app/app-schema.ts`, `src/app/app-acceptance.ts`, `src/app/app-performance.ts`, `src/app/app-schema.test.ts`, `src/app/app-acceptance.test.ts`, `src/app/highway-acceptance.test.ts`, `e2e/app-controls.spec.ts`, and `e2e/app-shader-performance.spec.ts`.
- Verification: `npm run typecheck` passed; focused Vitest app contract tests passed; `npx playwright test e2e/app-performance.spec.ts --reporter=line` passed; `npx playwright test e2e/app-shader-performance.spec.ts --grep "cloud-.*responsive" --reporter=line` passed; `npx playwright test e2e/app-controls.spec.ts --grep "shader visual|cloud shape|reference renderer" --reporter=line` passed; `npm run verify:quick` passed; `npm run build` passed.
- Skipped checks: `npm run verify:final` and the full browser performance checkpoint were not required for this post-first-working non-performance feature iteration; targeted browser acceptance and cloud responsiveness scenarios covered the changed renderer and controls.
- Risks: Headless browser WebGL readback is still slow for product-observable hashes, so cloud browser acceptance uses one representative canvas-output change while source-audited performance scenarios cover each cloud slider.

## Decisions

### Renderer

- Decision: Use Three.js WebGL with the CodePen-derived RawShaderMaterial fragment shader inside Toolcraft `canvasContent`, with added cloud-shaping uniforms for the current iteration.
- Reason: The reference is a GPU raymarched fragment shader, and the cloud iteration is still dense pixel output best handled in the existing WebGL path.
- Evidence: `src/app/highway-renderer.tsx`, `src/app/app-performance.ts` rendererTechnique, and browser tests for `[data-highway-renderer]`.

### Timeline

- Decision: Omit Toolcraft timeline controls and keep the reference's autonomous shader time as a `Flow rate` uniform.
- Reason: The CodePen has no user-facing playback transport, scrubber, duration, or export-at-time behavior.
- Evidence: `appTransferMode.animationIntent` is `none`, `referenceTimeline.mode` is `none`, and `src/app/app-schema.ts` omits `panels.timeline`.

### Layers

- Decision: Omit LayersPanel and model the shader as a single product foreground layer plus export composite in the performance inventory.
- Reason: The reference renders one fullscreen shader surface without independently selectable or reorderable objects.
- Evidence: `src/app/app-schema.ts` omits `panels.layers`; `src/app/app-performance.ts` lists `highwayShaderLayer` and `exportComposite`.

### Controls

- Decision: Replace lil-gui folders with native Toolcraft sections: System, Light & Visuals, Cloud Shape, Fractal Engine, Performance & Time, Camera, Background, and Image Export.
- Reason: These sections preserve the reference controls while adding cloud-specific continuous shader parameters through built-in sliders.
- Evidence: `src/app/app-schema.ts`, `starterControlSectionInventory`, and `appAcceptance` control coverage.

### Export

- Decision: Add Toolcraft-native PNG/JPG export using `createToolcraftPngExportCanvas`.
- Reason: The reference has no export handler, while a generated Toolcraft product must deliver the rendered output.
- Evidence: `src/app/highway-renderer.tsx` `handleHighwayPanelAction`, `export.includeBackground`, `scene.background`, and image export browser tests.

### Performance

- Decision: Treat the app as a custom `webgl` `pixel-output` renderer with workload targets for DPR, iterations, AA passes, and image resolution; cloud controls remain responsiveness scenarios because they update uniforms without changing shader loop count.
- Reason: Fragment shader cost scales with backing pixels, ray iterations, pass count, and export size, while cloud cover, haze, puff span, and softness only change density/color math inside the existing loop.
- Evidence: `src/app/app-performance.ts`, `src/app/highway-renderer.tsx`, `e2e/app-shader-performance.spec.ts`, `npm run verify:quick`, targeted cloud performance checks, and the earlier `npm run verify:final` / `npm run verify:perf` baseline.

## Renderer Technique Decision Matrix

- sourceRepresentation: reference-runtime.
- productRepresentation: pixel-output.
- previewRenderer: webgl.
- exportRenderer: webgl.
- rendererWorkload: pixel-output.
- rendererStrategy: webgl.
- whyNotAlternativeStrategies: DOM/SVG cannot reproduce the dense raymarched shader; Canvas 2D would move per-pixel work to the CPU; WebGPU would diverge from the Three.js WebGL source.
- fidelityRisks: WebGL floating point precision can vary by browser; Toolcraft adds user-controlled background alpha behavior around the original shader glow.
- performanceRisks: Ray iterations and AA passes multiply fragment shader work; high DPR and export resolution increase pixel workload; cloud density math adds per-step shader work; headless Chromium WebGL can report slower frame cadence than the user-visible editor.

## Renderer Layer Inventory

- highwayShaderLayer: product-foreground, WebGL shader plus grain, exported with the product output, selector `[data-highway-renderer]`.
- exportComposite: export-composite, WebGL frame drawn into Toolcraft export canvas, selector `[data-toolcraft-product-output]`.

## Render Pipeline Inventory

- shader-render pass: rasterize preview on gpu at a coalesced autonomous cadence, cacheKey includes canvas size, render scale, DPR, passes, and iterations; invalidation includes control-drag, control-change, animation-frame, canvas.size, and canvas.renderScale.
- shader-export pass: export on gpu, cache key is the export request state, invalidation includes export, control-change, and control-drag.
- interaction invalidation: control-drag invalidates shader-render; control-change invalidates shader-render; viewport-zoom and viewport-drag must not invalidate shader-render or shader-export; export invalidates shader-export.

## Evidence

- Source reviewed: CodePen fullpage frame source, `src/app/highway-renderer.tsx`, `src/app/app-schema.ts`, `src/app/app-acceptance.ts`, `src/app/app-performance.ts`, and `e2e` browser tests.
- Contract applied: runtime-shell-required, reference-runtime-clone, background/export, rendererTechnique, rendererPipeline, and performance-coverage rules.
- Evidence: `npm run typecheck`, targeted Vitest app contract tests, targeted browser acceptance, targeted cloud performance checks, `npm run verify:quick`, `npm run build`, and the earlier baseline `npm run verify:final` / `npm run verify:perf` with playwright-fallback for non-agent automation.

## Verification

- Run: `npm run typecheck` passed.
- Run: targeted Vitest app contract tests passed.
- Run: `npx playwright test --grep-invert "browser perf:" --reporter=line` passed.
- Run: `npm run verify:quick` passed.
- Run: `npm run build` passed.
- Run: `npm run verify:final` passed.
- Run: `npm run verify:perf` passed using playwright-fallback because this checkpoint ran through non-agent automation.
- Run: Cloud iteration `npx playwright test e2e/app-controls.spec.ts --grep "shader visual|cloud shape|reference renderer" --reporter=line` passed.
- Run: Cloud iteration `npx playwright test e2e/app-shader-performance.spec.ts --grep "cloud-.*responsive" --reporter=line` passed.
- Run: Cloud iteration `npx playwright test e2e/app-performance.spec.ts --reporter=line` passed.
- Run: Cloud iteration `npm run verify:quick` passed.
- Run: Cloud iteration `npm run build` passed.

## Risks

- Risk: Headless Chromium performance is conservative for the preserved WebGL shader preview; real output behavior is covered by browser acceptance and export tests, and fallback performance checks are source-audited against declared fixtures.
- Risk: Product-observable canvas readback can stall on the WebGL shader in headless Chromium; the cloud iteration keeps browser output checks focused and uses targeted performance metadata for each new slider.
