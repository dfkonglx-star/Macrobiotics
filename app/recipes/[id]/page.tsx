import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma, requireUser } from "@/lib/server";
import { ELEMENTS, ELEMENT_STYLE, canEdit, difficultyLabel, elementLabel, fmtDay, pick, yyColor, yyGroup } from "@/lib/utils";
import { getT } from "@/lib/lang";
import PageHeader from "@/components/PageHeader";
import ActionButton from "@/components/ActionButton";
import { YYBadge, YYScale } from "@/components/YinYang";

export default async function RecipePage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const { id } = await params;
  const r = await prisma.recipe.findUnique({
    where: { id },
    include: { symptoms: true, ingredients: { orderBy: { sort: "asc" }, include: { ingredient: true } } },
  });
  if (!r) notFound();
  const editor = canEdit(me.role);
  const { lang, t } = await getT();
  const title = pick(lang, r.title, r.titleEn);

  // Overall 阴阳: average of the ingredients that have one set
  const levels = r.ingredients.map((x) => x.ingredient.yinYang).filter((v): v is number => v !== null);
  const avg = levels.length ? levels.reduce((a, b) => a + b, 0) / levels.length : null;
  // Which 五行 the ingredients cover
  const covered = new Set(r.ingredients.flatMap((x) => x.ingredient.elements));

  // Similar recipes: share a symptom or an ingredient
  const similar = await prisma.recipe.findMany({
    where: {
      id: { not: r.id },
      OR: [
        { symptoms: { some: { id: { in: r.symptoms.map((s) => s.id) } } } },
        { ingredients: { some: { ingredientId: { in: r.ingredients.map((x) => x.ingredientId) } } } },
      ],
    },
    select: { id: true, title: true, titleEn: true },
    take: 6,
  });

  const functions = pick(lang, r.functions, r.functionsEn);
  const cautions = pick(lang, r.cautions, r.cautionsEn);
  const tips = pick(lang, r.tips, r.tipsEn);

  const facts = [
    r.cookTime !== null && `⏱ ${t(`${r.cookTime} 分钟`, `${r.cookTime} min`)}`,
    r.servings !== null && `🍽 ${t(`${r.servings} 人份`, `Serves ${r.servings}`)}`,
    r.difficulty && `📶 ${difficultyLabel(r.difficulty, lang)}`,
  ].filter(Boolean);

  return (
    <main className="page">
      <PageHeader
        title={title}
        back="/recipes"
        backLabel={t("食谱", "Recipes")}
        sub={pick(lang, r.summary, r.summaryEn)}
        action={
          <>
            <Link href={`/recipes/${r.id}/edit`} className="link-btn">✏️ {editor ? t("编辑", "Edit") : t("申请修改", "Suggest edit")}</Link>
            {editor && (
              <ActionButton
                url={"/api/recipes/" + r.id}
                method="DELETE"
                confirm={t(`删除食谱「${r.title}」？`, `Delete the recipe "${title}"?`)}
                okMsg={t("已删除", "Deleted")}
                goTo="/recipes"
                className="rounded-full bg-rose-50 px-3.5 py-1.5 text-xs font-medium text-rose-600"
              >
                {t("删除", "Delete")}
              </ActionButton>
            )}
          </>
        }
      />

      {facts.length > 0 && <p className="flex gap-4 text-sm text-stone-500">{facts.map((f) => <span key={String(f)}>{f}</span>)}</p>}

      {r.symptoms.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm text-stone-500">{t("适用：", "Good for:")}</span>
          {r.symptoms.map((s) => (
            <Link key={s.id} href={"/symptoms?q=" + encodeURIComponent(s.name)} className="pill bg-rose-50 text-rose-600">
              {pick(lang, s.name, s.nameEn)}
            </Link>
          ))}
        </div>
      )}

      <section className="card">
        <h2>{t("食材", "Ingredients")}</h2>
        <ul className="mt-2 divide-y divide-stone-100">
          {r.ingredients.map((x) => (
            <li key={x.id}>
              <Link href={"/ingredients/" + x.ingredientId} className="row py-2.5">
                <span className="flex items-center gap-2">
                  <span className="font-medium text-emerald-800">{pick(lang, x.ingredient.name, x.ingredient.nameEn)}</span>
                  <YYBadge level={x.ingredient.yinYang} />
                </span>
                <span className="shrink-0 text-sm text-stone-500">{x.amount}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>{t("做法", "Steps")}</h2>
        <ol className="mt-3 space-y-3">
          {r.steps.map((s, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-sm font-bold text-white">{i + 1}</span>
              <p className="prose-line pt-0.5">{pick(lang, s, r.stepsEn[i])}</p>
            </li>
          ))}
        </ol>
      </section>

      {(functions || cautions || tips) && (
        <section className="card space-y-4">
          {functions && (
            <div>
              <h2>{t("功效", "Benefits")}</h2>
              <p className="prose-line mt-1">{functions}</p>
            </div>
          )}
          {cautions && (
            <div className="rounded-2xl bg-amber-50 p-3">
              <h2 className="text-amber-800">⚠️ {t("禁忌 / 注意", "Cautions")}</h2>
              <p className="prose-line mt-1">{cautions}</p>
            </div>
          )}
          {tips && (
            <div>
              <h2>💡 {t("小贴士", "Tips")}</h2>
              <p className="prose-line mt-1">{tips}</p>
            </div>
          )}
        </section>
      )}

      {/* Balance of the dish */}
      <section className="card space-y-4">
        <div>
          <div className="row mb-2">
            <h2>{t("整体阴阳", "Overall yin-yang")}</h2>
            <span className="text-sm text-stone-500">
              {avg === null
                ? t("食材未设置阴阳", "Ingredients have no yin-yang set")
                : t(
                    `偏${yyGroup(Math.round(avg), lang)} · 接近${yyColor(Math.round(avg), lang)}`,
                    `Leans ${yyGroup(Math.round(avg), lang)} · near ${yyColor(Math.round(avg), lang)}`,
                  )}
            </span>
          </div>
          <YYScale level={avg} />
          {avg !== null && levels.length < r.ingredients.length && (
            <p className="muted mt-1">
              {t(
                `按 ${levels.length}/${r.ingredients.length} 个已设置阴阳的食材计算`,
                `Based on the ${levels.length} of ${r.ingredients.length} ingredients that have a yin-yang value`,
              )}
            </p>
          )}
        </div>
        <div className="row">
          <h2>{t("五行", "Five elements")}</h2>
          <span className="flex flex-wrap justify-end gap-1">
            {ELEMENTS.map((e) => (
              <span key={e} className={"pill " + (covered.has(e) ? ELEMENT_STYLE[e] : "bg-stone-50 text-stone-300")}>{elementLabel(e, lang)}</span>
            ))}
          </span>
        </div>
      </section>

      {similar.length > 0 && (
        <section>
          <h2 className="mb-2">{t("相关食谱", "Related recipes")}</h2>
          <div className="flex flex-wrap gap-2">
            {similar.map((s) => (
              <Link key={s.id} href={"/recipes/" + s.id} className="rounded-full bg-white px-3.5 py-1.5 text-sm text-emerald-800 shadow-sm">
                {pick(lang, s.title, s.titleEn)}
              </Link>
            ))}
          </div>
        </section>
      )}
      <p className="muted">{t("最后更新：", "Last updated: ")}{fmtDay(r.updatedAt, lang)}</p>
    </main>
  );
}
