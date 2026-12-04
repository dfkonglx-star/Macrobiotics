import { prisma, apiUser, handle, readBody, error, approveRequest, revertRequest } from "@/lib/server";
import { hasRole } from "@/lib/utils";

type Ctx = { params: Promise<{ id: string }> };

// body: { op: "withdraw" | "approve" | "reject" | "revert", note? }
// withdraw = the requester takes back a pending request; the others are admin only
export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  const me = await apiUser();
  if (me instanceof Response) return me;
  const body = await readBody(req);
  const op = body?.op;
  const note = String(body?.note || "").trim().slice(0, 500);

  return handle(async () => {
    if (op === "withdraw") {
      const { count } = await prisma.changeRequest.updateMany({
        where: { id, userEmail: me.email, status: "PENDING" },
        data: { status: "WITHDRAWN", reviewedAt: new Date() },
      });
      if (count === 0) return error("只能撤回自己还在等待审批的申请", "You can only withdraw your own requests that are still pending");
      return Response.json({ ok: true });
    }

    if (!hasRole(me.role, "ADMIN")) return error("只有管理员可以审批", "Only admins can review requests", 403);

    if (op === "approve") return Response.json({ targetId: await approveRequest(id, me.email, note) });
    if (op === "revert") {
      await revertRequest(id, me.email, note);
      return Response.json({ ok: true });
    }
    if (op === "reject") {
      const { count } = await prisma.changeRequest.updateMany({
        where: { id, status: "PENDING" },
        data: { status: "REJECTED", reviewer: me.email, reviewNote: note, reviewedAt: new Date() },
      });
      if (count === 0) return error("这个申请已经处理过了", "This request has already been handled");
      return Response.json({ ok: true });
    }
    return error("未知操作", "Unknown action");
  });
}
