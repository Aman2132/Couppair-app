const { test, expect } = require("@playwright/test");

test("renders real 3D geometry, rotates, and updates every design option", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await page
    .getByRole("textbox", { name: "What should we call you?" })
    .fill("Alex");
  await page
    .getByRole("button", { name: "Create our private nest", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Simulate partner accepting", exact: true })
    .click();
  await page.getByRole("tab", { name: /Dragons$/ }).click();
  const canvas = page.locator("canvas").filter({ visible: true });
  await expect(canvas).toHaveCount(1);
  await expect(
    page.getByText("3D unavailable - showing 2D fallback"),
  ).toHaveCount(0);
  await expect(page.getByRole("progressbar")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Front - 3D dragon", exact: true })
    .click();
  const front = await canvas.screenshot();
  await page
    .getByRole("button", { name: "Turn right - 3D dragon", exact: true })
    .click();
  await expect
    .poll(async () => (await canvas.screenshot()).equals(front))
    .toBe(false);
  const beforeZoom = await canvas.screenshot();
  await page
    .getByRole("button", { name: "Zoom in - 3D dragon", exact: true })
    .click();
  await expect
    .poll(async () => (await canvas.screenshot()).equals(beforeZoom))
    .toBe(false);
  await page.screenshot({
    path: "artifacts/dragon-3d-editor.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Body studio tab", exact: true })
    .click();
  for (const option of ["curved", "bat", "leaf", "plain"]) {
    await page
      .getByRole("button", { name: option, exact: true })
      .last()
      .click();
    await expect(canvas).toBeVisible();
  }
  await page
    .getByRole("button", { name: "Wear studio tab", exact: true })
    .click();
  for (const option of [
    "crown",
    "flower",
    "glasses",
    "bag",
    "stars",
    "beanie",
    "headphones",
    "shades",
    "none",
    "scarf",
  ]) {
    await page
      .getByRole("button", { name: option, exact: true })
      .last()
      .click();
    await expect(canvas).toBeVisible();
  }
  await page
    .getByRole("button", { name: "Colors studio tab", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Front - 3D dragon", exact: true })
    .click();
  await page.getByRole("button", { name: "body #B497D6", exact: true }).click();
  await page
    .getByRole("button", { name: "Save my dragon", exact: true })
    .click();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "body #B497D6", exact: true }),
  ).toHaveText(/\S/);
  await expect(
    page.getByRole("button", { name: "body #8FB996", exact: true }),
  ).toHaveText("");
  await expect(page.locator("canvas").filter({ visible: true })).toHaveCount(1);
  await page.getByRole("tab", { name: /Settings$/ }).click();
  await page
    .getByRole("button", {
      name: "Floating dragon over other apps",
      exact: true,
    })
    .click();
  await expect(
    page.getByText("Android development build required", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Start floating dragon", exact: true }),
  ).toHaveCount(0);
  const floatingCanvas = page.locator("canvas").filter({ visible: true });
  await expect(floatingCanvas).toHaveCount(1);
  await expect(page.getByRole("progressbar")).toHaveCount(0);
  await expect(
    page.getByText("3D unavailable - showing 2D fallback"),
  ).toHaveCount(0);
  await expect(page.getByText(/close button/i)).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "neutral", exact: true }),
  ).toBeVisible();
  let previousFace = await floatingCanvas.screenshot();
  for (const face of ["happy", "wink", "surprised"]) {
    await page.getByRole("button", { name: face, exact: true }).click();
    await expect
      .poll(async () =>
        (await floatingCanvas.screenshot()).equals(previousFace),
      )
      .toBe(false);
    previousFace = await floatingCanvas.screenshot();
  }
  await page.screenshot({
    path: "artifacts/floating-glossy-preview.png",
    fullPage: true,
  });
  expect(errors).toEqual([]);
});
