// Shared by server and client

// ---------- Language ----------
// The chosen language is kept in the "lang" cookie (see components/LangSwitch.tsx). Chinese is the default.
export type Lang = "zh" | "en";
export type T = (zh: string, en: string) => string;
export type Label = { zh: string; en: string };

export function makeT(lang: Lang): T {
  return (zh, en) => (lang === "en" ? en : zh);
}

// A bilingual content field: the chosen language, or the other one when it is empty
export function pick(lang: Lang, zh: string | null | undefined, en: string | null | undefined) {
  return (lang === "en" ? en || zh : zh || en) || "";
}

// List separator: 喉咙痛、咳嗽  /  sore throat, cough
export function joiner(lang: Lang) {
  return lang === "en" ? ", " : "、";
}

// ---------- 阴阳 color scale ----------
// Index 0 = most 阴, 10 = most 阳. Stored in Ingredient.yinYang
export const YIN_YANG = [
  { name: "紫外线", en: "Ultraviolet", bg: "#ddd6fe", fg: "#4c1d95" },
  { name: "紫色", en: "Purple", bg: "#7e22ce", fg: "#fff" },
  { name: "蓝色", en: "Blue", bg: "#2563eb", fg: "#fff" },
  { name: "青色", en: "Cyan", bg: "#0891b2", fg: "#fff" },
  { name: "白色", en: "White", bg: "#ffffff", fg: "#334155" },
  { name: "黄色", en: "Yellow", bg: "#facc15", fg: "#422006" },
  { name: "橙色", en: "Orange", bg: "#f97316", fg: "#fff" },
  { name: "红色", en: "Red", bg: "#dc2626", fg: "#fff" },
  { name: "褐色", en: "Brown", bg: "#92400e", fg: "#fff" },
  { name: "黑色", en: "Black", bg: "#171717", fg: "#fff" },
  { name: "远红外线", en: "Far infrared", bg: "#450a0a", fg: "#fecaca" },
];

export function yyColor(level: number, lang: Lang) {
  return lang === "en" ? YIN_YANG[level].en : YIN_YANG[level].name;
}

// 0–3 阴, 4–6 中庸, 7–10 阳
export const YY_GROUPS = [
  { key: "yin", label: { zh: "阴", en: "Yin" }, from: 0, to: 3 },
  { key: "mid", label: { zh: "中庸", en: "Balanced" }, from: 4, to: 6 },
  { key: "yang", label: { zh: "阳", en: "Yang" }, from: 7, to: 10 },
];

export function yyGroup(level: number, lang: Lang) {
  return YY_GROUPS.find((g) => level >= g.from && level <= g.to)!.label[lang];
}

// e.g. "阴 · 蓝色" / "Yin · Blue"
export function yyLabel(level: number | null | undefined, lang: Lang) {
  if (level === null || level === undefined || !YIN_YANG[level]) return lang === "en" ? "Not set" : "未设置";
  return yyGroup(level, lang) + " · " + yyColor(level, lang);
}

// ---------- 五行 ----------
// Stored in Chinese (木 火 土 金 水); ELEMENT_EN is only for display
export const ELEMENTS = ["木", "火", "土", "金", "水"];
export const ELEMENT_EN: Record<string, string> = { 木: "Wood", 火: "Fire", 土: "Earth", 金: "Metal", 水: "Water" };
export function elementLabel(e: string, lang: Lang) {
  return lang === "en" ? ELEMENT_EN[e] || e : e;
}
export const ELEMENT_STYLE: Record<string, string> = {
  木: "bg-emerald-50 text-emerald-700",
  火: "bg-rose-50 text-rose-600",
  土: "bg-amber-50 text-amber-700",
  金: "bg-slate-100 text-slate-600",
  水: "bg-sky-50 text-sky-700",
};

// ---------- Roles ----------
export const ROLES = ["ADMIN", "EDITOR", "USER"];
export const ROLE_LABEL: Record<string, Label> = {
  ADMIN: { zh: "管理员", en: "Admin" },
  EDITOR: { zh: "编辑", en: "Editor" },
  USER: { zh: "用户", en: "User" },
};
export const STATUS_LABEL: Record<string, Label> = {
  PENDING: { zh: "待审批", en: "Pending" },
  ACTIVE: { zh: "已通过", en: "Approved" },
  REJECTED: { zh: "已拒绝", en: "Rejected" },
};
const RANK: Record<string, number> = { USER: 1, EDITOR: 2, ADMIN: 3 };

export function hasRole(role: string, min: string) {
  return (RANK[role] || 0) >= RANK[min];
}
// Admins and editors save directly; users send a request
export function canEdit(role: string) {
  return hasRole(role, "EDITOR");
}

