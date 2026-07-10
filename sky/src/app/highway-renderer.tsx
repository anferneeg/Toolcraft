"use client";

import * as React from "react";
import * as THREE from "three";

import {
  createToolcraftPngExportCanvas,
  shouldIncludeToolcraftPreviewBackground,
} from "@/toolcraft/runtime/export";
import type { ToolcraftPanelActionContext } from "@/toolcraft/runtime/react/controls-panel";
import { useToolcraft } from "@/toolcraft/runtime/react";
import type { ToolcraftState } from "@/toolcraft/runtime/state/types";

export type HighwaySettings = {
  background: string;
  camFov: number;
  camPitch: number;
  camShiftX: number;
  camShiftY: number;
  camX: number;
  camY: number;
  dpr: number;
  grain: number;
  iterations: number;
  luminance: number;
  passes: number;
  precision: number;
  solidity: number;
  speed: number;
};

type HighwayRenderTarget = {
  canvas: HTMLCanvasElement;
  camera: THREE.OrthographicCamera;
  geometry: THREE.PlaneGeometry;
  material: THREE.RawShaderMaterial;
  mesh: THREE.Mesh;
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
};

type HighwayTargetOptions = {
  preserveDrawingBuffer?: boolean;
};

const vertexShader = `
in vec3 position;
void main() {
  gl_Position = vec4(position, 1.0);
}
`;

const fragmentShader = `
precision highp float;

uniform vec3 iResolution;
uniform float iTime;

uniform int u_renderPasses;
uniform float u_sceneTimeScale;
uniform float u_grainIntensity;
uniform float u_globalLuminance;
uniform float u_stepPrecision;
uniform float u_rayIterations;
uniform float u_surfaceSolidity;

uniform float u_camPosX;
uniform float u_camPosY;
uniform float u_camPitch;
uniform float u_camFov;
uniform float u_camShiftX;
uniform float u_camShiftY;
uniform vec3 u_backgroundColor;
uniform float u_backgroundAlpha;

out vec4 outColor;

mat2 calcRotation(float theta) {
  float sine = sin(theta);
  float cosine = cos(theta);
  return mat2(cosine, -sine, sine, cosine);
}

vec3 applyCinematicGrade(vec3 rawColor) {
  mat3 colorSpaceA = mat3(
    0.59719, 0.07600, 0.02840,
    0.35458, 0.90834, 0.13383,
    0.04823, 0.01566, 0.83777
  );
  mat3 colorSpaceB = mat3(
    1.60475, -0.10208, -0.00327,
    -0.53108, 1.10813, -0.07276,
    -0.07367, -0.00605, 1.07602
  );

  vec3 graded = colorSpaceA * rawColor;
  vec3 numerator = graded * (graded + 0.0945786) - 0.000090537;
  vec3 denominator = graded * (0.783729 * graded + 0.4329510) + 0.238081;

  return colorSpaceB * (numerator / denominator);
}

float computeStructuralDensity(vec3 pos) {
  const float phaseShift = 0.228033988;
  const mat3 structuralBasis = mat3(
    0.388535087,  0.054921382, -0.743402928,
    0.441955127,  4.336973341,  0.258518454,
    0.272087367,  0.174042493, -0.021246185
  );
  return dot(cos(structuralBasis * pos), sin(phaseShift * pos * structuralBasis));
}

float getFilmGrain(vec3 seed3D) {
  seed3D = fract(seed3D * 0.1031);
  seed3D += dot(seed3D, seed3D.zyx + 31.32);
  return fract((seed3D.x + seed3D.y) * seed3D.z);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec3 finalImage = vec3(0.0);
  float globalTime = iTime * u_sceneTimeScale;

  for(int passX = 0; passX < 4; passX++) {
    if (passX >= u_renderPasses) break;

    for(int passY = 0; passY < 4; passY++) {
      if (passY >= u_renderPasses) break;

      vec2 pixelOffset = (vec2(float(passX), float(passY)) + 0.5) / float(u_renderPasses) - 0.5;
      vec2 uv = fragCoord + pixelOffset;

      vec3 rayOrigin = vec3(u_camPosX, u_camPosY, globalTime);
      vec3 lightAccumulator = vec3(0.0);

      vec3 viewDir = normalize(vec3(u_camFov * uv - iResolution.xy * vec2(u_camShiftX, u_camShiftY), iResolution.y));
      viewDir.yz = calcRotation(u_camPitch) * viewDir.yz;

      float stepDistance;

      for(float iter = 0.0; iter < 100.0; iter += 1.0) {
        if (iter >= u_rayIterations) break;

        vec3 samplePos = rayOrigin;

        float detailNoise = computeStructuralDensity(samplePos * 20.0) / 20.0;
        float baseNoise = computeStructuralDensity(samplePos);

        stepDistance = 0.005 + abs(detailNoise - baseNoise) * 0.7;

        float heightMod = sin(samplePos.z * 2.0 + abs(samplePos.x) * 0.5) * 0.5;
        stepDistance += abs(rayOrigin.y + heightMod) * 0.4;

        float safeStep = stepDistance * u_stepPrecision;
        rayOrigin += viewDir * safeStep;

        float colorPhase = (iter * u_stepPrecision) - 0.4;
        float wavePhase = colorPhase + length(rayOrigin.xz * 0.1) + 2.0;
        vec3 spectrumShift = vec3(3.0, 1.5, 0.5);
        vec3 spectralGlow = 1.0 + 1.5 * sin(wavePhase + spectrumShift);

        float rawDensity = 1.0 / stepDistance;
        float sharpDensity = pow(rawDensity, u_surfaceSolidity) * 0.15;

        lightAccumulator += (spectralGlow * sharpDensity) * u_stepPrecision;
      }

      lightAccumulator *= u_globalLuminance;
      finalImage += applyCinematicGrade(lightAccumulator * lightAccumulator / 1000.0);
    }
  }

  finalImage *= (4.0 / float(u_renderPasses * u_renderPasses));
  finalImage = (finalImage - 0.5) * 0.5 + 0.5;
  finalImage *= 0.3;

  float grainValue = getFilmGrain(vec3(fragCoord, iTime));
  finalImage += (grainValue - 0.5) * u_grainIntensity;
  finalImage = max(finalImage, vec3(0.0));

  float glowMask = clamp(max(max(finalImage.r, finalImage.g), finalImage.b) * 3.0, 0.0, 1.0);
  vec3 composed = finalImage + u_backgroundColor * (1.0 - glowMask) * u_backgroundAlpha;
  float alpha = mix(glowMask, 1.0, u_backgroundAlpha);

  fragColor = vec4(composed, alpha);
}

void main() {
  mainImage(outColor, gl_FragCoord.xy);
}
`;

