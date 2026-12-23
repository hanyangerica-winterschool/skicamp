import { test, expect } from "@playwright/test";

async function fillSurvey(page) {
  await page.locator("#studentId").fill("20270001");
  await page.locator("#email").fill("student@example.com");
  await page.locator("#englishName").fill("Student Example");
  await page.locator("#university").fill("Example University");
  await page.getByRole("radio", { name: /Intermediate/ }).check();
  await page.getByRole("checkbox").check();
}

test("shows the original mascot, bilingual schedule and required field errors", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Let’s hit/ })).toBeVisible();
  await expect(page.getByText("2027年1月23日 · 星期六").first()).toBeVisible();
  expect(
    await page
      .locator(".mascot-frame img")
      .evaluate((img) => img.complete && img.naturalWidth === 576),
  ).toBe(true);
  await page.getByRole("button", { name: /Send my response/ }).click();
  await expect(page.locator("#studentId")).toBeFocused();
  await expect(page.locator("#skiLevel-error")).toContainText(
    "请选择您的滑雪水平",
  );
  await expect(page.locator("#consent-error")).toBeVisible();
});

test("inserts the response and shows success only after confirmation", async ({
  page,
}) => {
  let payload;
  await page.route(
    "https://ski-camp-test.supabase.co/rest/v1/ski_camp_responses*",
    async (route) => {
      payload = route.request().postDataJSON();
      await route.fulfill({ status: 201, body: "" });
    },
  );
  await page.goto("/");
  await fillSurvey(page);
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "5",
  );
  await page.getByRole("button", { name: /Send my response/ }).click();
  await expect(
    page.getByRole("heading", { name: "Thank you, snow much!" }),
  ).toBeVisible();
  expect(payload).toMatchObject({
    student_id: "20270001",
    ski_level: "intermediate",
    camp_date: "2027-01-23",
    privacy_consent: true,
  });
});

test("keeps answers after network failure, then handles duplicate responses", async ({
  page,
}) => {
  await page.route(
    "https://ski-camp-test.supabase.co/rest/v1/ski_camp_responses*",
    (route) => route.abort(),
  );
  await page.goto("/");
  await fillSurvey(page);
  await page.getByRole("button", { name: /Send my response/ }).click();
  await expect(page.getByRole("alert")).toContainText("We could not confirm");
  await expect(page.locator("#englishName")).toHaveValue("Student Example");
  await page.unroute(
    "https://ski-camp-test.supabase.co/rest/v1/ski_camp_responses*",
  );
  await page.route(
    "https://ski-camp-test.supabase.co/rest/v1/ski_camp_responses*",
    (route) =>
      route.fulfill({
        status: 409,
        contentType: "application/json",
        body: JSON.stringify({ code: "23505", message: "duplicate" }),
      }),
  );
  await page.getByRole("button", { name: /Send my response/ }).click();
  await expect(page.getByRole("alert")).toContainText("already been submitted");
  await expect(
    page.getByRole("heading", { name: "Thank you, snow much!" }),
  ).toHaveCount(0);
});

test("mobile layout fits the screen and supports selecting one level", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("radio", { name: /Beginner/ }).check();
  await page.getByRole("radio", { name: /Advanced/ }).check();
  await expect(page.getByRole("radio", { name: /Beginner/ })).not.toBeChecked();
  await expect(page.getByRole("radio", { name: /Advanced/ })).toBeChecked();
});
