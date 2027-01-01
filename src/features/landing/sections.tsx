import { Link } from "expo-router";
import { createElement, type ReactNode, useState } from "react";
import { Image, Linking, Platform, Pressable, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Text } from "@/components/ui";
import type { LandingCopy, LandingRow } from "@/i18n/landing";
import { useLocale } from "@/i18n/useLocale";
import { useTheme } from "@/lib/useTheme";
import { MAKER_URL, PROMO_VIDEO, STORE_LINKS, youtubeId } from "@/shared/landing";
import { LEGAL_CONFIG } from "@/shared/legal/config";
import { fontFamily, layout, palettes, radius } from "@/shared/tokens";
import { BulkDemo } from "./BulkDemo";
import { CreateDemo } from "./CreateDemo";
import { HistoryDemo } from "./HistoryDemo";
import { IntervalDemo } from "./IntervalDemo";
import { LiveDemo } from "./LiveDemo";
import { NotesDemo } from "./NotesDemo";
import { ReminderDemo } from "./ReminderDemo";
import { RewardDemo } from "./RewardDemo";
import { StoreBadge } from "./StoreBadge";
import { StreakDemo } from "./StreakDemo";
import { ThemeDemo } from "./ThemeDemo";
import { TimerDemo } from "./TimerDemo";
import { TodayDemo } from "./TodayDemo";

export const MAX_WIDTH = 1120;

/** Coluna centralizada com a largura máxima da página e a margem lateral do projeto. */
export function Container({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[styles.container, style]}>{children}</View>;
}

