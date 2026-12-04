import { apiUser, handle, readBody, submitForm } from "@/lib/server";

// Add a recipe (users: sends a request)
export async function POST(req: Request) {
  const me = await apiUser();
  if (me instanceof Response) return me;
  return handle(async () => Response.json(await submitForm("recipe", await readBody(req), me)));
}
