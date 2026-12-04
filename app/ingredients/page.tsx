import Link from "next/link";
import { prisma, requireUser } from "@/lib/server";
import { ELEMENTS, YY_GROUPS, canEdit, chip, qs } from "@/lib/utils";
import PageHeader from "@/components/PageHeader";
import { YYBadge, Elements } from "@/components/YinYang";

type SP = Promise<Record<string, string | undefined>>;

export default async function IngredientsPage({ searchParams }: { searchParams: SP }) {
  const me = await requireUser();
  const sp = await searchParams;
  const q = (sp.q || "").trim().slice(0, 50);
  const yy = sp.yy || "";
  const el = ELEMENTS.includes(sp.el || "") ? sp.el! : "";

  const where: any = {};
  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { alias: { contains: q, mode: "insensitive" } },
      { functions: { contains: q, mode: "insensitive" } },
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
        title="食材库"
        sub={`共 ${list.length} 个${list.length === 500 ? "（只显示前 500 个）" : ""}`}
        action={<Link href="/ingredients/new" className="link-btn">+ {canEdit(me.role) ? "新增" : "申请新增"}</Link>}
      />

      <form key={q} className="flex gap-2">
        {yy && <input type="hidden" name="yy" value={yy} />}
        {el && <input type="hidden" name="el" value={el} />}
        <input name="q" defaultValue={q} placeholder="搜索名称、别名或功效" />
        <button className="h-11 shrink-0 rounded-xl bg-emerald-700 px-5 font-medium text-white">搜索</button>
      </form>

      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4">
        <Link href={link({ yy: "" })} className={chip(!yy)}>全部阴阳</Link>
        {YY_GROUPS.map((x) => (
          <Link key={x.key} href={link({ yy: x.key })} className={chip(yy === x.key)}>{x.label}</Link>
        ))}
        <Link href={link({ yy: "none" })} className={chip(yy === "none")}>未设置</Link>
      </nav>
      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4">
        <Link href={link({ el: "" })} className={chip(!el)}>全部五行</Link>
        {ELEMENTS.map((x) => (
          <Link key={x} href={link({ el: x })} className={chip(el === x)}>{x}</Link>
        ))}
      </nav>

      {list.length === 0 && <p className="empty">没有找到食材</p>}
      <ul className="grid gap-3 sm:grid-cols-2">
        {list.map((i) => (
          <li key={i.id}>
            <Link href={"/ingredients/" + i.id} className="block h-full rounded-3xl bg-white p-4 shadow-md">
              <div className="row">
                <p className="font-semibold">
                  {i.name}
                  {i.alias && <span className="ml-1.5 text-xs font-normal text-stone-400">{i.alias}</span>}
                </p>
                <span className="muted shrink-0">{i._count.recipes} 个食谱</span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <YYBadge level={i.yinYang} />
                <Elements list={i.elements} />
              </div>
              {i.functions && <p className="mt-2 line-clamp-2 text-sm text-stone-500">{i.functions}</p>}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
