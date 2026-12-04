"use client";

import { ROLES, ROLE_LABEL, api } from "@/lib/utils";
import { useAction } from "@/lib/useAction";
import { useLang } from "./LangProvider";

// Admin: role dropdown + approve / reject / disable / restore buttons for one user
export default function UserControls({ email, role, status }: { email: string; role: string; status: string }) {
  const { busy, run } = useAction();
  const { lang, t } = useLang();
  const patch = (data: object, msg: string) => run(() => api("/api/users", "PATCH", { email, ...data }), msg);
  const btn = "rounded-full px-3.5 py-1.5 text-xs font-medium disabled:opacity-50 ";

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <select value={role} disabled={busy} onChange={(e) => patch({ role: e.target.value }, t("角色已更新", "Role updated"))} className="h-9 w-auto text-sm">
        {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r][lang]}</option>)}
      </select>
      {status === "PENDING" && (
        <>
          <button disabled={busy} onClick={() => patch({ status: "REJECTED" }, t("已拒绝", "Rejected"))} className={btn + "bg-rose-50 text-rose-600"}>{t("拒绝", "Reject")}</button>
          <button disabled={busy} onClick={() => patch({ status: "ACTIVE" }, t("已通过", "Approved"))} className={btn + "bg-emerald-700 text-white"}>✓ {t("通过", "Approve")}</button>
        </>
      )}
      {status === "ACTIVE" && (
        <button disabled={busy} onClick={() => confirm(t(`停用 ${email}？对方将无法再使用网站`, `Disable ${email}? They will no longer be able to use the site`)) && patch({ status: "REJECTED" }, t("已停用", "Disabled"))} className={btn + "bg-stone-100 text-stone-500"}>
          {t("停用", "Disable")}
        </button>
      )}
      {status === "REJECTED" && (
        <button disabled={busy} onClick={() => patch({ status: "ACTIVE" }, t("已恢复", "Restored"))} className={btn + "bg-emerald-50 text-emerald-700"}>{t("恢复", "Restore")}</button>
      )}
    </div>
  );
}
