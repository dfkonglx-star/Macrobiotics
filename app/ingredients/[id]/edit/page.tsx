import { notFound } from "next/navigation";
import { prisma, requireUser, currentForm, type IngredientForm as Form } from "@/lib/server";
import { canEdit, pick } from "@/lib/utils";
import { getT } from "@/lib/lang";
import PageHeader from "@/components/PageHeader";
import IngredientForm from "@/components/IngredientForm";

export default async function EditIngredientPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const { id } = await params;
  const initial = (await currentForm(prisma, "ingredient", id)) as Form | null;
  if (!initial) notFound();
  const direct = canEdit(me.role);
  const { lang, t } = await getT();
  return (
    <main className="page">
      <PageHeader title={(direct ? t("编辑：", "Edit: ") : t("申请修改：", "Suggest an edit: ")) + pick(lang, initial.name, initial.nameEn)}
        back={"/ingredients/" + id}
        backLabel={t("返回", "Back")} />
      <IngredientForm id={id} initial={initial} direct={direct} />
    </main>
  );
}
