"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { RecipeForm as Form } from "@/lib/server";
import { DIFFICULTIES, api, difficultyLabel, pick, splitTags } from "@/lib/utils";
import { useAction } from "@/lib/useAction";
import { useLang } from "./LangProvider";
import { EnLabel, RequestNote, SubmitBar } from "./FormParts";

type Ing = { name: string; amount: string };
type Step = { zh: string; en: string };
type Named = { name: string; nameEn: string };

// Add (no id) or edit a recipe. direct = admin/editor saves now; otherwise it becomes a request.
// ingredients / symptoms: existing ones (Chinese + English name), offered as suggestions
export default function RecipeForm(props: { id?: string; initial?: Form; direct: boolean; ingredients: Named[]; symptoms: Named[] }) {
  const { id, initial, direct } = props;
  const router = useRouter();
  const { busy, run } = useAction();
  const { lang, t } = useLang();

  const [title, setTitle] = useState(initial?.title || "");
  const [titleEn, setTitleEn] = useState(initial?.titleEn || "");
  const [summary, setSummary] = useState(initial?.summary || "");
  const [summaryEn, setSummaryEn] = useState(initial?.summaryEn || "");
  const [functions, setFunctions] = useState(initial?.functions || "");
  const [functionsEn, setFunctionsEn] = useState(initial?.functionsEn || "");
  const [symptoms, setSymptoms] = useState((initial?.symptoms || []).map((s) => s.name).join("，"));
  // English names of the symptoms, by Chinese name: known ones first, then this recipe's
  const [symEn, setSymEn] = useState<Record<string, string>>(() =>
    Object.fromEntries([...props.symptoms, ...(initial?.symptoms || [])].map((s) => [s.name, s.nameEn])),
  );
  const [ings, setIngs] = useState<Ing[]>(initial?.ingredients.length ? initial.ingredients : [{ name: "", amount: "" }]);
  const [steps, setSteps] = useState<Step[]>(initial?.steps.length ? initial.steps.map((zh, i) => ({ zh, en: initial.stepsEn[i] || "" })) : [{ zh: "", en: "" }]);
  const [cookTime, setCookTime] = useState(initial?.cookTime?.toString() || "");
  const [servings, setServings] = useState(initial?.servings?.toString() || "");
  const [difficulty, setDifficulty] = useState(initial?.difficulty || "");
  const [cautions, setCautions] = useState(initial?.cautions || "");
  const [cautionsEn, setCautionsEn] = useState(initial?.cautionsEn || "");
  const [tips, setTips] = useState(initial?.tips || "");
  const [tipsEn, setTipsEn] = useState(initial?.tipsEn || "");
  const [note, setNote] = useState("");

  const tags = splitTags(symptoms);
  const knownIngs = props.ingredients.map((i) => i.name);

  function setIng(i: number, v: Ing) {
    const copy = ings.slice();
    copy[i] = v;
    setIngs(copy);
  }
  function setStep(i: number, v: Step) {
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
  function addTag(name: string) {
    if (!tags.includes(name)) setSymptoms([...tags, name].join("，"));
  }

  async function save() {
    const body = {
      title,
      titleEn,
      summary,
      summaryEn,
      functions,
      functionsEn,
      symptoms: tags.map((name) => ({ name, nameEn: symEn[name] || "" })),
      ingredients: ings,
      steps: steps.map((s) => s.zh),
      stepsEn: steps.map((s) => s.en),
      cookTime,
      servings,
      difficulty,
      cautions,
      cautionsEn,
      tips,
      tipsEn,
      note,
    };
    const res = await run(
      () => (id ? api("/api/recipes/" + id, "PUT", body) : api("/api/recipes", "POST", body)),
      direct ? t("已保存", "Saved") : t("申请已提交，等待管理员审批", "Request sent, waiting for an admin's approval"),
    );
    if (res?.id) router.push("/recipes/" + res.id);
    else if (res?.requestId) router.push("/requests");
  }

  return (
    <div className="space-y-5">
      <section className="card space-y-4">
        <label>
          {t("食谱标题 *", "Chinese title *")}
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("例如：冰糖炖雪梨", "e.g. 冰糖炖雪梨")} />
        </label>
        <label>
          <EnLabel>{t("英文标题", "English title")}</EnLabel>
          <input value={titleEn} onChange={(e) => setTitleEn(e.target.value)} placeholder={t("例如：Steamed pear with rock sugar", "e.g. Steamed pear with rock sugar")} />
        </label>
        <label>
          {t("简介", "Summary")}
          <input value={summary} onChange={(e) => setSummary(e.target.value)} placeholder={t("一句话介绍", "One line, in Chinese")} />
        </label>
        <label>
          <EnLabel>{t("英文简介", "Summary in English")}</EnLabel>
          <input value={summaryEn} onChange={(e) => setSummaryEn(e.target.value)} placeholder={t("可选", "One line")} />
        </label>
        <div className="grid grid-cols-3 gap-2">
          <label>
            {t("时间(分钟)", "Time (min)")}
            <input type="number" inputMode="numeric" min="0" value={cookTime} onChange={(e) => setCookTime(e.target.value)} />
          </label>
          <label>
            {t("份量(人)", "Servings")}
            <input type="number" inputMode="numeric" min="0" value={servings} onChange={(e) => setServings(e.target.value)} />
          </label>
          <label>
            {t("难度", "Difficulty")}
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
              <option value="">—</option>
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {difficultyLabel(d, lang)}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {/* Ingredients, linked to the ingredient library by (Chinese) name */}
      <section className="card">
        <h2>{t("食材 *", "Ingredients *")}</h2>
        <p className="muted mt-1">
          {t(
            "输入时会提示已有食材；新名字会自动加入食材库（之后再补充阴阳五行和英文名）",
            "Type the Chinese name: existing ingredients are suggested. A new name is added to the ingredient library (fill in its yin-yang, elements and English name later)",
          )}
        </p>
        <datalist id="ingredient-names">
          {props.ingredients.map((n) => (
            <option key={n.name} value={n.name}>
              {n.nameEn}
            </option>
          ))}
        </datalist>
        <ul className="mt-3 space-y-2">
          {ings.map((it, i) => {
            const isNew = it.name.trim() && !knownIngs.includes(it.name.trim());
            return (
              <li key={i}>
                <div className="flex items-center gap-2">
                  <input list="ingredient-names" placeholder={t("食材", "Ingredient")} value={it.name} onChange={(e) => setIng(i, { ...it, name: e.target.value })} />
                  <input className="w-32 shrink-0" placeholder={t("用量，如 200克", "Amount, e.g. 200 g")} value={it.amount} onChange={(e) => setIng(i, { ...it, amount: e.target.value })} />
                  <button
                    type="button"
                    onClick={() => setIngs(ings.filter((_, j) => j !== i))}
                    disabled={ings.length === 1}
                    className="h-11 shrink-0 px-1 text-stone-300 hover:text-rose-500 disabled:opacity-30"
                    title={t("删除", "Remove")}
                  >
                    🗑
                  </button>
                </div>
                {isNew && <p className="mt-1 text-[11px] text-amber-600">{t("新食材，保存后会加入食材库", "New ingredient: it will be added to the library when you save")}</p>}
              </li>
            );
          })}
        </ul>
        <button type="button" onClick={() => setIngs([...ings, { name: "", amount: "" }])} className="dashed mt-2 py-2">
          + {t("添加食材", "Add ingredient")}
        </button>
      </section>

      <section className="card">
        <h2>{t("做法 *", "Steps *")}</h2>
        <p className="muted mt-1">{t("每一步可以填中文、英文或两种都填", "Write each step in Chinese, English, or both")}</p>
        <ol className="mt-3 space-y-3">
          {steps.map((s, i) => (
            <li key={i} className="flex gap-2">
              <span className="mt-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-sm font-bold text-emerald-700">{i + 1}</span>
              <div className="flex-1 space-y-1.5">
                <textarea rows={2} className="min-h-0" value={s.zh} onChange={(e) => setStep(i, { ...s, zh: e.target.value })} placeholder={t(`第 ${i + 1} 步`, `Step ${i + 1} in Chinese`)} />
                <textarea
                  rows={2}
                  className="min-h-0 border-sky-100 bg-sky-50/40"
                  value={s.en}
                  onChange={(e) => setStep(i, { ...s, en: e.target.value })}
                  placeholder={t(`第 ${i + 1} 步（英文，可选）`, `Step ${i + 1} in English`)}
                />
              </div>
              <div className="flex shrink-0 flex-col text-stone-300">
                <button type="button" onClick={() => moveStep(i, -1)} className="hover:text-emerald-700" title={t("上移", "Move up")}>▲</button>
                <button type="button" onClick={() => moveStep(i, 1)} className="hover:text-emerald-700" title={t("下移", "Move down")}>▼</button>
                <button type="button" onClick={() => steps.length > 1 && setSteps(steps.filter((_, j) => j !== i))} className="hover:text-rose-500" title={t("删除", "Remove")}>✕</button>
              </div>
            </li>
          ))}
        </ol>
        <button type="button" onClick={() => setSteps([...steps, { zh: "", en: "" }])} className="dashed mt-2 py-2">
          + {t("添加步骤", "Add step")}
        </button>
      </section>

      <section className="card space-y-4">
        <label>
          {t("功效 / 功能", "Benefits")}
          <textarea rows={3} value={functions} onChange={(e) => setFunctions(e.target.value)} placeholder={t("例如：润肺止咳、清热生津", "In Chinese, e.g. 润肺止咳、清热生津")} />
        </label>
        <label>
          <EnLabel>{t("英文功效", "Benefits in English")}</EnLabel>
          <textarea rows={2} value={functionsEn} onChange={(e) => setFunctionsEn(e.target.value)} placeholder={t("可选", "e.g. Moistens the lungs, eases coughs")} />
        </label>

        <label>
          {t("适用症状（中文，用逗号分隔）", "Symptoms (Chinese names, separated by commas)")}
          <input value={symptoms} onChange={(e) => setSymptoms(e.target.value)} placeholder={t("例如：喉咙痛，咳嗽，口干", "e.g. 喉咙痛，咳嗽，口干")} />
        </label>
        {tags.length > 0 && (
          <div className="space-y-1.5">
            <p className="muted">{t("症状的英文名（可选，所有食谱共用）：", "English name of each symptom (optional, shared by all recipes):")}</p>
            {tags.map((name) => (
              <div key={name} className="flex items-center gap-2">
                <span className="pill w-24 shrink-0 truncate bg-rose-50 text-center text-rose-600">{name}</span>
                <input
                  className="h-9 text-sm"
                  value={symEn[name] || ""}
                  onChange={(e) => setSymEn({ ...symEn, [name]: e.target.value })}
                  placeholder={t("例如：sore throat", "e.g. sore throat")}
                />
              </div>
            ))}
          </div>
        )}
        {props.symptoms.length > 0 && (
          <div>
            <p className="muted mb-1.5">{t("点选已有症状：", "Tap to add an existing symptom:")}</p>
            <div className="flex flex-wrap gap-1.5">
              {props.symptoms
                .filter((s) => !tags.includes(s.name))
                .slice(0, 40)
                .map((s) => (
                  <button key={s.name} type="button" onClick={() => addTag(s.name)} className="pill bg-stone-100 text-stone-500 hover:bg-rose-50 hover:text-rose-600">
                    + {lang === "en" && s.nameEn ? `${s.nameEn} · ${s.name}` : pick(lang, s.name, s.nameEn)}
                  </button>
                ))}
            </div>
          </div>
        )}

        <label>
          {t("禁忌 / 注意", "Cautions")}
          <textarea rows={2} value={cautions} onChange={(e) => setCautions(e.target.value)} placeholder={t("例如：脾胃虚寒者少食", "In Chinese, e.g. 脾胃虚寒者少食")} />
        </label>
        <label>
          <EnLabel>{t("英文禁忌", "Cautions in English")}</EnLabel>
          <textarea rows={2} value={cautionsEn} onChange={(e) => setCautionsEn(e.target.value)} placeholder={t("可选", "e.g. Eat less if your digestion runs cold")} />
        </label>
        <label>
          {t("小贴士", "Tips")}
          <textarea rows={2} value={tips} onChange={(e) => setTips(e.target.value)} />
        </label>
        <label>
          <EnLabel>{t("英文小贴士", "Tips in English")}</EnLabel>
          <textarea rows={2} value={tipsEn} onChange={(e) => setTipsEn(e.target.value)} />
        </label>
        <p className="muted">{t("英文栏可以不填，英文页面会显示中文内容。", "English fields are optional: when one is empty, the Chinese text is shown instead.")}</p>
      </section>

      {!direct && <RequestNote value={note} onChange={setNote} />}
      <SubmitBar busy={busy} direct={direct} onSave={save} />
    </div>
  );
}
