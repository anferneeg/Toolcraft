# Highway Renderer Decisions

## Renderer Technique Decision Matrix

- sourceRepresentation: reference-runtime.
- productRepresentation: pixel-output.
- previewRenderer: webgl.
- exportRenderer: webgl.
- rendererWorkload: pixel-output.
- rendererStrategy: webgl.
- whyNotAlternativeStrategies: DOM and SVG cannot reproduce the dense raymarched shader; Canvas 2D would move per-pixel work to the CPU; WebGPU would diverge from the Three.js WebGL source used by the reference.
- fidelityRisks: WebGL floating point precision can vary by browser; Toolcraft adds user-controlled background alpha behavior around the original shader glow.
- performanceRisks: Ray iterations and AA passes multiply fragment shader work; DPR and export resolution increase pixel workload.
- product-quality export/copy: the exportRenderer renders the same shader frame into the Toolcraft export canvas for product-quality PNG/JPG bytes.

## Renderer Layer Inventory

- highwayShaderLayer: product-foreground WebGL shader plus grain, selector `[data-highway-renderer]`.
- exportComposite: export-composite frame drawn into Toolcraft export/copy output, selector `[data-toolcraft-product-output]`.

## Render Pipeline Inventory

- shader-render pass: rasterize preview on gpu, cacheKey uses canvas size, render scale, DPR, passes, and iterations; invalidation includes control-drag, control-change, animation-frame, canvas.size, and canvas.renderScale.
- shader-export pass: export on gpu for export/copy output, cache key is the export request state, invalidation includes export, control-change, and control-drag.
- interaction invalidation: control-drag invalidates shader-render; control-change invalidates shader-render; viewport-zoom and viewport-drag must not invalidate shader-render or shader-export; media-import and timeline-playback are outside this product because the CodePen reference has no media input or timeline transport.
