import { describe, expect, it } from "vitest";
import { analyserNavigateur, libelleNavigateur } from "./navigateur";

const UA = {
  chrome109Win7: "Mozilla/5.0 (Windows NT 6.1; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/109.0.0.0 Safari/537.36",
  chrome131Win: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  edge131: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.2903.70",
  safari15Mac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6.1 Safari/605.1.15",
  safari164Mac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.4 Safari/605.1.15",
  firefox102: "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:102.0) Gecko/20100101 Firefox/102.0",
  iphone17: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
};

describe("analyserNavigateur", () => {
  it("repère les navigateurs trop anciens", () => {
    expect(analyserNavigateur(UA.chrome109Win7)).toMatchObject({ nom: "Chrome", version: 109, ancien: true, systeme: "Windows 7" });
    expect(analyserNavigateur(UA.safari15Mac)).toMatchObject({ nom: "Safari", version: 15.6, ancien: true });
    expect(analyserNavigateur(UA.firefox102)).toMatchObject({ nom: "Firefox", ancien: true });
  });
  it("laisse tranquilles les navigateurs récents", () => {
    expect(analyserNavigateur(UA.chrome131Win)).toMatchObject({ nom: "Chrome", ancien: false });
    expect(analyserNavigateur(UA.edge131)).toMatchObject({ nom: "Edge", version: 131, ancien: false });
    expect(analyserNavigateur(UA.safari164Mac)).toMatchObject({ nom: "Safari", version: 16.4, ancien: false });
    expect(analyserNavigateur(UA.iphone17)).toMatchObject({ nom: "Safari", ancien: false, systeme: "iPhone / iPad" });
  });
  it("inconnu : rien", () => {
    expect(analyserNavigateur(null)).toBeNull();
    expect(analyserNavigateur("curl/8.0")).toBeNull();
  });
  it("libellé lisible", () => {
    expect(libelleNavigateur(analyserNavigateur(UA.chrome109Win7)!)).toBe("Chrome 109 sur Windows 7");
  });
});
