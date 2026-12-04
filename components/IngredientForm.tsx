"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { IngredientForm as Form } from "@/lib/server";
import { ELEMENTS, ELEMENT_STYLE, YIN_YANG, api, yyLabel } from "@/lib/utils";
import { useAction } from "@/lib/useAction";
import { RequestNote, SubmitBar } from "./FormParts";

const EMPTY: Form = { name: "", alias: "", yinYang: null, elements: [], functions: "", notes: "" };

// Add (no id) or edit an ingredient. direct = admin/editor saves now; otherwise it becomes a request
export default function IngredientForm({ id, initial, direct }: { id?: string; initial?: Form; direct: boolean }) {
  const router = useRouter();
  const { busy, run } = useAction();
  const [f, setF] = useState<Form>(initial || EMPTY);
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
      direct ? "已保存" : "申请已提交，等待管理员审批",
    );
    if (res?.id) router.push("/ingredients/" + res.id);
    else if (res?.requestId) router.push("/requests");
  }

  return (
    <div className="space-y-5">
      <section className="card space-y-4">
        <label>
          食材名称 *
          <input value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="例如：糙米" />
        </label>
        <label>
          别名
          <input value={f.alias} onChange={(e) => set("alias", e.target.value)} placeholder="例如：玄米（多个用逗号分隔）" />
        </label>
      </section>

      {/* 阴阳: tap a color */}
      <section className="card">
        <div className="row">
          <h2>阴阳</h2>
          <span className="text-sm text-stone-500">{yyLabel(f.yinYang)}</span>
        </div>
        <p className="muted mt-1">从左（阴）到右（阳），点选颜色</p>
        <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
          {YIN_YANG.map((c, i) => (
            <button
              key={c.name}
              type="button"
              onClick={() => set("yinYang", f.yinYang === i ? null : i)}
              className={
                "flex h-14 flex-col items-center justify-center rounded-2xl border text-xs font-medium transition " +
                (f.yinYang === i ? "scale-105 border-transparent ring-4 ring-emerald-400" : "border-stone-200")
              }
              style={{ background: c.bg, color: c.fg }}
            >
              <span>{c.name}</span>
              <span className="text-[10px] opacity-75">{i <= 3 ? "阴" : i <= 6 ? "中庸" : "阳"}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => set("yinYang", null)}
            className={"h-14 rounded-2xl border border-dashed text-xs text-stone-400 " + (f.yinYang === null ? "ring-4 ring-emerald-400" : "")}
          >
            未设置
          </button>
        </div>
      </section>

      <section className="card">
        <h2>五行</h2>
        <p className="muted mt-1">可多选</p>
        <div className="mt-3 flex gap-2">
          {ELEMENTS.map((e) => {
            const on = f.elements.includes(e);
            return (
              <button
                key={e}
                type="button"
                onClick={() => toggleElement(e)}
                className={"h-12 flex-1 rounded-2xl text-lg font-bold transition " + (on ? ELEMENT_STYLE[e] + " ring-2 ring-current" : "bg-stone-100 text-stone-300")}
              >
                {e}
              </button>
            );
          })}
        </div>
      </section>

      <section className="card space-y-4">
        <label>
          功效 / 功能
          <textarea rows={4} value={f.functions} onChange={(e) => set("functions", e.target.value)} placeholder="例如：补中益气、健脾和胃…" />
        </label>
        <label>
          备注
          <textarea rows={3} value={f.notes} onChange={(e) => set("notes", e.target.value)} placeholder="选购、保存、注意事项等" />
        </label>
        <p className="muted">包含这个食材的食谱会在详情页自动列出，不需要在这里填写。</p>
      </section>

      {!direct && <RequestNote value={note} onChange={setNote} />}
      <SubmitBar busy={busy} direct={direct} onSave={save} />
    </div>
  );
}
