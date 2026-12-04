"use client";

import { createContext, useContext } from "react";
import { makeT, type Lang } from "@/lib/utils";

// Gives client components the language chosen in the root layout
const LangContext = createContext<Lang>("zh");

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

// const { lang, t } = useLang();  t("中文", "English")
export function useLang() {
  const lang = useContext(LangContext);
  return { lang, t: makeT(lang) };
}
