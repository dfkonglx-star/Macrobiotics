// Server-only helpers: auth + roles, form validation, saving ingredients / recipes, change requests
import { cache } from "react";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "./db";
import { getLang } from "./lang";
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
  if (!me) return error("请先登录", "Please sign in first", 401);
  if (me.status !== "ACTIVE") return error("账号还在等待管理员审批", "Your account is waiting for an admin's approval", 403);
  if (!hasRole(me.role, min)) return error("没有权限", "You don't have permission to do this", 403);
  return me;
}

// JSON error in the visitor's language
export async function error(zh: string, en: string, status = 400) {
  return Response.json({ error: (await getLang()) === "en" ? en : zh }, { status });
}

// An error whose message is shown to the user, in both languages
export class UserError extends Error {
  constructor(public zh: string, public en: string, public status = 400) {
    super(zh);
  }
}

// Runs an API handler; turns UserError / duplicate-name errors into JSON errors
export async function handle(fn: () => Promise<Response>) {
  try {
    return await fn();
  } catch (e: any) {
    if (e instanceof UserError) return error(e.zh, e.en, e.status);
    if (e?.code === "P2002") return error("已经有同名的食材了", "An ingredient with this name already exists");
    console.error(e);
    return error("服务器出错了，请稍后再试", "Something went wrong on the server, please try again later", 500);
  }
}

export async function readBody(req: Request) {
  return req.json().catch(() => null);
}

// ---------- Forms ----------
// The same shape is used by the edit pages, by requests (ChangeRequest.data / before) and for showing changes

export type IngredientForm = {
  name: string;
  nameEn: string;
  alias: string;
  yinYang: number | null;
  elements: string[];
  functions: string;
  functionsEn: string;
  notes: string;
  notesEn: string;
};

export type RecipeForm = {
  title: string;
  titleEn: string;
  summary: string;
  summaryEn: string;
  functions: string;
  functionsEn: string;
  symptoms: { name: string; nameEn: string }[];
  ingredients: { name: string; amount: string }[];
  steps: string[];
  stepsEn: string[]; // same length as steps, or [] when there is no English
  cookTime: number | null;
  servings: number | null;
  difficulty: string;
  cautions: string;
  cautionsEn: string;
  tips: string;
  tipsEn: string;
};

type L = [zh: string, en: string]; // a field name in both languages, for error messages

function text(v: unknown, max: number, [zh, en]: L) {
  const s = String(v ?? "").trim();
  if (s.length > max) throw new UserError(`${zh}太长了（最多 ${max} 字）`, `${en} is too long (max ${max} characters)`);
  return s;
}

function optInt(v: unknown, max: number, [zh, en]: L) {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0 || n > max) throw new UserError(`${zh}要填 0–${max} 的整数`, `${en} must be a whole number from 0 to ${max}`);
  return n;
}

const BAD_REQUEST = new UserError("请求无效", "Invalid request");

// Validates a submitted ingredient; throws UserError
export function readIngredient(b: any): IngredientForm {
  if (!b || typeof b !== "object") throw BAD_REQUEST;
  const name = text(b.name, 50, ["名称", "Name"]);
  if (!name) throw new UserError("请填写食材名称", "Please enter the ingredient's Chinese name");
  const yy = b.yinYang === null || b.yinYang === undefined || b.yinYang === "" ? null : Number(b.yinYang);
  if (yy !== null && !(Number.isInteger(yy) && yy >= 0 && yy < YIN_YANG.length)) throw new UserError("阴阳选项无效", "Invalid yin-yang value");
  return {
    name,
    nameEn: text(b.nameEn, 80, ["英文名称", "English name"]),
    alias: text(b.alias, 100, ["别名", "Alias"]),
    yinYang: yy,
    elements: ELEMENTS.filter((e) => Array.isArray(b.elements) && b.elements.includes(e)),
    functions: text(b.functions, 3000, ["功效", "Benefits"]),
    functionsEn: text(b.functionsEn, 5000, ["英文功效", "Benefits (English)"]),
    notes: text(b.notes, 3000, ["备注", "Notes"]),
    notesEn: text(b.notesEn, 5000, ["英文备注", "Notes (English)"]),
  };
}

