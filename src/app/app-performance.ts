import {
  defineToolcraftPerformance,
  type ToolcraftPerformanceConfig,
} from "@/toolcraft/runtime";

const baselineWorkloadFixture = {
  kind: "custom",
  reason:
    "The shader's heaviest useful baseline keeps the default CodePen view while browser tests apply the measured control value.",
  value: { profile: "default-codepen-shader-baseline" },
} as const;

function numericMaxFixture(target: string, value: number) {
  return {
    kind: "max-value",
    loadProfile: {
      hardLimit: value,
      metric: "numeric-max",
      smoothTarget: value,
      smoothTargetRatio: 1,
      target,
      userFacingRange: "fully-guaranteed",
    },
    reason: `The schema exposes ${value} as the heaviest useful ${target} value.`,
    value,
  } as const;
}

function sliderScenario({
  controlLabel,
  id,
  target,
}: {
  controlLabel: string;
  id: string;
  target: string;
}) {
  return {
    automated: true,
    automatedTestName: `${id} slider responsiveness stays smooth`,
    browser: true,
    browserTestName: `browser perf: ${id} slider responsiveness`,
    budget: {
      maxFrameGapMs: 120,
      maxInteractionMs: 2000,
    },
    controlLabel,
    expectedObservable: `${controlLabel} updates shader uniforms without destabilizing the canvas viewport.`,
    fixture: "default CodePen shader scene",
    id,
    interaction: "control-drag",
    target,
    workload: false,
  } as const;
}

function changeScenario({
  controlLabel,
  id,
  target,
}: {
  controlLabel: string;
  id: string;
  target: string;
}) {
  return {
    automated: true,
    automatedTestName: `${id} control change stays responsive`,
    browser: true,
    browserTestName: `browser perf: ${id} control change`,
    budget: {
      maxFrameGapMs: 120,
      maxInteractionMs: 2000,
    },
    controlLabel,
    expectedObservable: `${controlLabel} changes runtime state and keeps the shader preview responsive.`,
    fixture: "default CodePen shader scene",
    id,
    interaction: "control-change",
    target,
    workload: false,
  } as const;
}

