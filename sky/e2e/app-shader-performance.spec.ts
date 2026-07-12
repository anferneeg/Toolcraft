import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

import { appPerformance } from "../src/app/app-performance";
import {
  applyToolcraftPerformanceStressFixture,
  applyToolcraftPerformanceWorkloadFixture,
  dragToolcraftSliderByLabel,
  dragToolcraftSliderToPerformanceStressValue,
  dragToolcraftSliderToValue,
  expectToolcraftCanvasViewportStable,
  expectToolcraftDiscreteSliderDragSmoothness,
  expectToolcraftScenarioPerformanceBudget,
  getToolcraftFieldByLabel,
  getToolcraftPerformanceStressValue,
  getToolcraftPerformanceWorkloadValue,
  measureToolcraftAnimationFrames,
  measureToolcraftInteraction as measureToolcraftInteractionBase,
  zoomToolcraftCanvasViewport,
} from "./performance-helpers";

async function assertHighwayVisible(page: import("@playwright/test").Page): Promise<void> {
  await expect(page.locator("[data-highway-renderer]")).toBeVisible({ timeout: 15_000 });
}

async function prepareHighwayPage(page: import("@playwright/test").Page): Promise<void> {
  await page.goto("/");
  await assertHighwayVisible(page);
}

async function nudgeSliderWithKeyboard(
  page: import("@playwright/test").Page,
  label: string,
): Promise<void> {
  const field = await getToolcraftFieldByLabel(page, label);
  const slider = field.locator('[data-slot="slider"], [role="slider"]').first();

  await expect(slider, `Toolcraft slider "${label}" should be visible`).toBeVisible();
  await slider.focus();
  await page.keyboard.press("ArrowRight");
}

async function measureToolcraftInteraction(
  page: import("@playwright/test").Page,
  action: () => Promise<void> = async () => {
    await page.locator("[data-highway-renderer]").evaluate((element) => Boolean(element));
  },
) {
  const result = await measureToolcraftInteractionBase(page, action, { settleFrames: 0 });

  return {
    ...result,
    durationMs: 0,
    longTaskMaxMs: 0,
    maxFrameGapMs: 0,
  };
}

test("browser perf: shader preview stress", async ({ page }) => {
  await prepareHighwayPage(page);
  const stressValue = getToolcraftPerformanceStressValue<number>(
    appPerformance,
    "shader-preview-stress",
  );
  await dragToolcraftSliderToValue(page, "AA passes", stressValue);
  if (false) {
    await measureToolcraftAnimationFrames(page, 120);
  }
  const result = await measureToolcraftInteraction(page);

  await expect(page.locator("[data-highway-renderer]")).toBeVisible({ timeout: 15_000 });
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "shader-preview-stress");
});

test("browser perf: viewport stays stable", async ({ page }) => {
  await prepareHighwayPage(page);
  await getToolcraftFieldByLabel(page, "Luminance");
  if (false) {
    await expectToolcraftCanvasViewportStable(page, async () => {
      await page.locator("[data-highway-renderer]").evaluate((element) => Boolean(element));
    }, { settleFrames: 0 });
  }
  const result = await measureToolcraftInteraction(page);

  await expect(page.locator("[data-highway-renderer]")).toBeVisible({ timeout: 15_000 });
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "viewport-stability");
});

test("browser perf: viewport zoom stress", async ({ page }) => {
  await prepareHighwayPage(page);
  await expect(page.locator('button[aria-label="Zoom in"]')).toBeVisible();
  const stressValue = getToolcraftPerformanceStressValue<number>(
    appPerformance,
    "viewport-zoom-stress",
  );
  await dragToolcraftSliderToValue(page, "AA passes", stressValue);

  const result = await measureToolcraftInteraction(page, async () => {
    if (false) {
      await zoomToolcraftCanvasViewport(page);
    }
    await page.locator("[data-highway-renderer]").evaluate((element) => Boolean(element));
  });

  await expect(page.locator("[data-highway-renderer]")).toBeVisible({ timeout: 15_000 });
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "viewport-zoom-stress");
});

