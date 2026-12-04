"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { IngredientForm as Form } from "@/lib/server";
import { ELEMENTS, ELEMENT_STYLE, YIN_YANG, api, elementLabel, yyColor, yyGroup, yyLabel } from "@/lib/utils";
import { useAction } from "@/lib/useAction";
import { useLang } from "./LangProvider";
import { EnLabel, RequestNote, SubmitBar } from "./FormParts";

const EMPTY: Form = { name: "", nameEn: "", alias: "", yinYang: null, elements: [], functions: "", functionsEn: "", notes: "", notesEn: "" };

// Add (no id) or edit an ingredient. direct = admin/editor saves now; otherwise it becomes a request
export default function IngredientForm({ id, initial, direct }: { id?: string; initial?: Form; direct: boolean }) {
  const router = useRouter();
  const { busy, run } = useAction();
  const { lang, t } = useLang();
  const [f, setF] = useState<Form>({ ...EMPTY, ...initial });
  const [note, setNote] = useState("");

  function set<K extends keyof Form>(k: K, v: Form[K]) {
    setF({ ...f, [k]: v });
  }

  function toggleElement(e: string) {
    set("elements", f.elements.includes(e) ? f.elements.filter((x) => x !== e) : ELEMENTS.filter((x) => x === e || f.elements.includes(x)));
  }

  async function save() {
    const body = { ...f, note };
    const res = await run(
      () => (id ? api("/api/ingredients/" + id, "PUT", body) : api("/api/ingredients", "POST", body)),
      direct ? t("已保存", "Saved") : t("申请已提交，等待管理员审批", "Request sent, waiting for an admin's approval"),
    );
    if (res?.id) router.push("/ingredients/" + res.id);
    else if (res?.requestId) router.push("/requests");
  }

  return (
    <div className="space-y-5">
      <section className="card space-y-4">
        <label>
          {t("食材名称 *", "Chinese name *")}
          <input value={f.name} onChange={(e) => set("name", e.target.value)} placeholder={t("例如：糙米", "e.g. 糙米")} />
        </label>
        <label>
          <EnLabel>{t("英文名称", "English name")}</EnLabel>
          <input value={f.nameEn} onChange={(e) => set("nameEn", e.target.value)} placeholder={t("例如：Brown rice", "e.g. Brown rice")} />
        </label>
        <label>
          {t("别名", "Alias")}
          <input value={f.alias} onChange={(e) => set("alias", e.target.value)} placeholder={t("例如：玄米（多个用逗号分隔）", "e.g. 玄米 (separate several with commas)")} />
        </label>
      </section>

      {/* 阴阳: tap a color */}
      <section className="card">
        <div className="row">
          <h2>{t("阴阳", "Yin-yang")}</h2>
          <span className="text-sm text-stone-500">{yyLabel(f.yinYang, lang)}</span>
        </div>
        <p className="muted mt-1">{t("从左（阴）到右（阳），点选颜色", "From yin (left) to yang (right): tap a color")}</p>
        <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
          {YIN_YANG.map((c, i) => (
            <button
              key={c.name}
              type="button"
              onClick={() => set("yinYang", f.yinYang === i ? null : i)}
              className={
                "flex h-14 flex-col items-center justify-center rounded-2xl border px-1 text-center text-xs font-medium leading-tight transition " +
                (f.yinYang === i ? "scale-105 border-transparent ring-4 ring-emerald-400" : "border-stone-200")
              }
              style={{ background: c.bg, color: c.fg }}
            >
              <span>{yyColor(i, lang)}</span>
              <span className="text-[10px] opacity-75">{yyGroup(i, lang)}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => set("yinYang", null)}
            className={"h-14 rounded-2xl border border-dashed text-xs text-stone-400 " + (f.yinYang === null ? "ring-4 ring-emerald-400" : "")}
          >
            {t("未设置", "Not set")}
          </button>
        </div>
      </section>

      <section className="card">
        <h2>{t("五行", "Five elements")}</h2>
        <p className="muted mt-1">{t("可多选", "Choose one or more")}</p>
        <div className="mt-3 flex gap-2">
          {ELEMENTS.map((e) => {
            const on = f.elements.includes(e);
            return (
              <button
                key={e}
                type="button"
                onClick={() => toggleElement(e)}
                className={
                  "h-12 flex-1 rounded-2xl font-bold transition " +
                  (lang === "en" ? "text-xs " : "text-lg ") +
                  (on ? ELEMENT_STYLE[e] + " ring-2 ring-current" : "bg-stone-100 text-stone-300")
                }
              >
                {elementLabel(e, lang)}
              </button>
            );
          })}
        </div>
      </section>

      <section className="card space-y-4">
        <label>
          {t("功效 / 功能", "Benefits")}
          <textarea rows={4} value={f.functions} onChange={(e) => set("functions", e.target.value)} placeholder={t("例如：补中益气、健脾和胃…", "In Chinese, e.g. 补中益气、健脾和胃…")} />
        </label>
        <label>
          <EnLabel>{t("英文功效", "Benefits in English")}</EnLabel>
          <textarea rows={3} value={f.functionsEn} onChange={(e) => set("functionsEn", e.target.value)} placeholder={t("可选", "e.g. Strengthens the spleen and stomach…")} />
        </label>
        <label>
          {t("备注", "Notes")}
          <textarea rows={3} value={f.notes} onChange={(e) => set("notes", e.target.value)} placeholder={t("选购、保存、注意事项等", "In Chinese: buying, storing, cautions…")} />
        </label>
        <label>
          <EnLabel>{t("英文备注", "Notes in English")}</EnLabel>
          <textarea rows={2} value={f.notesEn} onChange={(e) => set("notesEn", e.target.value)} placeholder={t("可选", "Optional")} />
        </label>
        <p className="muted">
          {t("英文栏可以不填，英文页面会显示中文内容。", "English fields are optional: when one is empty, the Chinese text is shown instead.")}{" "}
          {t("包含这个食材的食谱会在详情页自动列出，不需要在这里填写。", "Recipes that use this ingredient are listed on its page automatically.")}
        </p>
      </section>

      {!direct && <RequestNote value={note} onChange={setNote} />}
      <SubmitBar busy={busy} direct={direct} onSave={save} />
    </div>
  );
}
