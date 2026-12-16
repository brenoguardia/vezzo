import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/ui";
import { useT } from "@/i18n/useT";
import { layout } from "@/shared/tokens";

interface Props {
  label: string;
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
}

/** Setas de mês com o nome do mês no centro; áreas de toque de 44 pt. */
export function MonthNav({ label, canPrev, canNext, onPrev, onNext }: Props) {
  const t = useT();
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("history.prevMonth")}
        accessibilityState={{ disabled: !canPrev }}
        disabled={!canPrev}
        onPress={onPrev}
        style={[styles.arrow, !canPrev && styles.off]}
      >
        <Text variant="screenTitle" tone="acc" accessibilityElementsHidden importantForAccessibility="no">
          ‹
        </Text>
      </Pressable>
      <Text variant="sectionTitle" accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.label}>
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("history.nextMonth")}
        accessibilityState={{ disabled: !canNext }}
        disabled={!canNext}
        onPress={onNext}
        style={[styles.arrow, !canNext && styles.off]}
      >
        <Text variant="screenTitle" tone="acc" accessibilityElementsHidden importantForAccessibility="no">
          ›
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  arrow: { minWidth: layout.minTouch, minHeight: layout.minTouch, alignItems: "center", justifyContent: "center" },
  off: { opacity: 0.35 },
  label: { flex: 1, textAlign: "center" },
});
