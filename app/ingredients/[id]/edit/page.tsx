import { notFound } from "next/navigation";
import { prisma, requireUser, currentForm, type IngredientForm as Form } from "@/lib/server";
import { canEdit } from "@/lib/utils";
import PageHeader from "@/components/PageHeader";
import IngredientForm from "@/components/IngredientForm";

export default async function EditIngredientPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const { id } = await params;
  const initial = (await currentForm(prisma, "ingredient", id)) as Form | null;
  if (!initial) notFound();
  const direct = canEdit(me.role);
  return (
    <main className="page">
      <PageHeader title={(direct ? "编辑：" : "申请修改：") + initial.name} back={"/ingredients/" + id} backLabel="返回" />
      <IngredientForm id={id} initial={initial} direct={direct} />
    </main>
  );
}
