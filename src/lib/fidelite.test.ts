import { describe, expect, it } from "vitest";
import { ajouterMois, datesPause, economieAnnuelle, enPause, lireRaison, pausePossible, pausePrevue, repriseStripe, texteMoisOfferts } from "./fidelite";

const base = { abonnement_formule: "mensuel", abonnement_fin_periode: "2031-01-20", abonnement_resilie: false, abonnement_statut: "active" };

describe("ajouterMois", () => {
  it("garde le jour, ou prend le dernier jour du mois", () => {
    expect(ajouterMois("2031-01-20", 1)).toBe("2031-02-20");
    expect(ajouterMois("2031-01-31", 1)).toBe("2031-02-28");
    expect(ajouterMois("2031-12-15", 1)).toBe("2032-01-15");
  });
});

describe("pause", () => {
  it("commence à la fin de la période payée, pour un mois", () => {
    expect(datesPause("2031-01-20")).toEqual({ des: "2031-01-20", jusquAu: "2031-02-20" });
    expect(pausePossible(base, "2031-01-05")).toEqual({ ok: true, des: "2031-01-20", jusquAu: "2031-02-20" });
  });
  it("refusée pour l'abonnement à l'année, un abonnement arrêté ou un paiement en retard", () => {
    expect(pausePossible({ ...base, abonnement_formule: "annuel" }, "2031-01-05").ok).toBe(false);
    expect(pausePossible({ ...base, abonnement_resilie: true }, "2031-01-05").ok).toBe(false);
    expect(pausePossible({ ...base, abonnement_statut: "past_due" }, "2031-01-05").ok).toBe(false);
  });
  it("une seule pause par an", () => {
    const r = pausePossible({ ...base, derniere_pause_le: "2030-06-01" }, "2031-01-05");
    expect(r.ok).toBe(false);
    expect(!r.ok && r.raison).toContain("2031-06-01");
    expect(pausePossible({ ...base, derniere_pause_le: "2030-01-01" }, "2031-01-05").ok).toBe(true);
    expect(pausePossible({ ...base, abonnement_pause_des: "2031-01-20", abonnement_pause_jusqu_au: "2031-02-20" }, "2031-01-05").ok).toBe(false);
  });
  it("prévue, puis en cours, puis finie", () => {
    const p = { abonnement_pause_des: "2031-01-20", abonnement_pause_jusqu_au: "2031-02-20" };
    expect([pausePrevue(p, "2031-01-19"), enPause(p, "2031-01-19")]).toEqual([true, false]);
    expect([pausePrevue(p, "2031-01-20"), enPause(p, "2031-01-20")]).toEqual([false, true]);
    expect(enPause(p, "2031-02-20")).toBe(false);
    expect(enPause({ abonnement_pause_des: null, abonnement_pause_jusqu_au: null }, "2031-01-20")).toBe(false);
  });
  it("Stripe reprend la veille de la fin de pause, vers midi à Paris", () => {
    expect(new Date(repriseStripe("2031-02-20") * 1000).toISOString()).toBe("2031-02-19T11:00:00.000Z");
  });
});

describe("arrêt", () => {
  it("raison et commentaire facultatifs", () => {
    expect(lireRaison({ raison: "temps", commentaire: "  Trop   de travail " })).toEqual({ raison: "temps", commentaire: "Trop de travail" });
    expect(lireRaison({ raison: "inventee", commentaire: "" })).toEqual({ raison: null, commentaire: null });
  });
  it("économie du passage à l'année", () => {
    expect(economieAnnuelle(990, 9900)).toEqual({ centimes: 1980, mois: 2 });
    expect(economieAnnuelle(1500, 15000)).toEqual({ centimes: 3000, mois: 2 });
    expect(economieAnnuelle(990, 11880)).toBeNull();
    expect(texteMoisOfferts(2)).toBe("2 mois offerts");
    expect(texteMoisOfferts(1.5)).toBe("1,5 mois offert");
  });
});
