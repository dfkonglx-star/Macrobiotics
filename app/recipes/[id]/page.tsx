import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma, requireUser } from "@/lib/server";
import { ELEMENTS, ELEMENT_STYLE, YIN_YANG, canEdit, yyGroup } from "@/lib/utils";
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
    select: { id: true, title: true },
    take: 6,
  });

  const facts = [
    r.cookTime !== null && `⏱ ${r.cookTime} 分钟`,
    r.servings !== null && `🍽 ${r.servings} 人份`,
    r.difficulty && `📶 ${r.difficulty}`,
  ].filter(Boolean);

  return (
    <main className="page">
      <PageHeader
        title={r.title}
        back="/recipes"
        backLabel="食谱"
        sub={r.summary}
        action={
          <>
            <Link href={`/recipes/${r.id}/edit`} className="link-btn">✏️ {editor ? "编辑" : "申请修改"}</Link>
            {editor && (
              <ActionButton
                url={"/api/recipes/" + r.id}
                method="DELETE"
                confirm={`删除食谱「${r.title}」？`}
                okMsg="已删除"
                goTo="/recipes"
                className="rounded-full bg-rose-50 px-3.5 py-1.5 text-xs font-medium text-rose-600"
              >
                删除
              </ActionButton>
            )}
          </>
        }
      />

      {facts.length > 0 && <p className="flex gap-4 text-sm text-stone-500">{facts.map((f) => <span key={String(f)}>{f}</span>)}</p>}

      {r.symptoms.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm text-stone-500">适用：</span>
          {r.symptoms.map((s) => (
            <Link key={s.id} href={"/symptoms?q=" + encodeURIComponent(s.name)} className="pill bg-rose-50 text-rose-600">
              {s.name}
            </Link>
          ))}
        </div>
      )}

      <section className="card">
        <h2>食材</h2>
        <ul className="mt-2 divide-y divide-stone-100">
          {r.ingredients.map((x) => (
            <li key={x.id}>
              <Link href={"/ingredients/" + x.ingredientId} className="row py-2.5">
                <span className="flex items-center gap-2">
                  <span className="font-medium text-emerald-800">{x.ingredient.name}</span>
                  <YYBadge level={x.ingredient.yinYang} />
                </span>
                <span className="shrink-0 text-sm text-stone-500">{x.amount}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>做法</h2>
        <ol className="mt-3 space-y-3">
          {r.steps.map((s, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-sm font-bold text-white">{i + 1}</span>
              <p className="prose-line pt-0.5">{s}</p>
            </li>
          ))}
        </ol>
      </section>

      {(r.functions || r.cautions || r.tips) && (
        <section className="card space-y-4">
          {r.functions && (
            <div>
              <h2>功效</h2>
              <p className="prose-line mt-1">{r.functions}</p>
            </div>
          )}
          {r.cautions && (
            <div className="rounded-2xl bg-amber-50 p-3">
              <h2 className="text-amber-800">⚠️ 禁忌 / 注意</h2>
              <p className="prose-line mt-1">{r.cautions}</p>
            </div>
          )}
          {r.tips && (
            <div>
              <h2>💡 小贴士</h2>
              <p className="prose-line mt-1">{r.tips}</p>
            </div>
          )}
        </section>
      )}

      {/* Balance of the dish */}
      <section className="card space-y-4">
        <div>
          <div className="row mb-2">
            <h2>整体阴阳</h2>
            <span className="text-sm text-stone-500">
              {avg === null ? "食材未设置阴阳" : `偏${yyGroup(Math.round(avg))} · 接近${YIN_YANG[Math.round(avg)].name}`}
            </span>
          </div>
          <YYScale level={avg} />
          {avg !== null && levels.length < r.ingredients.length && (
            <p className="muted mt-1">按 {levels.length}/{r.ingredients.length} 个已设置阴阳的食材计算</p>
          )}
        </div>
        <div className="row">
          <h2>五行</h2>
          <span className="flex gap-1">
            {ELEMENTS.map((e) => (
              <span key={e} className={"pill " + (covered.has(e) ? ELEMENT_STYLE[e] : "bg-stone-50 text-stone-300")}>{e}</span>
            ))}
          </span>
        </div>
      </section>

      {similar.length > 0 && (
        <section>
          <h2 className="mb-2">相关食谱</h2>
          <div className="flex flex-wrap gap-2">
            {similar.map((s) => (
              <Link key={s.id} href={"/recipes/" + s.id} className="rounded-full bg-white px-3.5 py-1.5 text-sm text-emerald-800 shadow-sm">
                {s.title}
              </Link>
            ))}
          </div>
        </section>
      )}
      <p className="muted">最后更新：{r.updatedAt.toLocaleDateString("zh-CN")}</p>
    </main>
  );
}