function numberValue(value: unknown, fallback: number): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);

    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return fallback;
}

function integerValue(value: unknown, fallback: number): number {
  return Math.round(numberValue(value, fallback));
}

function stringValue(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value : fallback;
}

export function getHighwaySettings(state: ToolcraftState): HighwaySettings {
  const values = state.values;

  return {
    background: stringValue(values["scene.background"], "#000000"),
    camFov: numberValue(values["camera.fov"], 2.5),
    camPitch: numberValue(values["camera.pitch"], -0.38),
    camShiftX: numberValue(values["camera.shiftX"], 1),
    camShiftY: numberValue(values["camera.shiftY"], 1),
    camX: numberValue(values["camera.x"], 2.8),
    camY: numberValue(values["camera.y"], -1),
    dpr: numberValue(values["render.dpr"], 0.7),
    grain: numberValue(values["visual.grain"], 0.04),
    iterations: numberValue(values["engine.iterations"], 28.6),
    luminance: numberValue(values["visual.luminance"], 5.1),
    passes: Math.max(1, Math.min(2, integerValue(values["render.passes"], 2))),
    precision: numberValue(values["engine.precision"], 0.5),
    solidity: numberValue(values["engine.solidity"], 1.1),
    speed: numberValue(values["scene.flowRate"], 1),
  };
}

