import { redirect } from "next/navigation";
import { signOut } from "@/auth";
import { getMe } from "@/lib/server";
import { getT } from "@/lib/lang";
import LangSwitch from "@/components/LangSwitch";

// Signed in but not (yet) approved by an admin
export default async function PendingPage() {
  const me = await getMe();
  if (!me) redirect("/login");
  if (me.status === "ACTIVE") redirect("/");
  const rejected = me.status === "REJECTED";
  const { t } = await getT();

  async function logout() {
    "use server";
    await signOut({ redirectTo: "/login" });
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-6">
      <div className="card relative w-full max-w-sm text-center">
        <div className="absolute right-4 top-4">
          <LangSwitch />
        </div>
        <div className="text-5xl">{rejected ? "🚫" : "⏳"}</div>
        <h1 className="mt-4">{rejected ? t("申请未通过", "Not approved") : t("等待管理员审批", "Waiting for approval")}</h1>
        <p className="mt-2 text-sm text-stone-500">
          {rejected
            ? t("你的账号申请被拒绝了，如有疑问请联系管理员。", "Your account was not approved. Please contact an admin if you have questions.")
            : t("你的账号已提交，管理员通过后就可以使用。稍后刷新本页即可。", "Your account has been sent to the admins. Once one approves it you can use the site: refresh this page later.")}
        </p>
        <p className="muted mt-3">{me.email}</p>
        <div className="mt-6 flex gap-2">
          {!rejected && (
            <a href="/pending" className="btn block flex-1">
              {t("刷新", "Refresh")}
            </a>
          )}
          <form action={logout} className="flex-1">
            <button className="w-full rounded-2xl bg-stone-100 py-3 font-semibold text-stone-600">{t("退出登录", "Sign out")}</button>
          </form>
        </div>
      </div>
    </main>
  );
}
