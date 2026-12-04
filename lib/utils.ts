// Shared by server and client

// ---------- 阴阳 color scale ----------
// Index 0 = most 阴, 10 = most 阳. Stored in Ingredient.yinYang
export const YIN_YANG = [
  { name: "紫外线", bg: "#ddd6fe", fg: "#4c1d95" },
  { name: "紫色", bg: "#7e22ce", fg: "#fff" },
  { name: "蓝色", bg: "#2563eb", fg: "#fff" },
  { name: "青色", bg: "#0891b2", fg: "#fff" },
  { name: "白色", bg: "#ffffff", fg: "#334155" },
  { name: "黄色", bg: "#facc15", fg: "#422006" },
  { name: "橙色", bg: "#f97316", fg: "#fff" },
  { name: "红色", bg: "#dc2626", fg: "#fff" },
  { name: "褐色", bg: "#92400e", fg: "#fff" },
  { name: "黑色", bg: "#171717", fg: "#fff" },
  { name: "远红外线", bg: "#450a0a", fg: "#fecaca" },
];

// 0–3 阴, 4–6 中庸, 7–10 阳
export const YY_GROUPS = [
  { key: "yin", label: "阴", from: 0, to: 3 },
  { key: "mid", label: "中庸", from: 4, to: 6 },
  { key: "yang", label: "阳", from: 7, to: 10 },
];

export function yyGroup(level: number) {
  return YY_GROUPS.find((g) => level >= g.from && level <= g.to)!.label;
}

// e.g. "阴 · 蓝色"
export function yyLabel(level: number | null | undefined) {
  if (level === null || level === undefined || !YIN_YANG[level]) return "未设置";
  return yyGroup(level) + " · " + YIN_YANG[level].name;
}

// ---------- 五行 ----------
export const ELEMENTS = ["木", "火", "土", "金", "水"];
export const ELEMENT_STYLE: Record<string, string> = {
  木: "bg-emerald-50 text-emerald-700",
  火: "bg-rose-50 text-rose-600",
  土: "bg-amber-50 text-amber-700",
  金: "bg-slate-100 text-slate-600",
  水: "bg-sky-50 text-sky-700",
};

// ---------- Roles ----------
export const ROLES = ["ADMIN", "EDITOR", "USER"];
export const ROLE_LABEL: Record<string, string> = { ADMIN: "管理员", EDITOR: "编辑", USER: "用户" };
export const STATUS_LABEL: Record<string, string> = { PENDING: "待审批", ACTIVE: "已通过", REJECTED: "已拒绝" };
const RANK: Record<string, number> = { USER: 1, EDITOR: 2, ADMIN: 3 };

export function hasRole(role: string, min: string) {
  return (RANK[role] || 0) >= RANK[min];
}
// Admins and editors save directly; users send a request
export function canEdit(role: string) {
  return hasRole(role, "EDITOR");
}

// ---------- Requests ----------
export const REQ_STATUS: Record<string, { label: string; cls: string }> = {
  PENDING: { label: "待审批", cls: "bg-amber-50 text-amber-700" },
  APPROVED: { label: "已通过", cls: "bg-emerald-50 text-emerald-700" },
  REJECTED: { label: "已拒绝", cls: "bg-rose-50 text-rose-600" },
  WITHDRAWN: { label: "已撤回", cls: "bg-slate-100 text-slate-500" },
  REVERTED: { label: "已撤销", cls: "bg-slate-100 text-slate-500" },
};
export const KIND_LABEL: Record<string, string> = { ingredient: "食材", recipe: "食谱" };
export const ACTION_LABEL: Record<string, string> = { create: "新增", update: "修改" };

export const DIFFICULTIES = ["简单", "中等", "较难"];

// Field labels, used to show what a request changes
export const FIELD_LABEL: Record<string, string> = {
  name: "名称",
  alias: "别名",
  yinYang: "阴阳",
  elements: "五行",
  functions: "功效",
  notes: "备注",
  title: "标题",
  summary: "简介",
  symptoms: "适用症状",
  ingredients: "食材",
  steps: "做法",
  cookTime: "时间(分钟)",
  servings: "份量(人)",
  difficulty: "难度",
  cautions: "禁忌",
  tips: "小贴士",
};

// A form field as readable text
export function fieldText(key: string, v: any): string {
  if (v === null || v === undefined || v === "") return "—";
  if (key === "yinYang") return yyLabel(v);
  if (key === "ingredients") return (v as any[]).map((i) => i.name + (i.amount ? " " + i.amount : "")).join("、") || "—";
  if (key === "steps") return (v as string[]).map((s, i) => `${i + 1}. ${s}`).join("\n") || "—";
  if (Array.isArray(v)) return v.join("、") || "—";
  return String(v);
}

// Splits "喉咙痛，咳嗽 、 发烧" into ["喉咙痛", "咳嗽", "发烧"]
export function splitTags(s: string) {
  const out: string[] = [];
  for (const t of s.split(/[,，、;；\n]+/)) {
    const v = t.trim();
    if (v && !out.includes(v)) out.push(v);
  }
  return out;
}

// Client-side JSON fetch; throws on error
export async function api(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}

export function fmtDate(d: Date) {
  return new Date(d.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 16).replace("T", " ");
}

// Filter chip style
export function chip(on: boolean) {
  return "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium " + (on ? "bg-emerald-700 text-white" : "bg-white text-stone-500 shadow-sm");
}

// Builds "?a=1&b=2" from the given params, skipping empty ones
export function qs(params: Record<string, string | undefined>) {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) u.set(k, v);
  const s = u.toString();
  return s ? "?" + s : "";
}
