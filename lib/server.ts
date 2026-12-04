// Server-only helpers: auth + roles, form validation, saving ingredients / recipes, change requests
import { cache } from "react";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "./db";
import { ELEMENTS, YIN_YANG, DIFFICULTIES, hasRole } from "./utils";

export { prisma };
type Db = Prisma.TransactionClient;

// ---------- Auth ----------

export function adminEmails() {
  return (process.env.ADMIN_EMAILS || "").toLowerCase().split(/[,\s]+/).filter(Boolean);
}

// The signed-in user's row (created on first visit as PENDING USER). Emails in ADMIN_EMAILS are always active admins.
// cache(): one lookup per request even if several components ask
export const getMe = cache(async () => {
  const s = (await auth())?.user;
  if (!s?.email) return null;
  const email = s.email.toLowerCase();
  const boss = adminEmails().includes(email);

  let me = await prisma.user.upsert({
    where: { email },
    create: { email, name: s.name, image: s.image, role: boss ? "ADMIN" : "USER", status: boss ? "ACTIVE" : "PENDING" },
    update: {},
  });
  if (boss && (me.role !== "ADMIN" || me.status !== "ACTIVE")) {
    me = await prisma.user.update({ where: { email }, data: { role: "ADMIN", status: "ACTIVE" } });
  } else if (me.name !== (s.name ?? null) || me.image !== (s.image ?? null)) {
    me = await prisma.user.update({ where: { email }, data: { name: s.name, image: s.image } });
  }
  return me;
});

// Pages: signed out → /login, not approved → /pending, role too low → home
export async function requireUser(min = "USER") {
  const me = await getMe();
  if (!me) redirect("/login");
  if (me.status !== "ACTIVE") redirect("/pending");
  if (!hasRole(me.role, min)) redirect("/");
  return me;
}

// API routes: the user, or an error Response to return
export async function apiUser(min = "USER") {
  const me = await getMe();
  if (!me) return error("请先登录", 401);
  if (me.status !== "ACTIVE") return error("账号还在等待管理员审批", 403);
  if (!hasRole(me.role, min)) return error("没有权限", 403);
  return me;
}

export function error(msg: string, status = 400) {
  return Response.json({ error: msg }, { status });
}

// An error whose message is shown to the user
export class UserError extends Error {
  constructor(msg: string, public status = 400) {
    super(msg);
  }
}

// Runs an API handler; turns UserError / duplicate-name errors into JSON errors
export async function handle(fn: () => Promise<Response>) {
  try {
    return await fn();
  } catch (e: any) {
    if (e instanceof UserError) return error(e.message, e.status);
    if (e?.code === "P2002") return error("已经有同名的食材了");
    console.error(e);
    return error("服务器出错了，请稍后再试", 500);
  }
}

export async function readBody(req: Request) {
  return req.json().catch(() => null);
}

// ---------- Forms ----------
// The same shape is used by the edit pages, by requests (ChangeRequest.data / before) and for showing changes

export type IngredientForm = {
  name: string;
  alias: string;
  yinYang: number | null;
  elements: string[];
  functions: string;
  notes: string;
};

export type RecipeForm = {
  title: string;
  summary: string;
  functions: string;
  symptoms: string[];
  ingredients: { name: string; amount: string }[];
  steps: string[];
  cookTime: number | null;
  servings: number | null;
  difficulty: string;
  cautions: string;
  tips: string;
};

function text(v: unknown, max: number, label: string) {
  const s = String(v ?? "").trim();
  if (s.length > max) throw new UserError(`${label}太长了（最多 ${max} 字）`);
  return s;
}

function optInt(v: unknown, max: number, label: string) {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0 || n > max) throw new UserError(`${label}要填 0–${max} 的整数`);
  return n;
}

function list(v: unknown, maxItems: number, maxLen: number, label: string) {
  if (!Array.isArray(v)) return [];
  const out: string[] = [];
  for (const x of v) {
    const s = text(x, maxLen, label);
    if (s && !out.includes(s)) out.push(s);
  }
  if (out.length > maxItems) throw new UserError(`${label}最多 ${maxItems} 个`);
  return out;
}

// Validates a submitted ingredient; throws UserError
export function readIngredient(b: any): IngredientForm {
  if (!b || typeof b !== "object") throw new UserError("请求无效");
  const name = text(b.name, 50, "名称");
  if (!name) throw new UserError("请填写食材名称");
  const yy = b.yinYang === null || b.yinYang === undefined || b.yinYang === "" ? null : Number(b.yinYang);
  if (yy !== null && !(Number.isInteger(yy) && yy >= 0 && yy < YIN_YANG.length)) throw new UserError("阴阳选项无效");
  return {
    name,
    alias: text(b.alias, 100, "别名"),
    yinYang: yy,
    elements: ELEMENTS.filter((e) => Array.isArray(b.elements) && b.elements.includes(e)),
    functions: text(b.functions, 3000, "功效"),
    notes: text(b.notes, 3000, "备注"),
  };
}

