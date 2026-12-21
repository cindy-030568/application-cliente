import { describe, expect, it } from "vitest";
import { MESSAGE_EXPRESS_SANS_SPORT, appareilsAnnonce } from "./annonces";

const app = (cliente_id: string, suivi_sport: boolean | null | undefined) => ({ cliente_id, clientes: { suivi_sport } });

describe("appareilsAnnonce", () => {
  const appareils = [app("a", true), app("b", false), app("c", null), app("d", false)];
  it("annonce pour toutes : toutes les coachées, jamais les abonnées", () => {
    expect(appareilsAnnonce(appareils, new Set(["d"])).map((x) => x.cliente_id)).toEqual(["a", "b", "c"]);
  });
  it("seulement les clientes sans suivi sport (sport non renseigné = avec sport)", () => {
    expect(appareilsAnnonce(appareils, new Set(["d"]), true).map((x) => x.cliente_id)).toEqual(["b"]);
  });
  it("le message proposé tient dans une notification", () => {
    expect(MESSAGE_EXPRESS_SANS_SPORT.length).toBeLessThanOrEqual(300);
  });
});
