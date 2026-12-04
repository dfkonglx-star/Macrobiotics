import Link from "next/link";
import { prisma, requireUser, adminEmails } from "@/lib/server";
import { ROLE_LABEL, STATUS_LABEL, chip, fmtDate } from "@/lib/utils";
import PageHeader from "@/components/PageHeader";
import UserControls from "@/components/UserControls";

const TABS = [
  ["PENDING", "待审批"],
  ["ACTIVE", "已通过"],
  ["REJECTED", "已拒绝 / 停用"],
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
      <PageHeader title="用户管理" sub="管理员：全部权限 · 编辑：直接新增/修改资料 · 用户：查看资料，新增/修改要申请" />
      <nav className="flex gap-2 overflow-x-auto">
        {TABS.map(([k, label]) => (
          <Link key={k} href={"/admin/users?tab=" + k} className={chip(tab === k)}>{label} ({count(k)})</Link>
        ))}
      </nav>
      <form key={q} className="flex gap-2">
        <input type="hidden" name="tab" value={tab} />
        <input name="q" defaultValue={q} placeholder="搜索名字或邮箱" />
        <button className="h-11 shrink-0 rounded-xl bg-emerald-700 px-5 font-medium text-white">搜索</button>
      </form>

      {users.length === 0 && <p className="empty">没有用户</p>}
      <ul className="space-y-2">
        {users.map((u) => (
          <li key={u.email} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {u.image ? <img src={u.image} alt="" className="h-10 w-10 rounded-full" /> : <div className="h-10 w-10 rounded-full bg-stone-100" />}
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">
                {u.name || "（无名字）"}
                <span className="pill ml-2 bg-stone-100 text-stone-600">{ROLE_LABEL[u.role]}</span>
                <span className={"pill ml-1 " + STATUS_CLS[u.status]}>{STATUS_LABEL[u.status]}</span>
              </p>
              <p className="muted truncate">{u.email} · {fmtDate(u.createdAt)} 加入</p>
            </div>
            {u.email === me.email ? (
              <span className="muted">你自己</span>
            ) : fixed.includes(u.email) ? (
              <span className="muted">固定管理员</span>
            ) : (
              <UserControls email={u.email} role={u.role} status={u.status} />
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}
