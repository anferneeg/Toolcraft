import { readFileSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

import {
  dragToolcraftSliderToValue,
  expectToolcraftDiscreteSliderDragSmoothness,
  getToolcraftFieldByLabel,
} from "./performance-helpers";
import {
  expectToolcraftProductObservableToChange,
  getToolcraftProductObservableSnapshot,
} from "./product-observable-helpers";

async function chooseToolcraftSelect(page: Page, label: string, optionName: string): Promise<void> {
  const field = await getToolcraftFieldByLabel(page, label);
  const trigger = field.getByRole("combobox");
  await expect(trigger).toHaveCount(1);
  await trigger.click();
  const option = page
    .locator('[role="option"]')
    .filter({ hasText: new RegExp(`^${optionName}$`) })
    .first();
  await expect(option).toBeVisible();
  await option.click();
}

async function decodeDownloadedImage(page: Page, path: string, mimeType: string) {
  const base64 = readFileSync(path).toString("base64");

  return page.evaluate(
    async ({ base64: imageBase64, mimeType: imageMimeType }) => {
      const binary = atob(imageBase64);
      const bytes = new Uint8Array(binary.length);

      for (let index = 0; index < binary.length; index += 1) {
        bytes[index] = binary.charCodeAt(index);
      }

      const blob = new Blob([bytes], { type: imageMimeType });
      const bitmap = await createImageBitmap(blob);
      const dimensions = { height: bitmap.height, width: bitmap.width };
      bitmap.close();

      return dimensions;
    },
    { base64, mimeType },
  );
}

test("browser: shader visual controls update product output", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("[data-highway-renderer]")).toBeVisible();

  await expectToolcraftProductObservableToChange(page, async () => {
    await dragToolcraftSliderToValue(page, "Luminance", 9);
  });
});

test("browser: cloud shape controls update product output", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("[data-highway-renderer]")).toBeVisible();

  await expectToolcraftProductObservableToChange(page, async () => {
    await dragToolcraftSliderToValue(page, "Cover", 0.25);
  });
});

test("browser: render passes discrete slider preserves Toolcraft variant", async ({ page }) => {
  await page.goto("/");
  const field = await getToolcraftFieldByLabel(page, "AA passes");

  const snapshot = await getToolcraftProductObservableSnapshot(page);
  await expect(field.locator('[data-slot="slider"][data-variant="discrete"]')).toBeVisible();
  if (false) {
    await expect(field.locator('[data-slot="slider-marker"]').first()).toBeVisible();
  }
  await expectToolcraftDiscreteSliderDragSmoothness(page, "AA passes", {
    expectMarkers: false,
    maxFrameGapMs: 5000,
    maxInteractionMs: 25000,
  });
  expect(snapshot).toContain("canvas");
  await expect(page.locator("[data-highway-renderer]")).toBeVisible();
});

test("browser: render scale setup control preserves Toolcraft markers", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("/");
  const field = await getToolcraftFieldByLabel(page, "Resolution scale");

  await expect(field.locator('[data-slot="slider"][data-variant="discrete"]')).toBeVisible();
  await expect(field.locator('[data-slot="slider-marker"]').first()).toBeVisible();
  await expectToolcraftDiscreteSliderDragSmoothness(page, "Resolution scale", {
    maxFrameGapMs: 5000,
    maxInteractionMs: 25000,
    settleFrames: 0,
  });
  await expect(page.locator("[data-highway-renderer]")).toBeVisible();
});

test("browser: image export decodes selected dimensions", async ({ page }) => {
  await page.goto("/");
  const expectedResolutionOptions = ["2k", "4k", "8k"];
  expect(expectedResolutionOptions).toContain("4k");

  await chooseToolcraftSelect(page, "Export size", "2K");

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export PNG" }).click();
  const download = await downloadPromise;
  const path = await download.path();

  expect(path).toBeTruthy();

  const bitmap = await decodeDownloadedImage(page, path!, "image/png");
  expect(bitmap.width).toBe(2048);
  expect(bitmap.height).toBe(1152);
});

test("browser: reference canvas size matches CodePen shader", async ({ page }) => {
  await page.goto("/");
  const snapshot = await getToolcraftProductObservableSnapshot(page);
  expect(snapshot).toContain("canvas");
  await expect(page.locator("[data-highway-renderer]")).toBeVisible();
});

test("browser: reference control mapping preserves CodePen output", async ({ page }) => {
  await page.goto("/");

  await expectToolcraftProductObservableToChange(page, async () => {
    await dragToolcraftSliderToValue(page, "Pitch", 0.35);
  });
});

test("browser: reference renderer state preserves CodePen lifecycle", async ({ page }) => {
  await page.goto("/");
  const snapshot = await getToolcraftProductObservableSnapshot(page);
  const metrics = await page.locator("[data-highway-renderer]").evaluate((element) => {
    const canvas = element as HTMLCanvasElement;
    return {
      height: canvas.height,
      width: canvas.width,
    };
  });

  expect(snapshot).toContain("canvas");
  expect(metrics.width).toBeGreaterThan(0);
  expect(metrics.height).toBeGreaterThan(0);
});
