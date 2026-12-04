import Link from "next/link";
import { prisma, requireUser } from "@/lib/server";
import { canEdit, chip, qs } from "@/lib/utils";
import PageHeader from "@/components/PageHeader";

type SP = Promise<Record<string, string | undefined>>;

// Search title / summary / 功效 / ingredient / symptom
export default async function RecipesPage({ searchParams }: { searchParams: SP }) {
  const me = await requireUser();
  const sp = await searchParams;
  const q = (sp.q || "").trim().slice(0, 50);
  const time = sp.time || ""; // "30" = 30 min or less

  const where: any = {};
  if (q) {
    const has = { contains: q, mode: "insensitive" };
    where.OR = [
      { title: has },
      { summary: has },
      { functions: has },
      { ingredients: { some: { ingredient: { name: has } } } },
      { symptoms: { some: { name: has } } },
    ];
  }
  if (time) where.cookTime = { lte: Number(time) };

  const list = await prisma.recipe.findMany({
    where,
    orderBy: { title: "asc" },
    take: 300,
    include: {
      symptoms: { select: { name: true } },
      ingredients: { orderBy: { sort: "asc" }, include: { ingredient: { select: { name: true } } } },
    },
  });

  return (
    <main className="page">
      <PageHeader
        title="食谱"
        sub={`共 ${list.length} 个`}
        action={<Link href="/recipes/new" className="link-btn">+ {canEdit(me.role) ? "新增" : "申请新增"}</Link>}
      />

      <form key={q} className="flex gap-2">
        {time && <input type="hidden" name="time" value={time} />}
        <input name="q" defaultValue={q} placeholder="搜索食谱、食材、功效或症状" />
        <button className="h-11 shrink-0 rounded-xl bg-emerald-700 px-5 font-medium text-white">搜索</button>
      </form>
      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4">
        {[["", "不限时间"], ["15", "15 分钟内"], ["30", "30 分钟内"], ["60", "1 小时内"]].map(([v, label]) => (
          <Link key={v} href={"/recipes" + qs({ q, time: v })} className={chip(time === v)}>{label}</Link>
        ))}
      </nav>

      {list.length === 0 && <p className="empty">没有找到食谱</p>}
      <ul className="grid gap-3 sm:grid-cols-2">
        {list.map((r) => (
          <li key={r.id}>
            <Link href={"/recipes/" + r.id} className="block h-full rounded-3xl bg-white p-4 shadow-md">
              <div className="row">
                <p className="font-semibold">{r.title}</p>
                {r.cookTime !== null && <span className="muted shrink-0">⏱ {r.cookTime} 分钟</span>}
              </div>
              {r.summary && <p className="mt-1 text-sm text-stone-500">{r.summary}</p>}
              <p className="mt-2 line-clamp-1 text-xs text-stone-400">🥬 {r.ingredients.map((x) => x.ingredient.name).join("、")}</p>
              {r.symptoms.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {r.symptoms.map((s) => <span key={s.name} className="pill bg-rose-50 text-rose-600">{s.name}</span>)}
                </div>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
