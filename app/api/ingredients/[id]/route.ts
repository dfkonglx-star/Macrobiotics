import { prisma, apiUser, handle, readBody, submitForm, deleteIngredient } from "@/lib/server";

type Ctx = { params: Promise<{ id: string }> };

// Edit an ingredient (users: sends a request)
export async function PUT(req: Request, { params }: Ctx) {
  const { id } = await params;
  const me = await apiUser();
  if (me instanceof Response) return me;
  return handle(async () => Response.json(await submitForm("ingredient", await readBody(req), me, id)));
}

// Admins and editors only
export async function DELETE(req: Request, { params }: Ctx) {
  const { id } = await params;
  const me = await apiUser("EDITOR");
  if (me instanceof Response) return me;
  return handle(async () => {
    await deleteIngredient(prisma, id);
    return Response.json({ ok: true });
  });
}
