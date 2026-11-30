import { empreinte, pkceValide } from "@/lib/connecteur-claude";
import { emettreJetons } from "@/lib/connecteur-claude-serveur";
import { createAdminClient } from "@/lib/supabase/admin";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, authorization", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const NON_CACHE = { ...CORS, "Cache-Control": "no-store", Pragma: "no-cache" };
const refus = (error: string, description: string, status = 400) => Response.json({ error, error_description: description }, { status, headers: NON_CACHE });

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

/** Échange du code contre un jeton (PKCE), ou renouvellement du jeton (avec rotation). */
export async function POST(request: Request) {
  if (!process.env.SUPABASE_SECRET_KEY) return refus("server_error", "Serveur non configuré.", 503);
  const type = request.headers.get("content-type") ?? "";
  const p: Record<string, string> = type.includes("application/json")
    ? Object.fromEntries(Object.entries(((await request.json().catch(() => ({}))) as Record<string, unknown>) ?? {}).map(([k, v]) => [k, String(v)]))
    : Object.fromEntries(new URLSearchParams(await request.text()));
  const admin = createAdminClient();

  if (p.grant_type === "authorization_code") {
    if (!p.code || !p.client_id || !p.redirect_uri) return refus("invalid_request", "Paramètres manquants.");
    // Le code ne sert qu'une fois : on le « consomme » d'abord.
    const { data: code } = await admin
      .from("oauth_codes")
      .update({ utilise_le: new Date().toISOString() })
      .eq("code_hash", empreinte(p.code))
      .is("utilise_le", null)
      .select("client_id, coach_id, redirect_uri, code_challenge, expire_le")
      .maybeSingle<{ client_id: string; coach_id: string; redirect_uri: string; code_challenge: string; expire_le: string }>();
    if (!code || code.expire_le < new Date().toISOString()) return refus("invalid_grant", "Code invalide ou expiré.");
    if (code.client_id !== p.client_id || code.redirect_uri !== p.redirect_uri) return refus("invalid_grant", "Le code ne correspond pas.");
    if (!pkceValide(p.code_verifier, code.code_challenge)) return refus("invalid_grant", "Vérification PKCE échouée.");
    const jetons = await emettreJetons(admin, code.client_id, code.coach_id);
    return jetons ? Response.json(jetons, { headers: NON_CACHE }) : refus("server_error", "Jeton impossible à créer.", 500);
  }

  if (p.grant_type === "refresh_token") {
    if (!p.refresh_token) return refus("invalid_request", "Paramètres manquants.");
    const { data: ligne } = await admin
      .from("oauth_jetons")
      .select("id, client_id, coach_id, rafraichir_expire_le, revoque_le")
      .eq("rafraichir_hash", empreinte(p.refresh_token))
      .maybeSingle<{ id: string; client_id: string; coach_id: string; rafraichir_expire_le: string | null; revoque_le: string | null }>();
    if (!ligne || ligne.revoque_le || !ligne.rafraichir_expire_le || ligne.rafraichir_expire_le < new Date().toISOString()) return refus("invalid_grant", "Connexion expirée ou coupée : reconnecte Claude.");
    if (p.client_id && p.client_id !== ligne.client_id) return refus("invalid_grant", "Le jeton ne correspond pas.");
    const jetons = await emettreJetons(admin, ligne.client_id, ligne.coach_id, ligne.id);
    return jetons ? Response.json(jetons, { headers: NON_CACHE }) : refus("server_error", "Jeton impossible à créer.", 500);
  }

  return refus("unsupported_grant_type", "Type de demande non pris en charge.");
}
