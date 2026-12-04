// Server side: the visitor's language, from the "lang" cookie set by the 中文 / EN switch
import { cache } from "react";
import { cookies } from "next/headers";
import { makeT, type Lang } from "./utils";

export const getLang = cache(async (): Promise<Lang> => {
  return (await cookies()).get("lang")?.value === "en" ? "en" : "zh";
});

// const { lang, t } = await getT();  t("中文", "English")
export async function getT() {
  const lang = await getLang();
  return { lang, t: makeT(lang) };
}
