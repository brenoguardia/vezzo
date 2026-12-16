import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "@/components/ui";
import { useLocale } from "@/i18n/useLocale";
import { useT } from "@/i18n/useT";
import { formatLongDate } from "@/lib/format";
import { useTheme } from "@/lib/useTheme";
import { addDays } from "@/shared/dates";
import type { CalendarCell, CellState } from "@/shared/habit-history";
import { layout } from "@/shared/tokens";

/** Segunda-feira qualquer: base para os nomes dos dias da semana no idioma atual. */
const MONDAY = "2024-01-01";

interface Props {
  weeks: CalendarCell[][];
}

/** Calendário do mês: feito (preenchido), não feito (contorno de perigo), pulado (tracejado) e hoje (contorno de destaque). */
export function MonthCalendar({ weeks }: Props) {
  const t = useT();
  const theme = useTheme();
  const locale = useLocale();
  const heads = useMemo(() => {
    const format = new Intl.DateTimeFormat(locale, { weekday: "narrow", timeZone: "UTC" });
    return Array.from({ length: 7 }, (_, i) => format.format(new Date(`${addDays(MONDAY, i)}T00:00:00Z`)));
  }, [locale]);

  const cellStyle = (state: CellState) => {
    switch (state) {
      case "done":
        return { backgroundColor: theme.acc, borderColor: theme.acc };
      case "missed":
        return { borderColor: theme.danger };
      case "skipped":
        return { borderColor: theme.mute, borderStyle: "dashed" as const };
      case "pending":
        return { borderColor: theme.acc };
      default:
        return { borderColor: "transparent" };
    }
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {heads.map((h, i) => (
          <View key={`${h}-${i}`} style={styles.cell} accessibilityElementsHidden importantForAccessibility="no">
            <Text variant="captionStrong" tone="mute">
              {h}
            </Text>
          </View>
        ))}
      </View>
      {weeks.map((week) => (
        <View key={week[0]?.date} style={styles.row}>
          {week.map((cell) =>
            cell.inMonth ? (
              <View
                key={cell.date}
                accessible
                accessibilityLabel={`${formatLongDate(cell.date, locale)}, ${t(`history.state.${cell.state}`)}`}
                style={styles.cell}
              >
                <View style={[styles.day, cellStyle(cell.state)]}>
                  <Text
                    variant="bodyMedium"
                    tone={cell.state === "done" ? "accInk" : cell.state === "off" ? "mute" : "ink"}
                  >
                    {Number(cell.date.slice(8))}
                  </Text>
                </View>
              </View>
            ) : (
              <View key={cell.date} style={styles.cell} />
            ),
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 4 },
  row: { flexDirection: "row" },
  cell: { flex: 1, minHeight: layout.minTouch, alignItems: "center", justifyContent: "center" },
  day: { width: 38, height: 38, borderRadius: 19, borderWidth: 2, alignItems: "center", justifyContent: "center" },
});
