const { test, expect } = require("@playwright/test");
test("local consent, core flows, persistence and disconnect", async ({
  page,
}) => {
  const failures = [];
  page.on("pageerror", (e) => failures.push(e.message));
  await page.goto("/memory");
  await expect(page.getByText("Closer, in the little things.")).toBeVisible();
  await page
    .getByRole("textbox", { name: "What should we call you?" })
    .fill("Alex");
  await page
    .getByRole("button", { name: "Create our private nest", exact: true })
    .click();
  await expect(page.getByText("Your nest is waiting")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Your nest is waiting")).toBeVisible();
  await page
    .getByRole("button", { name: "Simulate partner accepting", exact: true })
    .click();
  await expect(
    page.getByText("Welcome home, Alex. Make room for a little us."),
  ).toBeVisible();
  await page.screenshot({ path: "artifacts/home-mobile.png", fullPage: true });
  await page
    .getByRole("button", { name: "How are you, really?", exact: true })
    .click();
  await page.getByRole("button", { name: "Tired", exact: true }).click();
  await page
    .getByRole("textbox", { name: "A little note (optional)" })
    .fill("A long day, ready for a slow evening.");
  await page.getByRole("button", { name: "Just listen", exact: true }).click();
  await page
    .getByRole("button", { name: "Save my check-in", exact: true })
    .click();
  await expect(
    page.getByText("A long day, ready for a slow evening."),
  ).toHaveCount(1);
  await expect(
    page.getByText("A long day, ready for a slow evening."),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "+ Add a date idea", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Place or date title" })
    .fill("Tea by the lake");
  await page
    .getByRole("textbox", { name: "A note", exact: true })
    .fill("Bring a blanket");
  await page.getByRole("button", { name: "planned", exact: true }).click();
  await page
    .getByRole("button", { name: "Save our idea", exact: true })
    .click();
  await expect(
    page.getByText("Tea by the lake").filter({ visible: true }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Dragons" }).click();
  await page
    .getByRole("textbox", { name: "Dragon name", exact: true })
    .fill("Fern");
  await page
    .getByRole("button", { name: "Wear studio tab", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Wear studio tab", exact: true })
    .click();
  await page.getByRole("button", { name: "crown", exact: true }).click();
  await page
    .getByRole("button", { name: "Save my dragon", exact: true })
    .click();
  await page.getByRole("tab", { name: "Memories" }).click();
  await page
    .getByRole("button", { name: "+ Keep a memory", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Memory title", exact: true })
    .fill("Our quiet afternoon");
  await page
    .getByRole("textbox", { name: "The little details", exact: true })
    .fill("The tea was perfect.");
  const chooser = page.waitForEvent("filechooser");
  await page
    .getByRole("button", {
      name: "Attach a photo · stored on this device",
      exact: true,
    })
    .click();
  await (
    await chooser
  ).setFiles({
    name: "memory.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
      "base64",
    ),
  });
  await expect(
    page.getByRole("img", { name: "Selected memory photo" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Save this moment", exact: true })
    .click();
  await expect(
    page.getByText("Our quiet afternoon").filter({ visible: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("img", { name: "Photo for Our quiet afternoon" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("Our quiet afternoon").filter({ visible: true }),
  ).toBeVisible();
  await page.getByRole("tab", { name: /Home$/ }).click();
  await expect(
    page.getByText("Fern", { exact: true }).filter({ visible: true }),
  ).toBeVisible();
  await page.getByRole("tab", { name: /Settings$/ }).click();
  await page.getByRole("switch", { name: "Dark theme", exact: true }).click();
  await page.screenshot({
    path: "artifacts/settings-dark-mobile.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Disconnect our demo pairing", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Yes, disconnect", exact: true })
    .click();
  await expect(page.getByText("Closer, in the little things.")).toBeVisible();
  expect(failures).toEqual([]);
});
