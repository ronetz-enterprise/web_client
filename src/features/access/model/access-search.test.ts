import { describe, expect, it } from "vitest";
import { matchesSearch, type AccessGrant } from "./access-grant";

const grant = (patch: Partial<AccessGrant>) =>
  ({
    username: "rz_abc123",
    sourceId: "a1b2c3d4-5678-4abc-9def-0123456789ab",
    ...patch,
  }) as AccessGrant;

describe("matchesSearch", () => {
  it("accepte tout sans recherche", () => {
    expect(matchesSearch(grant({}), "", "Site A")).toBe(true);
  });

  it("trouve par identifiant", () => {
    expect(matchesSearch(grant({}), "abc123", "Site A")).toBe(true);
  });

  it("trouve par nom de site", () => {
    expect(matchesSearch(grant({}), "site a", "Site A")).toBe(true);
  });

  it("trouve par la référence montrée au client (8 premiers caractères, en majuscules)", () => {
    expect(matchesSearch(grant({}), "A1B2C3D4", "Site A")).toBe(true);
  });

  it("ne trouve rien pour une référence qui ne correspond pas", () => {
    expect(matchesSearch(grant({}), "FFFFFFFF", "Site A")).toBe(false);
  });

  it("ignore les accents et la casse", () => {
    expect(matchesSearch(grant({}), "SITE À", "Site à")).toBe(true);
  });

  it("ne plante pas sans identifiant ni source", () => {
    expect(
      matchesSearch(grant({ username: null, sourceId: null }), "abc", "Site A"),
    ).toBe(false);
  });
});
