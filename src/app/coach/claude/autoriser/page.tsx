import type { Metadata } from "next";
import { Carte, Message, Surtitre } from "@/components/ui";
import { exigerCoach } from "@/lib/auth";
import { lireDemande } from "@/lib/connecteur-claude-serveur";
import { createAdminClient } from "@/lib/supabase/admin";
import { repondreAClaude } from "../actions";

export const metadata: Metadata = { title: "Autoriser Claude" };

/** La coach confirme qu'elle autorise Claude à lire les données pseudonymisées de ses clientes. */
export default async function AutoriserClaude({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await exigerCoach();
  const params = await searchParams;
  const { demande, erreur } = process.env.SUPABASE_SECRET_KEY ? await lireDemande(createAdminClient(), params) : { erreur: "Le serveur n’est pas configuré." };
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <div>
        <Surtitre>Connecteur Claude</Surtitre>
        <h1 className="font-titre text-[32px] font-bold leading-tight">Autoriser Claude ?</h1>
      </div>
      {!demande ? (
        <Message ton="erreur">{erreur}</Message>
      ) : (
        <Carte className="flex flex-col gap-4">
          <p className="text-[15.5px]">
            <strong>{demande.nom}</strong> demande à lire le suivi de tes clientes, pour t’aider à les analyser et à préparer tes réponses et tes programmes.
          </p>
          <ul className="flex flex-col gap-1.5 text-[14.5px]">
            <li>✓ <strong>Lecture seule</strong> : Claude ne peut rien modifier ni rien envoyer à tes clientes.</li>
            <li>✓ <strong>Pseudonymisé</strong> : chaque cliente apparaît sous un code (ex. C7F3A2), jamais son nom, son email, son téléphone ni ses photos.</li>
            <li>✓ Bilans, journal, séances, programme et plan de tes clientes coachées (jamais les abonnées).</li>
            <li>✓ Tu peux couper l’accès à tout moment : Dashboard → Claude.</li>
          </ul>
          <form action={repondreAClaude} className="flex flex-wrap gap-3">
            {(["response_type", "client_id", "redirect_uri", "code_challenge", "code_challenge_method", "state"] as const).map((c) => (
              <input key={c} type="hidden" name={c} value={params[c] ?? ""} />
            ))}
            <button type="submit" name="decision" value="autoriser" className="min-h-12 rounded-full bg-accent px-6 font-medium text-white">
              Autoriser Claude
            </button>
            <button type="submit" name="decision" value="refuser" className="min-h-12 rounded-full border border-ligne px-6 font-medium">
              Refuser
            </button>
          </form>
        </Carte>
      )}
    </div>
  );
}
