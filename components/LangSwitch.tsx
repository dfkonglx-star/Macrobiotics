"use client";

import { useRouter } from "next/navigation";
import { useLang } from "./LangProvider";

// 中文 / EN toggle. Saves the choice in a cookie for a year and re-renders the page in that language
export default function LangSwitch() {
  const { lang } = useLang();
  const router = useRouter();

  function choose(l: "zh" | "en") {
    if (l === lang) return;
    document.cookie = `lang=${l}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }

  const btn = (on: boolean) => "rounded-full px-2.5 py-1 transition " + (on ? "bg-emerald-700 text-white" : "text-stone-500 hover:text-emerald-700");

  return (
    <div className="inline-flex shrink-0 rounded-full bg-white p-0.5 text-xs font-medium shadow-md" role="group" aria-label="Language / 语言">
      <button type="button" onClick={() => choose("zh")} className={btn(lang === "zh")} aria-pressed={lang === "zh"}>
        中文
      </button>
      <button type="button" onClick={() => choose("en")} className={btn(lang === "en")} aria-pressed={lang === "en"}>
        EN
      </button>
    </div>
  );
}
