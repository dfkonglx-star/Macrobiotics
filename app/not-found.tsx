import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
      <div className="text-5xl">🍃</div>
      <h1>找不到这个页面</h1>
      <p className="text-sm text-stone-500">可能已经被删除了</p>
      <Link href="/" className="link-btn mt-2">回到首页</Link>
    </main>
  );
}