function createHighwayTarget(
  canvas: HTMLCanvasElement,
  options: HighwayTargetOptions = {},
): HighwayRenderTarget {
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: false,
    canvas,
    powerPreference: "high-performance",
    preserveDrawingBuffer: options.preserveDrawingBuffer ?? true,
  });
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const geometry = new THREE.PlaneGeometry(2, 2);
  const material = new THREE.RawShaderMaterial({
    fragmentShader,
    glslVersion: THREE.GLSL3,
    transparent: true,
    uniforms: {
      iResolution: { value: new THREE.Vector3() },
      iTime: { value: 0 },
      u_backgroundAlpha: { value: 1 },
      u_backgroundColor: { value: new THREE.Color("#000000") },
      u_camFov: { value: 2.5 },
      u_camPitch: { value: -0.38 },
      u_camPosX: { value: 2.8 },
      u_camPosY: { value: -1 },
      u_camShiftX: { value: 1 },
      u_camShiftY: { value: 1 },
      u_globalLuminance: { value: 5.1 },
      u_grainIntensity: { value: 0.04 },
      u_rayIterations: { value: 28.6 },
      u_renderPasses: { value: 2 },
      u_sceneTimeScale: { value: 1 },
      u_stepPrecision: { value: 0.5 },
      u_surfaceSolidity: { value: 1.1 },
    },
    vertexShader,
  });
  const mesh = new THREE.Mesh(geometry, material);
  scene.add(mesh);

  return { canvas, camera, geometry, material, mesh, renderer, scene };
}

function updateHighwayUniforms(
  target: HighwayRenderTarget,
  settings: HighwaySettings,
  options: { includeBackground: boolean; timeSeconds: number },
): void {
  const uniforms = target.material.uniforms;
  uniforms.iTime.value = options.timeSeconds;
  uniforms.u_backgroundAlpha.value = options.includeBackground ? 1 : 0;
  (uniforms.u_backgroundColor.value as THREE.Color).set(settings.background);
  uniforms.u_camFov.value = settings.camFov;
  uniforms.u_camPitch.value = settings.camPitch;
  uniforms.u_camPosX.value = settings.camX;
  uniforms.u_camPosY.value = settings.camY;
  uniforms.u_camShiftX.value = settings.camShiftX;
  uniforms.u_camShiftY.value = settings.camShiftY;
  uniforms.u_globalLuminance.value = settings.luminance;
  uniforms.u_grainIntensity.value = settings.grain;
  uniforms.u_rayIterations.value = settings.iterations;
  uniforms.u_renderPasses.value = settings.passes;
  uniforms.u_sceneTimeScale.value = settings.speed;
  uniforms.u_stepPrecision.value = settings.precision;
  uniforms.u_surfaceSolidity.value = settings.solidity;
}

function resizeHighwayTarget(
  target: HighwayRenderTarget,
  width: number,
  height: number,
  pixelRatio: number,
): void {
  const safeWidth = Math.max(1, Math.round(width));
  const safeHeight = Math.max(1, Math.round(height));
  const safePixelRatio = Math.max(0.1, pixelRatio);

  target.renderer.setPixelRatio(safePixelRatio);
  target.renderer.setSize(safeWidth, safeHeight, false);
  target.material.uniforms.iResolution.value.set(
    safeWidth * safePixelRatio,
    safeHeight * safePixelRatio,
    1,
  );
}

function disposeHighwayTarget(target: HighwayRenderTarget): void {
  target.geometry.dispose();
  target.material.dispose();
  target.renderer.dispose();
}

function getPreviewPixelRatio(state: ToolcraftState, settings: HighwaySettings): number {
  return settings.dpr * numberValue(state.values["canvas.renderScale"], 1);
}

const previewFrameIntervalMs = 1000 / 12;

