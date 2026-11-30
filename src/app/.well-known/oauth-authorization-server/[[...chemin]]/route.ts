import { metadonneesServeur } from "@/lib/connecteur-claude";
import { SITE_URL } from "@/lib/env";

/** Connecteur Claude : comment s'autoriser (RFC 8414). */
export function GET() {
  return Response.json(metadonneesServeur(SITE_URL()), { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=3600" } });
}
