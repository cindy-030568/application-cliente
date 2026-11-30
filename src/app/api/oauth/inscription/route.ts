import { randomBytes } from "node:crypto";
import { redirectionAutorisee } from "@/lib/connecteur-claude";
import { redirectionsSupplementaires } from "@/lib/connecteur-claude-serveur";
import { createAdminClient } from "@/lib/supabase/admin";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const erreur = (description: string, status = 400) => Response.json({ error: "invalid_client_metadata", error_description: description }, { status, headers: CORS });

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

/** Inscription dynamique (RFC 7591) : seulement Claude, avec ses adresses de retour officielles. */
export async function POST(request: Request) {
  if (!process.env.SUPABASE_SECRET_KEY) return erreur("Serveur non configuré.", 503);
  const corps = (await request.json().catch(() => null)) as { redirect_uris?: unknown; client_name?: unknown } | null;
  const uris = Array.isArray(corps?.redirect_uris) ? corps.redirect_uris.map(String) : [];
  if (!uris.length || uris.length > 5) return erreur("redirect_uris manquantes.");
  if (!uris.every((u) => redirectionAutorisee(u, redirectionsSupplementaires()))) return erreur("Seul Claude (claude.ai) peut se connecter.");
  const id = `claude-${randomBytes(12).toString("base64url")}`;
  const nom = String(corps?.client_name ?? "Claude").slice(0, 100) || "Claude";
  const admin = createAdminClient();
  const { error } = await admin.from("oauth_clients").insert({ id, nom, redirect_uris: uris });
  if (error) return erreur("Inscription impossible pour le moment.", 500);
  // Garde-fou : on ne garde que les 50 inscriptions les plus récentes.
  const { data: tous } = await admin.from("oauth_clients").select("id").order("cree_le", { ascending: false }).limit(250);
  const anciens = (tous ?? []).slice(50).map((a) => a.id as string);
  if (anciens.length) await admin.from("oauth_clients").delete().in("id", anciens);
  return Response.json(
    {
      client_id: id,
      client_name: nom,
      redirect_uris: uris,
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
      client_id_issued_at: Math.floor(Date.now() / 1000),
    },
    { status: 201, headers: CORS },
  );
}
