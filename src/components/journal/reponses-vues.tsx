"use client";

import { useEffect } from "react";
import { marquerReponsesJournalVues } from "@/app/journal-actions";

/** Quand elle ouvre son journal, mes nouvelles réponses passent en « lues ». */
export function MarquerReponsesJournalVues({ actif }: { actif: boolean }) {
  useEffect(() => {
    if (actif) void marquerReponsesJournalVues();
  }, [actif]);
  return null;
}
