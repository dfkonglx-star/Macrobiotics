import Link from "next/link";
import { signOut } from "@/auth";
import { prisma, requireUser } from "@/lib/server";
import { ROLE_LABEL, hasRole, pick } from "@/lib/utils";
import { getT } from "@/lib/lang";
import LangSwitch from "@/components/LangSwitch";

export default async function Home() {
  const me = await requireUser();
  const admin = hasRole(me.role, "ADMIN");
  const { lang, t } = await getT();

  const [ingredientCount, recipeCount, myPending, reqPending, usersPending, recent, symptoms] = await Promise.all([
    prisma.ingredient.count(),
    prisma.recipe.count(),
    prisma.changeRequest.count({ where: { userEmail: me.email, status: "PENDING" } }),
    admin ? prisma.changeRequest.count({ where: { status: "PENDING" } }) : 0,
    admin ? prisma.user.count({ where: { status: "PENDING" } }) : 0,
    prisma.recipe.findMany({ orderBy: { updatedAt: "desc" }, take: 6, select: { id: true, title: true, titleEn: true, summary: true, summaryEn: true } }),
    prisma.symptom.findMany({ orderBy: { recipes: { _count: "desc" } }, take: 16, select: { name: true, nameEn: true } }),
  ]);

  const nav: [string, string, string, number?][] = [
    ["/ingredients", "🥬", `${t("食材库", "Ingredients")} (${ingredientCount})`],
    ["/recipes", "🍲", `${t("食谱", "Recipes")} (${recipeCount})`],
    ["/symptoms", "🩺", t("对症查询", "By symptom")],
    ["/requests", "📝", t("我的申请", "My requests"), myPending],
  ];
  if (admin) {
    nav.push(["/admin/requests", "✅", t("审批申请", "Review requests"), reqPending]);
    nav.push(["/admin/users", "👥", t("用户管理", "Users"), usersPending]);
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
            {t("你好，", "Hello, ")}
            {me.name || me.email} · <span className="text-emerald-700">{ROLE_LABEL[me.role][lang]}</span>
          </p>
          <h1>{t("食养资料库", "Macrobiotic Food Library")}</h1>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2 sm:flex-row sm:items-center">
          <LangSwitch />
          <form action={logout}>
            <button className="flex items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3 text-xs text-stone-500 shadow-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {me.image && <img src={me.image} alt="" className="h-7 w-7 rounded-full" />}
              {t("退出", "Sign out")}
            </button>
          </form>
        </div>
      </header>

      {/* Symptom search */}
      <section className="hero">
        <p className="text-lg font-semibold">{t("哪里不舒服？", "How are you feeling?")}</p>
        <p className="text-sm text-emerald-100">{t("输入症状，找到对应的食疗食谱", "Type a symptom to find recipes that help")}</p>
        <form action="/symptoms" className="mt-3 flex gap-2">
          <input name="q" placeholder={t("例如：喉咙痛", "e.g. sore throat")} className="border-0" />
          <button className="h-11 shrink-0 rounded-xl bg-white/20 px-4 font-medium">{t("搜索", "Search")}</button>
        </form>
        {symptoms.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {symptoms.map((s) => (
              <Link key={s.name} href={"/symptoms?q=" + encodeURIComponent(s.name)} className="pill bg-white/15 text-white">
                {pick(lang, s.name, s.nameEn)}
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
        <Link href="/ingredients/new" className="dashed py-3 text-center">+ {hasRole(me.role, "EDITOR") ? t("新增食材", "Add ingredient") : t("申请新增食材", "Suggest an ingredient")}</Link>
        <Link href="/recipes/new" className="dashed py-3 text-center">+ {hasRole(me.role, "EDITOR") ? t("新增食谱", "Add recipe") : t("申请新增食谱", "Suggest a recipe")}</Link>
      </div>

      <section>
        <h2 className="mb-3">{t("最近更新的食谱", "Recently updated recipes")}</h2>
        {recent.length === 0 && <p className="empty">{t("还没有食谱", "No recipes yet")}</p>}
        <ul className="space-y-2">
          {recent.map((r) => (
            <li key={r.id}>
              <Link href={"/recipes/" + r.id} className="block rounded-2xl bg-white px-4 py-3 shadow-sm">
                <p className="font-medium">{pick(lang, r.title, r.titleEn)}</p>
                {(r.summary || r.summaryEn) && <p className="muted mt-0.5">{pick(lang, r.summary, r.summaryEn)}</p>}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
