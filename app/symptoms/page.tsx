import Link from "next/link";
import { prisma, requireUser } from "@/lib/server";
import { pick, type Lang } from "@/lib/utils";
import { getT } from "@/lib/lang";
import PageHeader from "@/components/PageHeader";
import { YYBadge } from "@/components/YinYang";

type SP = Promise<Record<string, string | undefined>>;
const recipeSelect = {
  id: true,
  title: true,
  titleEn: true,
  summary: true,
  summaryEn: true,
  functions: true,
  functionsEn: true,
  symptoms: { select: { name: true, nameEn: true } },
};

// 对症查询: 喉咙痛 / sore throat → recipes tagged with that symptom (+ recipes / ingredients whose 功效 mention it)
export default async function SymptomsPage({ searchParams }: { searchParams: SP }) {
  await requireUser();
  const { lang, t } = await getT();
  const q = ((await searchParams).q || "").trim().slice(0, 50);
  const ql = q.toLowerCase();

  // Few hundred rows at most, so match in JS: "喉咙" finds 喉咙痛, "我喉咙痛" also finds 喉咙痛, "throat" finds "sore throat"
  const all = await prisma.symptom.findMany({ include: { _count: { select: { recipes: true } } }, orderBy: { name: "asc" } });
  const matches = (name: string) => {
    const n = name.toLowerCase();
    return !!n && (n.includes(ql) || ql.includes(n));
  };
  const matched = q ? all.filter((s) => matches(s.name) || matches(s.nameEn)) : [];

  let tagged: any[] = [];
  let mentioned: any[] = [];
  let ingredients: any[] = [];
  if (q) {
    const has = { contains: q, mode: "insensitive" as const };
    tagged = await prisma.recipe.findMany({
      where: { symptoms: { some: { id: { in: matched.map((s) => s.id) } } } },
      select: recipeSelect,
      orderBy: { title: "asc" },
    });
    mentioned = await prisma.recipe.findMany({
      where: { id: { notIn: tagged.map((r) => r.id) }, OR: [{ functions: has }, { functionsEn: has }] },
      select: recipeSelect,
      take: 20,
    });
    ingredients = await prisma.ingredient.findMany({
      where: { OR: [{ functions: has }, { functionsEn: has }] },
      select: { id: true, name: true, nameEn: true, yinYang: true },
      take: 30,
    });
  }

  return (
    <main className="page">
      <PageHeader title={t("对症查询", "Remedies by symptom")} sub={t("输入症状或不适，找到对应的食疗食谱", "Type a symptom or discomfort to find recipes that help")} />

      <form key={q} className="flex gap-2">
        <input name="q" defaultValue={q} placeholder={t("例如：喉咙痛、失眠、手脚冰冷", "e.g. sore throat, insomnia, cold hands")} autoFocus={!q} />
        <button className="h-11 shrink-0 rounded-xl bg-emerald-700 px-5 font-medium text-white">{t("查询", "Search")}</button>
      </form>

      {/* All symptoms as quick links */}
      {all.length > 0 && (
        <details open={!q} className="card">
          <summary className="cursor-pointer text-sm font-medium text-stone-600">{t(`全部症状（${all.length}）`, `All symptoms (${all.length})`)}</summary>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {all.map((s) => (
              <Link
                key={s.id}
                href={"/symptoms?q=" + encodeURIComponent(s.name)}
                className={"pill " + (matched.some((m) => m.id === s.id) ? "bg-rose-600 text-white" : "bg-rose-50 text-rose-600")}
              >
                {pick(lang, s.name, s.nameEn)} <span className="opacity-60">{s._count.recipes}</span>
              </Link>
            ))}
          </div>
        </details>
      )}

      {q && (
        <>
          <section>
            <h2 className="mb-3">
              {t("对应的食谱", "Recipes for this")} <span className="text-sm font-normal text-stone-400">({tagged.length})</span>
            </h2>
            {tagged.length === 0 && <p className="empty">{t(`没有标记「${q}」的食谱`, `No recipe is tagged “${q}”`)}</p>}
            <RecipeList list={tagged} lang={lang} />
          </section>

          {mentioned.length > 0 && (
            <section>
              <h2 className="mb-3">{t(`功效里提到「${q}」的食谱`, `Recipes whose benefits mention “${q}”`)}</h2>
              <RecipeList list={mentioned} lang={lang} />
            </section>
          )}

          {ingredients.length > 0 && (
            <section>
              <h2 className="mb-3">{t("功效相关的食材", "Ingredients with related benefits")}</h2>
              <div className="flex flex-wrap gap-2">
                {ingredients.map((i) => (
                  <Link key={i.id} href={"/ingredients/" + i.id} className="flex items-center gap-2 rounded-full bg-white py-1 pl-3.5 pr-1.5 text-sm shadow-sm">
                    {pick(lang, i.name, i.nameEn)}
                    <YYBadge level={i.yinYang} />
                  </Link>
                ))}
              </div>
            </section>
          )}
        </>
      )}
      <p className="muted">{t("本资料仅供饮食参考，不能代替医生的诊断和治疗。", "This is dietary information only. It does not replace a doctor's diagnosis or treatment.")}</p>
    </main>
  );
}

type R = {
  id: string;
  title: string;
  titleEn: string;
  summary: string;
  summaryEn: string;
  functions: string;
  functionsEn: string;
  symptoms: { name: string; nameEn: string }[];
};

function RecipeList({ list, lang }: { list: R[]; lang: Lang }) {
  return (
    <ul className="space-y-2">
      {list.map((r) => {
        const blurb = pick(lang, r.summary, r.summaryEn) || pick(lang, r.functions, r.functionsEn);
        return (
          <li key={r.id}>
            <Link href={"/recipes/" + r.id} className="block rounded-2xl bg-white p-4 shadow-sm">
              <p className="font-semibold text-emerald-800">{pick(lang, r.title, r.titleEn)} →</p>
              {blurb && <p className="mt-1 line-clamp-2 text-sm text-stone-500">{blurb}</p>}
              <div className="mt-2 flex flex-wrap gap-1">
                {r.symptoms.map((s) => (
                  <span key={s.name} className="pill bg-rose-50 text-rose-600">
                    {pick(lang, s.name, s.nameEn)}
                  </span>
                ))}
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