// Validates a submitted recipe; throws UserError
export function readRecipe(b: any): RecipeForm {
  if (!b || typeof b !== "object") throw new UserError("请求无效");
  const title = text(b.title, 100, "标题");
  if (!title) throw new UserError("请填写食谱标题");

  const ingredients: RecipeForm["ingredients"] = [];
  for (const it of Array.isArray(b.ingredients) ? b.ingredients : []) {
    const name = text(it?.name, 50, "食材名称");
    if (!name) continue; // empty row
    if (ingredients.some((x) => x.name === name)) throw new UserError(`食材「${name}」重复了`);
    ingredients.push({ name, amount: text(it?.amount, 50, "用量") });
  }
  if (ingredients.length === 0) throw new UserError("请至少添加一个食材");
  if (ingredients.length > 50) throw new UserError("食材最多 50 个");

  const steps = (Array.isArray(b.steps) ? b.steps : []).map((s: unknown) => text(s, 1000, "步骤")).filter(Boolean);
  if (steps.length === 0) throw new UserError("请至少写一个步骤");
  if (steps.length > 50) throw new UserError("步骤最多 50 个");

  return {
    title,
    summary: text(b.summary, 500, "简介"),
    functions: text(b.functions, 3000, "功效"),
    symptoms: list(b.symptoms, 30, 30, "适用症状"),
    ingredients,
    steps,
    cookTime: optInt(b.cookTime, 10000, "时间"),
    servings: optInt(b.servings, 100, "份量"),
    difficulty: DIFFICULTIES.includes(b.difficulty) ? b.difficulty : "",
    cautions: text(b.cautions, 2000, "禁忌"),
    tips: text(b.tips, 2000, "小贴士"),
  };
}

// Current data of an ingredient / recipe in form shape; null if it no longer exists
export async function currentForm(db: Db, kind: string, id: string): Promise<IngredientForm | RecipeForm | null> {
  if (kind === "ingredient") {
    const i = await db.ingredient.findUnique({ where: { id } });
    if (!i) return null;
    return { name: i.name, alias: i.alias, yinYang: i.yinYang, elements: i.elements, functions: i.functions, notes: i.notes };
  }
  const r = await db.recipe.findUnique({
    where: { id },
    include: { symptoms: true, ingredients: { include: { ingredient: true }, orderBy: { sort: "asc" } } },
  });
  if (!r) return null;
  return {
    title: r.title,
    summary: r.summary,
    functions: r.functions,
    symptoms: r.symptoms.map((s) => s.name),
    ingredients: r.ingredients.map((x) => ({ name: x.ingredient.name, amount: x.amount })),
    steps: r.steps,
    cookTime: r.cookTime,
    servings: r.servings,
    difficulty: r.difficulty,
    cautions: r.cautions,
    tips: r.tips,
  };
}

// ---------- Saving ----------

// Create (no id) or update an ingredient; returns its id
export async function saveIngredient(db: Db, data: IngredientForm, id?: string | null) {
  if (!id) return (await db.ingredient.create({ data })).id;
  const { count } = await db.ingredient.updateMany({ where: { id }, data });
  if (count === 0) throw new UserError("这个食材已经被删除了", 404);
  return id;
}

// Create (no id) or update a recipe; returns its id.
// Ingredients are linked by name: a name that isn't in the library yet is added as a new ingredient (阴阳 etc. filled in later)
export async function saveRecipe(db: Db, data: RecipeForm, id?: string | null) {
  const links = [];
  for (let i = 0; i < data.ingredients.length; i++) {
    const { name, amount } = data.ingredients[i];
    const ing = await db.ingredient.upsert({ where: { name }, create: { name }, update: {} });
    links.push({ ingredientId: ing.id, amount, sort: i });
  }
  const symptoms = data.symptoms.map((name) => ({ where: { name }, create: { name } }));
  const fields = {
    title: data.title,
    summary: data.summary,
    functions: data.functions,
    steps: data.steps,
    cookTime: data.cookTime,
    servings: data.servings,
    difficulty: data.difficulty,
    cautions: data.cautions,
    tips: data.tips,
  };

  if (!id) {
    const r = await db.recipe.create({
      data: { ...fields, ingredients: { create: links }, symptoms: { connectOrCreate: symptoms } },
    });
    return r.id;
  }
  if (!(await db.recipe.findUnique({ where: { id }, select: { id: true } }))) throw new UserError("这个食谱已经被删除了", 404);
  await db.recipe.update({
    where: { id },
    data: { ...fields, ingredients: { deleteMany: {}, create: links }, symptoms: { set: [], connectOrCreate: symptoms } },
  });
  await cleanSymptoms(db);
  return id;
}

