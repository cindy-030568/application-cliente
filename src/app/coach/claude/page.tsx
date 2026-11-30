import type { Metadata } from "next";
import { Carte, Message, Surtitre } from "@/components/ui";
import { exigerCoach } from "@/lib/auth";
import { SITE_URL } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { Connexions, type Connexion } from "./connexions";

export const metadata: Metadata = { title: "Claude" };

type Ligne = { code_anonyme: string | null; statut: string; profils: { prenom: string; nom: string } };

/** Connecteur Claude : comment le connecter, les connexions actives, la correspondance code ↔ cliente. */
export default async function PageClaude({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { supabase, profil } = await exigerCoach();
  const { erreur } = await searchParams;
  const configure = Boolean(process.env.SUPABASE_SECRET_KEY);
  const [{ data: clientes, error: sansCodes }, connexions] = await Promise.all([
    supabase.from("clientes").select("code_anonyme, statut, profils!inner(prenom, nom)").neq("statut", "fermee").returns<Ligne[]>(),
    configure
      ? createAdminClient()
          .from("oauth_jetons")
          .select("id, cree_le, dernier_usage, rafraichir_expire_le, oauth_clients(nom)")
          .eq("coach_id", profil.id)
          .is("revoque_le", null)
          .gt("rafraichir_expire_le", new Date().toISOString())
          .order("cree_le", { ascending: false })
          .then(({ data }) =>
            (data ?? []).map<Connexion>((c) => {
              const client = (Array.isArray(c.oauth_clients) ? c.oauth_clients[0] : c.oauth_clients) as { nom: string } | null;
              return { id: c.id as string, nom: client?.nom ?? "Claude", cree_le: c.cree_le as string, dernier_usage: (c.dernier_usage as string | null) ?? null };
            }),
          )
      : Promise.resolve(null),
  ]);
  const liste = (clientes ?? []).filter((c) => c.code_anonyme).sort((a, b) => `${a.profils.prenom} ${a.profils.nom}`.localeCompare(`${b.profils.prenom} ${b.profils.nom}`, "fr"));
  const adresse = `${SITE_URL()}/api/mcp`;

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div>
        <Surtitre>Connecteur</Surtitre>
        <h1 className="font-titre text-[34px] font-bold leading-tight">Claude</h1>
        <p className="mt-1 text-[15px] text-texte-2">
          Connecte Claude à ton appli : tu peux lui demander comment évolue une cliente, qui décroche, ou l’aider à préparer un retour de bilan,
          un programme ou un plan. Claude <strong>lit seulement</strong>, et ne voit tes clientes que sous un <strong>code</strong> (jamais leur nom,
          email, téléphone ni photos).
        </p>
      </div>
      {erreur && <Message ton="erreur">{erreur}</Message>}
      {(!configure || sansCodes) && (
        <Message ton="info">Fais d’abord la mise à jour de la base : fichier 0049_connecteur_claude.sql (voir le guide).</Message>
      )}

      <Carte className="flex flex-col gap-3">
        <h2 className="font-titre text-xl font-bold">Le connecter (une seule fois)</h2>
        <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-[15px]">
          <li>
            Sur <strong>claude.ai</strong> (ordinateur) : ton profil → <strong>Paramètres</strong> → <strong>Connecteurs</strong> → <strong>Ajouter un connecteur personnalisé</strong>.
          </li>
          <li>
            Nom : <strong>fitw_cindy</strong> · Adresse : <code className="rounded bg-sable px-1.5 py-0.5 text-[13.5px]">{adresse}</code>
          </li>
          <li>
            Touche <strong>Se connecter</strong> : l’appli s’ouvre, connecte-toi avec ton compte coach, puis <strong>Autoriser Claude</strong>.
          </li>
          <li>Dans une conversation, active le connecteur (bouton outils) et demande par exemple : « Fais-moi une vue d’ensemble de mes clientes ».</li>
        </ol>
      </Carte>

      <Carte className="flex flex-col gap-3">
        <h2 className="font-titre text-xl font-bold">Connexions actives</h2>
        {connexions ? <Connexions connexions={connexions} /> : <p className="text-[14.5px] text-texte-2">Disponible après la configuration du serveur.</p>}
      </Carte>

      <Carte className="flex flex-col gap-3">
        <h2 className="font-titre text-xl font-bold">Qui est qui ?</h2>
        <p className="text-[14px] text-texte-2">
          La correspondance entre les codes et tes clientes. Elle n’est visible qu’ici, par toi : Claude ne la connaît pas. Quand Claude te parle de « C7F3A2 »,
          retrouve-la dans cette liste.
        </p>
        {liste.length === 0 ? (
          <p className="text-[14.5px] text-texte-2">Aucune cliente pour le moment.</p>
        ) : (
          <table className="w-full text-[14.5px]">
            <tbody className="divide-y divide-ligne">
              {liste.map((c) => (
                <tr key={c.code_anonyme}>
                  <td className="py-2 font-mono text-[14px] font-semibold">{c.code_anonyme}</td>
                  <td className="py-2">
                    {c.profils.prenom} {c.profils.nom}
                    {c.statut === "terminee" && <span className="text-texte-2"> · suivi terminé</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Carte>
    </div>
  );
}