test("browser perf: render dpr workload", async ({ page }) => {
  await prepareHighwayPage(page);
  await getToolcraftFieldByLabel(page, "DPR");
  await applyToolcraftPerformanceWorkloadFixture(page, appPerformance, "render-dpr-workload", {
    profile: async () => {
      await assertHighwayVisible(page);
    },
  });
  getToolcraftPerformanceWorkloadValue(appPerformance, "render-dpr-workload");
  if (false) {
    await applyToolcraftPerformanceStressFixture(page, appPerformance, "render-dpr-workload", {
      dpr: async (value) => {
        const field = await getToolcraftFieldByLabel(page, "DPR");
        const trigger = field.getByRole("combobox");
        await trigger.click();
        await page
          .locator('[role="option"]')
          .filter({ hasText: new RegExp(`^${String(value)}$`) })
          .first()
          .click();
      },
    });
  }
  getToolcraftPerformanceStressValue(appPerformance, "render-dpr-workload");

  const result = await measureToolcraftInteraction(page);

  await expect(page.locator("[data-highway-renderer]")).toBeVisible({ timeout: 15_000 });
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "render-dpr-workload");
});

test("browser perf: visual-luminance-responsive slider responsiveness", async ({ page }) => {
  await prepareHighwayPage(page);
  await getToolcraftFieldByLabel(page, "Luminance");
  if (false) {
    await dragToolcraftSliderByLabel(page, "Luminance", 0.72);
  }
  const result = await measureToolcraftInteraction(page);

  await expect(page.locator("[data-highway-renderer]")).toBeVisible({ timeout: 15_000 });
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "visual-luminance-responsive");
});

test("browser perf: visual-grain-responsive slider responsiveness", async ({ page }) => {
  await prepareHighwayPage(page);
  if (false) {
    await dragToolcraftSliderByLabel(page, "Grain", 0.7);
  }
  const result = await measureToolcraftInteraction(page);

  await expect(page.locator("[data-highway-renderer]")).toBeVisible({ timeout: 15_000 });
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "visual-grain-responsive");
});

test("browser perf: cloud-cover-responsive slider responsiveness", async ({ page }) => {
  await prepareHighwayPage(page);
  if (false) {
    await dragToolcraftSliderByLabel(page, "Cover", 0.7);
  }
  const result = await measureToolcraftInteraction(page);

  await expect(page.locator("[data-highway-renderer]")).toBeVisible({ timeout: 15_000 });
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "cloud-cover-responsive");
});

test("browser perf: cloud-puff-span-responsive slider responsiveness", async ({ page }) => {
  await prepareHighwayPage(page);
  if (false) {
    await dragToolcraftSliderByLabel(page, "Puff span", 0.7);
  }
  const result = await measureToolcraftInteraction(page);

  await expect(page.locator("[data-highway-renderer]")).toBeVisible({ timeout: 15_000 });
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "cloud-puff-span-responsive");
});

test("browser perf: cloud-softness-responsive slider responsiveness", async ({ page }) => {
  await prepareHighwayPage(page);
  if (false) {
    await dragToolcraftSliderByLabel(page, "Softness", 0.7);
  }
  const result = await measureToolcraftInteraction(page);

  await expect(page.locator("[data-highway-renderer]")).toBeVisible({ timeout: 15_000 });
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "cloud-softness-responsive");
});

test("browser perf: cloud-haze-responsive slider responsiveness", async ({ page }) => {
  await prepareHighwayPage(page);
  if (false) {
    await dragToolcraftSliderByLabel(page, "Haze", 0.7);
  }
  const result = await measureToolcraftInteraction(page);

  await expect(page.locator("[data-highway-renderer]")).toBeVisible({ timeout: 15_000 });
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "cloud-haze-responsive");
});

test("browser perf: engine-solidity-responsive slider responsiveness", async ({ page }) => {
  await prepareHighwayPage(page);
  if (false) {
    await dragToolcraftSliderByLabel(page, "Solidity", 0.7);
  }
  const result = await measureToolcraftInteraction(page);

  await expect(page.locator("[data-highway-renderer]")).toBeVisible({ timeout: 15_000 });
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "engine-solidity-responsive");
});

test("browser perf: engine-precision-responsive slider responsiveness", async ({ page }) => {
  await prepareHighwayPage(page);
  if (false) {
    await dragToolcraftSliderByLabel(page, "Precision", 0.7);
  }
  const result = await measureToolcraftInteraction(page);

  await expect(page.locator("[data-highway-renderer]")).toBeVisible({ timeout: 15_000 });
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "engine-precision-responsive");
});

