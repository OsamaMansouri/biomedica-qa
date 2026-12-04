import { test, expect } from "@playwright/test";

import { SLOW_UI_TIMEOUT_MS } from "../constants";
import {
  addDefaultProductFromPdp,
  openCheckoutFromCart,
} from "../utils/cartFlow";
import {
  selectCheckoutCountry,
  shippingMethodLabelTexts,
  waitForShippingMethods,
} from "../utils/checkoutFlow";

function joined(labels: string[]): string {
  return labels.join(" | ").toLowerCase();
}

test.describe("E2E: checkout shipping zones + country search", () => {
  test("Guest: searchable country combobox finds and selects a country @checkout @shipping @e2e", async ({
    page,
  }) => {
    await addDefaultProductFromPdp(page);
    await openCheckoutFromCart(page);

    await page.getByTestId("qa-checkout-country-trigger").click();
    const search = page.getByTestId("qa-checkout-country");
    await expect(search).toBeVisible({ timeout: SLOW_UI_TIMEOUT_MS });
    await search.fill("Franc");
    await expect(page.getByTestId("qa-checkout-country-option-FR")).toBeVisible({
      timeout: SLOW_UI_TIMEOUT_MS,
    });
    await page.getByTestId("qa-checkout-country-option-FR").click();
    await expect(page.getByTestId("qa-checkout-country-trigger")).toContainText(
      /france/i,
    );
  });

  test("Guest: Morocco shows local shipping only (no international / express) @checkout @shipping @e2e", async ({
    page,
  }) => {
    await addDefaultProductFromPdp(page);
    await openCheckoutFromCart(page);
    await selectCheckoutCountry(page, "MA", "Maroc");

    await waitForShippingMethods(page);
    const labels = await shippingMethodLabelTexts(page);
    expect(labels.length).toBeGreaterThan(0);
    const blob = joined(labels);

    expect(blob).toMatch(/locale|local|standard|maroc/i);
    expect(blob).not.toMatch(/internationale|international express|express internationale/i);
  });

  test("Guest: France shows rest-of-world shipping (not Morocco local) @checkout @shipping @e2e", async ({
    page,
  }) => {
    await addDefaultProductFromPdp(page);
    await openCheckoutFromCart(page);
    await selectCheckoutCountry(page, "FR", "France");

    await waitForShippingMethods(page);
    const labels = await shippingMethodLabelTexts(page);
    expect(labels.length).toBeGreaterThan(0);
    const blob = joined(labels);

    expect(blob).toMatch(/international/i);
    expect(blob).not.toMatch(/livraison locale/i);
  });

  test("Guest: switching country from MA to FR updates shipping methods @checkout @shipping @e2e", async ({
    page,
  }) => {
    await addDefaultProductFromPdp(page);
    await openCheckoutFromCart(page);

    await selectCheckoutCountry(page, "MA", "MA");
    await waitForShippingMethods(page);
    const maBlob = joined(await shippingMethodLabelTexts(page));
    expect(maBlob).not.toMatch(/internationale/i);

    await selectCheckoutCountry(page, "FR", "France");
    await waitForShippingMethods(page);
    const frBlob = joined(await shippingMethodLabelTexts(page));
    expect(frBlob).toMatch(/international/i);
    expect(frBlob).not.toMatch(/livraison locale/i);
  });

  test("Guest: checkout can select a shipping method for Morocco @checkout @shipping @e2e", async ({
    page,
  }) => {
    await addDefaultProductFromPdp(page);
    await openCheckoutFromCart(page);
    await selectCheckoutCountry(page, "MA", "MA");

    const shipping = await waitForShippingMethods(page);
    await shipping.first().check();
    await expect(shipping.first()).toBeChecked();

    if ((await shipping.count()) >= 2) {
      await shipping.nth(1).check();
      await expect(shipping.nth(1)).toBeChecked();
    }
  });
});
