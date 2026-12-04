import Link from "next/link";
import { ACTION_LABEL, FIELD_LABEL, KIND_LABEL, REQ_STATUS, fieldText, fmtDate, pick } from "@/lib/utils";
import { getT } from "@/lib/lang";

export type Req = {
  id: string;
  kind: string;
  action: string;
  targetId: string | null;
  data: any;
  before: any;
  note: string;
  status: string;
  userEmail: string;
  reviewNote: string;
  createdAt: Date;
};

// One request: what / who / status, the changed fields (base → data), and action buttons (children).
// base = the data it is compared with: current data for a pending edit, the old data for an approved one, null for "add"
export default async function RequestCard({ r, base, who, children }: { r: Req; base: any; who?: string; children?: React.ReactNode }) {
  const { lang, t } = await getT();
  const st = REQ_STATUS[r.status];
  const name = pick(lang, r.data?.name || r.data?.title, r.data?.nameEn || r.data?.titleEn);
  const href = r.targetId && r.status !== "REVERTED" ? `/${r.kind === "ingredient" ? "ingredients" : "recipes"}/${r.targetId}` : null;

  // Fields that differ (for "add": every filled-in field)
  const rows = Object.keys(FIELD_LABEL)
    .filter((k) => k in (r.data || {}))
    .map((k) => ({ k, old: base ? fieldText(k, base[k], lang) : null, now: fieldText(k, r.data[k], lang) }))
    .filter((x) => (base ? x.old !== x.now : x.now !== "—"));

  return (
    <li className="card">
      <div className="row">
        <p className="font-semibold">
          <span className="mr-1.5 text-stone-400">{ACTION_LABEL[r.action][lang]}{t("", " ")}{KIND_LABEL[r.kind][lang]}</span>
          {href ? <Link href={href} className="text-emerald-800 underline-offset-2 hover:underline">{name}</Link> : name}
        </p>
        <span className={"pill shrink-0 " + st.cls}>{st.label[lang]}</span>
      </div>
      <p className="muted mt-1">
        {who && <>{who} · </>}
        {fmtDate(r.createdAt)}
      </p>
      {r.note && <p className="mt-2 rounded-xl bg-stone-50 px-3 py-2 text-sm text-stone-600">💬 {r.note}</p>}

      <details className="mt-3" open={r.status === "PENDING"}>
        <summary className="cursor-pointer text-xs text-stone-500">
          {base ? t(`修改了 ${rows.length} 项`, `${rows.length} field(s) changed`) : t("内容", "Details")}
        </summary>
        <dl className="mt-2 space-y-2 text-sm">
          {rows.length === 0 && <p className="muted">{t("没有变化", "No changes")}</p>}
          {rows.map((x) => (
            <div key={x.k} className="grid grid-cols-[6.5rem_1fr] gap-2">
              <dt className="text-stone-400">{FIELD_LABEL[x.k][lang]}</dt>
              <dd className="whitespace-pre-line">
                {x.old !== null && <span className="block text-rose-500 line-through decoration-rose-300">{x.old}</span>}
                <span className={x.old !== null ? "text-emerald-700" : ""}>{x.now}</span>
              </dd>
            </div>
          ))}
        </dl>
      </details>

      {r.reviewNote && <p className="mt-2 text-sm text-stone-500">{t("管理员备注：", "Admin's note: ")}{r.reviewNote}</p>}
      {children && <div className="mt-3 flex flex-wrap justify-end gap-2">{children}</div>}
    </li>
  );
}
