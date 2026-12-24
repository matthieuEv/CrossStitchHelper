import { expect, test, type Browser, type Page } from "@playwright/test";

import { OidcProvider } from "./oidc-provider";

/**
 * Issue #94: logging in through an OpenID Connect provider, next to the
 * profiles' passwords. The first login links the profile that has the
 * account's verified email address; an admin sees the link and can undo it;
 * an account without a profile is turned away, and nothing is created.
 *
 * The instance under test must be started with the provider's settings, the
 * way `.github/workflows/ci.yml` does (`CSH_OIDC_*`); the provider itself runs
 * in this process, on `E2E_OIDC_PORT`. Skipped without it.
 */

const PORT = process.env.E2E_OIDC_PORT;
const CLIENT_ID = "csh-e2e";
const PROFILE_PASSWORD = "olive-e2e-password";

test.skip(PORT === undefined, "No OpenID Connect provider (E2E_OIDC_PORT)");
test.use({ viewport: { width: 375, height: 812 } });

let provider: OidcProvider;

test.beforeAll(async () => {
  provider = new OidcProvider(
    `http://host.docker.internal:${PORT}`,
    `http://127.0.0.1:${PORT}`,
    CLIENT_ID,
  );
  await provider.listen(Number(PORT));
});
test.afterAll(() => provider.close());

async function loggedOutPage(browser: Browser, baseURL: string | undefined): Promise<Page> {
  const context = await browser.newContext({
    ...(baseURL !== undefined && { baseURL }),
    locale: "fr-FR",
    viewport: { width: 375, height: 812 },
    storageState: { cookies: [], origins: [] },
    // Only what the real frontend sends (`playwright.config.ts` adds more).
    extraHTTPHeaders: {},
  });
  return context.newPage();
}

test("the provider's account opens the profile with its email, until an admin unlinks it", async ({
  page,
  request,
  browser,
  baseURL,
}) => {
  const runId = Date.now() % 100000;
  const firstName = `Olive${runId}`;
  const email = `olive${runId}@example.test`;
  const created = await request.post("/api/users", {
    data: { email, first_name: firstName, last_name: "Openid", role: "user", password: PROFILE_PASSWORD },
  });
  expect(created.ok()).toBe(true);
  const { id } = (await created.json()) as { id: string };

  try {
    provider.account = { sub: `olive-${runId}`, email, email_verified: true };
    const olive = await loggedOutPage(browser, baseURL);
    await olive.goto("/");
    await olive.getByRole("link", { name: "Se connecter avec Maison" }).click();
    await olive.getByRole("link", { name: "Continue" }).click();
    await expect(olive.getByRole("heading", { name: "Qui brode ?" })).toHaveCount(0);
    await olive.goto("/settings");
    await expect(olive.getByLabel("Adresse e-mail")).toHaveValue(email);

    // --- The admin sees the link, and undoes it.
    await page.goto("/settings");
    const panel = page.getByRole("region", { name: "Gestion des profils" });
    const unlink = panel.getByRole("button", {
      name: `Dissocier le profil de ${firstName} de son compte OpenID`,
    });
    await expect(unlink).toBeVisible();
    page.once("dialog", (dialog) => void dialog.accept());
    await unlink.click();
    await expect(unlink).toHaveCount(0);

    await olive.reload();
    await expect(olive.getByRole("heading", { name: "Qui brode ?" })).toBeVisible();
    await olive.context().close();
  } finally {
    await request.delete(`/api/users/${id}`);
  }
});

test("an account without a profile, or a cancelled login, comes back with an explanation", async ({
  request,
  browser,
  baseURL,
}) => {
  const count = async (): Promise<number> =>
    ((await (await request.get("/api/auth/profiles")).json()) as unknown[]).length;
  const before = await count();
  provider.account = { sub: "stranger", email: "stranger@example.test", email_verified: true };

  const page = await loggedOutPage(browser, baseURL);
  await page.goto("/");
  await page.getByRole("link", { name: "Se connecter avec Maison" }).click();
  await page.getByRole("link", { name: "Continue" }).click();
  const alert = page.getByRole("alert");
  await expect(alert).toContainText("Demandez à un administrateur");
  expect(await count()).toBe(before);

  // The explanation is for this attempt only.
  expect(new URL(page.url()).search).toBe("");
  await page.reload();
  await expect(page.getByRole("link", { name: "Se connecter avec Maison" })).toBeVisible();
  await expect(alert).toHaveCount(0);

  await page.getByRole("link", { name: "Se connecter avec Maison" }).click();
  await page.getByRole("link", { name: "Cancel" }).click();
  await expect(alert).toHaveText("Connexion annulée.");
  await page.context().close();
});
