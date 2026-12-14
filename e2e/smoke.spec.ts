import { expect, test } from "@playwright/test";

test("landing page shows brand and tagline", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Platemates" })).toBeVisible();
  await expect(page.getByText("Share your foodprint.")).toBeVisible();
});

test("signed-out /map redirects to login", async ({ page }) => {
  await page.goto("/map");
  await expect(page).toHaveURL(/\/login\?next=%2Fmap/);
  await expect(page.getByRole("button", { name: /sign-in link/i })).toBeVisible();
});

test("health requires the secret header", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.status()).toBe(401);
});
