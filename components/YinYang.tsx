import { YIN_YANG, ELEMENT_STYLE, elementLabel, yyColor, yyLabel } from "@/lib/utils";
import { getT } from "@/lib/lang";

// Small colored chip, e.g. [● 阴 · 蓝色]
export async function YYBadge({ level }: { level: number | null }) {
  const { lang, t } = await getT();
  if (level === null || !YIN_YANG[level]) return <span className="pill bg-stone-100 text-stone-400">{t("阴阳未设置", "Yin-yang not set")}</span>;
  const c = YIN_YANG[level];
  return (
    <span className="pill inline-flex items-center gap-1.5 border border-stone-200 bg-white text-stone-600">
      <span className="h-2.5 w-2.5 rounded-full border border-stone-300" style={{ background: c.bg }} />
      {yyLabel(level, lang)}
    </span>
  );
}

// The whole scale from 阴 to 阳, with the level marked (a decimal level is allowed, e.g. a recipe's average)
export async function YYScale({ level }: { level: number | null }) {
  const { lang, t } = await getT();
  return (
    <div>
      <div className="flex overflow-hidden rounded-full border border-stone-200">
        {YIN_YANG.map((c, i) => (
          <div
            key={c.name}
            title={yyColor(i, lang)}
            className={"h-4 flex-1 " + (level !== null && Math.round(level) === i ? "ring-2 ring-inset ring-emerald-500" : "")}
            style={{ background: c.bg }}
          />
        ))}
      </div>
      {level !== null && (
        <div className="relative h-4">
          <span className="absolute -translate-x-1/2 text-xs text-stone-700" style={{ left: `${((level + 0.5) / YIN_YANG.length) * 100}%` }}>
            ▲
          </span>
        </div>
      )}
      <div className="row text-[11px] text-stone-400">
        <span>{t("阴", "Yin")}</span>
        <span>{t("中庸", "Balanced")}</span>
        <span>{t("阳", "Yang")}</span>
      </div>
    </div>
  );
}

export async function Elements({ list }: { list: string[] }) {
  const { lang } = await getT();
  return (
    <span className="inline-flex flex-wrap gap-1">
      {list.map((e) => (
        <span key={e} className={"pill " + ELEMENT_STYLE[e]}>
          {elementLabel(e, lang)}
        </span>
      ))}
    </span>
  );
}
