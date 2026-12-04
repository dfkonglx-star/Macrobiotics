import { prisma, requireUser } from "@/lib/server";
import { canEdit } from "@/lib/utils";
import PageHeader from "@/components/PageHeader";
import RecipeForm from "@/components/RecipeForm";

export default async function NewRecipePage() {
  const me = await requireUser();
  const direct = canEdit(me.role);
  const [ings, syms] = await Promise.all([
    prisma.ingredient.findMany({ select: { name: true }, orderBy: { name: "asc" } }),
    prisma.symptom.findMany({ select: { name: true }, orderBy: { recipes: { _count: "desc" } } }),
  ]);
  return (
    <main className="page">
      <PageHeader title={direct ? "新增食谱" : "申请新增食谱"} back="/recipes" backLabel="食谱" />
      <RecipeForm direct={direct} ingredientNames={ings.map((i) => i.name)} symptomNames={syms.map((s) => s.name)} />
    </main>
  );
}
