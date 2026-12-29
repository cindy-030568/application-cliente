import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { IconeFleche } from "@/components/icones";

/** « Je t'ai répondu » : tant qu'elle n'a pas lu ma réponse à une observation de son journal (0058). */
export async function CarteReponsesJournal({ supabase, clienteId }: { supabase: SupabaseClient; clienteId: string }) {
  const { count, error } = await supabase
    .from("reponses_journal")
    .select("jour", { count: "exact", head: true })
    .eq("cliente_id", clienteId)
    .is("vue_le", null);
  if (error || !count) return null;
  return (
    <Link href="/suivi/journal#mes-reponses" className="flex items-center gap-4 rounded-carte bg-accent-pale/70 p-4 apparition">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-blanc-casse text-xl" aria-hidden>
        💌
      </span>
      <span className="flex flex-1 flex-col">
        <span className="font-medium">Je t’ai répondu</span>
        <span className="text-[14px] text-texte-2">
          {count > 1 ? `${count} réponses à ce que tu as noté dans ton journal` : "À ce que tu as noté dans ton journal"}
        </span>
      </span>
      <IconeFleche className="size-5 shrink-0 text-texte-2" />
    </Link>
  );
}
