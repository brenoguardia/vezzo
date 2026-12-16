# 01 · Arquitetura

## Visão
```
[ App Expo (telas em src/app/) ] --fetch /api/*--> [ Servidor Expo Router: src/app/api/**/+api.ts ]
         |                                         |--Prisma--> [ MongoDB Atlas ]
         |                                         |--Better Auth (sessões, OAuth)
         |                                         \--Resend (e-mails)
         \--expo-notifications (locais) <-- [ Expo Push Service ] <-- rotas de API (pushes remotos)
```
Um único projeto Expo contém app e backend. O mesmo código TypeScript e os mesmos schemas Zod servem os dois lados. O app funciona offline para marcar hábitos: grava no store local e sincroniza quando houver rede.

## Expo Router full stack (API Routes)
- `app.json`: `"web": { "output": "server" }` e plugin `expo-router` com `"origin"` (URL de produção; usado para resolver `fetch("/api/...")` nativo). Consulte a documentação atual de "API Routes" do Expo Router, pois a configuração pode mudar entre SDKs.
- Cada arquivo `src/app/api/**/+api.ts` exporta funções nomeadas por método HTTP (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) com assinatura `(request: Request, params: Record<string,string>) => Response` (Web Standard Request/Response). Arquivos `+api.ts` não entram no bundle do cliente.
- Rotas dinâmicas: `habits/[id]+api.ts`; catch-all: `auth/[...auth]+api.ts`.
- Em desenvolvimento, `bunx expo start` serve as rotas junto com o app. Em produção o servidor é gerado com `bunx expo export --platform web` e hospedado (ver abaixo). O app nativo aponta para o servidor por `EXPO_PUBLIC_API_URL`.
- **Fronteira cliente/servidor**: código de servidor fica em `src/server/` e só é importado por arquivos `+api.ts`. Variáveis sem prefixo `EXPO_PUBLIC_` existem apenas no servidor. Nunca importar `src/server` de uma tela.

### Hospedagem e riscos (decidir na Fase 0)
- **Decisão da Fase 0: servidor Node** com `expo-server/adapter/express` (`server.js`, `Dockerfile`). O EAS Hosting roda em workers e não carrega o engine nativo do Prisma (testado: `/api/health` ok, rotas com Prisma falham); Prisma 6 + MongoDB + Resend funcionam em Node. Detalhes em `docs/11-hospedagem.md`.
- Reutilizar uma única instância de `PrismaClient` por processo (`src/server/db.ts`) e pool de conexões do MongoDB Atlas adequado ao modelo de hospedagem.
- Limite de taxa em memória não funciona em ambientes sem estado; use o rate limit do Better Auth com armazenamento em banco e um contador em MongoDB para as demais rotas.
- Variáveis secretas configuradas no host (EAS: `eas env:create`), nunca no bundle do cliente.