function H2({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return (
    <Text variant="screenTitle" accessibilityRole="header" aria-level={2} style={wide ? styles.h2Wide : undefined}>
      {children}
    </Text>
  );
}

export function Stores({ copy, center }: { copy: LandingCopy["stores"]; center?: boolean }) {
  return (
    <View style={[styles.stores, center && styles.center]}>
      <StoreBadge
        testID="badge-app-store"
        icon="apple"
        caption={copy.appStoreLabel}
        store={copy.appStore}
        url={STORE_LINKS.appStore}
        soonLabel={copy.soon}
      />
      <StoreBadge
        testID="badge-play-store"
        icon="play"
        caption={copy.playStoreLabel}
        store={copy.playStore}
        url={STORE_LINKS.playStore}
        soonLabel={copy.soon}
      />
    </View>
  );
}

/** Link e id do vídeo promocional no idioma atual; `null` enquanto `PROMO_VIDEO` não tiver URL válida. */
function usePromoVideo(): { url: string; id: string } | null {
  const locale = useLocale();
  const url = PROMO_VIDEO[locale === "en" ? "en" : "pt-BR"];
  const id = url ? youtubeId(url) : null;
  return url && id ? { url, id } : null;
}

/**
 * Vídeo promocional, em destaque no topo. Começa como um cartão com botão de play (nada do YouTube é carregado antes
 * do toque: sem cookies nem rastreamento) e vira o player ao tocar. Fora da web, abre o YouTube.
 */
/** Player enxuto: sem barra de controles, sem anotações, sem sugestões e sem tela cheia do YouTube. */
const EMBED_PARAMS =
  "autoplay=1&controls=0&rel=0&modestbranding=1&iv_load_policy=3&cc_load_policy=0&disablekb=1&fs=0&playsinline=1";

const VIDEO_POSTER = {
  "pt-BR": require("../../../assets/images/video-thumb-pt-BR.jpg"),
  en: require("../../../assets/images/video-thumb-en.jpg"),
} as const;

function PromoVideo({ copy, url, id }: { copy: LandingCopy["video"]; url: string; id: string }) {
  const theme = useTheme();
  const locale = useLocale();
  const [playing, setPlaying] = useState(false);
  const web = Platform.OS === "web";
  return (
    <View
      testID="promo-video"
      style={[styles.videoFrame, { backgroundColor: palettes.dark.bg, borderColor: theme.line }]}
    >
      {playing && web ? (
        createElement("iframe", {
          title: copy.title,
          src: `https://www.youtube-nocookie.com/embed/${id}?${EMBED_PARAMS}`,
          allow: "autoplay; encrypted-media; picture-in-picture; fullscreen",
          style: { width: "100%", height: "100%", border: 0 },
        })
      ) : (
        <Pressable
          testID="watch-video"
          accessibilityRole={web ? "button" : "link"}
          accessibilityLabel={web ? copy.play : copy.open}
          onPress={() => (web ? setPlaying(true) : void Linking.openURL(url))}
          style={({ pressed }) => [styles.videoPlay, { opacity: pressed ? 0.9 : 1 }]}
        >
          <Image
            accessibilityIgnoresInvertColors
            alt=""
            source={VIDEO_POSTER[locale === "en" ? "en" : "pt-BR"]}
            style={styles.poster}
          />
          <View style={styles.playRow}>
            <View style={[styles.playDisc, { backgroundColor: theme.acc }]}>
              <Svg width={26} height={26} viewBox="0 0 24 24" aria-hidden>
                <Path d="M8 5v14l11-7z" fill={theme.accInk} />
              </Svg>
            </View>
            <View style={[styles.playPill, { backgroundColor: palettes.dark.bg }]}>
              <Text style={[styles.playLabel, { color: palettes.dark.ink }]}>{copy.play}</Text>
            </View>
          </View>
        </Pressable>
      )}
    </View>
  );
}

/** Topo da página. Com vídeo, ele ocupa a coluna de destaque; sem vídeo, a coluna mostra a demo "Hoje". */
export function Hero({ copy, wide }: { copy: LandingCopy; wide: boolean }) {
  const theme = useTheme();
  const video = usePromoVideo();
  return (
    <Container style={[styles.hero, wide && styles.heroWide]}>
      <View style={[styles.heroText, wide && styles.heroTextWide]}>
        <Text variant="display" accessibilityRole="header" aria-level={1} style={wide ? styles.h1Wide : styles.h1}>
          {copy.hero.title}
        </Text>
        <Text tone="mute" style={styles.lead}>
          {copy.hero.subtitle}
        </Text>
        <View style={[styles.price, { backgroundColor: theme.tint }]}>
          <Text variant="bodyStrong">{copy.hero.price}</Text>
        </View>
        <Stores copy={copy.stores} />
      </View>
      <View style={[styles.heroDemo, wide && styles.heroDemoWide]}>
        {video ? <PromoVideo copy={copy.video} {...video} /> : <TodayDemo copy={copy.demo} />}
      </View>
    </Container>
  );
}

/** Responde de cara à objeção de um app pago: preço único, sem anúncios, dados do usuário. */
export function PromiseBand({ copy, wide }: { copy: LandingCopy["promise"]; wide: boolean }) {
  const theme = useTheme();
  return (
    <Container style={styles.promiseWrap}>
      <View style={[styles.promise, wide && styles.promiseWide]}>
        {copy.items.map((item) => (
          <View key={item.title} style={[styles.promiseItem, { borderTopColor: theme.acc }]}>
            <Text variant="sectionTitle" accessibilityRole="header" aria-level={3}>
              {item.title}
            </Text>
            <Text tone="mute">{item.body}</Text>
          </View>
        ))}
      </View>
    </Container>
  );
}

function RowVisual({ row, copy }: { row: LandingRow; copy: LandingCopy }) {
  switch (row.id) {
    case "reminders":
      return <ReminderDemo copy={copy.reminder} />;
    case "create":
      return <CreateDemo copy={copy.create} days={copy.days} />;
    case "interval":
      return <IntervalDemo copy={copy.intervalDemo} />;
    case "timer":
      return <TimerDemo copy={copy.timerDemo} />;
    case "live":
      return <LiveDemo copy={copy.liveDemo} />;
    case "history":
      return <HistoryDemo copy={copy.historyDemo} days={copy.days} />;
    case "reward":
      return <RewardDemo copy={copy.reward} />;
    case "notes":
      return <NotesDemo copy={copy.notes} />;
    case "bulk":
      return <BulkDemo copy={copy.bulkDemo} />;
    case "streak":
      return <StreakDemo copy={copy.streakDemo} days={copy.days} />;
    case "theme":
      return <ThemeDemo copy={copy.themeDemo} />;
  }
}

interface FeatureRowProps {
  title: string;
  body: string;
  visual: ReactNode;
  wide: boolean;
  reverse?: boolean;
}

/** Texto de um lado e a demo interativa do outro; alterna o lado nas telas largas. */
function FeatureRow({ title, body, visual, wide, reverse }: FeatureRowProps) {
  const theme = useTheme();
  return (
    <View
      style={[styles.row, { borderTopColor: theme.line }, wide && styles.rowWide, wide && reverse && styles.rowReverse]}
    >
      <View style={[styles.rowText, wide && styles.rowTextWide]}>
        <H2 wide={wide}>{title}</H2>
        <Text tone="mute" style={styles.lead}>
          {body}
        </Text>
      </View>
      <View style={[styles.rowVisual, wide && styles.rowVisualWide, wide && reverse && styles.rowVisualStart]}>
        {visual}
      </View>
    </View>
  );
}

/** "Experimente": a demo do Hoje logo no começo, para a pessoa sentir o app antes de ler. Só quando o hero tem vídeo. */
export function TryIt({ copy, wide }: { copy: LandingCopy; wide: boolean }) {
  if (!usePromoVideo()) return null;
  return (
    <Container style={styles.rows}>
      <FeatureRow title={copy.try.title} body={copy.try.body} wide={wide} visual={<TodayDemo copy={copy.demo} />} />
    </Container>
  );
}

/** Ids das funções que merecem uma linha própria; o resto vai para o explorador. */
const HIGHLIGHTS: LandingRow["id"][] = ["reminders", "live", "reward"];

/** As três funções que mais diferenciam o app, cada uma com a sua demo. */
export function Highlights({ copy, wide }: { copy: LandingCopy; wide: boolean }) {
  const rows = copy.rows.filter((row) => HIGHLIGHTS.includes(row.id));
  return (
    <Container style={styles.rows}>
      {rows.map((row, i) => (
        <FeatureRow
          key={row.id}
          title={row.title}
          body={row.body}
          wide={wide}
          reverse={i % 2 === 0}
          visual={<RowVisual row={row} copy={copy} />}
        />
      ))}
    </Container>
  );
}

/**
 * Lista de funções com uma demo por vez (em vez de uma linha por função): a pessoa escolhe o que quer ver.
 * Nas telas largas a demo fica ao lado da lista; nas estreitas ela abre dentro do item escolhido.
 */
export function FeatureExplorer({ copy, wide }: { copy: LandingCopy; wide: boolean }) {
  const theme = useTheme();
  const rows = copy.rows.filter((row) => !HIGHLIGHTS.includes(row.id));
  const [active, setActive] = useState<LandingRow["id"]>(rows[0].id);
  const current = rows.find((row) => row.id === active) ?? rows[0];
  return (
    <Container style={styles.section}>
      <View style={styles.explorerHead}>
        <H2 wide={wide}>{copy.explorer.title}</H2>
        <Text tone="mute" style={styles.lead}>
          {copy.explorer.subtitle}
        </Text>
      </View>
      <View style={[styles.explorer, wide && styles.explorerWide]}>
        <View
          accessibilityRole="tablist"
          aria-label={copy.explorer.label}
          style={[styles.tabs, wide && styles.tabsWide]}
        >
          {rows.map((row) => {
            const selected = row.id === current.id;
            return (
              <View key={row.id} style={[styles.tabItem, { borderLeftColor: selected ? theme.acc : theme.line }]}>
                <Pressable
                  testID={`tab-${row.id}`}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  onPress={() => setActive(row.id)}
                  style={styles.tab}
                >
                  <Text variant="sectionTitle" tone={selected ? "ink" : "mute"}>
                    {row.title}
                  </Text>
                </Pressable>
                {selected ? (
                  <View style={styles.tabBody}>
                    <Text tone="mute">{row.body}</Text>
                    {wide ? null : <RowVisual row={row} copy={copy} />}
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
        {wide ? (
          <View accessibilityRole="none" style={styles.explorerPanel}>
            <RowVisual row={current} copy={copy} />
          </View>
        ) : null}
      </View>
    </Container>
  );
}

/** Faixa invertida (fundo na cor do texto): o único momento de alto contraste da página. */
export function PrivacyBand({ copy, wide }: { copy: LandingCopy["privacy"]; wide: boolean }) {
  const theme = useTheme();
  const on = { color: theme.bg };
  return (
    <View style={[styles.privacyWrap, { backgroundColor: theme.ink }]}>
      <Container style={[styles.privacy, wide && styles.privacyWide]}>
        <View style={wide ? styles.privacyTitle : undefined}>
          <Text variant="screenTitle" accessibilityRole="header" aria-level={2} style={[wide && styles.h2Wide, on]}>
            {copy.title}
          </Text>
        </View>
        <View style={[styles.privacyBody, wide && styles.privacyBodyWide]}>
          <Text style={[styles.lead, on, styles.soft]}>{copy.body}</Text>
          <View style={styles.points}>
            {copy.points.map((point) => (
              <View key={point} style={styles.point}>
                <Text style={on} accessibilityElementsHidden importantForAccessibility="no">
                  ✓
                </Text>
                <Text variant="bodyMedium" style={on}>
                  {point}
                </Text>
              </View>
            ))}
          </View>
          <Link href="/privacy" asChild>
            <Pressable accessibilityRole="link" style={styles.linkBox}>
              <Text style={[styles.link, on]}>{copy.link}</Text>
            </Pressable>
          </Link>
        </View>
      </Container>
    </View>
  );
}

/** Perguntas que travam a compra de um app pago, em sanfona acessível (uma aberta por vez). */
export function Faq({ copy, wide }: { copy: LandingCopy["faq"]; wide: boolean }) {
  const theme = useTheme();
  const [open, setOpen] = useState<number | null>(0);
  return (
    <Container style={styles.section}>
      <View style={styles.faq}>
        <H2 wide={wide}>{copy.title}</H2>
        <View>
          {copy.items.map((item, i) => {
            const expanded = open === i;
            return (
              <View key={item.q} style={[styles.faqItem, { borderTopColor: theme.line }]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={item.q}
                  accessibilityState={{ expanded }}
                  onPress={() => setOpen(expanded ? null : i)}
                  style={styles.faqQuestion}
                >
                  <Text variant="sectionTitle" style={styles.faqText}>
                    {item.q}
                  </Text>
                  <Text variant="sectionTitle" tone="acc" accessibilityElementsHidden importantForAccessibility="no">
                    {expanded ? "−" : "+"}
                  </Text>
                </Pressable>
                {expanded ? (
                  <Text tone="mute" style={styles.faqAnswer}>
                    {item.a}
                  </Text>
                ) : null}
              </View>
            );
          })}
        </View>
      </View>
    </Container>
  );
}

export function FinalCta({ copy, stores }: { copy: LandingCopy["cta"]; stores: LandingCopy["stores"] }) {
  return (
    <Container style={[styles.section, styles.cta]}>
      <Text variant="display" accessibilityRole="header" aria-level={2} style={styles.ctaTitle}>
        {copy.title}
      </Text>
      <Text tone="mute" style={styles.ctaSub}>
        {copy.subtitle}
      </Text>
      <Stores copy={stores} center />
    </Container>
  );
}

export function Footer({ copy }: { copy: LandingCopy["footer"] }) {
  const theme = useTheme();
  const locale = useLocale();
  const year = new Date().getFullYear();
  const email = LEGAL_CONFIG.contactEmail;
  return (
    <View style={[styles.footer, { borderTopColor: theme.line }]}>
      <Container style={styles.footerInner}>
        <View style={styles.footerLinks}>
          <Link href="/privacy" asChild>
            <Pressable accessibilityRole="link" style={styles.linkBox}>
              <Text variant="bodyMedium" tone="mute">
                {copy.privacy}
              </Text>
            </Pressable>
          </Link>
          <Link href="/terms" asChild>
            <Pressable accessibilityRole="link" style={styles.linkBox}>
              <Text variant="bodyMedium" tone="mute">
                {copy.terms}
              </Text>
            </Pressable>
          </Link>
          <Link href="/account-deletion" asChild>
            <Pressable accessibilityRole="link" style={styles.linkBox}>
              <Text variant="bodyMedium" tone="mute">
                {copy.deletion}
              </Text>
            </Pressable>
          </Link>
          {email ? (
            <Pressable
              accessibilityRole="link"
              style={styles.linkBox}
              onPress={() => void Linking.openURL(`mailto:${email}`)}
            >
              <Text variant="bodyMedium" tone="mute">
                {copy.contact}
              </Text>
            </Pressable>
          ) : null}
          <Link href={MAKER_URL[locale]} asChild>
            <Pressable accessibilityRole="link" style={styles.linkBox}>
              <Text variant="bodyMedium" tone="mute">
                {copy.madeBy}
              </Text>
            </Pressable>
          </Link>
        </View>
        <Text variant="caption" tone="mute">
          © {year} Vezzo · {LEGAL_CONFIG.controllerName ?? "Vezzo"}. {copy.rights}
        </Text>
      </Container>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: "100%", maxWidth: MAX_WIDTH, alignSelf: "center", paddingHorizontal: layout.screenMargin },
  center: { justifyContent: "center" },
  stores: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 4 },
  videoFrame: {
    width: "100%",
    maxWidth: 640,
    aspectRatio: 16 / 9,
    borderRadius: radius.cardHero,
    borderWidth: 1,
    overflow: "hidden",
  },
  videoPlay: { flex: 1, justifyContent: "flex-end", minHeight: layout.minTouch },
  playRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: "5.5%", paddingBottom: "9%" },
  playDisc: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  poster: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%", objectFit: "cover" },
  playPill: { borderRadius: 999, paddingHorizontal: 18, paddingVertical: 8 },
  playLabel: { fontFamily: fontFamily.extrabold, fontSize: 18, lineHeight: 24 },
  hero: { paddingTop: 16, paddingBottom: 48, gap: 32 },
  heroWide: { flexDirection: "row", alignItems: "center", gap: 64, paddingTop: 48, paddingBottom: 72 },
  heroText: { gap: 20 },
  heroTextWide: { flex: 1 },
  h1: { fontSize: 46, lineHeight: 50, letterSpacing: -1.8 },
  h1Wide: { fontSize: 60, lineHeight: 62, letterSpacing: -2.4, maxWidth: 580 },
  h2Wide: { fontSize: 40, lineHeight: 44, letterSpacing: -1.2 },
  lead: { fontSize: 18, lineHeight: 28, maxWidth: 500 },
  soft: { opacity: 0.8 },
  price: { alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10 },
  heroDemo: { alignItems: "center" },
  heroDemoWide: { flex: 1.15, alignItems: "flex-end" },
  promiseWrap: { paddingBottom: 24 },
  promise: { gap: 24 },
  promiseWide: { flexDirection: "row", gap: 40 },
  promiseItem: { flex: 1, borderTopWidth: 3, paddingTop: 20, gap: 6 },
  section: { paddingVertical: 48, gap: 24 },
  rows: { paddingVertical: 8 },
  row: { borderTopWidth: 1, paddingVertical: 48, gap: 32 },
  rowWide: { flexDirection: "row", alignItems: "center", gap: 72, paddingVertical: 64 },
  rowReverse: { flexDirection: "row-reverse" },
  rowText: { gap: 16 },
  rowTextWide: { flex: 1 },
  rowVisual: { alignItems: "center" },
  rowVisualWide: { flex: 1, alignItems: "flex-end" },
  rowVisualStart: { alignItems: "flex-start" },
  explorerHead: { gap: 12 },
  explorer: { gap: 24, marginTop: 8 },
  explorerWide: { flexDirection: "row", gap: 64, alignItems: "flex-start" },
  tabs: { gap: 4 },
  tabsWide: { flex: 1 },
  tabItem: { borderLeftWidth: 3, paddingLeft: 16 },
  tab: { minHeight: layout.minTouch + 8, justifyContent: "center" },
  tabBody: { gap: 20, paddingBottom: 16 },
  explorerPanel: { flex: 1.1, alignItems: "flex-end" },
  privacyWrap: { marginTop: 32 },
  privacy: { paddingVertical: 72, gap: 24 },
  privacyWide: { flexDirection: "row", gap: 72 },
  privacyTitle: { flex: 1 },
  privacyBody: { gap: 20 },
  privacyBodyWide: { flex: 1 },
  points: { gap: 10 },
  point: { flexDirection: "row", gap: 10, alignItems: "center" },
  linkBox: { minHeight: layout.minTouch, justifyContent: "center", alignSelf: "flex-start" },
  link: { fontFamily: fontFamily.bold, textDecorationLine: "underline" },
  faq: { width: "100%", maxWidth: 760, alignSelf: "center", gap: 16 },
  faqItem: { borderTopWidth: 1 },
  faqQuestion: {
    minHeight: layout.minTouch + 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    paddingVertical: 12,
  },
  faqText: { flex: 1 },
  faqAnswer: { paddingBottom: 20, maxWidth: 640 },
  cta: { alignItems: "center", paddingVertical: 96 },
  ctaTitle: { textAlign: "center", maxWidth: 720 },
  ctaSub: { textAlign: "center", fontSize: 18, lineHeight: 28 },
  footer: { borderTopWidth: 1, paddingVertical: 24, marginTop: 24 },
  footerInner: { gap: 12 },
  footerLinks: { flexDirection: "row", flexWrap: "wrap", columnGap: 24 },
});
