import { requireUser } from "@/lib/server";
import { canEdit } from "@/lib/utils";
import { getT } from "@/lib/lang";
import PageHeader from "@/components/PageHeader";
import IngredientForm from "@/components/IngredientForm";

export default async function NewIngredientPage() {
  const me = await requireUser();
  const direct = canEdit(me.role);
  const { t } = await getT();
  return (
    <main className="page">
      <PageHeader title={direct ? t("新增食材", "Add ingredient") : t("申请新增食材", "Suggest an ingredient")} back="/ingredients" backLabel={t("食材库", "Ingredients")} />
      <IngredientForm direct={direct} />
    </main>
  );
}
