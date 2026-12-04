import { prisma, apiUser, handle, readBody, error, adminEmails } from "@/lib/server";
import { ROLES } from "@/lib/utils";

// Admin: change a user's role and/or status. body: { email, role?, status? }
export async function PATCH(req: Request) {
  const me = await apiUser("ADMIN");
  if (me instanceof Response) return me;
  const body = await readBody(req);
  const email = String(body?.email || "").toLowerCase();

  return handle(async () => {
    if (email === me.email) return error("不能修改自己的角色或状态（避免把自己锁在外面）", "You can't change your own role or status (so you don't lock yourself out)");
    if (adminEmails().includes(email)) return error("这是 ADMIN_EMAILS 里设定的固定管理员，不能修改", "This admin is set in ADMIN_EMAILS and can't be changed");
    const data: { role?: string; status?: string } = {};
    if (body.role !== undefined) {
      if (!ROLES.includes(body.role)) return error("角色无效", "Invalid role");
      data.role = body.role;
    }
    if (body.status !== undefined) {
      if (!["ACTIVE", "REJECTED", "PENDING"].includes(body.status)) return error("状态无效", "Invalid status");
      data.status = body.status;
    }
    const { count } = await prisma.user.updateMany({ where: { email }, data });
    if (count === 0) return error("用户不存在", "User not found", 404);
    return Response.json({ ok: true });
  });
}
