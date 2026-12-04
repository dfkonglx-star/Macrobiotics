import { notFound } from "next/navigation";
import { prisma, requireUser, currentForm, type RecipeForm as Form } from "@/lib/server";
import { canEdit } from "@/lib/utils";
import PageHeader from "@/components/PageHeader";
import RecipeForm from "@/components/RecipeForm";

export default async function EditRecipePage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const { id } = await params;
  const initial = (await currentForm(prisma, "recipe", id)) as Form | null;
  if (!initial) notFound();
  const direct = canEdit(me.role);
  const [ings, syms] = await Promise.all([
    prisma.ingredient.findMany({ select: { name: true }, orderBy: { name: "asc" } }),
    prisma.symptom.findMany({ select: { name: true }, orderBy: { recipes: { _count: "desc" } } }),
  ]);
  return (
    <main className="page">
      <PageHeader title={(direct ? "编辑：" : "申请修改：") + initial.title} back={"/recipes/" + id} backLabel="返回" />
      <RecipeForm id={id} initial={initial} direct={direct} ingredientNames={ings.map((i) => i.name)} symptomNames={syms.map((s) => s.name)} />
    </main>
  );
}
