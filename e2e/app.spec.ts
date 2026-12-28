import { expect, test } from "@playwright/test";
import postgres from "postgres";

// Wrong-password attempts are limited per hour, so start each run clean.
// Only ever on a local database.
test.beforeAll(async () => {
  const url = process.env.DATABASE_URL!;
  if (!["localhost", "127.0.0.1"].includes(new URL(url).hostname)) {
    throw new Error("Browser tests only run against a local database");
  }
  const sql = postgres(url);
  await sql`delete from chat_events where kind = 'failed_login'`;
  await sql.end();
});

test("a visitor can chat through the widget", async ({ page }) => {
  // A fake reply: this tests the screen, and the evals test the AI.
  await page.route("**/api/chat", (route) =>
    route.fulfill({
      json: { conversationId: "00000000-0000-4000-8000-000000000000", reply: "Delivery is N2,000 in Lagos." },
    }),
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Chat with us" }).click();

  const chat = page.frameLocator('iframe[title="VoltHaven support chat"]');
  // fill() waits until the box is enabled, which is when the chat is ready.
  await chat.getByLabel("Your message").fill("How much is delivery?");
  await chat.getByRole("button", { name: "Send" }).click();
  await expect(chat.getByRole("log")).toContainText("Delivery is N2,000 in Lagos.");

  await page.getByRole("button", { name: "Close chat" }).click();
  await expect(page.locator("iframe")).toBeHidden();
});

async function signIn(page: import("@playwright/test").Page, password: string) {
  await page.goto("/admin/login");
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test("the dashboard is closed without the right password", async ({ page }) => {
  await page.goto("/admin/faq");
  await expect(page).toHaveURL(/\/admin\/login/);
  await signIn(page, "definitely-not-the-password");
  await expect(page.getByText("Wrong password.")).toBeVisible();
});

test("an admin sees editing controls", async ({ page }) => {
  await signIn(page, process.env.ADMIN_PASSWORD!);
  await expect(page.getByRole("heading", { name: /Waiting for a person/ })).toBeVisible();
  await page.getByRole("link", { name: "FAQ" }).click();
  await expect(page.getByText("Add a question")).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/admin\/login/);
});

test("a viewer can look but not edit", async ({ page }) => {
  await signIn(page, process.env.VIEWER_PASSWORD!);
  await expect(page.getByRole("heading", { name: /Waiting for a person/ })).toBeVisible();
  await page.getByRole("link", { name: "FAQ" }).click();
  await expect(page.getByRole("heading", { name: /^FAQ/ })).toBeVisible();
  await expect(page.getByText("Add a question")).toHaveCount(0);
});

test("choosing a demo account is sent with the message", async ({ page }) => {
  let sent: { demoUser?: string } = {};
  await page.route("**/api/chat", (route) => {
    sent = route.request().postDataJSON();
    return route.fulfill({
      json: { conversationId: "00000000-0000-4000-8000-000000000000", reply: "Here are your orders." },
    });
  });
  await page.goto("/widget");
  await page.getByLabel("Demo sign-in").selectOption("ada");
  await page.getByLabel("Your message").fill("Where is my order?");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByRole("log")).toContainText("Here are your orders.");
  expect(sent.demoUser).toBe("ada");
});
