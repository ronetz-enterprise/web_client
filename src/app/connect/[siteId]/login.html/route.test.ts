import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const id = "14eb1d1d-9823-42cc-9029-25a7dd5da02f";
const call = (siteId: string) =>
  GET(new Request("https://platform.ronetz.com"), {
    params: Promise.resolve({ siteId }),
  });
const api = (status: number, body: unknown) =>
  vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValue(new Response(JSON.stringify(body), { status }));

afterEach(() => vi.restoreAllMocks());

describe("page de connexion servie au routeur", () => {
  it("rend la page du site, avec son lien d'achat", async () => {
    api(200, { id, name: "Cyber Akwa", city: null });
    const response = await call(id);
    const page = await response.text();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");
    expect(page).toContain("Wi-Fi Cyber Akwa");
    expect(page).toContain(`/connect/${id}"`);
    expect(page).toContain("$(link-login-only)");
  });

  it("ne rend jamais une page 200 en cas de problème", async () => {
    const spy = api(404, {});
    expect((await call(id)).status).toBe(404);
    api(500, {});
    expect((await call(id)).status).toBe(502);
    api(200, { inattendu: true });
    expect((await call(id)).status).toBe(502);
    spy.mockRejectedValue(new Error("réseau"));
    expect((await call(id)).status).toBe(502);
  });

  it("refuse un identifiant de site invalide sans appeler l'API", async () => {
    const spy = api(200, {});
    expect((await call("../../secret")).status).toBe(404);
    expect(spy).not.toHaveBeenCalled();
  });
});
