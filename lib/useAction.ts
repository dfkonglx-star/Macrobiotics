"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

// Runs a save/delete: sets busy, shows a toast, refreshes the page data. run() returns the result, or undefined on error
export function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function run<T>(fn: () => Promise<T>, okMsg: string): Promise<T | undefined> {
    setBusy(true);
    try {
      const res = await fn();
      toast.success(okMsg);
      router.refresh();
      return res;
    } catch (e: any) {
      toast.error(e.message || "出错了");
      return undefined;
    } finally {
      setBusy(false);
    }
  }

  return { busy, run };
}
