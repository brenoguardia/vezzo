import type { TFunction } from "@/i18n/useT";
import { weekdayIndex } from "@/shared/dates";
import type { DayStats } from "@/shared/stats";
import type { MonthBar } from "./aggregate";

const pct = (v: number) => `${Math.round(v * 100)}%`;

/** "Quarta: 4 de 6 hábitos (67%)" ou "Quarta: nada agendado". */
export function weekDayDetail(t: TFunction, d: DayStats): string {
  const label = t(`onboarding.daysNames.${weekdayIndex(d.date)}`);
  return d.counted === 0
    ? t("progress.barNone", { label })
    : t("progress.barDay", { label, done: d.done, total: d.counted, pct: pct(d.completion) });
}

/** "dezembro de 2026: 80% de conclusão" ou "dezembro de 2026: nada agendado". */
export function monthDetail(t: TFunction, locale: string, m: MonthBar): string {
  const label = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${m.month}-01T00:00:00Z`),
  );
  return m.counted === 0 ? t("progress.barNone", { label }) : t("progress.barMonth", { label, pct: pct(m.completion) });
}