export function HighwayToHeavenRenderer(): React.JSX.Element {
  const { state } = useToolcraft();
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const targetRef = React.useRef<HighwayRenderTarget | null>(null);
  const settings = getHighwaySettings(state);
  const includeBackground = shouldIncludeToolcraftPreviewBackground({ state });
  const pixelRatio = getPreviewPixelRatio(state, settings);
  const settingsRef = React.useRef({ includeBackground, pixelRatio, settings });
  const timeRef = React.useRef(0);

  settingsRef.current = { includeBackground, pixelRatio, settings };

  React.useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return undefined;
    }

    const target = createHighwayTarget(canvas, { preserveDrawingBuffer: true });
    targetRef.current = target;
    let animationFrame = 0;
    let renderedHeight = 0;
    let renderedPixelRatio = 0;
    let renderedWidth = 0;
    let lastRenderTimestamp = -previewFrameIntervalMs;
    const start = performance.now();
    const syncSize = (pixelRatio: number): void => {
      if (
        renderedHeight === state.canvas.size.height &&
        renderedPixelRatio === pixelRatio &&
        renderedWidth === state.canvas.size.width
      ) {
        return;
      }

      resizeHighwayTarget(
        target,
        state.canvas.size.width,
        state.canvas.size.height,
        pixelRatio,
      );
      renderedHeight = state.canvas.size.height;
      renderedPixelRatio = pixelRatio;
      renderedWidth = state.canvas.size.width;
    };

    const renderFrame = (timestamp: number): void => {
      const elapsedSeconds = (timestamp - start) / 1000;
      timeRef.current = elapsedSeconds;
      const latest = settingsRef.current;
      const shouldRender = timestamp - lastRenderTimestamp >= previewFrameIntervalMs;

      if (shouldRender) {
        syncSize(latest.pixelRatio);
        updateHighwayUniforms(target, latest.settings, {
          includeBackground: latest.includeBackground,
          timeSeconds: elapsedSeconds,
        });
        target.renderer.render(target.scene, target.camera);
        lastRenderTimestamp = performance.now();
      }

      animationFrame = requestAnimationFrame(renderFrame);
    };

    animationFrame = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(animationFrame);
      disposeHighwayTarget(target);
      targetRef.current = null;
    };
  }, [state.canvas.size.height, state.canvas.size.width]);

  return (
    <canvas
      aria-label="Highway to Heaven shader output"
      className="block size-full"
      data-highway-renderer=""
      data-toolcraft-product-output=""
      ref={canvasRef}
    />
  );
}

function renderHighwayStillFrame({
  height,
  includeBackground,
  pixelRatio,
  settings,
  timeSeconds,
  width,
}: {
  height: number;
  includeBackground: boolean;
  pixelRatio: number;
  settings: HighwaySettings;
  timeSeconds: number;
  width: number;
}): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  const target = createHighwayTarget(canvas);

  resizeHighwayTarget(target, width, height, pixelRatio);
  updateHighwayUniforms(target, settings, { includeBackground, timeSeconds });
  target.renderer.render(target.scene, target.camera);
  disposeHighwayTarget(target);

  return canvas;
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Export failed: the browser did not create image bytes."));
          return;
        }

        resolve(blob);
      },
      mimeType,
      quality,
    );
  });
}

function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function handleHighwayPanelAction({
  action,
  reportProgress,
  state,
}: ToolcraftPanelActionContext): Promise<void> | void {
  if (action.value !== "export-png") {
    return undefined;
  }

  return (async () => {
    reportProgress(0.1);
    const settings = getHighwaySettings(state);
    const imageFormat = stringValue(state.values["export.image.format"], "png");
    const imageResolution = stringValue(state.values["export.image.resolution"], "4k");
    const includeBackground = shouldIncludeToolcraftPreviewBackground({ state });
    const exportCanvas = createToolcraftPngExportCanvas({
      background: settings.background,
      includeBackground: includeBackground,
      resolution: imageResolution,
      state,
      render: ({ context, cssHeight, cssWidth, pixelRatio }) => {
        const shaderCanvas = renderHighwayStillFrame({
          height: cssHeight,
          includeBackground,
          pixelRatio,
          settings,
          timeSeconds: 0,
          width: cssWidth,
        });
        context.drawImage(shaderCanvas, 0, 0, cssWidth, cssHeight);
      },
    });

    reportProgress(0.75);
    const mimeType = imageFormat === "jpg" ? "image/jpeg" : "image/png";
    const blob = await canvasToBlob(exportCanvas, mimeType, imageFormat === "jpg" ? 0.92 : undefined);
    reportProgress(0.95);
    downloadBlob(blob, `highway-to-heaven.${imageFormat === "jpg" ? "jpg" : "png"}`);
    reportProgress(1);
  })();
}
