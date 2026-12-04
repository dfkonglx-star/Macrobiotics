import Link from "next/link";
import { prisma, requireUser, requestBases } from "@/lib/server";
import PageHeader from "@/components/PageHeader";
import RequestCard from "@/components/RequestCard";
import ActionButton from "@/components/ActionButton";

// The signed-in user's own add / edit requests; pending ones can be withdrawn
export default async function MyRequestsPage() {
  const me = await requireUser();
  const list = await prisma.changeRequest.findMany({ where: { userEmail: me.email }, orderBy: { createdAt: "desc" }, take: 100 });
  const bases = await requestBases(list);

  return (
    <main className="page">
      <PageHeader title="我的申请" sub="新增或修改资料的申请，管理员通过后才会生效" />
      <div className="grid grid-cols-2 gap-3">
        <Link href="/ingredients/new" className="dashed py-3 text-center">+ 申请新增食材</Link>
        <Link href="/recipes/new" className="dashed py-3 text-center">+ 申请新增食谱</Link>
      </div>
      <p className="muted">想修改已有资料：打开那个食材或食谱，点「申请修改」。</p>

      {list.length === 0 && <p className="empty">还没有申请</p>}
      <ul className="space-y-3">
        {list.map((r, i) => (
          <RequestCard key={r.id} r={r} base={bases[i]}>
            {r.status === "PENDING" && (
              <ActionButton
                url={"/api/requests/" + r.id}
                body={{ op: "withdraw" }}
                confirm="撤回这个申请？"
                okMsg="已撤回"
                className="rounded-full bg-stone-100 px-3.5 py-1.5 text-xs font-medium text-stone-600"
              >
                ↩ 撤回
              </ActionButton>
            )}
          </RequestCard>
        ))}
      </ul>
    </main>
  );
}
