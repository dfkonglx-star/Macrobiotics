import { requireUser } from "@/lib/server";
import { canEdit } from "@/lib/utils";
import PageHeader from "@/components/PageHeader";
import IngredientForm from "@/components/IngredientForm";

export default async function NewIngredientPage() {
  const me = await requireUser();
  const direct = canEdit(me.role);
  return (
    <main className="page">
      <PageHeader title={direct ? "新增食材" : "申请新增食材"} back="/ingredients" backLabel="食材库" />
      <IngredientForm direct={direct} />
    </main>
  );
}
