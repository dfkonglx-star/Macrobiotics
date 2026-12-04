import { apiUser, handle, readBody, submitForm } from "@/lib/server";

// Add an ingredient (users: sends a request)
export async function POST(req: Request) {
  const me = await apiUser();
  if (me instanceof Response) return me;
  return handle(async () => Response.json(await submitForm("ingredient", await readBody(req), me)));
}
