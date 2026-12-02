"use client";

import { useEffect } from "react";

/** L'appli a bien démarré dans ce navigateur : on cache l'alerte « navigateur trop ancien ». */
export function MarqueurAppliPrete() {
  useEffect(() => {
    document.documentElement.dataset.appliPrete = "1";
  }, []);
  return null;
}