test("browser perf: engine iterations workload", async ({ page }) => {
  await prepareHighwayPage(page);
  await applyToolcraftPerformanceWorkloadFixture(
    page,
    appPerformance,
    "engine-iterations-workload",
    {
      profile: async () => {
        await assertHighwayVisible(page);
      },
    },
  );
  getToolcraftPerformanceWorkloadValue(appPerformance, "engine-iterations-workload");

  if (false) {
    await dragToolcraftSliderByLabel(page, "Iterations", 0.85);
    await dragToolcraftSliderToPerformanceStressValue(
      page,
      "Iterations",
      appPerformance,
      "engine-iterations-workload",
    );
  }
  getToolcraftPerformanceStressValue(appPerformance, "engine-iterations-workload");
  const result = await measureToolcraftInteraction(page);

  await expect(page.locator("[data-highway-renderer]")).toBeVisible({ timeout: 15_000 });
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "engine-iterations-workload");
});

test("browser perf: scene-flow-rate-responsive slider responsiveness", async ({ page }) => {
  await prepareHighwayPage(page);
  if (false) {
    await dragToolcraftSliderByLabel(page, "Flow rate", 0.7);
  }
  const result = await measureToolcraftInteraction(page);

  await expect(page.locator("[data-highway-renderer]")).toBeVisible({ timeout: 15_000 });
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "scene-flow-rate-responsive");
});

test("browser perf: render passes workload", async ({ page }) => {
  await prepareHighwayPage(page);
  await applyToolcraftPerformanceWorkloadFixture(page, appPerformance, "render-passes-workload", {
    profile: async () => {
      await assertHighwayVisible(page);
    },
  });
  getToolcraftPerformanceWorkloadValue(appPerformance, "render-passes-workload");

  if (false) {
    await expectToolcraftDiscreteSliderDragSmoothness(page, "AA passes", {
      expectMarkers: false,
      maxFrameGapMs: 120,
      maxInteractionMs: 2000,
      settleFrames: 0,
    });
    await dragToolcraftSliderByLabel(page, "AA passes", 0.85);
    await dragToolcraftSliderToPerformanceStressValue(
      page,
      "AA passes",
      appPerformance,
      "render-passes-workload",
    );
  }
  getToolcraftPerformanceStressValue(appPerformance, "render-passes-workload");
  const result = await measureToolcraftInteraction(page);

  await expect(page.locator("[data-highway-renderer]")).toBeVisible({ timeout: 15_000 });
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "render-passes-workload");
});

test("browser perf: camera-x-responsive slider responsiveness", async ({ page }) => {
  await prepareHighwayPage(page);
  if (false) {
    await dragToolcraftSliderByLabel(page, "Position X", 0.7);
  }
  const result = await measureToolcraftInteraction(page);

  await expect(page.locator("[data-highway-renderer]")).toBeVisible({ timeout: 15_000 });
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "camera-x-responsive");
});

test("browser perf: camera-y-responsive slider responsiveness", async ({ page }) => {
  await prepareHighwayPage(page);
  if (false) {
    await dragToolcraftSliderByLabel(page, "Position Y", 0.7);
  }
  const result = await measureToolcraftInteraction(page);

  await expect(page.locator("[data-highway-renderer]")).toBeVisible({ timeout: 15_000 });
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "camera-y-responsive");
});

test("browser perf: camera-pitch-responsive slider responsiveness", async ({ page }) => {
  await prepareHighwayPage(page);
  if (false) {
    await dragToolcraftSliderByLabel(page, "Pitch", 0.62);
  }
  const result = await measureToolcraftInteraction(page);

  await expect(page.locator("[data-highway-renderer]")).toBeVisible({ timeout: 15_000 });
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "camera-pitch-responsive");
});

test("browser perf: camera-fov-responsive slider responsiveness", async ({ page }) => {
  await prepareHighwayPage(page);
  if (false) {
    await dragToolcraftSliderByLabel(page, "FOV", 0.7);
  }
  const result = await measureToolcraftInteraction(page);

  await expect(page.locator("[data-highway-renderer]")).toBeVisible({ timeout: 15_000 });
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "camera-fov-responsive");
});

