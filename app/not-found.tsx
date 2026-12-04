import Link from "next/link";
import { getT } from "@/lib/lang";

export default async function NotFound() {
  const { t } = await getT();
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
      <div className="text-5xl">🍃</div>
      <h1>{t("找不到这个页面", "Page not found")}</h1>
      <p className="text-sm text-stone-500">{t("可能已经被删除了", "It may have been deleted")}</p>
      <Link href="/" className="link-btn mt-2">{t("回到首页", "Back to home")}</Link>
    </main>
  );
}
