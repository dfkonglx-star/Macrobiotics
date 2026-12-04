import Link from "next/link";
import { prisma, requireUser } from "@/lib/server";
import { ELEMENTS, YY_GROUPS, canEdit, chip, elementLabel, pick, qs } from "@/lib/utils";
import { getT } from "@/lib/lang";
import PageHeader from "@/components/PageHeader";
import { YYBadge, Elements } from "@/components/YinYang";

type SP = Promise<Record<string, string | undefined>>;

export default async function IngredientsPage({ searchParams }: { searchParams: SP }) {
  const me = await requireUser();
  const sp = await searchParams;
  const { lang, t } = await getT();
  const q = (sp.q || "").trim().slice(0, 50);
  const yy = sp.yy || "";
  const el = ELEMENTS.includes(sp.el || "") ? sp.el! : "";

  const where: any = {};
  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { nameEn: { contains: q, mode: "insensitive" } },
      { alias: { contains: q, mode: "insensitive" } },
      { functions: { contains: q, mode: "insensitive" } },
      { functionsEn: { contains: q, mode: "insensitive" } },
    ];
  }
  const g = YY_GROUPS.find((x) => x.key === yy);
  if (g) where.yinYang = { gte: g.from, lte: g.to };
  if (yy === "none") where.yinYang = null;
  if (el) where.elements = { has: el };

  const list = await prisma.ingredient.findMany({
    where,
    orderBy: [{ yinYang: { sort: "asc", nulls: "last" } }, { name: "asc" }],
    take: 500,
    include: { _count: { select: { recipes: true } } },
  });

  const link = (p: Record<string, string>) => "/ingredients" + qs({ q, yy, el, ...p });

  return (
    <main className="page">
      <PageHeader
        title={t("食材库", "Ingredients")}
        sub={t(`共 ${list.length} 个`, `${list.length} in total`) + (list.length === 500 ? t("（只显示前 500 个）", " (showing the first 500)") : "")}
        action={<Link href="/ingredients/new" className="link-btn">+ {canEdit(me.role) ? t("新增", "Add") : t("申请新增", "Suggest new")}</Link>}
      />

      <form key={q} className="flex gap-2">
        {yy && <input type="hidden" name="yy" value={yy} />}
        {el && <input type="hidden" name="el" value={el} />}
        <input name="q" defaultValue={q} placeholder={t("搜索名称、别名或功效", "Search name, alias or benefits")} />
        <button className="h-11 shrink-0 rounded-xl bg-emerald-700 px-5 font-medium text-white">{t("搜索", "Search")}</button>
      </form>

      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4">
        <Link href={link({ yy: "" })} className={chip(!yy)}>{t("全部阴阳", "All yin-yang")}</Link>
        {YY_GROUPS.map((x) => (
          <Link key={x.key} href={link({ yy: x.key })} className={chip(yy === x.key)}>{x.label[lang]}</Link>
        ))}
        <Link href={link({ yy: "none" })} className={chip(yy === "none")}>{t("未设置", "Not set")}</Link>
      </nav>
      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4">
        <Link href={link({ el: "" })} className={chip(!el)}>{t("全部五行", "All elements")}</Link>
        {ELEMENTS.map((x) => (
          <Link key={x} href={link({ el: x })} className={chip(el === x)}>{elementLabel(x, lang)}</Link>
        ))}
      </nav>

      {list.length === 0 && <p className="empty">{t("没有找到食材", "No ingredients found")}</p>}
      <ul className="grid gap-3 sm:grid-cols-2">
        {list.map((i) => (
          <li key={i.id}>
            <Link href={"/ingredients/" + i.id} className="block h-full rounded-3xl bg-white p-4 shadow-md">
              <div className="row">
                <p className="font-semibold">
                  {pick(lang, i.name, i.nameEn)}
                  {/* The other language's name, then the alias, as a small hint */}
                  <span className="ml-1.5 text-xs font-normal text-stone-400">
                    {[lang === "en" ? (i.nameEn ? i.name : "") : i.nameEn, i.alias].filter(Boolean).join(" · ")}
                  </span>
                </p>
                <span className="muted shrink-0">{t(`${i._count.recipes} 个食谱`, `${i._count.recipes} recipe${i._count.recipes === 1 ? "" : "s"}`)}</span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <YYBadge level={i.yinYang} />
                <Elements list={i.elements} />
              </div>
              {(i.functions || i.functionsEn) && <p className="mt-2 line-clamp-2 text-sm text-stone-500">{pick(lang, i.functions, i.functionsEn)}</p>}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
