import { notFound } from "next/navigation";
import { prisma, requireUser, currentForm, type RecipeForm as Form } from "@/lib/server";
import { canEdit, pick } from "@/lib/utils";
import { getT } from "@/lib/lang";
import PageHeader from "@/components/PageHeader";
import RecipeForm from "@/components/RecipeForm";

export default async function EditRecipePage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const { id } = await params;
  const initial = (await currentForm(prisma, "recipe", id)) as Form | null;
  if (!initial) notFound();
  const direct = canEdit(me.role);
  const { lang, t } = await getT();
  const [ings, syms] = await Promise.all([
    prisma.ingredient.findMany({ select: { name: true, nameEn: true }, orderBy: { name: "asc" } }),
    prisma.symptom.findMany({ select: { name: true, nameEn: true }, orderBy: { recipes: { _count: "desc" } } }),
  ]);
  return (
    <main className="page">
      <PageHeader title={(direct ? t("编辑：", "Edit: ") : t("申请修改：", "Suggest an edit: ")) + pick(lang, initial.title, initial.titleEn)}
        back={"/recipes/" + id}
        backLabel={t("返回", "Back")} />
      <RecipeForm id={id} initial={initial} direct={direct} ingredients={ings} symptoms={syms} />
    </main>
  );
}
