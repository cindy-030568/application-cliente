/**
 * Navigateur trop ancien pour l'appli ? (Next.js demande Chrome/Edge 111+, Firefox 111+, Safari 16.4+.)
 * Sur un navigateur trop ancien, la page s'affiche mais les boutons ne réagissent pas :
 * on prévient la cliente, avec le nom de son navigateur (pour qu'elle puisse le dire à la coach).
 * Logique pure, testée.
 */

export type Navigateur = { nom: string; version: number; systeme: string | null; ancien: boolean };

const MINIMUM: Record<string, number> = { Chrome: 111, Edge: 111, Firefox: 111, Safari: 16.4, Opera: 97, "Samsung Internet": 23 };

function systeme(ua: string): string | null {
  const w = /Windows NT (\d+\.\d+)/.exec(ua);
  if (w) return ({ "10.0": "Windows 10 ou 11", "6.3": "Windows 8.1", "6.2": "Windows 8", "6.1": "Windows 7" } as Record<string, string>)[w[1]] ?? "Windows";
  if (/iPhone|iPad/.test(ua)) return "iPhone / iPad";
  if (/Android/.test(ua)) return "Android";
  const m = /Mac OS X (\d+)[._](\d+)/.exec(ua);
  if (m) return `Mac (macOS ${m[1]}.${m[2]})`;
  if (/CrOS/.test(ua)) return "Chromebook";
  if (/Linux/.test(ua)) return "Linux";
  return null;
}

export function analyserNavigateur(ua: string | null | undefined): Navigateur | null {
  if (!ua) return null;
  const sys = systeme(ua);
  const trouve = (nom: string, re: RegExp): Navigateur | null => {
    const m = re.exec(ua);
    if (!m) return null;
    const version = Number(m[2] ? `${m[1]}.${m[2]}` : m[1]);
    return { nom, version, systeme: sys, ancien: Number.isFinite(version) && version < MINIMUM[nom] };
  };
  // L'ordre compte : Edge, Opera et Samsung contiennent aussi « Chrome » ; Chrome contient « Safari ».
  return (
    trouve("Edge", /Edg(?:e|A|iOS)?\/(\d+)/) ??
    trouve("Opera", /OPR\/(\d+)/) ??
    trouve("Samsung Internet", /SamsungBrowser\/(\d+)/) ??
    trouve("Firefox", /(?:Firefox|FxiOS)\/(\d+)/) ??
    trouve("Chrome", /(?:Chrome|CriOS)\/(\d+)/) ??
    (/Safari\//.test(ua) ? trouve("Safari", /Version\/(\d+)(?:\.(\d+))?/) : null)
  );
}

/** « Chrome 109 sur Windows 7 » */
export const libelleNavigateur = (n: Navigateur) => `${n.nom} ${n.version}${n.systeme ? ` sur ${n.systeme}` : ""}`;
