import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Button, EmojiTile, SelectBox, Text } from "@/components/ui";
import type { LandingCopy } from "@/i18n/landing";
import { useTheme } from "@/lib/useTheme";
import { layout, radius } from "@/shared/tokens";
import { DemoShell, fill } from "./DemoShell";

const plural = (text: { one: string; other: string }, count: number) =>
  fill(count === 1 ? text.one : text.other, { count });

/**
 * Exclusão em lote: Selecionar, marque vários, Excluir (N) com confirmação, e Restaurar para repetir.
 * Os hábitos de exemplo vêm do texto do idioma atual; só o que foi excluído e marcado fica no estado.
 */
export function BulkDemo({ copy }: { copy: LandingCopy["bulkDemo"] }) {
  const theme = useTheme();
  const [removed, setRemoved] = useState<number[]>([]);
  const [selecting, setSelecting] = useState(false);
  const [chosen, setChosen] = useState<number[]>([]);
  const [confirming, setConfirming] = useState(false);

  const visible = copy.habits.map((habit, index) => ({ habit, index })).filter(({ index }) => !removed.includes(index));
  const allChosen = visible.length > 0 && chosen.length === visible.length;

  const stop = () => {
    setSelecting(false);
    setChosen([]);
    setConfirming(false);
  };
  const toggle = (index: number) => {
    setConfirming(false);
    setChosen((c) => (c.includes(index) ? c.filter((i) => i !== index) : [...c, index]));
  };
  const remove = () => {
    setRemoved((r) => [...r, ...chosen]);
    stop();
  };

  return (
    <DemoShell hint={copy.hint} testID="bulk-demo">
      <View style={styles.titleRow}>
        <Text variant="bodyStrong" accessibilityRole="header" aria-level={3}>
          {copy.title}
        </Text>
        {visible.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => (selecting ? stop() : setSelecting(true))}
            style={styles.link}
          >
            <Text variant="bodyStrong" tone="acc">
              {selecting ? copy.cancel : copy.select}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {visible.length === 0 ? (
        <Text tone="mute" accessibilityLiveRegion="polite">
          {plural(copy.deleted, removed.length)}
        </Text>
      ) : (
        <View style={styles.list}>
          {visible.map(({ habit, index }) => (
            <Pressable
              key={habit.name}
              accessibilityRole={selecting ? "checkbox" : "text"}
              accessibilityLabel={selecting ? fill(copy.rowLabel, { name: habit.name }) : habit.name}
              accessibilityState={selecting ? { checked: chosen.includes(index) } : undefined}
              disabled={!selecting}
              onPress={() => toggle(index)}
              style={[styles.row, { backgroundColor: theme.bg, borderColor: theme.line }]}
            >
              {selecting ? <SelectBox checked={chosen.includes(index)} label={habit.name} /> : null}
              <EmojiTile emoji={habit.emoji} size={40} />
              <View style={styles.flex}>
                <Text variant="bodyStrong" numberOfLines={1}>
                  {habit.name}
                </Text>
                <Text variant="caption" tone="mute">
                  {habit.detail}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      )}

      {selecting && visible.length > 0 ? (
        <View style={styles.footer} accessibilityLiveRegion="polite">
          <View style={styles.titleRow}>
            <Text variant="bodyStrong" testID="bulk-count">
              {plural(copy.selectedCount, chosen.length)}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setConfirming(false);
                setChosen(allChosen ? [] : visible.map(({ index }) => index));
              }}
              style={styles.link}
            >
              <Text variant="bodyStrong" tone="acc">
                {allChosen ? copy.clearSelection : copy.selectAll}
              </Text>
            </Pressable>
          </View>
          {confirming ? (
            <View style={[styles.confirm, { borderColor: theme.line }]}>
              <Text variant="bodyStrong">{plural(copy.confirmTitle, chosen.length)}</Text>
              <Text variant="caption" tone="mute">
                {copy.confirmBody}
              </Text>
              <View style={styles.actions}>
                <Button label={copy.confirm} variant="danger" onPress={remove} style={styles.action} />
                <Button
                  label={copy.keep}
                  variant="secondary"
                  onPress={() => setConfirming(false)}
                  style={styles.action}
                />
              </View>
            </View>
          ) : (
            <Button
              label={fill(copy.deleteSelected, { count: chosen.length })}
              variant="danger"
              disabled={chosen.length === 0}
              onPress={() => setConfirming(true)}
            />
          )}
        </View>
      ) : null}

      {removed.length > 0 ? (
        <Button
          label={copy.restore}
          variant="secondary"
          onPress={() => {
            setRemoved([]);
            stop();
          }}
        />
      ) : null}
    </DemoShell>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  link: { minHeight: layout.minTouch, justifyContent: "center" },
  list: { gap: 8 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 60,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.card,
    borderWidth: 1,
  },
  footer: { gap: 10 },
  confirm: { gap: 8, borderTopWidth: 1, paddingTop: 12 },
  actions: { flexDirection: "row", gap: 10 },
  action: { flex: 1 },
});
