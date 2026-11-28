import { test, expect } from "@playwright/test";
const api = "http://127.0.0.1:5099/api/v1";
async function account(request, role) {
  const email = `real-${role}-${Date.now()}-${Math.random().toString(16).slice(2)}@rentbuild.test`;
  const response = await request.post(api + "/authentication/sign-up", {
    data: {
      firstName: "Prueba",
      lastName: "DataFlux",
      email,
      password: "RentBuild123!",
      companyName: "Empresa QA",
      role,
    },
  });
  expect(response.status()).toBe(201);
  const user = await response.json();
  const auth = await request.post(api + "/authentication/sign-in", {
    data: { email, password: "RentBuild123!" },
  });
  expect(auth.ok()).toBeTruthy();
  return { ...user, email, ...(await auth.json()) };
}
async function login(page, user) {
  await page.goto("/iam/sign-in");
  await page.locator("#sign-in-email").fill(user.email);
  await page.locator("#sign-in-password").fill("RentBuild123!");
  await page.locator("form button[type=submit]").click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByTestId("notification-toggle")).toContainText("2");
}
test("real .NET inbox: read persistence, languages, logout isolation, responsive panel", async ({
  page,
  request,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem("language", "es-419"));
  const first = await account(request, "construction_company"),
    second = await account(request, "construction_company");
  await page.goto("http://127.0.0.1:5198");
  await page.locator('.navbar__actions a[href*="sign-in"]').click();
  await expect(page).toHaveURL("http://127.0.0.1:5199/iam/sign-in");
  await login(page, first);
  await page.getByTestId("notification-toggle").click();
  const panel = page.getByTestId("notification-panel");
  await expect(panel).toContainText("Cuenta registrada");
  await expect(panel).toContainText("Perfil creado");
  await panel
    .getByRole("button", { name: "Marcar como leída" })
    .first()
    .click();
  await expect(page.getByTestId("notification-toggle")).toContainText("1");
  await page.reload();
  await expect(page.getByTestId("notification-toggle")).toContainText("1");
  await page.locator(".topbar select").selectOption("en-US");
  await page.getByTestId("notification-toggle").click();
  await expect(panel).toContainText("Account registered");
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(page.getByTestId("notification-toggle")).toBeFocused();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page.getByTestId("notification-toggle")).toHaveCount(0);
  await login(page, second);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByTestId("notification-toggle").click();
  await expect(panel).toBeVisible();
  const bounds = await panel.boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(390);
  await page.screenshot({
    path: ".qa/notifications-mobile.png",
    fullPage: true,
  });
  expect(errors).toEqual([]);
});
test("real rental request appears for the owner and approval reaches the builder", async ({
  page,
  request,
}) => {
  await page.addInitScript(() => localStorage.setItem("language", "es-419"));
  const owner = await account(request, "rental_company"),
    builder = await account(request, "construction_company");
  const headers = { Authorization: `Bearer ${owner.token}` };
  let result = await request.post(api + "/user-subscriptions", {
    headers,
    data: { userId: owner.id, planId: 3, autoRenew: false },
  });
  expect(result.status()).toBe(201);
  result = await request.post(api + "/equipment", {
    headers,
    data: {
      userId: owner.id,
      code: "REAL-" + Date.now(),
      name: "Excavadora",
      description: "Real API QA",
      categoryId: 1,
      location: "Lima",
      dailyRate: 100,
      weeklyRate: 500,
      currency: "PEN",
    },
  });
  expect(result.status()).toBe(201);
  const equipment = await result.json();
  await page.goto("/iam/sign-in");
  await page.locator("#sign-in-email").fill(owner.email);
  await page.locator("#sign-in-password").fill("RentBuild123!");
  await page.locator("form button[type=submit]").click();
  await expect(page).toHaveURL(/\/dashboard$/);
  result = await request.post(api + "/rental-requests", {
    headers: { Authorization: `Bearer ${builder.token}` },
    data: {
      equipmentId: equipment.id,
      constructionUserId: builder.id,
      rentalCompanyUserId: owner.id,
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 86400000).toISOString(),
    },
  });
  expect(result.status()).toBe(201);
  const rentalRequest = await result.json();
  await expect
    .poll(
      async () => {
        const r = await request.get(api + "/rental-notifications", { headers });
        return (await r.json()).find((n) => n.referenceId === rentalRequest.id)
          ?.emailStatus;
      },
      { timeout: 15000 },
    )
    .toBe("SENT");
  const mail = await request.get("http://127.0.0.1:5126/messages");
  expect(
    (await mail.json()).some((m) => m.recipient.includes(owner.email)),
  ).toBe(true);
  await page.getByTestId("notification-toggle").click();
  await page.getByRole("button", { name: "Actualizar", exact: true }).click();
  await expect(page.getByTestId("notification-panel")).toContainText(
    "Nueva solicitud de alquiler",
  );
  await request.get("http://127.0.0.1:5126/fail");
  rentalRequest.status = "APPROVED";
  result = await request.put(api + "/rental-requests/" + rentalRequest.id, {
    headers,
    data: rentalRequest,
  });
  expect(result.ok()).toBeTruthy();
  result = await request.get(api + "/rental-notifications", {
    headers: {
      Authorization: `Bearer ${builder.token}`,
      "Accept-Language": "es-PE",
    },
  });
  expect(
    (await result.json()).some((n) => n.title === "Solicitud aprobada"),
  ).toBe(true);
  await expect
    .poll(
      async () => {
        const r = await request.get(api + "/rental-notifications", {
          headers: { Authorization: `Bearer ${builder.token}` },
        });
        return (await r.json()).find((n) => n.type === "RentalRequestAPPROVED")
          ?.emailStatus;
      },
      { timeout: 15000 },
    )
    .toBe("FAILED");
  const saved = await request.get(
    api + "/rental-requests/" + rentalRequest.id,
    { headers },
  );
  expect((await saved.json()).status).toBe("APPROVED");
  await request.get("http://127.0.0.1:5126/accept");
  await page.screenshot({
    path: ".qa/notifications-desktop.png",
    fullPage: true,
  });
});
