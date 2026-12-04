"use client";

import { useRouter } from "next/navigation";
import { api } from "@/lib/utils";
import { useAction } from "@/lib/useAction";
import { useLang } from "./LangProvider";

// A button that calls the API: delete, approve, withdraw…
// confirm = ask first; askNote = ask for an optional note (sent as body.note); goTo = page to open after success
export default function ActionButton(props: {
  url: string;
  method?: string;
  body?: Record<string, unknown>;
  confirm?: string;
  askNote?: string;
  okMsg: string;
  goTo?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { busy, run } = useAction();
  const { t } = useLang();

  async function click() {
    if (props.confirm && !confirm(props.confirm)) return;
    let note = "";
    if (props.askNote) {
      const v = prompt(props.askNote, "");
      if (v === null) return; // cancelled
      note = v;
    }
    const ok = await run(() => api(props.url, props.method || "PATCH", { ...props.body, note }), props.okMsg);
    if (ok && props.goTo) router.push(props.goTo);
  }

  return (
    <button onClick={click} disabled={busy} className={(props.className || "text-xs text-stone-400 hover:text-emerald-700") + " disabled:opacity-50"}>
      {busy ? t("处理中…", "Working…") : props.children}
    </button>
  );
}
