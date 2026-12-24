import { expect, test } from "@playwright/test";

/**
 * Issue #99: an admin completes the instance's DMC table from Settings — a
 * missing shade is added with its colour, an existing one renamed, both listed
 * in a table with its own scroll area — and the import wizard's code field
 * then knows them.
 */

// Smallest valid PNG (1×1 pixel), as in `lot2-manual-import.spec.ts`.
const TINY_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

test.use({ viewport: { width: 375, height: 812 } });

test("an admin adds a shade and renames another, the import wizard uses them", async ({
  page,
  request,
}) => {
  // Unique per run, never a real code: the test can run again on one database.
  const added = `9${Date.now() % 1_000_000}`;
  const shades = (await (await request.get("/api/threads/dmc")).json()) as Array<{
    code: string;
    name: string;
  }>;
  const original = shades.find((shade) => shade.code === "3820")!;

  try {
    await page.goto("/settings");
    const panel = page.getByRole("region", { name: "Table DMC", exact: true });
    const table = panel.getByRole("region", { name: /^Table DMC, \d+ couleurs$/ });
    const code = panel.getByRole("combobox", { name: "Code" });
    const name = panel.getByLabel("Nom du fil");
    const colour = panel.getByLabel("Couleur", { exact: true });
    const save = panel.getByRole("button", { name: "Enregistrer" });

    // The whole chart is listed, in an area that scrolls by itself.
    await expect(table.getByRole("row")).toHaveCount(shades.length + 1);
    expect(await table.evaluate((area) => area.scrollHeight > area.clientHeight)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);

    // An invalid colour is refused before anything is sent.
    await code.fill(added);
    await name.fill("Mousse e2e");
    await colour.fill("vert");
    await save.click();
    await expect(panel.getByRole("alert")).toContainText("#RRGGBB");

    await colour.fill("#4a5b2c");
    await save.click();
    await expect(panel.getByRole("status")).toHaveText(`${added} — Mousse e2e : enregistré.`);
    const addedRow = table.getByRole("row", { name: new RegExp(`^${added}`) });
    await expect(addedRow).toContainText("Ajoutée");
    await expect(code).toHaveValue("");

    // An existing code loads its name, ready to be changed.
    await code.fill("3820");
    await code.blur();
    await expect(name).toHaveValue(original.name);
    await name.fill("Paille e2e");
    await save.click();
    await expect(table.getByRole("row", { name: /^3820/ })).toContainText("Modifiée");

    // The import wizard fills both in from their code.
    await page.goto("/import");
    await page.locator('input[type="file"][accept*="pdf"]').setInputFiles({
      name: "grille-test.png",
      mimeType: "image/png",
      buffer: Buffer.from(TINY_PNG_BASE64, "base64"),
    });
    await expect(page.getByText("Colonnes")).toBeVisible();
    const [columnsInput, rowsInput] = await page.locator("input.input").all();
    await columnsInput!.fill("6");
    await rowsInput!.fill("5");
    await page.getByRole("button", { name: "Continuer", exact: true }).click();
    await page.getByRole("button", { name: /Ajouter une couleur/ }).click();
    const wizardCode = page.getByRole("combobox", { name: "Code" });
    await wizardCode.fill(added);
    await wizardCode.blur();
    await expect(page.getByPlaceholder("Nom du fil")).toHaveValue("Mousse e2e");
    await expect(page.locator('input[type="color"]')).toHaveValue("#4a5b2c");
    await wizardCode.fill("3820");
    await wizardCode.blur();
    await expect(page.getByPlaceholder("Nom du fil")).toHaveValue("Paille e2e");

    // Deleting undoes both: the added shade goes, the original name is back.
    await page.goto("/settings");
    await panel.getByRole("button", { name: `Supprimer ${added}` }).click();
    await expect(addedRow).toHaveCount(0);
    await panel.getByRole("button", { name: "Rétablir 3820" }).click();
    await expect(table.getByRole("row", { name: /^3820/ })).toContainText(original.name);
  } finally {
    await request.delete(`/api/threads/dmc/${added}`);
    await request.delete("/api/threads/dmc/3820");
  }
});