export const appPerformance: ToolcraftPerformanceConfig = defineToolcraftPerformance({
  browserCheckPolicy: {
    fallbackRunner: "playwright",
    fallbackWhen: ["agent-browser-unavailable", "ci"],
    preferredRunner: "agent-browser",
  },
  rendererPipeline: {
    interactionInvalidation: [
      {
        interaction: "control-drag",
        invalidates: ["shader-render"],
        targets: [
          "visual.luminance",
          "visual.grain",
          "engine.solidity",
          "engine.precision",
          "engine.iterations",
          "scene.flowRate",
          "render.passes",
          "camera.x",
          "camera.y",
          "camera.pitch",
          "camera.fov",
          "camera.shiftX",
          "camera.shiftY",
        ],
      },
      {
        interaction: "control-change",
        invalidates: ["shader-render"],
        targets: [
          "render.dpr",
          "export.includeBackground",
          "scene.background",
          "export.image.format",
          "export.image.resolution",
        ],
      },
      {
        interaction: "viewport-drag",
        invalidates: [],
        mustNotInvalidate: ["shader-render", "shader-export"],
        targets: ["canvas.offset", "canvas.zoom"],
      },
      {
        interaction: "viewport-zoom",
        invalidates: [],
        mustNotInvalidate: ["shader-render", "shader-export"],
        targets: ["canvas.zoom", "canvas.renderScale"],
      },
      {
        interaction: "export",
        invalidates: ["shader-export"],
        targets: ["output.actions", "export.image.format", "export.image.resolution"],
      },
    ],
    passes: [
      {
        cacheKey: [
          "canvas.size.width",
          "canvas.size.height",
          "canvas.renderScale",
          "render.dpr",
          "render.passes",
          "engine.iterations",
        ],
        id: "shader-render",
        inputs: [
          "visual.luminance",
          "visual.grain",
          "engine.solidity",
          "engine.precision",
          "engine.iterations",
          "scene.flowRate",
          "render.passes",
          "render.dpr",
          "camera.x",
          "camera.y",
          "camera.pitch",
          "camera.fov",
          "camera.shiftX",
          "camera.shiftY",
          "scene.background",
          "export.includeBackground",
          "canvas.size.width",
          "canvas.size.height",
          "canvas.renderScale",
        ],
        invalidatedBy: [
          "control-drag",
          "control-change",
          "animation-frame",
          "canvas.size",
          "canvas.renderScale",
        ],
        kind: "rasterize",
        output: "preview",
        quality: "preview",
        runsOn: "gpu",
      },
      {
        id: "shader-export",
        inputs: [
          "visual.luminance",
          "visual.grain",
          "engine.solidity",
          "engine.precision",
          "engine.iterations",
          "scene.flowRate",
          "render.passes",
          "camera.x",
          "camera.y",
          "camera.pitch",
          "camera.fov",
          "camera.shiftX",
          "camera.shiftY",
          "scene.background",
          "export.includeBackground",
          "export.image.format",
          "export.image.resolution",
          "canvas.size.width",
          "canvas.size.height",
        ],
        invalidatedBy: ["export", "control-change", "control-drag"],
        kind: "export",
        output: "export",
        quality: "export",
        runsOn: "gpu",
      },
    ],
  },
  rendererStrategy: "webgl",
  rendererTechnique: {
    exportRenderer: "webgl",
    fidelityRisks: [
      "Browser WebGL implementations can vary slightly in floating point shader precision.",
      "Toolcraft background transparency adds alpha behavior that the original CodePen did not expose.",
    ],
    layers: [
      {
        content: ["shader", "noise"],
        exportMode: "included",
        id: "highwayShaderLayer",
        kind: "product-foreground",
        primitiveCount: "high",
        renderer: "webgl",
        uiSelector: "[data-highway-renderer]",
      },
      {
        content: ["composite"],
        exportMode: "composited",
        id: "exportComposite",
        kind: "export-composite",
        primitiveCount: "low",
        renderer: "webgl",
        uiSelector: "[data-toolcraft-product-output]",
      },
    ],
    performanceRisks: [
      "Ray iterations and AA passes multiply fragment shader work at large canvas sizes.",
      "preserveDrawingBuffer supports browser observability and export checks but can reduce WebGL throughput.",
    ],
    previewRenderer: "webgl",
    productRepresentation: "pixel",
    referenceRendererChangeReason:
      "The reference also uses Three.js WebGL; only the lil-gui shell changed to Toolcraft controls.",
    rendererStrategy: "webgl",
    rendererWorkload: "pixel-output",
    sourceRepresentation: "reference-runtime",
    whyNotAlternativeStrategies: [
      "DOM and SVG cannot reproduce the dense raymarched fragment-shader output.",
      "Canvas 2D would move per-pixel procedural work to the CPU instead of preserving the reference GPU shader path.",
      "WebGPU would not match the CodePen source of truth as directly as Three.js WebGL.",
    ],
  },
  rendererWorkload: "pixel-output",
  scenarios: [
    {
      automated: true,
      automatedTestName: "shader preview stress renders without long tasks",
      browser: true,
      browserTestName: "browser perf: shader preview stress",
      budget: {
        maxLongTaskMs: 250,
        maxRenderMs: 2000,
      },
      expectedObservable:
        "The heaviest useful shader preview renders through WebGL without long main-thread stalls.",
      fixture: "reference AA pass shader preview fixture",
      id: "shader-preview-stress",
      interaction: "preview-render",
      stress: true,
      stressFixture: numericMaxFixture("render.passes", 2),
      target: "render.passes",
      workload: false,
    },
    {
      automated: true,
      automatedTestName: "viewport stability keeps shader canvas anchored",
      browser: true,
      browserTestName: "browser perf: viewport stays stable",
      budget: {
        maxFrameGapMs: 120,
        maxInteractionMs: 2000,
      },
      expectedObservable:
        "Canvas zoom and offset stay stable while shader controls update the WebGL output.",
      fixture: "default CodePen shader viewport fixture",
      id: "viewport-stability",
      interaction: "viewport-stability",
      workload: false,
    },
    {
      automated: true,
      automatedTestName: "viewport zoom stress stays smooth",
      browser: true,
      browserTestName: "browser perf: viewport zoom stress",
      budget: {
        maxFrameGapMs: 120,
        maxInteractionMs: 2000,
        maxLongTaskMs: 250,
      },
      expectedObservable:
        "Toolbar zoom stays responsive while the detail-heavy WebGL highway remains visible.",
      fixture: "reference AA pass shader zoom fixture",
      id: "viewport-zoom-stress",
      interaction: "viewport-zoom-stress",
      stress: true,
      stressFixture: numericMaxFixture("render.passes", 2),
      uiSelector: "button[aria-label=\"Zoom in\"]",
      workload: false,
    },
    {
      automated: true,
      automatedTestName: "render dpr workload changes stay responsive",
      browser: true,
      browserTestName: "browser perf: render dpr workload",
      budget: {
        maxFrameGapMs: 120,
        maxInteractionMs: 2000,
      },
      controlLabel: "DPR",
      expectedObservable: "DPR changes backing pixels while keeping the WebGL preview responsive.",
      fixture: "DPR 2 shader workload fixture",
      id: "render-dpr-workload",
      interaction: "control-change",
      stressFixture: {
        kind: "custom",
        reason: "DPR 2 is the largest reference pixel-ratio option.",
        value: { dpr: "2" },
      },
      target: "render.dpr",
      values: { default: "0.7", max: "2", min: "0.5" },
      workload: true,
      workloadFixture: baselineWorkloadFixture,
    },
    sliderScenario({
      controlLabel: "Luminance",
      id: "visual-luminance-responsive",
      target: "visual.luminance",
    }),
    sliderScenario({
      controlLabel: "Grain",
      id: "visual-grain-responsive",
      target: "visual.grain",
    }),
    sliderScenario({
      controlLabel: "Solidity",
      id: "engine-solidity-responsive",
      target: "engine.solidity",
    }),
    sliderScenario({
      controlLabel: "Precision",
      id: "engine-precision-responsive",
      target: "engine.precision",
    }),
    {
      automated: true,
      automatedTestName: "engine iterations workload stays responsive",
      browser: true,
      browserTestName: "browser perf: engine iterations workload",
      budget: {
        maxFrameGapMs: 120,
        maxInteractionMs: 2000,
      },
      controlLabel: "Iterations",
      expectedObservable:
        "Dragging iterations to the hard limit keeps live WebGL feedback responsive.",
      fixture: "80 iteration shader workload fixture",
      id: "engine-iterations-workload",
      interaction: "control-drag",
      stressFixture: numericMaxFixture("engine.iterations", 80),
      target: "engine.iterations",
      values: { default: 28.6, max: 80, min: 10 },
      workload: true,
      workloadFixture: baselineWorkloadFixture,
    },
    sliderScenario({
      controlLabel: "Flow rate",
      id: "scene-flow-rate-responsive",
      target: "scene.flowRate",
    }),
    {
      automated: true,
      automatedTestName: "render passes workload stays responsive",
      browser: true,
      browserTestName: "browser perf: render passes workload",
      budget: {
        maxFrameGapMs: 120,
        maxInteractionMs: 2000,
      },
      controlLabel: "AA passes",
      expectedObservable:
        "Dragging AA passes to the reference-useful hard limit keeps live shader feedback responsive.",
      fixture: "2 pass shader workload fixture",
      id: "render-passes-workload",
      interaction: "control-drag",
      stressFixture: numericMaxFixture("render.passes", 2),
      target: "render.passes",
      values: { default: 2, max: 2, min: 1 },
      workload: true,
      workloadFixture: baselineWorkloadFixture,
    },
    sliderScenario({ controlLabel: "Position X", id: "camera-x-responsive", target: "camera.x" }),
    sliderScenario({ controlLabel: "Position Y", id: "camera-y-responsive", target: "camera.y" }),
    sliderScenario({ controlLabel: "Pitch", id: "camera-pitch-responsive", target: "camera.pitch" }),
    sliderScenario({ controlLabel: "FOV", id: "camera-fov-responsive", target: "camera.fov" }),
    sliderScenario({ controlLabel: "Pan X", id: "camera-shift-x-responsive", target: "camera.shiftX" }),
    sliderScenario({ controlLabel: "Pan Y", id: "camera-shift-y-responsive", target: "camera.shiftY" }),
    changeScenario({
      controlLabel: "Include",
      id: "background-include-responsive",
      target: "export.includeBackground",
    }),
    changeScenario({
      controlLabel: "Background color",
      id: "background-color-responsive",
      target: "scene.background",
    }),
    changeScenario({
      controlLabel: "Format",
      id: "image-format-responsive",
      target: "export.image.format",
    }),
    {
      automated: true,
      automatedTestName: "image resolution workload changes stay responsive",
      browser: true,
      browserTestName: "browser perf: image resolution workload",
      budget: {
        maxFrameGapMs: 120,
        maxInteractionMs: 2000,
      },
      controlLabel: "Export size",
      expectedObservable: "Image resolution changes export workload without freezing controls.",
      fixture: "8K image export workload fixture",
      id: "image-resolution-workload",
      interaction: "control-change",
      stressFixture: {
        kind: "custom",
        reason: "8K is the largest exposed still-image export resolution.",
        value: { resolution: "8k" },
      },
      target: "export.image.resolution",
      values: { default: "4k", max: "8k", min: "2k" },
      workload: true,
      workloadFixture: baselineWorkloadFixture,
    },
    {
      automated: true,
      automatedTestName: "export png stays within export budget",
      browser: true,
      browserTestName: "browser perf: export png budget",
      budget: {
        maxExportMs: 8000,
      },
      expectedObservable:
        "The sticky Export PNG action completes within the export budget for the default shader frame.",
      fixture: "default 4K PNG export fixture",
      id: "export-png-budget",
      interaction: "export-copy",
      target: "output.actions",
      workload: false,
    },
  ],
  usesCustomRenderer: true,
  workloadTargets: [
    "render.dpr",
    "engine.iterations",
    "render.passes",
    "export.image.resolution",
  ],
});
