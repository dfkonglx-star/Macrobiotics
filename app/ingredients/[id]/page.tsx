import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma, requireUser } from "@/lib/server";
import { canEdit, fmtDay, pick } from "@/lib/utils";
import { getT } from "@/lib/lang";
import PageHeader from "@/components/PageHeader";
import ActionButton from "@/components/ActionButton";
import { YYBadge, YYScale, Elements } from "@/components/YinYang";

export default async function IngredientPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const { id } = await params;
  const i = await prisma.ingredient.findUnique({
    where: { id },
    include: { recipes: { include: { recipe: { select: { id: true, title: true, titleEn: true, summary: true, summaryEn: true } } } } },
  });
  if (!i) notFound();
  const editor = canEdit(me.role);
  const { lang, t } = await getT();
  const recipes = i.recipes
    .map((x) => ({ id: x.recipe.id, title: pick(lang, x.recipe.title, x.recipe.titleEn), summary: pick(lang, x.recipe.summary, x.recipe.summaryEn), amount: x.amount }))
    .sort((a, b) => a.title.localeCompare(b.title, lang));
  const name = pick(lang, i.name, i.nameEn);
  // Under the title: the name in the other language, and the alias
  const other = lang === "en" ? (i.nameEn ? i.name : "") : i.nameEn;

  return (
    <main className="page">
      <PageHeader
        title={name}
        back="/ingredients"
        backLabel={t("食材库", "Ingredients")}
        sub={[other, i.alias && t("别名：", "Alias: ") + i.alias].filter(Boolean).join(" · ")}
        action={
          <>
            <Link href={`/ingredients/${i.id}/edit`} className="link-btn">✏️ {editor ? t("编辑", "Edit") : t("申请修改", "Suggest edit")}</Link>
            {editor && (
              <ActionButton
                url={"/api/ingredients/" + i.id}
                method="DELETE"
                confirm={t(`删除食材「${i.name}」？`, `Delete the ingredient "${name}"?`)}
                okMsg={t("已删除", "Deleted")}
                goTo="/ingredients"
                className="rounded-full bg-rose-50 px-3.5 py-1.5 text-xs font-medium text-rose-600"
              >
                {t("删除", "Delete")}
              </ActionButton>
            )}
          </>
        }
      />

      <section className="card space-y-4">
        <div>
          <div className="row mb-2">
            <h2>{t("阴阳", "Yin-yang")}</h2>
            <YYBadge level={i.yinYang} />
          </div>
          <YYScale level={i.yinYang} />
        </div>
        <div className="row">
          <h2>{t("五行", "Five elements")}</h2>
          {i.elements.length ? <Elements list={i.elements} /> : <span className="muted">{t("未设置", "Not set")}</span>}
        </div>
      </section>

      <section className="card">
        <h2>{t("功效 / 功能", "Benefits")}</h2>
        <p className="prose-line mt-2">{pick(lang, i.functions, i.functionsEn) || <span className="text-stone-400">{t("暂无", "None yet")}</span>}</p>
        {(i.notes || i.notesEn) && (
          <>
            <h2 className="mt-4">{t("备注", "Notes")}</h2>
            <p className="prose-line mt-2">{pick(lang, i.notes, i.notesEn)}</p>
          </>
        )}
      </section>

      <section className="card">
        <h2>{t(`包含这个食材的食谱（${recipes.length}）`, `Recipes with this ingredient (${recipes.length})`)}</h2>
        {recipes.length === 0 && <p className="empty mt-3">{t("还没有食谱用到它", "No recipe uses it yet")}</p>}
        <ul className="mt-3 divide-y divide-stone-100">
          {recipes.map((r) => (
            <li key={r.id}>
              <Link href={"/recipes/" + r.id} className="row py-3">
                <span>
                  <span className="font-medium text-emerald-800">{r.title}</span>
                  {r.summary && <span className="muted block">{r.summary}</span>}
                </span>
                <span className="shrink-0 text-sm text-stone-400">{r.amount} →</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <p className="muted">{t("最后更新：", "Last updated: ")}{fmtDay(i.updatedAt, lang)}</p>
    </main>
  );
}