// ---------- Requests ----------
export const REQ_STATUS: Record<string, { label: Label; cls: string }> = {
  PENDING: { label: { zh: "待审批", en: "Pending" }, cls: "bg-amber-50 text-amber-700" },
  APPROVED: { label: { zh: "已通过", en: "Approved" }, cls: "bg-emerald-50 text-emerald-700" },
  REJECTED: { label: { zh: "已拒绝", en: "Rejected" }, cls: "bg-rose-50 text-rose-600" },
  WITHDRAWN: { label: { zh: "已撤回", en: "Withdrawn" }, cls: "bg-slate-100 text-slate-500" },
  REVERTED: { label: { zh: "已撤销", en: "Reverted" }, cls: "bg-slate-100 text-slate-500" },
};
export const KIND_LABEL: Record<string, Label> = { ingredient: { zh: "食材", en: "ingredient" }, recipe: { zh: "食谱", en: "recipe" } };
export const ACTION_LABEL: Record<string, Label> = { create: { zh: "新增", en: "Add" }, update: { zh: "修改", en: "Edit" } };

// Stored in Chinese; DIFFICULTY_EN is only for display
export const DIFFICULTIES = ["简单", "中等", "较难"];
export const DIFFICULTY_EN: Record<string, string> = { 简单: "Easy", 中等: "Medium", 较难: "Hard" };
export function difficultyLabel(d: string, lang: Lang) {
  return lang === "en" ? DIFFICULTY_EN[d] || d : d;
}

// Field labels, used to show what a request changes (in this order)
export const FIELD_LABEL: Record<string, Label> = {
  name: { zh: "名称", en: "Name" },
  nameEn: { zh: "英文名称", en: "English name" },
  alias: { zh: "别名", en: "Alias" },
  yinYang: { zh: "阴阳", en: "Yin-yang" },
  elements: { zh: "五行", en: "Five elements" },
  title: { zh: "标题", en: "Title" },
  titleEn: { zh: "英文标题", en: "English title" },
  summary: { zh: "简介", en: "Summary" },
  summaryEn: { zh: "英文简介", en: "English summary" },
  functions: { zh: "功效", en: "Benefits" },
  functionsEn: { zh: "英文功效", en: "Benefits (English)" },
  notes: { zh: "备注", en: "Notes" },
  notesEn: { zh: "英文备注", en: "Notes (English)" },
  symptoms: { zh: "适用症状", en: "Symptoms" },
  ingredients: { zh: "食材", en: "Ingredients" },
  steps: { zh: "做法", en: "Steps" },
  stepsEn: { zh: "英文做法", en: "Steps (English)" },
  cookTime: { zh: "时间(分钟)", en: "Time (min)" },
  servings: { zh: "份量(人)", en: "Servings" },
  difficulty: { zh: "难度", en: "Difficulty" },
  cautions: { zh: "禁忌", en: "Cautions" },
  cautionsEn: { zh: "英文禁忌", en: "Cautions (English)" },
  tips: { zh: "小贴士", en: "Tips" },
  tipsEn: { zh: "英文小贴士", en: "Tips (English)" },
};

// A form field as readable text
export function fieldText(key: string, v: any, lang: Lang): string {
  if (v === null || v === undefined || v === "") return "—";
  const sep = joiner(lang);
  if (key === "yinYang") return yyLabel(v, lang);
  if (key === "elements") return (v as string[]).map((e) => elementLabel(e, lang)).join(sep) || "—";
  if (key === "difficulty") return difficultyLabel(v, lang);
  if (key === "ingredients") return (v as any[]).map((i) => i.name + (i.amount ? " " + i.amount : "")).join(sep) || "—";
  // Symptoms: { name, nameEn } (older requests: plain strings)
  if (key === "symptoms") return (v as any[]).map((s) => (typeof s === "string" ? s : s.name + (s.nameEn ? ` (${s.nameEn})` : ""))).join(sep) || "—";
  if (key === "steps" || key === "stepsEn") {
    const lines = (v as string[]).map((s, i) => (s ? `${i + 1}. ${s}` : "")).filter(Boolean);
    return lines.join("\n") || "—";
  }
  if (Array.isArray(v)) return v.join(sep) || "—";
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

// Client-side JSON fetch; throws on error (the server writes the message in the user's language)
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

// e.g. 2026/12/4  /  4 Dec 2026
export function fmtDay(d: Date, lang: Lang) {
  return d.toLocaleDateString(lang === "en" ? "en-GB" : "zh-CN", { timeZone: "Asia/Singapore", ...(lang === "en" ? { day: "numeric", month: "short", year: "numeric" } : {}) });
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
