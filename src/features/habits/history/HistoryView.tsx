import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Card, EmojiTile, HabitDetailSkeleton, Ring, SegmentedControl, Text } from "@/components/ui";
import { useHydrating } from "@/features/habits/SyncStatus";
import { useToday } from "@/features/habits/useToday";
import { useLocale } from "@/i18n/useLocale";
import { useT } from "@/i18n/useT";
import { formatMonthYear, formatShortDate } from "@/lib/format";
import { DEFAULT_TIMEZONE, toStatHabit } from "@/lib/habit-stats";
import { useTheme } from "@/lib/useTheme";
import type { GoalUnit } from "@/shared/categories";
import {
  addMonths,
  firstOfMonth,
  habitScore,
  habitStreaks,
  habitTotals,
  monthBars,
  monthGrid,
  monthOf,
  valueTotals,
} from "@/shared/habit-history";
import { formatGoal } from "@/shared/onboarding";
import { useHabitsStore } from "@/store/habits";
import { useProfileStore } from "@/store/profile";
import { MonthBars } from "./MonthBars";
import { MonthCalendar } from "./MonthCalendar";
import { MonthNav } from "./MonthNav";
import { useHabitHistory } from "./useHabitHistory";

type Tab = "calendar" | "stats";

/** Histórico de um hábito: calendário mensal e estatísticas (pontuação, sequências, totais e gráfico do mês). */
export function HistoryView({ id }: { id: string | undefined }) {
  const t = useT();
  const theme = useTheme();
  const locale = useLocale();
  const today = useToday();
  const timeZone = useProfileStore((s) => s.profile?.timezone ?? DEFAULT_TIMEZONE);
  const habit = useHabitsStore((s) => s.habits.find((h) => h.id === id));
  const hydrating = useHydrating();
  const [tab, setTab] = useState<Tab>("calendar");
  const [month, setMonth] = useState(() => monthOf(today));

  const statHabit = useMemo(() => (habit ? toStatHabit(habit, timeZone) : null), [habit, timeZone]);
  const history = useHabitHistory(habit?.id ?? "", statHabit?.createdAt ?? today, today);

  const weeks = useMemo(
    () => (statHabit ? monthGrid(statHabit, history.logs, month, today) : []),
    [statHabit, history.logs, month, today],
  );
  const bars = useMemo(() => monthBars(history.logs, month, habit?.goalValue ?? 1), [history.logs, month, habit]);

  if (!habit || !statHabit) {
    return hydrating ? <HabitDetailSkeleton /> : <Text tone="mute">{t("habit.notFound")}</Text>;
  }

  const unit = habit.goalUnit as GoalUnit;
  const numeric = unit !== "BOOLEAN";
  const firstMonth = monthOf(history.from > statHabit.createdAt ? history.from : statHabit.createdAt);
  // O Intl devolve "dezembro de 2026" em minúsculas; só a primeira letra sobe (nada de "De").
  const rawMonth = formatMonthYear(`${firstOfMonth(month)}T12:00:00Z`, locale);
  const monthLabel = rawMonth.charAt(0).toLocaleUpperCase(locale) + rawMonth.slice(1);
  const monthDone = weeks.flat().filter((c) => c.inMonth && c.state === "done").length;

  const nav = (
    <MonthNav
      label={monthLabel}
      canPrev={month > firstMonth}
      canNext={month < monthOf(today)}
      onPrev={() => setMonth(addMonths(month, -1))}
      onNext={() => setMonth(addMonths(month, 1))}
    />
  );

  const score = habitScore(statHabit, history.logs, today);
  const streak = habitStreaks(statHabit, history.logs, today, history.from);
  const totals = habitTotals(statHabit, history.logs, today, history.from);
  const values = valueTotals(history.logs, today);
  const fmt = (n: number) => formatGoal(Math.round(n * 100) / 100, unit, locale);
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });

  const legend: { key: "done" | "missed" | "skipped" | "pending"; style: object }[] = [
    { key: "done", style: { backgroundColor: theme.acc, borderColor: theme.acc } },
    { key: "missed", style: { borderColor: theme.danger } },
    { key: "skipped", style: { borderColor: theme.mute, borderStyle: "dashed" } },
    { key: "pending", style: { borderColor: theme.acc } },
  ];

  return (
    <>
      <View style={styles.titleRow}>
        <EmojiTile emoji={habit.emoji} size={48} />
        <View style={styles.flex}>
          <Text variant="screenTitle" accessibilityRole="header" numberOfLines={2}>
            {habit.name}
          </Text>
          <Text variant="caption" tone="mute">
            {t("history.title")}
          </Text>
        </View>
      </View>

      <SegmentedControl
        accessibilityLabel={t("history.sections")}
        value={tab}
        onChange={setTab}
        options={[
          { value: "calendar", label: t("history.tabCalendar") },
          { value: "stats", label: t("history.tabStats") },
        ]}
      />

      {history.status === "loading" ? (
        <Text variant="caption" tone="mute" accessibilityLiveRegion="polite">
          {t("history.loading")}
        </Text>
      ) : null}
      {history.status === "error" ? (
        <Card radius={20} padding={14} style={styles.errorCard}>
          <Text variant="caption" tone="danger" accessibilityRole="alert">
            {t("history.loadError")}
          </Text>
          <Button label={t("common.retry")} variant="secondary" onPress={history.retry} />
        </Card>
      ) : null}

      {tab === "calendar" ? (
        <Card radius={24} padding={16} style={styles.stack}>
          {nav}
          <MonthCalendar weeks={weeks} />
          <View style={styles.legend}>
            {legend.map((item) => (
              <View key={item.key} style={styles.legendItem}>
                <View style={[styles.swatch, item.style]} />
                <Text variant="caption" tone="mute">
                  {t(`history.legend.${item.key}`)}
                </Text>
              </View>
            ))}
          </View>
          <Text variant="bodyMedium" tone="mute">
            {t("history.monthDone", { count: monthDone })}
          </Text>
        </Card>
      ) : (
        <>
          <Card radius={24} padding={20} style={styles.scoreCard}>
            <Text variant="label" tone="mute">
              {t("history.score")}
            </Text>
            {score === null ? (
              <Text tone="mute">{t("history.scoreEmpty")}</Text>
            ) : (
              <>
                <Ring progress={score / 100} size={132} accessibilityLabel={t("history.scoreLabel", { score })}>
                  <Text style={styles.score}>{score}</Text>
                </Ring>
                <Text variant="caption" tone="mute" style={styles.center}>
                  {t("history.scoreHint")}
                </Text>
              </>
            )}
          </Card>

          <View style={styles.pair}>
            <Card radius={20} padding={16} style={styles.flex}>
              <Text variant="caption" tone="mute">
                {t("history.streakCurrent")}
              </Text>
              <Text variant="sectionTitle">{t("progress.streakDays", { count: streak.current })}</Text>
            </Card>
            <Card radius={20} padding={16} style={styles.flex}>
              <Text variant="caption" tone="mute">
                {t("history.streakBest")}
              </Text>
              <Text variant="sectionTitle">{t("progress.streakDays", { count: streak.best })}</Text>
            </Card>
          </View>

          <Card radius={20} padding={16} style={styles.stack}>
            <Text variant="sectionTitle" accessibilityRole="header">
              {t("history.days")}
            </Text>
            <Row label={t("history.done")} value={String(totals.done)} />
            <Row label={t("history.missed")} value={String(totals.missed)} />
            <Row label={t("history.skipped")} value={String(totals.skipped)} />
            <Row label={t("history.rate")} value={totals.rate === null ? "–" : percent.format(totals.rate)} />
          </Card>

          {numeric ? (
            <Card radius={20} padding={16} style={styles.stack}>
              <Text variant="sectionTitle" accessibilityRole="header">
                {t("history.values")}
              </Text>
              <Row label={t("history.week")} value={fmt(values.week)} />
              <Row label={t("history.month")} value={fmt(values.month)} />
              <Row label={t("history.year")} value={fmt(values.year)} />
              <Row label={t("history.all")} value={fmt(values.all)} />
            </Card>
          ) : null}

          <Card radius={20} padding={16} style={styles.stack}>
            <Text variant="sectionTitle" accessibilityRole="header">
              {t("history.chart")}
            </Text>
            {nav}
            <MonthBars
              testID="history-month-bars"
              bars={bars}
              accessibilityLabel={t("history.chartLabel", { month: monthLabel })}
              hint={t("chart.hint")}
              detailFor={(b) => {
                const date = formatShortDate(b.date, locale);
                return b.done
                  ? t("history.barDone", { date })
                  : t("history.barValue", { date, percent: percent.format(b.ratio) });
              }}
            />
          </Card>
        </>
      )}
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.rowLine}>
      <Text tone="mute">{label}</Text>
      <Text variant="bodyStrong">{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  stack: { gap: 14 },
  errorCard: { gap: 10 },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  swatch: { width: 14, height: 14, borderRadius: 7, borderWidth: 2 },
  scoreCard: { alignItems: "center", gap: 14 },
  score: { fontFamily: "Manrope_800ExtraBold", fontSize: 40, lineHeight: 48, letterSpacing: -1 },
  center: { textAlign: "center" },
  pair: { flexDirection: "row", gap: 10 },
  rowLine: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 28 },
});
