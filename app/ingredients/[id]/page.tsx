import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma, requireUser } from "@/lib/server";
import { canEdit } from "@/lib/utils";
import PageHeader from "@/components/PageHeader";
import ActionButton from "@/components/ActionButton";
import { YYBadge, YYScale, Elements } from "@/components/YinYang";

export default async function IngredientPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const { id } = await params;
  const i = await prisma.ingredient.findUnique({
    where: { id },
    include: { recipes: { include: { recipe: { select: { id: true, title: true, summary: true } } } } },
  });
  if (!i) notFound();
  const editor = canEdit(me.role);
  const recipes = i.recipes.map((x) => ({ ...x.recipe, amount: x.amount })).sort((a, b) => a.title.localeCompare(b.title, "zh"));

  return (
    <main className="page">
      <PageHeader
        title={i.name}
        back="/ingredients"
        backLabel="食材库"
        sub={i.alias && "别名：" + i.alias}
        action={
          <>
            <Link href={`/ingredients/${i.id}/edit`} className="link-btn">✏️ {editor ? "编辑" : "申请修改"}</Link>
            {editor && (
              <ActionButton
                url={"/api/ingredients/" + i.id}
                method="DELETE"
                confirm={`删除食材「${i.name}」？`}
                okMsg="已删除"
                goTo="/ingredients"
                className="rounded-full bg-rose-50 px-3.5 py-1.5 text-xs font-medium text-rose-600"
              >
                删除
              </ActionButton>
            )}
          </>
        }
      />

      <section className="card space-y-4">
        <div>
          <div className="row mb-2">
            <h2>阴阳</h2>
            <YYBadge level={i.yinYang} />
          </div>
          <YYScale level={i.yinYang} />
        </div>
        <div className="row">
          <h2>五行</h2>
          {i.elements.length ? <Elements list={i.elements} /> : <span className="muted">未设置</span>}
        </div>
      </section>

      <section className="card">
        <h2>功效 / 功能</h2>
        <p className="prose-line mt-2">{i.functions || <span className="text-stone-400">暂无</span>}</p>
        {i.notes && (
          <>
            <h2 className="mt-4">备注</h2>
            <p className="prose-line mt-2">{i.notes}</p>
          </>
        )}
      </section>

      <section className="card">
        <h2>包含这个食材的食谱（{recipes.length}）</h2>
        {recipes.length === 0 && <p className="empty mt-3">还没有食谱用到它</p>}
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
      <p className="muted">最后更新：{i.updatedAt.toLocaleDateString("zh-CN")}</p>
    </main>
  );
}
