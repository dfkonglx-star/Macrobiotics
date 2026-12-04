"use client";

import { ROLES, ROLE_LABEL, api } from "@/lib/utils";
import { useAction } from "@/lib/useAction";

// Admin: role dropdown + approve / reject / disable / restore buttons for one user
export default function UserControls({ email, role, status }: { email: string; role: string; status: string }) {
  const { busy, run } = useAction();
  const patch = (data: object, msg: string) => run(() => api("/api/users", "PATCH", { email, ...data }), msg);
  const btn = "rounded-full px-3.5 py-1.5 text-xs font-medium disabled:opacity-50 ";

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <select value={role} disabled={busy} onChange={(e) => patch({ role: e.target.value }, "角色已更新")} className="h-9 w-auto text-sm">
        {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
      </select>
      {status === "PENDING" && (
        <>
          <button disabled={busy} onClick={() => patch({ status: "REJECTED" }, "已拒绝")} className={btn + "bg-rose-50 text-rose-600"}>拒绝</button>
          <button disabled={busy} onClick={() => patch({ status: "ACTIVE" }, "已通过")} className={btn + "bg-emerald-700 text-white"}>✓ 通过</button>
        </>
      )}
      {status === "ACTIVE" && (
        <button disabled={busy} onClick={() => confirm(`停用 ${email}？对方将无法再使用网站`) && patch({ status: "REJECTED" }, "已停用")} className={btn + "bg-stone-100 text-stone-500"}>
          停用
        </button>
      )}
      {status === "REJECTED" && (
        <button disabled={busy} onClick={() => patch({ status: "ACTIVE" }, "已恢复")} className={btn + "bg-emerald-50 text-emerald-700"}>恢复</button>
      )}
    </div>
  );
}
