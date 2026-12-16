import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { unarchiveHabit } from "@/api/habits";
import { Button, Card, EmojiTile, HabitsListSkeleton, Text } from "@/components/ui";
import { BulkDeleteDialog } from "@/features/habits/BulkDeleteDialog";
import { DeleteHabitDialog } from "@/features/habits/DeleteHabitDialog";
import { EditHabitPanel } from "@/features/habits/EditHabitPanel";
import { SyncStatus, useLoadingFirst } from "@/features/habits/SyncStatus";
import { activeHabits } from "@/features/habits/selectors";
import { habitGoalLine } from "@/features/habits/subtitle";
import { SettingsShell } from "@/features/profile/SettingsShell";
import { useLocale } from "@/i18n/useLocale";
import { useT } from "@/i18n/useT";
import { useLayoutMode } from "@/lib/useLayoutMode";
import { useTheme } from "@/lib/useTheme";
import type { HabitDto } from "@/shared/schemas";
import { useHabitsStore } from "@/store/habits";
import { useToastStore } from "@/store/toast";

/** Gerenciar hábitos (aba Hábitos): ativos, arquivados e atalho para criar. */
export default function Habits() {
  const t = useT();
  const router = useRouter();
  const theme = useTheme();
  const locale = useLocale();
  const habits = useHabitsStore((s) => s.habits);
  const selectedId = useHabitsStore((s) => s.selectedHabitId);
  const selectHabit = useHabitsStore((s) => s.selectHabit);
  const { dual } = useLayoutMode();
  const upsert = useHabitsStore((s) => s.upsertHabit);
  const showToast = useToastStore((s) => s.show);
  const loadingFirst = useLoadingFirst();
  const active = activeHabits(habits);
  const archived = habits.filter((h) => h.archivedAt);
  const [deleting, setDeleting] = useState<HabitDto | null>(null);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [confirmingBulk, setConfirmingBulk] = useState(false);
  const allIds = [...active, ...archived].map((h) => h.id);
  // Ids que sumiram da lista (ex.: sincronização) saem da seleção.
  const chosen = selected.filter((id) => allIds.includes(id));
  const allChosen = allIds.length > 0 && chosen.length === allIds.length;

  const stopSelecting = () => {
    setSelecting(false);
    setSelected([]);
    setConfirmingBulk(false);
  };
  const toggle = (id: string) => setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  async function unarchive(id: string) {
    try {
      upsert(await unarchiveHabit(id));
    } catch {
      showToast(t("habit.unarchiveError"));
    }
  }

  const open = (h: HabitDto) =>
    selecting
      ? toggle(h.id)
      : dual
        ? selectHabit(h.id)
        : router.push({ pathname: "/habit/[id]", params: { id: h.id } });
  const editing = dual && !selecting ? active.find((h) => h.id === selectedId) : undefined;
  const subtitle = (h: HabitDto) => habitGoalLine(h, locale);

  // Dual (docs/08): esquerda a lista, direita a edição do hábito selecionado.
  const aside = selecting ? (
    <Text tone="mute">{t("manage.selectingHint")}</Text>
  ) : editing ? (
    <EditHabitPanel
      id={editing.id}
      onSaved={() => undefined}
      onCancel={() => selectHabit(null)}
      onRemoved={() => selectHabit(null)}
    />
  ) : (
    <Text tone="mute">{t("manage.selectHint")}</Text>
  );

  const footer = (
    <View style={styles.footer}>
      <View style={styles.footerRow}>
        <Text variant="bodyStrong" style={styles.flex}>
          {t("manage.selectedCount", { count: chosen.length })}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => setSelected(allChosen ? [] : allIds)}
          style={styles.unarchive}
        >
          <Text variant="bodyStrong" tone="acc">
            {allChosen ? t("manage.clearSelection") : t("manage.selectAll")}
          </Text>
        </Pressable>
      </View>
      <Button
        variant="danger"
        label={t("manage.deleteSelected", { count: chosen.length })}
        disabled={chosen.length === 0}
        onPress={() => setConfirmingBulk(true)}
      />
    </View>
  );

  return (
    <SettingsShell aside={aside} asideScrolls={!editing} footer={selecting ? footer : undefined}>
      <View style={styles.titleRow}>
        <Text variant="screenTitle" accessibilityRole="header" style={styles.flex}>
          {t("manage.title")}
        </Text>
        {allIds.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => (selecting ? stopSelecting() : setSelecting(true))}
            style={styles.unarchive}
          >
            <Text variant="bodyStrong" tone="acc">
              {selecting ? t("manage.cancelSelect") : t("manage.select")}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {selecting ? null : <Button label={t("manage.newHabit")} onPress={() => router.push("/habit/new")} />}
      <SyncStatus />

      <Text variant="label" tone="mute">
        {t("manage.active")}
      </Text>
      {loadingFirst ? (
        <HabitsListSkeleton />
      ) : active.length === 0 ? (
        <Text tone="mute">{t("home.emptySub")}</Text>
      ) : (
        <View style={styles.list}>
          {active.map((h) => (
            <Card
              key={h.id}
              radius={20}
              padding={13}
              onPress={() => open(h)}
              accessibilityLabel={`${h.name}. ${subtitle(h)}`}
              style={[
                styles.row,
                dual && !selecting && selectedId === h.id && { borderWidth: 2, borderColor: theme.acc },
              ]}
            >
              {selecting ? (
                <SelectBox checked={chosen.includes(h.id)} label={t("manage.selectRowLabel", { name: h.name })} />
              ) : null}
              <EmojiTile emoji={h.emoji} size={40} />
              <View style={styles.flex}>
                <Text variant="bodyStrong" numberOfLines={1}>
                  {h.name}
                </Text>
                <Text variant="caption" tone="mute">
                  {subtitle(h)}
                </Text>
              </View>
              {selecting ? null : (
                <Text tone="mute" accessibilityElementsHidden importantForAccessibility="no">
                  ›
                </Text>
              )}
            </Card>
          ))}
        </View>
      )}

      <Text variant="label" tone="mute" style={styles.section}>
        {t("manage.archivedSection")}
      </Text>
      {archived.length === 0 ? (
        <Text tone="mute">{t("manage.emptyArchived")}</Text>
      ) : (
        <View style={styles.list}>
          {archived.map((h) => (
            <Card
              key={h.id}
              radius={20}
              padding={13}
              onPress={selecting ? () => toggle(h.id) : undefined}
              accessibilityLabel={selecting ? `${h.name}. ${t("habit.archived")}` : undefined}
              style={styles.row}
            >
              {selecting ? (
                <SelectBox checked={chosen.includes(h.id)} label={t("manage.selectRowLabel", { name: h.name })} />
              ) : null}
              <View style={[styles.row, styles.flex, styles.dim]}>
                <EmojiTile emoji={h.emoji} size={40} />
                <View style={styles.flex}>
                  <Text variant="bodyStrong" numberOfLines={1}>
                    {h.name}
                  </Text>
                  <Text variant="caption" tone="mute">
                    {t("habit.archived")}
                  </Text>
                </View>
              </View>
              {selecting ? null : (
                <>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${t("habit.unarchive")}: ${h.name}`}
                    onPress={() => void unarchive(h.id)}
                    style={styles.unarchive}
                  >
                    <Text variant="bodyStrong" tone="acc">
                      {t("habit.unarchive")}
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${t("habit.delete")}: ${h.name}`}
                    onPress={() => setDeleting(h)}
                    style={styles.unarchive}
                  >
                    <Text variant="bodyStrong" tone="danger">
                      {t("habit.deleteConfirm")}
                    </Text>
                  </Pressable>
                </>
              )}
            </Card>
          ))}
        </View>
      )}
      <DeleteHabitDialog habit={deleting} onCancel={() => setDeleting(null)} onDeleted={() => setDeleting(null)} />
      <BulkDeleteDialog
        ids={confirmingBulk ? chosen : []}
        onCancel={() => setConfirmingBulk(false)}
        onDeleted={stopSelecting}
      />
    </SettingsShell>
  );
}

/** Caixa de seleção decorativa: o `Card` pai é o botão (e carrega o rótulo de acessibilidade). */
function SelectBox({ checked, label }: { checked: boolean; label: string }) {
  const theme = useTheme();
  return (
    <View
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      style={[
        styles.box,
        checked ? { backgroundColor: theme.acc, borderColor: theme.acc } : { borderColor: theme.line },
      ]}
    >
      {checked ? (
        <Text variant="bodyStrong" style={{ color: theme.accInk }}>
          ✓
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  footer: { gap: 10 },
  footerRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  flex: { flex: 1 },
  list: { gap: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 66 },
  section: { marginTop: 8 },
  dim: { opacity: 0.6 },
  unarchive: { minHeight: 44, minWidth: 44, justifyContent: "center", alignItems: "center", paddingHorizontal: 6 },
});