// Validates a submitted recipe; throws UserError
export function readRecipe(b: any): RecipeForm {
  if (!b || typeof b !== "object") throw BAD_REQUEST;
  const title = text(b.title, 100, ["标题", "Title"]);
  if (!title) throw new UserError("请填写食谱标题", "Please enter the recipe's Chinese title");

  const ingredients: RecipeForm["ingredients"] = [];
  for (const it of Array.isArray(b.ingredients) ? b.ingredients : []) {
    const name = text(it?.name, 50, ["食材名称", "Ingredient name"]);
    if (!name) continue; // empty row
    if (ingredients.some((x) => x.name === name)) throw new UserError(`食材「${name}」重复了`, `Ingredient "${name}" is listed twice`);
    ingredients.push({ name, amount: text(it?.amount, 50, ["用量", "Amount"]) });
  }
  if (ingredients.length === 0) throw new UserError("请至少添加一个食材", "Please add at least one ingredient");
  if (ingredients.length > 50) throw new UserError("食材最多 50 个", "At most 50 ingredients");

  // Steps come as two lists of the same length (Chinese, English); a step needs at least one of the two
  const zhSteps: unknown[] = Array.isArray(b.steps) ? b.steps : [];
  const enSteps: unknown[] = Array.isArray(b.stepsEn) ? b.stepsEn : [];
  const steps: string[] = [];
  const stepsEn: string[] = [];
  for (let i = 0; i < Math.max(zhSteps.length, enSteps.length); i++) {
    const zh = text(zhSteps[i], 1000, ["步骤", "Step"]);
    const en = text(enSteps[i], 2000, ["英文步骤", "Step (English)"]);
    if (!zh && !en) continue;
    steps.push(zh);
    stepsEn.push(en);
  }
  if (steps.length === 0) throw new UserError("请至少写一个步骤", "Please write at least one step");
  if (steps.length > 50) throw new UserError("步骤最多 50 个", "At most 50 steps");

  // Symptoms: { name, nameEn } (older requests send plain strings)
  const symptoms: RecipeForm["symptoms"] = [];
  for (const x of Array.isArray(b.symptoms) ? b.symptoms : []) {
    const name = text(typeof x === "string" ? x : x?.name, 30, ["适用症状", "Symptom"]);
    if (!name || symptoms.some((s) => s.name === name)) continue;
    symptoms.push({ name, nameEn: typeof x === "string" ? "" : text(x?.nameEn, 50, ["症状英文名", "Symptom (English)"]) });
  }
  if (symptoms.length > 30) throw new UserError("适用症状最多 30 个", "At most 30 symptoms");

  return {
    title,
    titleEn: text(b.titleEn, 150, ["英文标题", "English title"]),
    summary: text(b.summary, 500, ["简介", "Summary"]),
    summaryEn: text(b.summaryEn, 800, ["英文简介", "Summary (English)"]),
    functions: text(b.functions, 3000, ["功效", "Benefits"]),
    functionsEn: text(b.functionsEn, 5000, ["英文功效", "Benefits (English)"]),
    symptoms,
    ingredients,
    steps,
    stepsEn: stepsEn.some(Boolean) ? stepsEn : [],
    cookTime: optInt(b.cookTime, 10000, ["时间", "Time"]),
    servings: optInt(b.servings, 100, ["份量", "Servings"]),
    difficulty: DIFFICULTIES.includes(b.difficulty) ? b.difficulty : "",
    cautions: text(b.cautions, 2000, ["禁忌", "Cautions"]),
    cautionsEn: text(b.cautionsEn, 3000, ["英文禁忌", "Cautions (English)"]),
    tips: text(b.tips, 2000, ["小贴士", "Tips"]),
    tipsEn: text(b.tipsEn, 3000, ["英文小贴士", "Tips (English)"]),
  };
}

// Current data of an ingredient / recipe in form shape; null if it no longer exists
export async function currentForm(db: Db, kind: string, id: string): Promise<IngredientForm | RecipeForm | null> {
  if (kind === "ingredient") {
    const i = await db.ingredient.findUnique({ where: { id } });
    if (!i) return null;
    return {
      name: i.name,
      nameEn: i.nameEn,
      alias: i.alias,
      yinYang: i.yinYang,
      elements: i.elements,
      functions: i.functions,
      functionsEn: i.functionsEn,
      notes: i.notes,
      notesEn: i.notesEn,
    };
  }
  const r = await db.recipe.findUnique({
    where: { id },
    include: { symptoms: true, ingredients: { include: { ingredient: true }, orderBy: { sort: "asc" } } },
  });
  if (!r) return null;
  return {
    title: r.title,
    titleEn: r.titleEn,
    summary: r.summary,
    summaryEn: r.summaryEn,
    functions: r.functions,
    functionsEn: r.functionsEn,
    symptoms: r.symptoms.map((s) => ({ name: s.name, nameEn: s.nameEn })),
    ingredients: r.ingredients.map((x) => ({ name: x.ingredient.name, amount: x.amount })),
    steps: r.steps,
    stepsEn: r.stepsEn,
    cookTime: r.cookTime,
    servings: r.servings,
    difficulty: r.difficulty,
    cautions: r.cautions,
    cautionsEn: r.cautionsEn,
    tips: r.tips,
    tipsEn: r.tipsEn,
  };
}

// ---------- Saving ----------