## Estrutura do projeto
```
vezzo/
  app.config.ts  package.json  tsconfig.json  eslint.config.js  biome.json  eas.json  .env
  prisma/      schema.prisma  seed.ts
  modules/     módulos nativos locais (Expo Modules API), autolinking por pasta
    vezzo-live/  timer ao vivo no Android (Kotlin); wrapper TypeScript no-op em iOS e web
  scripts/     store-demo.ts  store-compose.ts  release.ts  check-legal.ts  e2e-*.ts
  e2e/         fluxos Maestro (ver e2e/README.md)
  src/app/
    _layout.tsx  _layout.web.tsx  index.tsx (gate)  index.web.tsx (landing)  streak.tsx  playground.tsx (dev)
    (auth)/ welcome  sign-in  sign-up        (recovery)/ forgot-password  check-email  reset-password
    (onboarding)/ name  activities  goals  reminders
    (tabs)/ home (Hoje)  progress  habits  profile
    (settings)/ theme  delete-account  notifications-debug  layout-debug (dev)
    (legal)/ privacy  terms  account-deletion
    habit/ new  [id]/index  [id]/edit  [id]/history  [id]/timer  [id]/notes
    api/
      health+api.ts   auth/[...auth]+api.ts   (Better Auth)
      v1/
        catalog  profile  stats  account  onboarding/complete  push/register
        habits/index  habits/[id]  habits/bulk-delete
        habits/[id]/notes/index  habits/[id]/notes/[noteId]
        habits/[id]/reward  habits/[id]/reward/claim
        logs/index  logs/batch
  src/
    shared/    schemas/*.ts  tokens.ts  categories.ts  stats.ts  frequency.ts  reward.ts
               habit-history.ts  timer.ts  timer-live.ts  logs.ts  dates.ts  legal/  (cliente e servidor)
    server/    db.ts  auth.ts  http.ts (withSession, body, query, json, erros)  mappers.ts
               services/ habits  logs  notes  rewards  stats  profile  onboarding  account  push  catalog
               email/ (Resend + templates)  testing/ (banco em memória para testes de rota)
    api/       cliente HTTP tipado (fetch + schemas Zod)
    auth/      authClient (Better Auth)
    components/ ui/ (Button, Card, Chip, Ring, BarChart, ConfirmDialog...)  layout/
    features/  auth  habits (inclui timer/ e history/)  notes  onboarding  profile  progress  landing  legal
    i18n/      pt-BR.ts  en.ts  landing/  legal/
    store/     theme  onboarding  habits  sync  profile  timer  rewards  notes  snooze  hydration  toast
    lib/       notifications/ (agendamento, ações, timer, timer ao vivo)  habit-stats.ts  layout-mode.ts  useTheme.tsx
```
**Módulos nativos locais:** `modules/vezzo-live` é importado só pelo cliente (`src/lib/notifications/live.ts`) e nunca por código de servidor. Alterar `modules/` ou o manifest (`app.config.ts`, `withPromotedNotifications`) exige novo build nativo (`bunx expo prebuild --platform android` e `bunx expo run:android`); `expo start` sozinho não basta, e a mudança não vai por OTA (`runtimeVersion` é `appVersion`).
Exemplo de rota:
```ts
// src/app/api/v1/logs/index+api.ts
import { withSession, json } from "@/server/http";
import { logUpsert } from "@/shared/schemas";
import { prisma } from "@/server/db";

export const PUT = withSession(async ({ userId, body }) => {
  const input = body(logUpsert);          // valida com Zod; responde 400 se inválido
  const log = await upsertLog(prisma, userId, input);
  return json(log);
});
```
`withSession` lê a sessão do Better Auth a partir dos cabeçalhos da requisição, responde 401 sem sessão e padroniza erros (`docs/03-api.md`).

## Navegação (Expo Router)
- Grupo `(auth)`: sem sessão. `(onboarding)`: sessão e `Profile.onboardingDone = false`. `(tabs)`: sessão e onboarding concluído.
- Guarda: `resolveGate` (`src/auth/guard.ts`) decide o grupo liberado a partir da sessão, do perfil e do onboarding; `src/auth/GatedStack.tsx` expõe só esse grupo (`Stack.Protected`) e a raiz `index.tsx` encaminha com `<Redirect />`. Na web, `index.web.tsx` é a página de vendas.
- Abas (bottom bar flutuante, 68 pt): Hoje, Progresso, Hábitos, Perfil.
- Tela de tema é aberta a partir de Perfil. Detalhe do hábito e sequência abrem em pilha.

## Fluxo de dados
1. Login: Better Auth cria sessão, token fica no SecureStore (plugin Expo).
2. `GET /profile` e `GET /habits` hidratam os stores.
3. Marcar hábito: atualização otimista no store, entrada na fila de sincronização, `POST /logs`.
4. Resumos diário e semanal são calculados no cliente a partir dos logs em cache (funções puras em `src/shared/stats.ts`, testadas). A API oferece `GET /stats` para conferência e para widgets futuros.

## Bibliotecas adicionais recomendadas
`expo-router`, `expo-secure-store`, `expo-notifications`, `expo-device`, `expo-localization`, `expo-apple-authentication`, `expo-auth-session` ou fluxo OAuth do Better Auth, `react-native-mmkv` (persistência do Zustand), `react-native-reanimated`, `react-native-svg` (anel e gráficos), `date-fns`, `i18n-js`, `@react-native-community/netinfo`, `emoji-picker` nativo (ver `docs/05-telas.md`, criar hábito). Testes: `vitest` para `packages/shared` e `apps/api`; `jest-expo` para o app.
