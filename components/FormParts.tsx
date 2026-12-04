"use client";

// Bits shared by the ingredient and recipe forms

// Users only: why they ask for this change
export function RequestNote({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <section className="card space-y-3 border border-amber-200 bg-amber-50/50">
      <p className="text-sm text-amber-700">📝 你的新增 / 修改需要管理员审批后才会生效。提交后可以在「我的申请」里查看或撤回。</p>
      <label>
        申请说明（可选）
        <textarea rows={2} value={value} onChange={(e) => onChange(e.target.value)} placeholder="例如：资料来源、修改原因" />
      </label>
    </section>
  );
}

// Sticky save button at the bottom of the screen
export function SubmitBar({ busy, direct, onSave }: { busy: boolean; direct: boolean; onSave: () => void }) {
  return (
    <div className="sticky bottom-0 -mx-4 bg-gradient-to-t from-stone-50 via-stone-50 to-transparent px-4 pb-4 pt-6">
      <button onClick={onSave} disabled={busy} className="btn py-3.5 shadow-lg">
        {busy ? "提交中…" : direct ? "保存" : "提交申请"}
      </button>
    </div>
  );
}
