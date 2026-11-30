import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { OUTILS, empreinte, genererSecret, ilYa, metadonneesServeur, pkceValide, pseudonymiser, redirectionAutorisee, trancheAge } from "./connecteur-claude";

describe("connexion OAuth", () => {
  it("PKCE S256 : seul le bon « verifier » passe", () => {
    const verifier = "a".repeat(20) + "-._~" + "B".repeat(30);
    const challenge = createHash("sha256").update(verifier).digest("base64url");
    expect(pkceValide(verifier, challenge)).toBe(true);
    expect(pkceValide(verifier + "x", challenge)).toBe(false);
    expect(pkceValide("court", challenge)).toBe(false);
    expect(pkceValide(null, challenge)).toBe(false);
  });

  it("seules les adresses de retour de Claude sont acceptées", () => {
    expect(redirectionAutorisee("https://claude.ai/api/mcp/auth_callback")).toBe(true);
    expect(redirectionAutorisee("https://claude.com/api/mcp/auth_callback")).toBe(true);
    expect(redirectionAutorisee("https://pirate.example/callback")).toBe(false);
    expect(redirectionAutorisee("https://claude.ai.pirate.example/api/mcp/auth_callback")).toBe(false);
    expect(redirectionAutorisee("http://localhost:4000/cb", ["http://localhost:4000/cb"])).toBe(true);
  });

  it("secrets aléatoires, et seule leur empreinte est gardée", () => {
    const a = genererSecret();
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(genererSecret()).not.toBe(a);
    expect(empreinte(a)).toBe(empreinte(a));
    expect(empreinte(a)).not.toContain(a);
  });

  it("métadonnées : PKCE S256 obligatoire, clients publics", () => {
    const m = metadonneesServeur("https://app.exemple.fr");
    expect(m.code_challenge_methods_supported).toEqual(["S256"]);
    expect(m.token_endpoint).toBe("https://app.exemple.fr/api/oauth/jeton");
  });

  it("outils : lecture seule (aucun ne modifie)", () => {
    expect(OUTILS.map((o) => o.name)).toEqual(["vue_ensemble", "suivi_cliente", "bilan_detaille", "programme_sportif", "plan_alimentaire"]);
  });
});

describe("pseudonymisation", () => {
  it("retire prénom, nom, emails, téléphones et liens des textes libres", () => {
    const t = pseudonymiser("Moi c'est Sophie MARTIN, écris-moi à sophie@exemple.fr ou au 06 12 34 56 78, voir https://insta.com/sophie", ["Sophie", "Martin"]);
    expect(t).not.toMatch(/sophie|martin|06 12|insta/i);
    expect(t).toContain("[prénom]");
    expect(t).toContain("[email]");
    expect(t).toContain("[téléphone]");
    expect(t).toContain("[lien]");
  });

  it("jamais de date précise, ni d'âge exact", () => {
    expect(ilYa("2030-01-10", "2030-01-10")).toBe("aujourd’hui");
    expect(ilYa("2030-01-09", "2030-01-10")).toBe("hier");
    expect(ilYa("2029-12-29T08:00:00Z", "2030-01-10")).toBe("il y a 12 j");
    expect(trancheAge(42)).toBe("40-44 ans");
    expect(trancheAge(null)).toBeNull();
  });
});