// Create (no id) or update an ingredient; returns its id
export async function saveIngredient(db: Db, data: IngredientForm, id?: string | null) {
  if (!id) return (await db.ingredient.create({ data })).id;
  const { count } = await db.ingredient.updateMany({ where: { id }, data });
  if (count === 0) throw new UserError("这个食材已经被删除了", "This ingredient has been deleted", 404);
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
  // Symptoms are linked by Chinese name; an English name given here is saved on the symptom (shared by every recipe)
  const symptoms = data.symptoms.map(({ name, nameEn }) => ({ where: { name }, create: { name, nameEn } }));
  for (const s of data.symptoms) {
    if (s.nameEn) await db.symptom.updateMany({ where: { name: s.name, nameEn: { not: s.nameEn } }, data: { nameEn: s.nameEn } });
  }
  const { symptoms: _s, ingredients: _i, ...fields } = data;

  if (!id) {
    const r = await db.recipe.create({
      data: { ...fields, ingredients: { create: links }, symptoms: { connectOrCreate: symptoms } },
    });
    return r.id;
  }
  if (!(await db.recipe.findUnique({ where: { id }, select: { id: true } }))) throw new UserError("这个食谱已经被删除了", "This recipe has been deleted", 404);
  await db.recipe.update({
    where: { id },
    data: { ...fields, ingredients: { deleteMany: {}, create: links }, symptoms: { set: [], connectOrCreate: symptoms } },
  });
  await cleanSymptoms(db);
  return id;
}

export async function deleteIngredient(db: Db, id: string) {
  const used = await db.recipeIngredient.count({ where: { ingredientId: id } });
  if (used > 0) throw new UserError(`有 ${used} 个食谱用到这个食材，请先在食谱里移除它`, `${used} recipe(s) use this ingredient. Remove it from those recipes first`);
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
    if (!r) throw new UserError("申请不存在", "Request not found", 404);
    if (r.status !== "PENDING") throw ALREADY_DONE;

    const before = r.action === "update" && r.targetId ? await currentForm(db, r.kind, r.targetId) : null;
    if (r.action === "update" && !before) throw new UserError("要修改的条目已经被删除了，请拒绝这个申请", "The item this request edits has been deleted. Please reject the request");
    // Validate again: rules may have changed since it was sent.
    // Fields the request doesn't have (e.g. English fields added after it was sent) keep their current value
    const merged = { ...(before || {}), ...(r.data as object) };
    const data = r.kind === "ingredient" ? readIngredient(merged) : readRecipe(merged);

    const targetId =
      r.kind === "ingredient"
        ? await saveIngredient(db, data as IngredientForm, r.targetId)
        : await saveRecipe(db, data as RecipeForm, r.targetId);

    // Only the request that changes the status wins, so two admins can't approve twice
    const { count } = await db.changeRequest.updateMany({
      where: { id, status: "PENDING" },
      data: { status: "APPROVED", targetId, before: before ?? Prisma.DbNull, reviewer, reviewNote: note, reviewedAt: new Date() },
    });
    if (count === 0) throw ALREADY_DONE;
    return targetId;
  });
}

const ALREADY_DONE = new UserError("这个申请已经处理过了", "This request has already been handled");

// Admin undoes an approved request: delete what it added, or put back what it changed
export async function revertRequest(id: string, reviewer: string, note: string) {
  return prisma.$transaction(async (db) => {
    const r = await db.changeRequest.findUnique({ where: { id } });
    if (!r) throw new UserError("申请不存在", "Request not found", 404);
    if (r.status !== "APPROVED" || !r.targetId) throw new UserError("只有已通过的申请可以撤销", "Only approved requests can be undone");

    if (r.action === "create") {
      if (r.kind === "ingredient") await deleteIngredient(db, r.targetId);
      else await deleteRecipe(db, r.targetId);
    } else {
      if (!r.before) throw new UserError("没有修改前的记录，无法撤销", "There is no record of the data before this edit, so it can't be undone");
      // Fields the old record doesn't have (e.g. English fields added later) keep their current value
      const before = { ...((await currentForm(db, r.kind, r.targetId)) || {}), ...(r.before as object) };
      if (r.kind === "ingredient") await saveIngredient(db, readIngredient(before), r.targetId);
      else await saveRecipe(db, readRecipe(before), r.targetId);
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

  if (id && !(await currentForm(prisma, kind, id))) throw new UserError("这个条目已经被删除了", "This item has been deleted", 404);
  const pending = await prisma.changeRequest.count({ where: { userEmail: me.email, status: "PENDING" } });
  if (pending >= 30) throw new UserError("你已有 30 个申请在等待审批，请等管理员处理后再提交", "You already have 30 requests waiting for approval. Please wait for an admin to handle them");
  const r = await prisma.changeRequest.create({
    data: {
      kind,
      action: id ? "update" : "create",
      targetId: id || null,
      data,
      note: text(body.note, 500, ["申请说明", "Note"]),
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
