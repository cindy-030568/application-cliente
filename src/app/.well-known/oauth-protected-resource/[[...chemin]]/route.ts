import { metadonneesRessource } from "@/lib/connecteur-claude";
import { SITE_URL } from "@/lib/env";

/** Connecteur Claude : où se connecter pour lire les données (RFC 9728). */
export function GET() {
  return Response.json(metadonneesRessource(SITE_URL()), { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=3600" } });
}
