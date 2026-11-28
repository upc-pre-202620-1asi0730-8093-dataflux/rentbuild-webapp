import { test, expect } from "@playwright/test";
import { createHmac } from "node:crypto";
const api = "http://127.0.0.1:5099/api/v1",
  providers = "http://127.0.0.1:5127";
const password = "RentBuild123!";
async function verificationLink(request, email) {
  let link;
  await expect
    .poll(
      async () => {
        const r = await request.get("http://127.0.0.1:5126/messages");
        const messages = (await r.json()).filter((m) =>
          m.recipient.includes(email),
        );
        for (const message of messages) {
          const raw = message.body;
          let body = raw.slice(raw.indexOf("\n\n") + 2);
          if (/Content-Transfer-Encoding: base64/i.test(raw))
            body = Buffer.from(body.replace(/\s/g, ""), "base64").toString(
              "utf8",
            );
          else
            body = body
              .replace(/=\n/g, "")
              .replace(/=([A-F0-9]{2})/gi, (_, x) =>
                String.fromCharCode(parseInt(x, 16)),
              );
          link = body.match(
            /http:\/\/127\.0\.0\.1:5199\/iam\/verify-email\?token=[A-F0-9]+/,
          )?.[0];
          if (link) return true;
        }
        return false;
      },
      { timeout: 15000 },
    )
    .toBe(true);
  return link;
}
async function register(request, role = "rental_company") {
  const email = `external-${Date.now()}-${Math.random().toString(16).slice(2)}@rentbuild.test`;
  const r = await request.post(api + "/authentication/sign-up", {
    data: {
      firstName: "Integración",
      lastName: "DataFlux",
      email,
      password,
      companyName: "RentBuild QA",
      role,
    },
  });
  expect(r.status()).toBe(201);
  return { ...(await r.json()), email };
}
async function account(request, role = "rental_company") {
  const user = await register(request, role),
    link = await verificationLink(request, user.email);
  const r = await request.post(api + "/authentication/verify-email", {
    data: { token: new URL(link).searchParams.get("token"), password },
  });
  expect(r.status()).toBe(204);
  const auth = await request.post(api + "/authentication/sign-in", {
    data: { email: user.email, password },
  });
  expect(auth.ok()).toBe(true);
  return { ...user, ...(await auth.json()) };
}
async function signin(page, user) {
  await page.goto("/iam/sign-in");
  await page.locator("#sign-in-email").fill(user.email);
  await page.locator("#sign-in-password").fill(password);
  await page.locator("form button[type=submit]").click();
  await expect(page).toHaveURL(/\/dashboard$/);
}
function signature(
  payload,
  secret = "whsec_local_contract_only",
  timestamp = Math.floor(Date.now() / 1000),
) {
  return (
    `t=${timestamp},v1=` +
    createHmac("sha256", secret)
      .update(timestamp + "." + payload)
      .digest("hex")
  );
}
test("verification requires the registration password, consumes its token once and enables sign-in", async ({
  page,
  request,
}) => {
  await page.addInitScript(() => localStorage.setItem("language", "es-419"));
  const user = await register(request, "construction_company");
  let r = await request.post(api + "/authentication/sign-in", {
    data: { email: user.email, password },
  });
  expect(r.status()).toBe(403);
  const link = await verificationLink(request, user.email),
    token = new URL(link).searchParams.get("token");
  r = await request.post(api + "/authentication/verify-email", {
    data: { token, password: "IncorrectPassword" },
  });
  expect(r.status()).toBe(400);
  await page.goto(link);
  await page.locator("#verify-password").fill(password);
  await page.getByRole("button", { name: "Verificar mi correo" }).click();
  await expect(page.getByRole("status")).toContainText("Correo verificado");
  r = await request.post(api + "/authentication/verify-email", {
    data: { token, password },
  });
  expect(r.status()).toBe(400);
  r = await request.post(api + "/authentication/verify-email", {
    data: { token: "A".repeat(64), password },
  });
  expect(r.status()).toBe(400);
  r = await request.post(api + "/authentication/resend-email-verification", {
    data: { email: "unknown@rentbuild.test" },
  });
  expect(r.status()).toBe(202);
  await signin(page, user);
  await expect(page.getByTestId("notification-toggle")).toContainText("2");
});
test("Stripe test checkout never activates from browser claims; verified payment is idempotent; Maps is participant-only", async ({
  page,
  request,
}) => {
  await page.addInitScript(() => localStorage.setItem("language", "es-419"));
  const owner = await account(request),
    builder = await account(request, "construction_company"),
    outsider = await account(request, "construction_company");
  const headers = { Authorization: `Bearer ${owner.token}` },
    builderHeaders = { Authorization: `Bearer ${builder.token}` };
  let r = await request.post(api + "/user-subscriptions", {
    headers,
    data: { userId: owner.id, planId: 3, status: "ACTIVE", autoRenew: false },
  });
  expect(r.status()).toBe(403);
  await signin(page, owner);
  await page.route("https://checkout.stripe.com/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<h1>Stripe contract test</h1>",
    }),
  );
  await page.goto("/subscriptions/plans");
  await page
    .getByRole("button", { name: "Seleccionar plan", exact: true })
    .last()
    .click();
  await page.getByRole("button", { name: "Confirmar", exact: true }).click();
  await expect(page).toHaveURL(/^https:\/\/checkout\.stripe\.com\//);
  const sessions = await (
    await request.get(providers + "/test/sessions")
  ).json();
  const session = sessions.at(-1),
    reference = session.client_reference_id;
  r = await request.post(api + "/subscription-checkouts", {
    headers,
    data: { planId: 3 },
  });
  expect((await r.json()).reference).toBe(reference);
  r = await request.post(
    api + "/subscription-checkouts/" + reference + "/confirm",
    { headers: builderHeaders },
  );
  expect(r.status()).toBe(403);
  // An unverified success URL alone leaves the subscription empty.
  await page.goto("/subscriptions/plans?checkout=" + reference);
  await expect(page.getByRole("status")).toContainText("pendiente");
  r = await request.get(api + "/user-subscriptions", { headers });
  expect(
    (await r.json()).filter(
      (s) => s.userId === (typeof owner !== "undefined" ? owner.id : user.id),
    ),
  ).toHaveLength(0);
  await request.post(providers + "/test/pay/" + session.id);
  await page.getByRole("button", { name: "Consultar estado del pago" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "confirmado" }),
  ).toBeVisible();
  const paid = (
    await (await request.get(api + "/user-subscriptions", { headers })).json()
  ).filter((s) => s.userId === owner.id);
  expect(paid).toHaveLength(1);
  expect(paid[0].planId).toBe(3);
  const payload = JSON.stringify({
    livemode: false,
    type: "checkout.session.completed",
    data: { object: { id: session.id } },
  });
  r = await request.post(api + "/subscription-checkouts/webhook", {
    data: payload,
    headers: {
      "Content-Type": "application/json",
      "Stripe-Signature": signature(payload),
    },
  });
  expect(r.status()).toBe(204);
  r = await request.post(api + "/subscription-checkouts/webhook", {
    data: payload,
    headers: {
      "Content-Type": "application/json",
      "Stripe-Signature": signature(payload, "wrong-secret"),
    },
  });
  expect(r.status()).toBe(400);
  r = await request.get(api + "/user-subscriptions", { headers });
  expect((await r.json()).filter((s) => s.userId === owner.id)).toHaveLength(1);
  r = await request.post(api + "/equipment", {
    headers,
    data: {
      userId: owner.id,
      code: "MAP-" + Date.now(),
      name: "Excavadora",
      description: "Maps QA",
      categoryId: 1,
      location: "Lima",
      dailyRate: 100,
      weeklyRate: 500,
      currency: "PEN",
    },
  });
  expect(r.status()).toBe(201);
  const equipment = await r.json();
  r = await request.post(api + "/rental-requests", {
    headers: builderHeaders,
    data: {
      equipmentId: equipment.id,
      constructionUserId: builder.id,
      rentalCompanyUserId: owner.id,
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 86400000).toISOString(),
    },
  });
  expect(r.status()).toBe(201);
  const rentalRequest = await r.json();
  rentalRequest.status = "APPROVED";
  r = await request.put(api + "/rental-requests/" + rentalRequest.id, {
    headers,
    data: rentalRequest,
  });
  expect(r.ok()).toBe(true);
  const rental = (
    await (await request.get(api + "/rentals", { headers })).json()
  )[0];
  r = await request.get(
    api + "/rentals/" + rental.id + "/locations?address=Lima",
    { headers: { Authorization: `Bearer ${outsider.token}` } },
  );
  expect(r.status()).toBe(404);
  r = await request.get(
    api + "/rentals/" + rental.id + "/locations?address=NORESULT",
    { headers },
  );
  expect(r.status()).toBe(404);
  r = await request.get(
    api + "/rentals/" + rental.id + "/locations?address=FAIL",
    { headers },
  );
  expect(r.status()).toBe(503);
  await page.goto("/rentals/active");
  await page
    .getByRole("button", { name: "Buscar ubicación", exact: true })
    .click();
  await page.locator("#rental-address").fill("Plaza Mayor Lima");
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Plaza Mayor" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Abrir en Google Maps" }),
  ).toHaveAttribute("href", /^https:\/\/www\.google\.com\/maps\//);
  await page.screenshot({ path: ".qa/location-lookup.png", fullPage: true });
});
test("Stripe rejects tampered amounts, wrong owners and expired signatures", async ({
  request,
}) => {
  const user = await account(request),
    other = await account(request),
    headers = { Authorization: `Bearer ${user.token}` };
  let r = await request.post(api + "/subscription-checkouts", {
    headers,
    data: { planId: 1 },
  });
  expect(r.ok(), await r.text()).toBe(true);
  const checkout = await r.json();
  r = await request.post(
    api + "/subscription-checkouts/" + checkout.reference + "/confirm",
    { headers: { Authorization: `Bearer ${other.token}` } },
  );
  expect(r.status()).toBe(404);
  const session = (
    await (await request.get(providers + "/test/sessions")).json()
  ).find((s) => s.client_reference_id === checkout.reference);
  await request.post(providers + "/test/pay/" + session.id);
  await request.post(providers + "/test/tamper/" + session.id);
  r = await request.post(
    api + "/subscription-checkouts/" + checkout.reference + "/confirm",
    { headers },
  );
  expect(r.status()).toBe(400);
  r = await request.get(api + "/user-subscriptions", { headers });
  expect(
    (await r.json()).filter(
      (s) => s.userId === (typeof owner !== "undefined" ? owner.id : user.id),
    ),
  ).toHaveLength(0);
  const payload = JSON.stringify({
    livemode: false,
    type: "checkout.session.completed",
    data: { object: { id: session.id } },
  });
  r = await request.post(api + "/subscription-checkouts/webhook", {
    data: payload,
    headers: {
      "Content-Type": "application/json",
      "Stripe-Signature": signature(payload, "whsec_local_contract_only", 1),
    },
  });
  expect(r.status()).toBe(400);
});
