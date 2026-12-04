import Link from "next/link";
import { prisma, requireUser, requestBases } from "@/lib/server";
import { chip } from "@/lib/utils";
import { getT } from "@/lib/lang";
import PageHeader from "@/components/PageHeader";
import RequestCard from "@/components/RequestCard";
import ActionButton from "@/components/ActionButton";

// Admin: approve / reject users' requests; undo approved ones
export default async function AdminRequestsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requireUser("ADMIN");
  const done = (await searchParams).tab === "done";
  const { t } = await getT();

  const list = await prisma.changeRequest.findMany({
    where: done ? { status: { not: "PENDING" } } : { status: "PENDING" },
    orderBy: done ? { reviewedAt: "desc" } : { createdAt: "asc" },
    take: 100,
  });
  const bases = await requestBases(list);
  const users = await prisma.user.findMany({ where: { email: { in: [...new Set(list.map((r) => r.userEmail))] } } });
  const nameOf = (email: string) => {
    const u = users.find((x) => x.email === email);
    return u?.name ? `${u.name} (${email})` : email;
  };
  const pendingCount = done ? await prisma.changeRequest.count({ where: { status: "PENDING" } }) : list.length;

  const btn = "rounded-full px-3.5 py-1.5 text-xs font-medium ";

  return (
    <main className="page">
      <PageHeader title={t("审批申请", "Review requests")} />
      <nav className="flex gap-2">
        <Link href="/admin/requests" className={chip(!done)}>{t("待审批", "Pending")} ({pendingCount})</Link>
        <Link href="/admin/requests?tab=done" className={chip(done)}>{t("已处理", "Handled")}</Link>
      </nav>

      {list.length === 0 && <p className="empty">{done ? t("还没有处理过的申请", "No handled requests yet") : t("没有待审批的申请 🎉", "No pending requests 🎉")}</p>}
      <ul className="space-y-3">
        {list.map((r, i) => (
          <RequestCard key={r.id} r={r} base={bases[i]} who={nameOf(r.userEmail)}>
            {r.status === "PENDING" && (
              <>
                <ActionButton url={"/api/requests/" + r.id} body={{ op: "reject" }} askNote={t("拒绝原因（可选，申请人能看到）", "Reason for rejecting (optional, the requester can see it)")} okMsg={t("已拒绝", "Rejected")} className={btn + "bg-rose-50 text-rose-600"}>
                  {t("拒绝", "Reject")}
                </ActionButton>
                <ActionButton url={"/api/requests/" + r.id} body={{ op: "approve" }} confirm={t("通过并更新资料？", "Approve and update the data?")} okMsg={t("已通过", "Approved")} className={btn + "bg-emerald-700 text-white"}>
                  ✓ {t("通过", "Approve")}
                </ActionButton>
              </>
            )}
            {r.status === "APPROVED" && (
              <ActionButton
                url={"/api/requests/" + r.id}
                body={{ op: "revert" }}
                confirm={
                  r.action === "create"
                    ? t("撤销会删除这个申请新增的条目，确定？", "Undoing deletes the item this request added. Continue?")
                    : t(
                        "撤销会把资料恢复到这次修改之前（之后的其他修改也会被覆盖），确定？",
                        "Undoing restores the data from before this edit (later edits are overwritten too). Continue?",
                      )
                }
                okMsg={t("已撤销", "Undone")}
                className={btn + "bg-stone-100 text-stone-600"}
              >
                ↩ {t("撤销这次修改", "Undo this change")}
              </ActionButton>
            )}
          </RequestCard>
        ))}
      </ul>
    </main>
  );
}
