"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { RecipeForm as Form } from "@/lib/server";
import { DIFFICULTIES, api, splitTags } from "@/lib/utils";
import { useAction } from "@/lib/useAction";
import { RequestNote, SubmitBar } from "./FormParts";

type Ing = { name: string; amount: string };

// Add (no id) or edit a recipe. direct = admin/editor saves now; otherwise it becomes a request.
// ingredientNames / symptomNames: existing ones, offered as suggestions
export default function RecipeForm(props: { id?: string; initial?: Form; direct: boolean; ingredientNames: string[]; symptomNames: string[] }) {
  const { id, initial, direct } = props;
  const router = useRouter();
  const { busy, run } = useAction();

  const [title, setTitle] = useState(initial?.title || "");
  const [summary, setSummary] = useState(initial?.summary || "");
  const [functions, setFunctions] = useState(initial?.functions || "");
  const [symptoms, setSymptoms] = useState((initial?.symptoms || []).join("，"));
  const [ings, setIngs] = useState<Ing[]>(initial?.ingredients.length ? initial.ingredients : [{ name: "", amount: "" }]);
  const [steps, setSteps] = useState<string[]>(initial?.steps.length ? initial.steps : [""]);
  const [cookTime, setCookTime] = useState(initial?.cookTime?.toString() || "");
  const [servings, setServings] = useState(initial?.servings?.toString() || "");
  const [difficulty, setDifficulty] = useState(initial?.difficulty || "");
  const [cautions, setCautions] = useState(initial?.cautions || "");
  const [tips, setTips] = useState(initial?.tips || "");
  const [note, setNote] = useState("");

  const tags = splitTags(symptoms);

  function setIng(i: number, v: Ing) {
    const copy = ings.slice();
    copy[i] = v;
    setIngs(copy);
  }
  function setStep(i: number, v: string) {
    const copy = steps.slice();
    copy[i] = v;
    setSteps(copy);
  }
  function moveStep(i: number, d: number) {
    const j = i + d;
    if (j < 0 || j >= steps.length) return;
    const copy = steps.slice();
    [copy[i], copy[j]] = [copy[j], copy[i]];
    setSteps(copy);
  }
  function addTag(t: string) {
    if (!tags.includes(t)) setSymptoms([...tags, t].join("，"));
  }

  async function save() {
    const body = { title, summary, functions, symptoms: tags, ingredients: ings, steps, cookTime, servings, difficulty, cautions, tips, note };
    const res = await run(
      () => (id ? api("/api/recipes/" + id, "PUT", body) : api("/api/recipes", "POST", body)),
      direct ? "已保存" : "申请已提交，等待管理员审批",
    );
    if (res?.id) router.push("/recipes/" + res.id);
    else if (res?.requestId) router.push("/requests");
  }

  return (
    <div className="space-y-5">
      <section className="card space-y-4">
        <label>
          食谱标题 *
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="例如：冰糖炖雪梨" />
        </label>
        <label>
          简介
          <input value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="一句话介绍" />
        </label>
        <div className="grid grid-cols-3 gap-2">
          <label>
            时间(分钟)
            <input type="number" inputMode="numeric" min="0" value={cookTime} onChange={(e) => setCookTime(e.target.value)} />
          </label>
          <label>
            份量(人)
            <input type="number" inputMode="numeric" min="0" value={servings} onChange={(e) => setServings(e.target.value)} />
          </label>
          <label>
            难度
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
              <option value="">—</option>
              {DIFFICULTIES.map((d) => <option key={d}>{d}</option>)}
            </select>
          </label>
        </div>
      </section>

      {/* Ingredients, linked to the ingredient library by name */}
      <section className="card">
        <h2>食材 *</h2>
        <p className="muted mt-1">输入时会提示已有食材；新名字会自动加入食材库（之后再补充阴阳五行）</p>
        <datalist id="ingredient-names">
          {props.ingredientNames.map((n) => <option key={n} value={n} />)}
        </datalist>
        <ul className="mt-3 space-y-2">
          {ings.map((it, i) => {
            const isNew = it.name.trim() && !props.ingredientNames.includes(it.name.trim());
            return (
              <li key={i}>
                <div className="flex items-center gap-2">
                  <input list="ingredient-names" placeholder="食材" value={it.name} onChange={(e) => setIng(i, { ...it, name: e.target.value })} />
                  <input className="w-32 shrink-0" placeholder="用量，如 200克" value={it.amount} onChange={(e) => setIng(i, { ...it, amount: e.target.value })} />
                  <button
                    type="button"
                    onClick={() => setIngs(ings.filter((_, j) => j !== i))}
                    disabled={ings.length === 1}
                    className="h-11 shrink-0 px-1 text-stone-300 hover:text-rose-500 disabled:opacity-30"
                    title="删除"
                  >
                    🗑
                  </button>
                </div>
                {isNew && <p className="mt-1 text-[11px] text-amber-600">新食材，保存后会加入食材库</p>}
              </li>
            );
          })}
        </ul>
        <button type="button" onClick={() => setIngs([...ings, { name: "", amount: "" }])} className="dashed mt-2 py-2">
          + 添加食材
        </button>
      </section>

      <section className="card">
        <h2>做法 *</h2>
        <ol className="mt-3 space-y-2">
          {steps.map((s, i) => (
            <li key={i} className="flex gap-2">
              <span className="mt-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-sm font-bold text-emerald-700">{i + 1}</span>
              <textarea rows={2} className="min-h-0" value={s} onChange={(e) => setStep(i, e.target.value)} placeholder={`第 ${i + 1} 步`} />
              <div className="flex shrink-0 flex-col text-stone-300">
                <button type="button" onClick={() => moveStep(i, -1)} className="hover:text-emerald-700" title="上移">▲</button>
                <button type="button" onClick={() => moveStep(i, 1)} className="hover:text-emerald-700" title="下移">▼</button>
                <button type="button" onClick={() => steps.length > 1 && setSteps(steps.filter((_, j) => j !== i))} className="hover:text-rose-500" title="删除">✕</button>
              </div>
            </li>
          ))}
        </ol>
        <button type="button" onClick={() => setSteps([...steps, ""])} className="dashed mt-2 py-2">
          + 添加步骤
        </button>
      </section>

      <section className="card space-y-4">
        <label>
          功效 / 功能
          <textarea rows={3} value={functions} onChange={(e) => setFunctions(e.target.value)} placeholder="例如：润肺止咳、清热生津" />
        </label>
        <label>
          适用症状（用逗号分隔）
          <input value={symptoms} onChange={(e) => setSymptoms(e.target.value)} placeholder="例如：喉咙痛，咳嗽，口干" />
        </label>
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {tags.map((t) => <span key={t} className="pill bg-rose-50 text-rose-600">{t}</span>)}
          </div>
        )}
        {props.symptomNames.length > 0 && (
          <div>
            <p className="muted mb-1.5">点选已有症状：</p>
            <div className="flex flex-wrap gap-1.5">
              {props.symptomNames.filter((s) => !tags.includes(s)).slice(0, 40).map((s) => (
                <button key={s} type="button" onClick={() => addTag(s)} className="pill bg-stone-100 text-stone-500 hover:bg-rose-50 hover:text-rose-600">
                  + {s}
                </button>
              ))}
            </div>
          </div>
        )}
        <label>
          禁忌 / 注意
          <textarea rows={2} value={cautions} onChange={(e) => setCautions(e.target.value)} placeholder="例如：脾胃虚寒者少食" />
        </label>
        <label>
          小贴士
          <textarea rows={2} value={tips} onChange={(e) => setTips(e.target.value)} />
        </label>
      </section>

      {!direct && <RequestNote value={note} onChange={setNote} />}
      <SubmitBar busy={busy} direct={direct} onSave={save} />
    </div>
  );
}
