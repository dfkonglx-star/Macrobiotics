import Link from "next/link";
import { prisma, requireUser, adminEmails } from "@/lib/server";
import { ROLE_LABEL, STATUS_LABEL, chip, fmtDate } from "@/lib/utils";
import { getT } from "@/lib/lang";
import PageHeader from "@/components/PageHeader";
import UserControls from "@/components/UserControls";

const TABS = [
  ["PENDING", "待审批", "Pending"],
  ["ACTIVE", "已通过", "Approved"],
  ["REJECTED", "已拒绝 / 停用", "Rejected / disabled"],
];
const STATUS_CLS: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-700",
  ACTIVE: "bg-emerald-50 text-emerald-700",
  REJECTED: "bg-rose-50 text-rose-600",
};

// Admin: approve new accounts, set roles (several admins / editors allowed)
export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  const me = await requireUser("ADMIN");
  const sp = await searchParams;
  const { lang, t } = await getT();
  const tab = TABS.some(([k]) => k === sp.tab) ? sp.tab! : "PENDING";
  const q = (sp.q || "").trim();

  const where: any = { status: tab };
  if (q) where.OR = [{ email: { contains: q, mode: "insensitive" } }, { name: { contains: q, mode: "insensitive" } }];
  const [users, counts] = await Promise.all([
    prisma.user.findMany({ where, orderBy: [{ role: "asc" }, { createdAt: "desc" }], take: 300 }),
    prisma.user.groupBy({ by: ["status"], _count: true }),
  ]);
  const count = (s: string) => counts.find((c) => c.status === s)?._count || 0;
  const fixed = adminEmails();

  return (
    <main className="page">
      <PageHeader
        title={t("用户管理", "Users")}
        sub={t(
          "管理员：全部权限 · 编辑：直接新增/修改资料 · 用户：查看资料，新增/修改要申请",
          "Admin: everything · Editor: adds and edits data directly · User: views data, additions and edits need approval",
        )}
      />
      <nav className="flex gap-2 overflow-x-auto">
        {TABS.map(([k, zh, en]) => (
          <Link key={k} href={"/admin/users?tab=" + k} className={chip(tab === k)}>{t(zh, en)} ({count(k)})</Link>
        ))}
      </nav>
      <form key={q} className="flex gap-2">
        <input type="hidden" name="tab" value={tab} />
        <input name="q" defaultValue={q} placeholder={t("搜索名字或邮箱", "Search name or email")} />
        <button className="h-11 shrink-0 rounded-xl bg-emerald-700 px-5 font-medium text-white">{t("搜索", "Search")}</button>
      </form>

      {users.length === 0 && <p className="empty">{t("没有用户", "No users")}</p>}
      <ul className="space-y-2">
        {users.map((u) => (
          <li key={u.email} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {u.image ? <img src={u.image} alt="" className="h-10 w-10 rounded-full" /> : <div className="h-10 w-10 rounded-full bg-stone-100" />}
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">
                {u.name || t("（无名字）", "(no name)")}
                <span className="pill ml-2 bg-stone-100 text-stone-600">{ROLE_LABEL[u.role][lang]}</span>
                <span className={"pill ml-1 " + STATUS_CLS[u.status]}>{STATUS_LABEL[u.status][lang]}</span>
              </p>
              <p className="muted truncate">{u.email} · {t(`${fmtDate(u.createdAt)} 加入`, `joined ${fmtDate(u.createdAt)}`)}</p>
            </div>
            {u.email === me.email ? (
              <span className="muted">{t("你自己", "You")}</span>
            ) : fixed.includes(u.email) ? (
              <span className="muted">{t("固定管理员", "Fixed admin")}</span>
            ) : (
              <UserControls email={u.email} role={u.role} status={u.status} />
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}
