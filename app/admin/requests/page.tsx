import Link from "next/link";
import { prisma, requireUser, requestBases } from "@/lib/server";
import { chip } from "@/lib/utils";
import PageHeader from "@/components/PageHeader";
import RequestCard from "@/components/RequestCard";
import ActionButton from "@/components/ActionButton";

// Admin: approve / reject users' requests; undo approved ones
export default async function AdminRequestsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requireUser("ADMIN");
  const done = (await searchParams).tab === "done";

  const list = await prisma.changeRequest.findMany({
    where: done ? { status: { not: "PENDING" } } : { status: "PENDING" },
    orderBy: done ? { reviewedAt: "desc" } : { createdAt: "asc" },
    take: 100,
  });
  const bases = await requestBases(list);
  const users = await prisma.user.findMany({ where: { email: { in: [...new Set(list.map((r) => r.userEmail))] } } });
  const nameOf = (email: string) => {
    const u = users.find((x) => x.email === email);
    return u?.name ? `${u.name}（${email}）` : email;
  };
  const pendingCount = done ? await prisma.changeRequest.count({ where: { status: "PENDING" } }) : list.length;

  const btn = "rounded-full px-3.5 py-1.5 text-xs font-medium ";

  return (
    <main className="page">
      <PageHeader title="审批申请" />
      <nav className="flex gap-2">
        <Link href="/admin/requests" className={chip(!done)}>待审批 ({pendingCount})</Link>
        <Link href="/admin/requests?tab=done" className={chip(done)}>已处理</Link>
      </nav>

      {list.length === 0 && <p className="empty">{done ? "还没有处理过的申请" : "没有待审批的申请 🎉"}</p>}
      <ul className="space-y-3">
        {list.map((r, i) => (
          <RequestCard key={r.id} r={r} base={bases[i]} who={nameOf(r.userEmail)}>
            {r.status === "PENDING" && (
              <>
                <ActionButton url={"/api/requests/" + r.id} body={{ op: "reject" }} askNote="拒绝原因（可选，申请人能看到）" okMsg="已拒绝" className={btn + "bg-rose-50 text-rose-600"}>
                  拒绝
                </ActionButton>
                <ActionButton url={"/api/requests/" + r.id} body={{ op: "approve" }} confirm="通过并更新资料？" okMsg="已通过" className={btn + "bg-emerald-700 text-white"}>
                  ✓ 通过
                </ActionButton>
              </>
            )}
            {r.status === "APPROVED" && (
              <ActionButton
                url={"/api/requests/" + r.id}
                body={{ op: "revert" }}
                confirm={r.action === "create" ? "撤销会删除这个申请新增的条目，确定？" : "撤销会把资料恢复到这次修改之前（之后的其他修改也会被覆盖），确定？"}
                okMsg="已撤销"
                className={btn + "bg-stone-100 text-stone-600"}
              >
                ↩ 撤销这次修改
              </ActionButton>
            )}
          </RequestCard>
        ))}
      </ul>
    </main>
  );
}
