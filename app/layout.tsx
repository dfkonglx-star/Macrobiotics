import type { Metadata, Viewport } from "next";
import { Toaster } from "react-hot-toast";
import { getT } from "@/lib/lang";
import { LangProvider } from "@/components/LangProvider";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return {
    title: t("食养资料库", "Macrobiotic Food Library"),
    description: t("食材阴阳五行、食谱与对症查询", "Yin-yang and five elements of foods, recipes, and remedies by symptom"),
  };
}
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#047857" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { lang } = await getT();
  return (
    <html lang={lang === "en" ? "en" : "zh-CN"}>
      <body>
        <LangProvider lang={lang}>
          {children}
          <Toaster position="top-center" />
        </LangProvider>
      </body>
    </html>
  );
}