export async function deleteIngredient(db: Db, id: string) {
  const used = await db.recipeIngredient.count({ where: { ingredientId: id } });
  if (used > 0) throw new UserError(`有 ${used} 个食谱用到这个食材，请先在食谱里移除它`);
  await db.ingredient.deleteMany({ where: { id } });
}

export async function deleteRecipe(db: Db, id: string) {
  await db.recipe.deleteMany({ where: { id } });
  await cleanSymptoms(db);
}

// Symptoms no recipe uses any more
async function cleanSymptoms(db: Db) {
  await db.symptom.deleteMany({ where: { recipes: { none: {} } } });
}

// ---------- Change requests ----------

// Admin approves: apply the data, remember what it replaced (for revert)
export async function approveRequest(id: string, reviewer: string, note: string) {
  return prisma.$transaction(async (db) => {
    const r = await db.changeRequest.findUnique({ where: { id } });
    if (!r) throw new UserError("申请不存在", 404);
    if (r.status !== "PENDING") throw new UserError("这个申请已经处理过了");

    // Validate again: rules may have changed since it was sent
    const data = r.kind === "ingredient" ? readIngredient(r.data) : readRecipe(r.data);
    const before = r.action === "update" && r.targetId ? await currentForm(db, r.kind, r.targetId) : null;
    if (r.action === "update" && !before) throw new UserError("要修改的条目已经被删除了，请拒绝这个申请");

    const targetId =
      r.kind === "ingredient"
        ? await saveIngredient(db, data as IngredientForm, r.targetId)
        : await saveRecipe(db, data as RecipeForm, r.targetId);

    // Only the request that changes the status wins, so two admins can't approve twice
    const { count } = await db.changeRequest.updateMany({
      where: { id, status: "PENDING" },
      data: { status: "APPROVED", targetId, before: before ?? Prisma.DbNull, reviewer, reviewNote: note, reviewedAt: new Date() },
    });
    if (count === 0) throw new UserError("这个申请已经处理过了");
    return targetId;
  });
}

// Admin undoes an approved request: delete what it added, or put back what it changed
export async function revertRequest(id: string, reviewer: string, note: string) {
  return prisma.$transaction(async (db) => {
    const r = await db.changeRequest.findUnique({ where: { id } });
    if (!r) throw new UserError("申请不存在", 404);
    if (r.status !== "APPROVED" || !r.targetId) throw new UserError("只有已通过的申请可以撤销");

    if (r.action === "create") {
      if (r.kind === "ingredient") await deleteIngredient(db, r.targetId);
      else await deleteRecipe(db, r.targetId);
    } else {
      if (!r.before) throw new UserError("没有修改前的记录，无法撤销");
      if (r.kind === "ingredient") await saveIngredient(db, readIngredient(r.before), r.targetId);
      else await saveRecipe(db, readRecipe(r.before), r.targetId);
    }
    await db.changeRequest.update({
      where: { id },
      data: { status: "REVERTED", reviewer, reviewNote: note || r.reviewNote, reviewedAt: new Date() },
    });
  });
}

// Add / edit form submitted: admins and editors save directly, users create a request for an admin.
// Returns { id } (saved) or { requestId } (sent for approval)
export async function submitForm(kind: "ingredient" | "recipe", body: any, me: { email: string; role: string }, id?: string) {
  const data = kind === "ingredient" ? readIngredient(body) : readRecipe(body);

  if (hasRole(me.role, "EDITOR")) {
    const savedId = await prisma.$transaction((db) =>
      kind === "ingredient" ? saveIngredient(db, data as IngredientForm, id) : saveRecipe(db, data as RecipeForm, id),
    );
    return { id: savedId };
  }

  if (id && !(await currentForm(prisma, kind, id))) throw new UserError("这个条目已经被删除了", 404);
  const pending = await prisma.changeRequest.count({ where: { userEmail: me.email, status: "PENDING" } });
  if (pending >= 30) throw new UserError("你已有 30 个申请在等待审批，请等管理员处理后再提交");
  const r = await prisma.changeRequest.create({
    data: {
      kind,
      action: id ? "update" : "create",
      targetId: id || null,
      data,
      note: text(body.note, 500, "申请说明"),
      userEmail: me.email,
    },
  });
  return { requestId: r.id };
}

// What each request's data is compared with, for showing the changes:
// pending edit → the current data, decided edit → the data before approval, add → null
export async function requestBases(list: { kind: string; action: string; targetId: string | null; status: string; before: unknown }[]) {
  return Promise.all(
    list.map(async (r) => {
      if (r.action !== "update" || !r.targetId) return null;
      if (r.status === "PENDING") return currentForm(prisma, r.kind, r.targetId);
      return r.before ?? null;
    }),
  );
}
