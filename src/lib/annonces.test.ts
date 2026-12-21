import { describe, expect, it } from "vitest";
import { MESSAGE_EXPRESS_SANS_SPORT, appareilsAnnonce, audienceDe, confirmationAnnonce, destinatairesAnnonce, lienAbonnee, lireAudience } from "./annonces";

const app = (cliente_id: string, suivi_sport: boolean | null | undefined) => ({ cliente_id, clientes: { suivi_sport } });

describe("appareilsAnnonce", () => {
  const appareils = [app("a", true), app("b", false), app("c", null), app("d", false)];
  it("annonce pour toutes : toutes les coachées, jamais les abonnées", () => {
    expect(appareilsAnnonce(appareils, new Set(["d"])).map((x) => x.cliente_id)).toEqual(["a", "b", "c"]);
  });
  it("seulement les clientes sans suivi sport (sport non renseigné = avec sport)", () => {
    expect(appareilsAnnonce(appareils, new Set(["d"]), true).map((x) => x.cliente_id)).toEqual(["b"]);
  });
  it("audience « toutes » : coachées et abonnées joignables", () => {
    expect(appareilsAnnonce([...appareils, app("e", null)], new Set(["d", "e"]), false, "toutes", new Set(["d"])).map((x) => x.cliente_id)).toEqual(["a", "b", "c", "d"]);
  });
  it("audience « abonnées » : seulement les abonnées joignables", () => {
    expect(appareilsAnnonce(appareils, new Set(["d"]), false, "abonnees", new Set(["d"])).map((x) => x.cliente_id)).toEqual(["d"]);
  });
  it("message « sans suivi sport » : jamais les abonnées", () => {
    expect(appareilsAnnonce(appareils, new Set(["d"]), true, "toutes", new Set(["d"])).map((x) => x.cliente_id)).toEqual(["b"]);
  });
  it("le message proposé tient dans une notification", () => {
    expect(MESSAGE_EXPRESS_SANS_SPORT.length).toBeLessThanOrEqual(300);
  });
});

describe("audience des annonces", () => {
  it("le formulaire : « toutes » par défaut", () => {
    expect(lireAudience(null)).toBe("toutes");
    expect(lireAudience("pirate")).toBe("toutes");
    expect(lireAudience("coachees")).toBe("coachees");
    expect(lireAudience("abonnees")).toBe("abonnees");
  });
  it("une annonce sans audience (avant 0055) reste pour les clientes en suivi", () => {
    expect(audienceDe({})).toBe("coachees");
    expect(audienceDe({ audience: null })).toBe("coachees");
    expect(audienceDe({ audience: "toutes" })).toBe("toutes");
  });
  it("nomme les destinataires", () => {
    expect(destinatairesAnnonce("toutes")).toBe("toutes tes clientes (suivi + abonnées)");
    expect(destinatairesAnnonce("abonnees")).toBe("tes abonnées");
    expect(destinatairesAnnonce("coachees")).toBe("tes clientes en suivi");
  });
  it("confirme l'envoi selon les destinataires", () => {
    expect(confirmationAnnonce("coachees", true, 3)).toBe("Publié ✓ Le message reste 24 h sur l’accueil de tes clientes en suivi. Notification reçue par 3 clientes en suivi (celles qui les ont activées).");
    expect(confirmationAnnonce("abonnees", true, 0)).toBe("Publié ✓ Le message reste 24 h sur l’accueil de tes abonnées. Tes abonnées le verront en ouvrant leur appli.");
    expect(confirmationAnnonce("toutes", true, 1)).toBe(
      "Publié ✓ Le message reste 24 h sur l’accueil de toutes tes clientes (suivi + abonnées). Notification reçue par 1 cliente en suivi (celles qui les ont activées). Tes abonnées le verront en ouvrant leur appli.",
    );
    expect(confirmationAnnonce("coachees", false, 0)).toBe("Publié ✓ Le message reste 24 h sur l’accueil de tes clientes en suivi.");
  });
  it("traduit les liens pour l'espace abonnées", () => {
    expect(lienAbonnee("/recettes")).toBe("/espace/recettes");
    expect(lienAbonnee("/suivi/journal")).toBe("/espace/journal");
    expect(lienAbonnee("/communaute")).toBe("/espace/communaute");
    expect(lienAbonnee(null)).toBeNull();
    expect(lienAbonnee("/autre")).toBeNull();
  });
});
