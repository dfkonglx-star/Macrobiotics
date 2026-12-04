import Link from "next/link";
import { getT } from "@/lib/lang";
import LangSwitch from "./LangSwitch";

// Sub-page header: back link, language switch (+ optional actions), title
export default async function PageHeader(props: { title: string; back?: string; backLabel?: string; action?: React.ReactNode; sub?: React.ReactNode }) {
  const { t } = await getT();
  return (
    <header>
      <div className="row">
        <Link href={props.back || "/"} className="text-sm text-emerald-700">
          ← {props.backLabel || t("首页", "Home")}
        </Link>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {props.action}
          <LangSwitch />
        </div>
      </div>
      <h1 className="mt-4">{props.title}</h1>
      {props.sub && <div className="mt-1 text-sm text-stone-500">{props.sub}</div>}
    </header>
  );
}
