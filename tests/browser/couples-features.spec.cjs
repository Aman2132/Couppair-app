const { test, expect } = require("@playwright/test");

test("daily spark reveal, dragon care, date play, doodle, and time capsule memory", async ({
  page,
}) => {
  const failures = [];
  page.on("pageerror", (e) => failures.push(e.message));

  await page.goto("/");
  await page
    .getByRole("textbox", { name: "What should we call you?" })
    .fill("Maya");
  await page
    .getByRole("button", { name: "Create our private nest", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Simulate partner accepting", exact: true })
    .click();

  // 1. Anniversary milestone strip, Co-op Emotes & Dragon Growth Feed
  await expect(page.getByText(/days together/)).toBeVisible();
  await page.getByRole("button", { name: "🙌 High-Five", exact: true }).click();
  await page
    .getByRole("button", { name: "Feed berry treats to dragons", exact: true })
    .click();
  await expect(page.getByText(/55 XP/)).toBeVisible();

  // 2. Daily Spark Answer-to-Reveal
  await expect(page.getByText("Leo already answered!")).toBeVisible();
  await page
    .getByRole("textbox", { name: "Your answer" })
    .fill("Late night ice cream walk");
  await page
    .getByRole("button", { name: "Answer & Reveal (+15 XP)", exact: true })
    .click();
  await expect(
    page.getByText(
      "A rainy afternoon bookstore trip followed by warm ramen together.",
    ),
  ).toBeVisible();

  // 3. Date Roulette & Scratch Surprise
  await page
    .getByRole("button", { name: "Spin the Date Wheel", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Plan this date (+10 XP)", exact: true }),
  ).toBeVisible({ timeout: 5000 });
  await page
    .getByRole("button", { name: "🪄 Scratch Surprise", exact: true })
    .click();
  await page.getByRole("button", { name: "Scratch all", exact: true }).click();
  await expect(page.getByText("🎉 Sunset Rooftop Cocoa")).toBeVisible();

  // 4. Sticky Doodle note route
  await page
    .getByRole("button", { name: "Draw a doodle", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Sticky note caption (optional)" })
    .fill("Miss you lots ♥");
  await page
    .getByRole("button", { name: "Pin sticky note (+10 XP)", exact: true })
    .click();
  await expect(page.getByText("“Miss you lots ♥”")).toBeVisible();

  // 5. Sealed Time-Capsule Memory
  await page.getByRole("tab", { name: /Memories$/ }).click();
  await page
    .getByRole("button", { name: "+ Keep a memory", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Memory title", exact: true })
    .fill("Winter Anniversary Letter");
  await page
    .getByRole("textbox", { name: "The little details", exact: true })
    .fill("Secret note inside!");
  await page.getByRole("button", { name: "+1 month", exact: true }).click();
  await page
    .getByRole("button", { name: "Save this moment", exact: true })
    .click();
  await expect(page.getByText("Sealed Time Capsule")).toBeVisible();
  await expect(page.getByText("Secret note inside!")).toHaveCount(0);

  // 6. Couple Sync "This or That" game on Home
  await page.getByRole("tab", { name: /Home$/ }).click();
  await page
    .getByRole("button", { name: "Morning drink? ☕ Iced Coffee", exact: true })
    .click();
  await page
    .getByRole("button", {
      name: "Dream getaway? 🏖️ Sunset Beach",
      exact: true,
    })
    .click();
  await page
    .getByRole("button", { name: "Night vibe? 🎬 Movie Couch", exact: true })
    .click();
  await page
    .getByRole("button", {
      name: "Lock in picks (+20 XP when both play)",
      exact: true,
    })
    .click();
  await expect(page.getByText("3/3 Matched · 100% Sync")).toBeVisible();

  // 7. Detailed 3D Dragon Studio options
  await page.getByRole("tab", { name: /Dragons$/ }).click();
  await page
    .getByRole("button", { name: "Care studio tab", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Care studio tab", exact: true })
    .click();
  await expect(page.getByText("Milestone Unlocks")).toBeVisible();
  await page
    .getByRole("button", { name: "Body studio tab", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Body studio tab", exact: true })
    .click();
  for (const trait of [
    "glossy",
    "chubby",
    "sparkle",
    "antler",
    "feathered",
    "hearts",
  ]) {
    await page.getByRole("button", { name: trait, exact: true }).last().click();
  }
  await page
    .getByRole("button", { name: "Save my dragon", exact: true })
    .click();

  expect(failures).toEqual([]);
});
