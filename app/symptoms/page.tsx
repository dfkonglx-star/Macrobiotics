import Link from "next/link";
import { prisma, requireUser } from "@/lib/server";
import PageHeader from "@/components/PageHeader";
import { YYBadge } from "@/components/YinYang";

type SP = Promise<Record<string, string | undefined>>;
const recipeSelect = { id: true, title: true, summary: true, functions: true, symptoms: { select: { name: true } } };

// 对症查询: 喉咙痛 → recipes tagged with that symptom (+ recipes / ingredients whose 功效 mention it)
export default async function SymptomsPage({ searchParams }: { searchParams: SP }) {
  await requireUser();
  const q = ((await searchParams).q || "").trim().slice(0, 50);

  // Few hundred rows at most, so match in JS: "喉咙" finds 喉咙痛, and "我喉咙痛" also finds 喉咙痛
  const all = await prisma.symptom.findMany({ include: { _count: { select: { recipes: true } } }, orderBy: { name: "asc" } });
  const matched = q ? all.filter((s) => s.name.includes(q) || q.includes(s.name)) : [];

  let tagged: any[] = [];
  let mentioned: any[] = [];
  let ingredients: any[] = [];
  if (q) {
    tagged = await prisma.recipe.findMany({
      where: { symptoms: { some: { id: { in: matched.map((s) => s.id) } } } },
      select: recipeSelect,
      orderBy: { title: "asc" },
    });
    mentioned = await prisma.recipe.findMany({
      where: { id: { notIn: tagged.map((r) => r.id) }, functions: { contains: q, mode: "insensitive" } },
      select: recipeSelect,
      take: 20,
    });
    ingredients = await prisma.ingredient.findMany({
      where: { functions: { contains: q, mode: "insensitive" } },
      select: { id: true, name: true, yinYang: true },
      take: 30,
    });
  }

  return (
    <main className="page">
      <PageHeader title="对症查询" sub="输入症状或不适，找到对应的食疗食谱" />

      <form key={q} className="flex gap-2">
        <input name="q" defaultValue={q} placeholder="例如：喉咙痛、失眠、手脚冰冷" autoFocus={!q} />
        <button className="h-11 shrink-0 rounded-xl bg-emerald-700 px-5 font-medium text-white">查询</button>
      </form>

      {/* All symptoms as quick links */}
      {all.length > 0 && (
        <details open={!q} className="card">
          <summary className="cursor-pointer text-sm font-medium text-stone-600">全部症状（{all.length}）</summary>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {all.map((s) => (
              <Link
                key={s.id}
                href={"/symptoms?q=" + encodeURIComponent(s.name)}
                className={"pill " + (matched.some((m) => m.id === s.id) ? "bg-rose-600 text-white" : "bg-rose-50 text-rose-600")}
              >
                {s.name} <span className="opacity-60">{s._count.recipes}</span>
              </Link>
            ))}
          </div>
        </details>
      )}

      {q && (
        <>
          <section>
            <h2 className="mb-3">
              对应的食谱 <span className="text-sm font-normal text-stone-400">（{tagged.length}）</span>
            </h2>
            {tagged.length === 0 && <p className="empty">没有标记「{q}」的食谱</p>}
            <RecipeList list={tagged} />
          </section>

          {mentioned.length > 0 && (
            <section>
              <h2 className="mb-3">功效里提到「{q}」的食谱</h2>
              <RecipeList list={mentioned} />
            </section>
          )}

          {ingredients.length > 0 && (
            <section>
              <h2 className="mb-3">功效相关的食材</h2>
              <div className="flex flex-wrap gap-2">
                {ingredients.map((i) => (
                  <Link key={i.id} href={"/ingredients/" + i.id} className="flex items-center gap-2 rounded-full bg-white py-1 pl-3.5 pr-1.5 text-sm shadow-sm">
                    {i.name}
                    <YYBadge level={i.yinYang} />
                  </Link>
                ))}
              </div>
            </section>
          )}
        </>
      )}
      <p className="muted">本资料仅供饮食参考，不能代替医生的诊断和治疗。</p>
    </main>
  );
}

function RecipeList({ list }: { list: { id: string; title: string; summary: string; functions: string; symptoms: { name: string }[] }[] }) {
  return (
    <ul className="space-y-2">
      {list.map((r) => (
        <li key={r.id}>
          <Link href={"/recipes/" + r.id} className="block rounded-2xl bg-white p-4 shadow-sm">
            <p className="font-semibold text-emerald-800">{r.title} →</p>
            {(r.summary || r.functions) && <p className="mt-1 line-clamp-2 text-sm text-stone-500">{r.summary || r.functions}</p>}
            <div className="mt-2 flex flex-wrap gap-1">
              {r.symptoms.map((s) => <span key={s.name} className="pill bg-rose-50 text-rose-600">{s.name}</span>)}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
