import { test, expect } from "@playwright/test";
import {
  apiUrl,
  expectJson,
  expectValidationErrors,
  fetchFirstProductId,
} from "./helpers/apiBase";

test.describe("Shipping quote API", () => {
  test("POST empty body returns 422 @api @validation", async ({ request }) => {
    const res = await request.post(apiUrl("/api/shipping/quote"), {
      data: {},
      headers: { "Content-Type": "application/json", Accept: "application/json" },
    });
    await expectValidationErrors(res);
  });

  test("POST without country returns 200 with empty methods @api @shipping", async ({
    request,
  }) => {
    const productId = await fetchFirstProductId(request);
    test.skip(productId == null, "catalog empty — no product id available");

    const res = await request.post(apiUrl("/api/shipping/quote"), {
      data: { lines: [{ product_id: productId, qty: 1 }] },
      headers: { "Content-Type": "application/json", Accept: "application/json" },
    });
    const body = await expectJson(res, 200);
    const data = body.data as { methods?: unknown[]; zone?: string | null } | undefined;
    expect(data).toBeTruthy();
    expect(Array.isArray(data?.methods)).toBe(true);
    expect(data?.methods ?? []).toEqual([]);
  });

  test("POST country=MA returns Morocco local methods only @api @shipping", async ({
    request,
  }) => {
    const productId = await fetchFirstProductId(request);
    test.skip(productId == null, "catalog empty — no product id available");

    const res = await request.post(apiUrl("/api/shipping/quote"), {
      data: { lines: [{ product_id: productId, qty: 1 }], country: "MA" },
      headers: { "Content-Type": "application/json", Accept: "application/json" },
    });
    const body = await expectJson(res, 200);
    const data = body.data as {
      zone?: string;
      methods?: Array<{ slug?: string; name?: string; destination_scope?: string }>;
    };
    expect(data.zone).toBe("morocco");
    expect(Array.isArray(data.methods)).toBe(true);
    expect((data.methods ?? []).length).toBeGreaterThan(0);
    for (const m of data.methods ?? []) {
      expect(String(m.name ?? "").toLowerCase()).not.toMatch(/international/);
      expect(m.destination_scope ?? "countries").toBe("countries");
    }
  });

  test("POST country=FR returns rest-of-world methods @api @shipping", async ({
    request,
  }) => {
    const productId = await fetchFirstProductId(request);
    test.skip(productId == null, "catalog empty — no product id available");

    const res = await request.post(apiUrl("/api/shipping/quote"), {
      data: { lines: [{ product_id: productId, qty: 1 }], country: "FR" },
      headers: { "Content-Type": "application/json", Accept: "application/json" },
    });
    const body = await expectJson(res, 200);
    const data = body.data as {
      zone?: string;
      methods?: Array<{ slug?: string; name?: string; destination_scope?: string }>;
    };
    expect(data.zone).toBe("international");
    expect(Array.isArray(data.methods)).toBe(true);
    expect((data.methods ?? []).length).toBeGreaterThan(0);
    for (const m of data.methods ?? []) {
      expect(m.destination_scope).toBe("rest_of_world");
      expect(String(m.name ?? "").toLowerCase()).not.toMatch(/livraison locale/);
    }
  });
});
