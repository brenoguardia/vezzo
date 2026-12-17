import { useEffect, useState } from "react";
import { Image, Linking, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { Text } from "@/components/ui";
import { setLocale } from "@/i18n";
import { getLandingCopy } from "@/i18n/landing";
import { useLocale } from "@/i18n/useLocale";
import { useTheme } from "@/lib/useTheme";
import { STORE_LINKS } from "@/shared/landing";
import { fontFamily, layout, radius } from "@/shared/tokens";
import { useThemeStore } from "@/store/theme";
import {
  Container,
  Faq,
  FeatureExplorer,
  FinalCta,
  Footer,
  Hero,
  Highlights,
  PrivacyBand,
  PromiseBand,
  TryIt,
} from "./sections";

/** Largura da janela a partir da qual a landing usa duas colunas (a regra é por largura, nunca por aparelho). */
export const LANDING_WIDE = 900;

/** Botão principal de compra (abre a loja). Some enquanto o app não tem URL de loja. */
function BuyButton({ label, full }: { label: string; full?: boolean }) {
  const theme = useTheme();
  const url = STORE_LINKS.playStore;
  if (!url) return null;
  return (
    <Pressable
      testID="buy-button"
      accessibilityRole="link"
      accessibilityLabel={label}
      onPress={() => void Linking.openURL(url)}
      style={({ pressed }) => [
        styles.buy,
        full && styles.buyFull,
        { backgroundColor: theme.acc, opacity: pressed ? 0.85 : 1 },
      ]}
    >
      <Text tone="accInk" style={styles.buyText}>
        {label}
      </Text>
    </Pressable>
  );
}

function Header({ copy, wide }: { copy: ReturnType<typeof getLandingCopy>; wide: boolean }) {
  const theme = useTheme();
  const locale = useLocale();
  const setMode = useThemeStore((s) => s.setMode);
  return (
    <View style={[styles.headerBar, { backgroundColor: theme.bg, borderBottomColor: theme.line }]}>
      <Container style={styles.header}>
        <View style={styles.brand}>
          <Image
            accessibilityIgnoresInvertColors
            source={require("../../../assets/images/icon.png")}
            style={styles.logo}
          />
          <Text variant="sectionTitle" style={styles.brandText}>
            Vezzo
          </Text>
        </View>
        <View style={styles.actions}>
          {wide ? <BuyButton label={copy.hero.cta} /> : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={copy.nav.language}
            onPress={() => setLocale(locale === "en" ? "pt-BR" : "en")}
            style={[styles.action, { borderColor: theme.line }]}
          >
            <Text variant="captionStrong">{locale === "en" ? "PT" : "EN"}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={copy.nav.theme}
            onPress={() => setMode(theme.scheme === "dark" ? "light" : "dark")}
            style={[styles.action, { borderColor: theme.line }]}
          >
            <Text variant="bodyStrong" accessibilityElementsHidden importantForAccessibility="no">
              {theme.scheme === "dark" ? "☀" : "☾"}
            </Text>
          </Pressable>
        </View>
      </Container>
    </View>
  );
}

/** Página de vendas pública (web): apresenta o app, as funções e os links legais. */
export function LandingScreen() {
  const theme = useTheme();
  const locale = useLocale();
  const { width } = useWindowDimensions();
  const wide = width >= LANDING_WIDE;
  const copy = getLandingCopy(locale);

  // Mantém o idioma do documento coerente com o texto exibido (leitores de tela e tradutores do navegador).
  useEffect(() => {
    if (Platform.OS === "web" && typeof document !== "undefined") document.documentElement.lang = locale;
  }, [locale]);

  const [pastHero, setPastHero] = useState(false);
  // Nas telas estreitas o botão de compra fixo aparece depois que o hero sai de vista.
  const showBar = !wide && pastHero && STORE_LINKS.playStore !== null;

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <ScrollView
        stickyHeaderIndices={[0]}
        scrollEventThrottle={100}
        onScroll={(e) => setPastHero(e.nativeEvent.contentOffset.y > 640)}
        contentContainerStyle={[styles.content, !wide && STORE_LINKS.playStore !== null && styles.contentBar]}
      >
        <Header copy={copy} wide={wide} />
        <Hero copy={copy} wide={wide} />
        <PromiseBand copy={copy.promise} wide={wide} />
        <TryIt copy={copy} wide={wide} />
        <Highlights copy={copy} wide={wide} />
        <FeatureExplorer copy={copy} wide={wide} />
        <PrivacyBand copy={copy.privacy} wide={wide} />
        <Faq copy={copy.faq} wide={wide} />
        <FinalCta copy={copy.cta} stores={copy.stores} />
        <Footer copy={copy.footer} />
      </ScrollView>
      {showBar ? (
        <View style={[styles.bar, { backgroundColor: theme.bg, borderTopColor: theme.line }]}>
          <BuyButton label={copy.hero.cta} full />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flexGrow: 1 },
  contentBar: { paddingBottom: 72 },
  headerBar: { borderBottomWidth: 1, zIndex: 10 },
  buy: {
    minHeight: layout.minTouch,
    borderRadius: radius.button,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  buyFull: { width: "100%", minHeight: 52 },
  buyText: { fontFamily: fontFamily.extrabold, fontSize: 16, lineHeight: 22 },
  bar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 1,
    paddingHorizontal: layout.screenMargin,
    paddingTop: 10,
    paddingBottom: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 16,
    paddingBottom: 8,
  },
  brand: { flexDirection: "row", alignItems: "center", gap: 10 },
  logo: { width: 36, height: 36, borderRadius: 10 },
  brandText: { fontFamily: fontFamily.extrabold, fontSize: 22, lineHeight: 28 },
  actions: { flexDirection: "row", gap: 8, alignItems: "center" },
  action: {
    minWidth: layout.minTouch,
    minHeight: layout.minTouch,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
  },
});
