import { t } from "@/i18n";
import { formatClock } from "@/lib/format";
import type { GoalUnit } from "@/shared/categories";
import { formatGoal, type Locale } from "@/shared/onboarding";
import type { HabitDto } from "@/shared/schemas";
import type { DayLog } from "@/store/habits";

const plain = (value: number, locale: Locale) =>
  new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value);

/** Meta e frequência do hábito ("2,5 L · A cada 3 dias"; sem intervalo, só a meta ou o rótulo de sim/não). */
export function habitGoalLine(habit: HabitDto, locale: Locale): string {
  const every = habit.intervalDays ? t("habit.everyN", { count: habit.intervalDays }) : null;
  if (habit.goalUnit === "BOOLEAN") return every ?? t("onboarding.daily");
  const goal = formatGoal(habit.goalValue, habit.goalUnit as GoalUnit, locale);
  return every ? `${goal} · ${every}` : goal;
}

/** Linha de apoio do cartão do hábito: progresso, "concluído 07:30" ou "pulado". */
export function habitSubtitle(habit: HabitDto, log: DayLog | undefined, locale: Locale, timeZone: string): string {
  const unit = habit.goalUnit as GoalUnit;
  if (log?.status === "SKIPPED") return t("home.skipped");
  if (log?.status === "DONE") {
    const clock = log.completedAt ? formatClock(log.completedAt, timeZone, locale) : null;
    if (unit === "BOOLEAN") return clock ? `${t("home.completed")} ${clock}` : t("home.completed");
    const goal = formatGoal(habit.goalValue, unit, locale);
    return clock ? `${goal} · ${t("home.completedAt", { time: clock })}` : goal;
  }
  if (unit === "BOOLEAN") return habitGoalLine(habit, locale);
  return `${plain(log?.value ?? 0, locale)} / ${formatGoal(habit.goalValue, unit, locale)}`;
}
