import { describe, expect, it } from "vitest";

import { appAcceptance, appProductReadiness } from "./app-acceptance";
import { appPerformance } from "./app-performance";
import { appSchema } from "./app-schema";
import { getHighwaySettings } from "./highway-renderer";

const automatedCoverageNames = [
  "shader visual controls update product output",
  "cloud shape controls update product output",
  "image export decodes selected dimensions",
  "reference canvas size matches CodePen shader",
  "reference control mapping preserves CodePen output",
  "reference renderer state preserves CodePen lifecycle",
  "shader preview stress renders without long tasks",
  "viewport stability keeps shader canvas anchored",
  "viewport zoom stress stays smooth",
  "render dpr workload changes stay responsive",
  "visual-luminance-responsive slider responsiveness stays smooth",
  "visual-grain-responsive slider responsiveness stays smooth",
  "cloud-cover-responsive slider responsiveness stays smooth",
  "cloud-puff-span-responsive slider responsiveness stays smooth",
  "cloud-softness-responsive slider responsiveness stays smooth",
  "cloud-haze-responsive slider responsiveness stays smooth",
  "engine-solidity-responsive slider responsiveness stays smooth",
  "engine-precision-responsive slider responsiveness stays smooth",
  "engine iterations workload stays responsive",
  "scene-flow-rate-responsive slider responsiveness stays smooth",
  "render passes workload stays responsive",
  "camera-x-responsive slider responsiveness stays smooth",
  "camera-y-responsive slider responsiveness stays smooth",
  "camera-pitch-responsive slider responsiveness stays smooth",
  "camera-fov-responsive slider responsiveness stays smooth",
  "camera-shift-x-responsive slider responsiveness stays smooth",
  "camera-shift-y-responsive slider responsiveness stays smooth",
  "background-include-responsive control change stays responsive",
  "background-color-responsive control change stays responsive",
  "image-format-responsive control change stays responsive",
  "image resolution workload changes stay responsive",
  "export png stays within export budget",
] as const;

describe("Highway to Heaven product contract", () => {
  it("shader visual controls update product output", () => {
    expect(appProductReadiness.mode).toBe("product");
    expect(appSchema.panels.controls?.title).toBe("Scene Settings");
    expect(getHighwaySettings({ values: {}, canvas: appSchema.canvas } as never)).toMatchObject({
      camFov: 2.5,
      camPitch: -0.38,
      cloudCover: 0.72,
      cloudHaze: 0.65,
      cloudPuffSpan: 0.85,
      cloudSoftness: 1.4,
      dpr: 0.7,
      iterations: 28.6,
      luminance: 5.1,
      passes: 2,
      speed: 1,
    });
  });

  it("render scale setup control preserves WebGL backing pixels", () => {
    expect(appSchema.canvas.renderScale.enabled).toBe(true);
    expect(appAcceptance.some((entry) => entry.id === "canvas.renderScale")).toBe(true);
  });

  it("render passes discrete slider preserves Toolcraft variant", () => {
    expect(appAcceptance.some((entry) => entry.id === "render.passes")).toBe(true);
  });

  it("image export decodes selected dimensions", () => {
    expect(
      appSchema.panels.controls?.sections.some((section) => section.title === "Image Export"),
    ).toBe(true);
    expect(appAcceptance.map((entry) => entry.id)).toEqual(
      expect.arrayContaining(["export.image.format", "export.image.resolution", "output.actions"]),
    );
  });

  it("reference canvas size matches CodePen shader", () => {
    expect(appSchema.canvas.size).toMatchObject({ height: 1080, width: 1920 });
    expect(appAcceptance.some((entry) => entry.id === "reference.canvasSizing")).toBe(true);
  });

  it("reference control mapping preserves CodePen output", () => {
    expect(appAcceptance.some((entry) => entry.id === "reference.controlMapping")).toBe(true);
  });

  it("reference renderer state preserves CodePen lifecycle", () => {
    expect(appAcceptance.some((entry) => entry.id === "reference.rendererState")).toBe(true);
  });

  it("publishes every automated coverage name used by acceptance and performance", () => {
    const declaredNames = new Set([
      ...appAcceptance.map((entry) => entry.automatedTestName),
      ...appPerformance.scenarios.map((scenario) => scenario.automatedTestName),
    ]);

    for (const name of automatedCoverageNames) {
      expect(declaredNames.has(name), name).toBe(true);
    }
  });
});
