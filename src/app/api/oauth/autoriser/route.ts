import { NextResponse } from "next/server";
import { lireSession } from "@/lib/auth";
import { COOKIE_RETOUR_OAUTH, lireDemande } from "@/lib/connecteur-claude-serveur";
import { createAdminClient } from "@/lib/supabase/admin";

const page = (titre: string, texte: string, status = 400) =>
  new Response(
    `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titre}</title><body style="font-family:system-ui;background:#f5ecdc;color:#3b2314;padding:32px;max-width:520px;margin:auto"><h1>${titre}</h1><p>${texte}</p></body></html>`,
    { status, headers: { "content-type": "text/html; charset=utf-8" } },
  );

/**
 * Claude demande l'accès : on vérifie la demande, puis la coach se connecte (si besoin) et confirme
 * sur une page de son dashboard. Une cliente ne peut jamais autoriser Claude.
 */
export async function GET(request: Request) {
  if (!process.env.SUPABASE_SECRET_KEY) return page("Connecteur indisponible", "Le serveur n’est pas configuré.", 503);
  const url = new URL(request.url);
  const { demande, erreur } = await lireDemande(createAdminClient(), url.searchParams);
  if (!demande) return page("Connexion impossible", erreur ?? "Demande invalide.");
  const session = await lireSession();
  if (!session) {
    // Après la connexion, la coach revient ici.
    const r = NextResponse.redirect(new URL("/connexion", url), 303);
    r.cookies.set(COOKIE_RETOUR_OAUTH, `/coach/claude/autoriser${url.search}`, { httpOnly: true, sameSite: "lax", secure: url.protocol === "https:", maxAge: 600, path: "/" });
    return r;
  }
  if (session.profil.role !== "coach") return page("Accès réservé", "Seule la coach peut connecter Claude à l’application.", 403);
  return Response.redirect(new URL(`/coach/claude/autoriser${url.search}`, url), 303);
}
