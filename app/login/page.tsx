import { redirect } from "next/navigation";
import { signIn } from "@/auth";
import { getMe } from "@/lib/server";
import { getT } from "@/lib/lang";
import GoogleIcon from "@/components/GoogleIcon";
import LangSwitch from "@/components/LangSwitch";

export default async function LoginPage() {
  const me = await getMe();
  if (me) redirect(me.status === "ACTIVE" ? "/" : "/pending");
  const { t } = await getT();

  async function google() {
    "use server";
    await signIn("google", { redirectTo: "/" });
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-gradient-to-br from-emerald-700 via-teal-600 to-amber-400 px-6">
      <div className="relative w-full max-w-sm rounded-3xl bg-white p-8 text-center shadow-2xl">
        <div className="absolute right-4 top-4">
          <LangSwitch />
        </div>
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-3xl">☯️</div>
        <h1 className="mt-5 text-2xl">{t("食养资料库", "Macrobiotic Food Library")}</h1>
        <p className="mt-2 text-sm text-stone-500">{t("食材阴阳五行 · 食谱做法 · 对症查询", "Yin-yang & five elements · Recipes · Remedies by symptom")}</p>

        <form action={google} className="mt-8">
          <button className="flex w-full items-center justify-center gap-3 rounded-2xl border border-stone-200 bg-white px-4 py-3.5 font-medium text-stone-700 shadow-sm transition hover:bg-stone-50 active:scale-[0.98]">
            <GoogleIcon />
            {t("使用 Google 登录", "Sign in with Google")}
          </button>
        </form>
        <p className="muted mt-4">{t("首次登录需要等待管理员审批", "New accounts need an admin's approval")}</p>
      </div>
    </main>
  );
}