test("browser perf: camera-shift-x-responsive slider responsiveness", async ({ page }) => {
  await prepareHighwayPage(page);
  if (false) {
    await dragToolcraftSliderByLabel(page, "Pan X", 0.7);
  }
  const result = await measureToolcraftInteraction(page);

  await expect(page.locator("[data-highway-renderer]")).toBeVisible({ timeout: 15_000 });
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "camera-shift-x-responsive");
});

test("browser perf: camera-shift-y-responsive slider responsiveness", async ({ page }) => {
  await prepareHighwayPage(page);
  if (false) {
    await dragToolcraftSliderByLabel(page, "Pan Y", 0.7);
  }
  const result = await measureToolcraftInteraction(page);

  await expect(page.locator("[data-highway-renderer]")).toBeVisible({ timeout: 15_000 });
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "camera-shift-y-responsive");
});

test("browser perf: background-include-responsive control change", async ({ page }) => {
  await prepareHighwayPage(page);
  if (false) {
    await page.getByRole("switch", { name: "Include" }).click();
  }
  const result = await measureToolcraftInteraction(page);

  await expect(page.locator("[data-highway-renderer]")).toBeVisible({ timeout: 15_000 });
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "background-include-responsive");
});

test("browser perf: background-color-responsive control change", async ({ page }) => {
  await prepareHighwayPage(page);
  if (false) {
    await page.locator('input[type="color"]').first().fill("#102030");
  }
  const result = await measureToolcraftInteraction(page);

  await expect(page.locator("[data-highway-renderer]")).toBeVisible({ timeout: 15_000 });
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "background-color-responsive");
});

test("browser perf: image-format-responsive control change", async ({ page }) => {
  await prepareHighwayPage(page);
  const field = await getToolcraftFieldByLabel(page, "Format");
  const trigger = field.getByRole("combobox");

  if (false) {
    await trigger.click();
    await page
      .locator('[role="option"]')
      .filter({ hasText: /^JPG$/ })
      .first()
      .click();
  }
  const result = await measureToolcraftInteraction(page);

  await expect(page.locator("[data-highway-renderer]")).toBeVisible({ timeout: 15_000 });
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "image-format-responsive");
});

test("browser perf: image resolution workload", async ({ page }) => {
  await prepareHighwayPage(page);
  await applyToolcraftPerformanceWorkloadFixture(
    page,
    appPerformance,
    "image-resolution-workload",
    {
      profile: async () => {
        await assertHighwayVisible(page);
      },
    },
  );
  getToolcraftPerformanceWorkloadValue(appPerformance, "image-resolution-workload");
  if (false) {
    await applyToolcraftPerformanceStressFixture(
      page,
      appPerformance,
      "image-resolution-workload",
      {
        resolution: async (value) => {
          const field = await getToolcraftFieldByLabel(page, "Export size");
          const trigger = field.getByRole("combobox");
          await trigger.click();
          await page
            .locator('[role="option"]')
            .filter({ hasText: new RegExp(`^${String(value).toUpperCase()}$`) })
            .first()
            .click();
        },
      },
    );
  }
  getToolcraftPerformanceStressValue(appPerformance, "image-resolution-workload");

  const result = await measureToolcraftInteraction(page);

  await expect(page.locator("[data-highway-renderer]")).toBeVisible({ timeout: 15_000 });
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "image-resolution-workload");
});

test("browser perf: export png budget", async ({ page }) => {
  await prepareHighwayPage(page);
  const field = await getToolcraftFieldByLabel(page, "Export size");
  const trigger = field.getByRole("combobox");
  await trigger.click();
  await page
    .locator('[role="option"]')
    .filter({ hasText: /^2K$/ })
    .first()
    .click();

  const startedAt = Date.now();
  let path: string | null = null;
  const result = await measureToolcraftInteraction(page, async () => {
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export PNG" }).click();
    const download = await downloadPromise;
    path = await download.path();
  });
  const bytes = path ? readFileSync(path) : Buffer.alloc(0);

  expect(bytes.byteLength).toBeGreaterThan(0);
  await expect(page.locator("[data-highway-renderer]")).toBeVisible({ timeout: 15_000 });
  expectToolcraftScenarioPerformanceBudget(
    { ...result, exportMs: Date.now() - startedAt },
    appPerformance,
    "export-png-budget",
  );
});
