import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { IconeFleche } from "@/components/icones";

/**
 * Invitation au questionnaire de fin de coaching (facultatif) : visible tant qu'il est proposé
 * (10 jours avant la fin, ou suivi terminé) et qu'elle n'y a pas encore répondu. Rien avant la mise à jour 0057.
 */
export async function CarteQuestionnaireFin({ supabase, clienteId }: { supabase: SupabaseClient; clienteId: string }) {
  const [{ data: ouvert, error }, { data: deja }] = await Promise.all([
    supabase.rpc("questionnaire_fin_ouvert"),
    supabase.from("reponses_fin").select("cliente_id").eq("cliente_id", clienteId).maybeSingle(),
  ]);
  if (error || ouvert !== true || deja) return null;
  return (
    <Link href="/fin-de-coaching" className="flex items-center gap-4 rounded-carte bg-accent-pale/70 p-4 apparition">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-blanc-casse text-xl" aria-hidden>
        💬
      </span>
      <span className="flex flex-1 flex-col">
        <span className="font-medium">Ton avis sur notre accompagnement</span>
        <span className="text-[14px] text-texte-2">3 minutes, sans obligation : ça m’aiderait beaucoup à améliorer mon coaching 💛</span>
      </span>
      <IconeFleche className="size-5 shrink-0 text-texte-2" />
    </Link>
  );
}
