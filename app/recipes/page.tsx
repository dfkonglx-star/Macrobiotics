import Link from "next/link";
import { prisma, requireUser } from "@/lib/server";
import { canEdit, chip, joiner, pick, qs } from "@/lib/utils";
import { getT } from "@/lib/lang";
import PageHeader from "@/components/PageHeader";

type SP = Promise<Record<string, string | undefined>>;

// Search title / summary / 功效 / ingredient / symptom
export default async function RecipesPage({ searchParams }: { searchParams: SP }) {
  const me = await requireUser();
  const sp = await searchParams;
  const { lang, t } = await getT();
  const q = (sp.q || "").trim().slice(0, 50);
  const time = sp.time || ""; // "30" = 30 min or less

  const where: any = {};
  if (q) {
    const has = { contains: q, mode: "insensitive" };
    where.OR = [
      { title: has },
      { titleEn: has },
      { summary: has },
      { summaryEn: has },
      { functions: has },
      { functionsEn: has },
      { ingredients: { some: { ingredient: { OR: [{ name: has }, { nameEn: has }] } } } },
      { symptoms: { some: { OR: [{ name: has }, { nameEn: has }] } } },
    ];
  }
  if (time) where.cookTime = { lte: Number(time) };

  const list = await prisma.recipe.findMany({
    where,
    orderBy: { title: "asc" },
    take: 300,
    include: {
      symptoms: { select: { name: true, nameEn: true } },
      ingredients: { orderBy: { sort: "asc" }, include: { ingredient: { select: { name: true, nameEn: true } } } },
    },
  });

  return (
    <main className="page">
      <PageHeader
        title={t("食谱", "Recipes")}
        sub={t(`共 ${list.length} 个`, `${list.length} in total`)}
        action={<Link href="/recipes/new" className="link-btn">+ {canEdit(me.role) ? t("新增", "Add") : t("申请新增", "Suggest new")}</Link>}
      />

      <form key={q} className="flex gap-2">
        {time && <input type="hidden" name="time" value={time} />}
        <input name="q" defaultValue={q} placeholder={t("搜索食谱、食材、功效或症状", "Search recipes, ingredients, benefits or symptoms")} />
        <button className="h-11 shrink-0 rounded-xl bg-emerald-700 px-5 font-medium text-white">{t("搜索", "Search")}</button>
      </form>
      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4">
        {[
          ["", t("不限时间", "Any time")],
          ["15", t("15 分钟内", "Under 15 min")],
          ["30", t("30 分钟内", "Under 30 min")],
          ["60", t("1 小时内", "Under 1 hour")],
        ].map(([v, label]) => (
          <Link key={v} href={"/recipes" + qs({ q, time: v })} className={chip(time === v)}>{label}</Link>
        ))}
      </nav>

      {list.length === 0 && <p className="empty">{t("没有找到食谱", "No recipes found")}</p>}
      <ul className="grid gap-3 sm:grid-cols-2">
        {list.map((r) => (
          <li key={r.id}>
            <Link href={"/recipes/" + r.id} className="block h-full rounded-3xl bg-white p-4 shadow-md">
              <div className="row">
                <p className="font-semibold">{pick(lang, r.title, r.titleEn)}</p>
                {r.cookTime !== null && <span className="muted shrink-0">⏱ {t(`${r.cookTime} 分钟`, `${r.cookTime} min`)}</span>}
              </div>
              {(r.summary || r.summaryEn) && <p className="mt-1 text-sm text-stone-500">{pick(lang, r.summary, r.summaryEn)}</p>}
              <p className="mt-2 line-clamp-1 text-xs text-stone-400">🥬 {r.ingredients.map((x) => pick(lang, x.ingredient.name, x.ingredient.nameEn)).join(joiner(lang))}</p>
              {r.symptoms.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {r.symptoms.map((s) => <span key={s.name} className="pill bg-rose-50 text-rose-600">{pick(lang, s.name, s.nameEn)}</span>)}
                </div>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
