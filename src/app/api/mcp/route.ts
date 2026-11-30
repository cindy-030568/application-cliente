import { CONSIGNES_SERVEUR, OUTILS, VERSIONS_MCP, erreurRpc, estOutil, reponseRpc, type RequeteRpc } from "@/lib/connecteur-claude";
import { executerOutil } from "@/lib/connecteur-claude-donnees";
import { verifierJeton } from "@/lib/connecteur-claude-serveur";
import { aujourdhuiParis } from "@/lib/bilan";
import { SITE_URL } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 60;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, authorization, mcp-protocol-version, mcp-session-id",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Expose-Headers": "WWW-Authenticate",
};

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

/** Pas de flux d'événements : tout passe par POST (MCP « Streamable HTTP », réponses JSON). */
export function GET() {
  return new Response(null, { status: 405, headers: { ...CORS, Allow: "POST" } });
}

async function traiter(admin: ReturnType<typeof createAdminClient>, r: RequeteRpc) {
  const auj = aujourdhuiParis();
  if (r.method === "initialize") {
    const demandee = String(r.params?.protocolVersion ?? "");
    return reponseRpc(r.id, {
      protocolVersion: VERSIONS_MCP.includes(demandee) ? demandee : VERSIONS_MCP[0],
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: "fitw_cindy", title: "Suivi des clientes fitw_cindy (lecture seule)", version: "1.0.0" },
      instructions: CONSIGNES_SERVEUR,
    });
  }
  if (r.method === "ping") return reponseRpc(r.id, {});
  if (r.method === "tools/list") return reponseRpc(r.id, { tools: OUTILS });
  if (r.method === "tools/call") {
    const nom = r.params?.name;
    if (!estOutil(nom)) return erreurRpc(r.id, -32602, `Outil inconnu : ${String(nom)}`);
    const args = (r.params?.arguments ?? {}) as Record<string, unknown>;
    try {
      const { texte, erreur } = await executerOutil(admin, nom, args, auj);
      return reponseRpc(r.id, { content: [{ type: "text", text: texte }], isError: Boolean(erreur) });
    } catch {
      return reponseRpc(r.id, { content: [{ type: "text", text: "Lecture impossible pour le moment. Réessaie dans un instant." }], isError: true });
    }
  }
  if (r.method === "resources/list") return reponseRpc(r.id, { resources: [] });
  if (r.method === "prompts/list") return reponseRpc(r.id, { prompts: [] });
  return erreurRpc(r.id, -32601, `Méthode non prise en charge : ${r.method}`);
}

/** Le connecteur Claude : vérifie le jeton de la coach, puis répond aux appels des outils (lecture seule). */
export async function POST(request: Request) {
  if (!process.env.SUPABASE_SECRET_KEY) return Response.json(erreurRpc(null, -32603, "Serveur non configuré."), { status: 503, headers: CORS });
  const admin = createAdminClient();
  const jeton = await verifierJeton(admin, request.headers.get("authorization"));
  if (!jeton) {
    return new Response(JSON.stringify({ error: "invalid_token" }), {
      status: 401,
      headers: { ...CORS, "content-type": "application/json", "WWW-Authenticate": `Bearer resource_metadata="${SITE_URL()}/.well-known/oauth-protected-resource"` },
    });
  }
  const corps = (await request.json().catch(() => null)) as RequeteRpc | RequeteRpc[] | null;
  if (!corps) return Response.json(erreurRpc(null, -32700, "JSON invalide."), { status: 400, headers: CORS });
  const liste = Array.isArray(corps) ? corps : [corps];
  // Les notifications (sans id) n'attendent pas de réponse.
  const reponses = await Promise.all(liste.filter((r) => r && r.id !== undefined && r.id !== null).map((r) => traiter(admin, r)));
  if (!reponses.length) return new Response(null, { status: 202, headers: CORS });
  return Response.json(Array.isArray(corps) ? reponses : reponses[0], { headers: CORS });
}
