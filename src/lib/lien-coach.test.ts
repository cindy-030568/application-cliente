import { describe, expect, it } from "vitest";
import { actionDeLaSemaine, dateVisio, etatVisio, isoVersParis, libelleMois, lireFormulaireTheme, lireFormulaireVisio, lireQuestion, moisDe, parisVersIso, rappelVisioDu } from "./lien-coach";

describe("thème du mois", () => {
  it("mois et action de la semaine", () => {
    expect(moisDe("2031-01-17")).toBe("2031-01-01");
    expect(libelleMois("2031-01-01")).toBe("janvier 2031");
    expect(actionDeLaSemaine("2031-01-03", 4)).toBe(0);
    expect(actionDeLaSemaine("2031-01-08", 4)).toBe(1);
    expect(actionDeLaSemaine("2031-01-30", 4)).toBe(3);
    expect(actionDeLaSemaine("2031-01-30", 2)).toBe(1);
    expect(actionDeLaSemaine("2031-01-30", 0)).toBeNull();
  });

  it("formulaire : actions une par ligne (puces retirées), 5 au plus", () => {
    const r = lireFormulaireTheme({ mois: "2031-01", titre: " Mieux dormir ", actions: "- Coucher à 22h30\n\n2) Pas d’écran au lit\n• Une tisane", ressource_ids: ["pas-un-id"] });
    expect(r.valeurs).toMatchObject({ mois: "2031-01-01", titre: "Mieux dormir", actions: ["Coucher à 22h30", "Pas d’écran au lit", "Une tisane"], ressource_ids: [] });
    expect(lireFormulaireTheme({ mois: "2031-01", titre: "x", actions: "a\nb\nc\nd\ne\nf" }).erreur).toMatch(/5 actions/);
    expect(lireFormulaireTheme({ mois: "", titre: "x" }).erreur).toMatch(/mois/);
  });
});

describe("visios", () => {
  it("heure de Paris ↔ UTC, été comme hiver", () => {
    expect(parisVersIso("2031-01-08", "19:30")).toBe("2031-01-08T18:30:00.000Z");
    expect(parisVersIso("2031-07-08", "19:30")).toBe("2031-07-08T17:30:00.000Z");
    expect(isoVersParis("2031-07-08T17:30:00.000Z")).toEqual({ jour: "2031-07-08", heure: "19:30" });
    expect(parisVersIso("2031-01-08", "25:00")).toBeNull();
    expect(dateVisio("2031-01-08T18:30:00.000Z")).toBe("mercredi 8 janvier à 19:30");
  });

  it("formulaire : lien https, replay YouTube", () => {
    const r = lireFormulaireVisio({ jour: "2031-01-08", heure: "19:30", titre: "Visio de janvier", lien: "https://meet.google.com/abc-defg-hij", replay: "https://youtu.be/dQw4w9WgXcQ" });
    expect(r.valeurs).toMatchObject({ debut: "2031-01-08T18:30:00.000Z", duree_minutes: 60, replay_youtube: "dQw4w9WgXcQ" });
    expect(lireFormulaireVisio({ jour: "2031-01-08", heure: "19:30", titre: "x", lien: "http://zoom.us/j/1" }).erreur).toMatch(/https/);
    expect(lireFormulaireVisio({ jour: "2031-01-08", heure: "19:30", titre: "x", replay: "https://vimeo.com/1" }).erreur).toMatch(/YouTube/);
  });

  it("état et rappels (la veille, puis 1 h avant, une seule fois chacun)", () => {
    const v = { debut: "2031-01-08T18:30:00.000Z", duree_minutes: 60, rappel_veille_le: null, rappel_heure_le: null };
    const t = (iso: string) => new Date(iso).getTime();
    expect(etatVisio(v, t("2031-01-08T18:00:00Z"))).toBe("a_venir");
    expect(etatVisio(v, t("2031-01-08T18:20:00Z"))).toBe("en_cours");
    expect(etatVisio(v, t("2031-01-08T19:40:00Z"))).toBe("passee");
    expect(rappelVisioDu(v, t("2031-01-07T12:00:00Z"))).toBeNull();
    expect(rappelVisioDu(v, t("2031-01-07T20:00:00Z"))).toBe("veille");
    expect(rappelVisioDu({ ...v, rappel_veille_le: "x" }, t("2031-01-07T20:00:00Z"))).toBeNull();
    expect(rappelVisioDu({ ...v, rappel_veille_le: "x" }, t("2031-01-08T17:45:00Z"))).toBe("heure");
    expect(rappelVisioDu({ ...v, rappel_heure_le: "x" }, t("2031-01-08T17:45:00Z"))).toBeNull();
    expect(rappelVisioDu(v, t("2031-01-08T19:00:00Z"))).toBeNull();
  });
});

describe("Ma question à Cindy", () => {
  it("une vraie question", () => {
    expect(lireQuestion("  Comment gérer les fringales ?  ").question).toBe("Comment gérer les fringales ?");
    expect(lireQuestion("ok").erreur).toBeTruthy();
  });
});
