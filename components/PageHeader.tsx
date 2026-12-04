import Link from "next/link";

// Sub-page header: back link (+ optional action on the right), title
export default function PageHeader(props: { title: string; back?: string; backLabel?: string; action?: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <header>
      <div className="row">
        <Link href={props.back || "/"} className="text-sm text-emerald-700">
          ← {props.backLabel || "首页"}
        </Link>
        <div className="flex flex-wrap justify-end gap-2">{props.action}</div>
      </div>
      <h1 className="mt-4">{props.title}</h1>
      {props.sub && <div className="mt-1 text-sm text-stone-500">{props.sub}</div>}
    </header>
  );
}
