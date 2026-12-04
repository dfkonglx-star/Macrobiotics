"use client";

import { useLang } from "./LangProvider";

// Bits shared by the ingredient and recipe forms

// Users only: why they ask for this change
export function RequestNote({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { t } = useLang();
  return (
    <section className="card space-y-3 border border-amber-200 bg-amber-50/50">
      <p className="text-sm text-amber-700">
        📝{" "}
        {t(
          "你的新增 / 修改需要管理员审批后才会生效。提交后可以在「我的申请」里查看或撤回。",
          "Your addition or edit takes effect after an admin approves it. You can check or withdraw it under “My requests”.",
        )}
      </p>
      <label>
        {t("申请说明（可选）", "Note (optional)")}
        <textarea rows={2} value={value} onChange={(e) => onChange(e.target.value)} placeholder={t("例如：资料来源、修改原因", "e.g. your source, or why you're changing it")} />
      </label>
    </section>
  );
}

// Sticky save button at the bottom of the screen
export function SubmitBar({ busy, direct, onSave }: { busy: boolean; direct: boolean; onSave: () => void }) {
  const { t } = useLang();
  return (
    <div className="sticky bottom-0 -mx-4 bg-gradient-to-t from-stone-50 via-stone-50 to-transparent px-4 pb-4 pt-6">
      <button onClick={onSave} disabled={busy} className="btn py-3.5 shadow-lg">
        {busy ? t("提交中…", "Saving…") : direct ? t("保存", "Save") : t("提交申请", "Submit request")}
      </button>
    </div>
  );
}

// An English input under a Chinese one: smaller label, marked optional
export function EnLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="rounded bg-sky-50 px-1.5 py-px text-[10px] font-bold text-sky-700">EN</span>
      {children}
    </span>
  );
}
