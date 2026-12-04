import { prisma, requireUser } from "@/lib/server";
import { canEdit } from "@/lib/utils";
import { getT } from "@/lib/lang";
import PageHeader from "@/components/PageHeader";
import RecipeForm from "@/components/RecipeForm";

export default async function NewRecipePage() {
  const me = await requireUser();
  const direct = canEdit(me.role);
  const { t } = await getT();
  const [ings, syms] = await Promise.all([
    prisma.ingredient.findMany({ select: { name: true, nameEn: true }, orderBy: { name: "asc" } }),
    prisma.symptom.findMany({ select: { name: true, nameEn: true }, orderBy: { recipes: { _count: "desc" } } }),
  ]);
  return (
    <main className="page">
      <PageHeader title={direct ? t("新增食谱", "Add recipe") : t("申请新增食谱", "Suggest a recipe")} back="/recipes" backLabel={t("食谱", "Recipes")} />
      <RecipeForm direct={direct} ingredients={ings} symptoms={syms} />
    </main>
  );
}
