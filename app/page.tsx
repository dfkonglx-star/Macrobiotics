import Link from "next/link";
import { signOut } from "@/auth";
import { prisma, requireUser } from "@/lib/server";
import { ROLE_LABEL, hasRole } from "@/lib/utils";

export default async function Home() {
  const me = await requireUser();
  const admin = hasRole(me.role, "ADMIN");

  const [ingredientCount, recipeCount, myPending, reqPending, usersPending, recent, symptoms] = await Promise.all([
    prisma.ingredient.count(),
    prisma.recipe.count(),
    prisma.changeRequest.count({ where: { userEmail: me.email, status: "PENDING" } }),
    admin ? prisma.changeRequest.count({ where: { status: "PENDING" } }) : 0,
    admin ? prisma.user.count({ where: { status: "PENDING" } }) : 0,
    prisma.recipe.findMany({ orderBy: { updatedAt: "desc" }, take: 6, select: { id: true, title: true, summary: true } }),
    prisma.symptom.findMany({ orderBy: { recipes: { _count: "desc" } }, take: 16, select: { name: true } }),
  ]);

  const nav: [string, string, string, number?][] = [
    ["/ingredients", "🥬", `食材库 (${ingredientCount})`],
    ["/recipes", "🍲", `食谱 (${recipeCount})`],
    ["/symptoms", "🩺", "对症查询"],
    ["/requests", "📝", "我的申请", myPending],
  ];
  if (admin) {
    nav.push(["/admin/requests", "✅", "审批申请", reqPending]);
    nav.push(["/admin/users", "👥", "用户管理", usersPending]);
  }

  async function logout() {
    "use server";
    await signOut({ redirectTo: "/login" });
  }

  return (
    <main className="page">
      <header className="row">
        <div>
          <p className="text-sm text-stone-500">
            你好，{me.name || me.email} · <span className="text-emerald-700">{ROLE_LABEL[me.role]}</span>
          </p>
          <h1>食养资料库</h1>
        </div>
        <form action={logout}>
          <button className="flex items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3 text-xs text-stone-500 shadow-md">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {me.image && <img src={me.image} alt="" className="h-7 w-7 rounded-full" />}
            退出
          </button>
        </form>
      </header>

      {/* Symptom search */}
      <section className="hero">
        <p className="text-lg font-semibold">哪里不舒服？</p>
        <p className="text-sm text-emerald-100">输入症状，找到对应的食疗食谱</p>
        <form action="/symptoms" className="mt-3 flex gap-2">
          <input name="q" placeholder="例如：喉咙痛" className="border-0" />
          <button className="h-11 shrink-0 rounded-xl bg-white/20 px-4 font-medium">搜索</button>
        </form>
        {symptoms.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {symptoms.map((s) => (
              <Link key={s.name} href={"/symptoms?q=" + encodeURIComponent(s.name)} className="pill bg-white/15 text-white">
                {s.name}
              </Link>
            ))}
          </div>
        )}
      </section>

      <nav className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {nav.map(([href, icon, label, badge]) => (
          <Link key={href} href={href} className="relative flex items-center gap-3 rounded-3xl bg-white px-4 py-4 shadow-md">
            <span className="text-2xl">{icon}</span>
            <span className="text-sm font-medium text-stone-700">{label}</span>
            {!!badge && <span className="absolute right-3 top-3 rounded-full bg-rose-500 px-2 text-xs font-bold text-white">{badge}</span>}
          </Link>
        ))}
      </nav>

      <div className="grid grid-cols-2 gap-3">
        <Link href="/ingredients/new" className="dashed py-3 text-center">+ {hasRole(me.role, "EDITOR") ? "新增食材" : "申请新增食材"}</Link>
        <Link href="/recipes/new" className="dashed py-3 text-center">+ {hasRole(me.role, "EDITOR") ? "新增食谱" : "申请新增食谱"}</Link>
      </div>

      <section>
        <h2 className="mb-3">最近更新的食谱</h2>
        {recent.length === 0 && <p className="empty">还没有食谱</p>}
        <ul className="space-y-2">
          {recent.map((r) => (
            <li key={r.id}>
              <Link href={"/recipes/" + r.id} className="block rounded-2xl bg-white px-4 py-3 shadow-sm">
                <p className="font-medium">{r.title}</p>
                {r.summary && <p className="muted mt-0.5">{r.summary}</p>}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
