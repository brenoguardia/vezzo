# 12 · Publicação (Fase 10)

Lista do que falta fazer fora do código. O que depende de conta, domínio ou decisão do dono do produto está marcado como **Pendente**. Nada abaixo foi executado: nenhum build, deploy ou envio às lojas.

## O que o código já entrega
- Contraste: pisos testados em `src/shared/contrast.test.ts` (4,5:1 para `accInk` sobre as 7 cores e para `accText`/`mute`/`danger` sobre `bg` e `card`, claro e escuro). Ver `docs/06`.
- Dynamic Type/fonte do Android limitados a 130% (`MAX_FONT_SCALE` em `Text` e nos `TextInput`).
- Check circles (`HabitRow`) com `accessibilityRole="checkbox"`, estado marcado e rótulo "Marcar X como feito".
- Estados de carregamento (skeleton da Hoje), erro de rede (faixa com "Tentar de novo"), vazio e dia sem hábitos.
- Crash reporting com Sentry (`src/lib/monitoring.ts`): desligado sem `EXPO_PUBLIC_SENTRY_DSN`; só erros, sem PII, sem tracing/replay/screenshot. **Não há analytics de produto.**
- Exclusão de conta dentro do app (Perfil → Excluir conta).
- `eas.json` com perfis `development`, `preview` e `production`.

## Pendente · conta e infraestrutura
1. **Sentry**: criar organização/projeto React Native, copiar o DSN público para `EXPO_PUBLIC_SENTRY_DSN` (env do EAS e `.env` local). Para symbolication, adicionar o plugin `@sentry/react-native/expo` ao `app.json` com `organization`/`project` e `SENTRY_AUTH_TOKEN` como segredo do EAS (não commitar).
2. **EAS**: `bunx eas-cli login`, `eas build:configure` (já há `eas.json`), definir variáveis por ambiente com `eas env:create` (`EXPO_PUBLIC_API_URL` de produção, `EXPO_PUBLIC_SENTRY_DSN`). Primeiro build: `eas build -p ios|android --profile production`.
3. **Servidor** (decisão da Fase 0, `docs/11`): Node com `expo-server/adapter/express`, não EAS Hosting (o engine do Prisma não roda em workers). Subir o `Dockerfile` em Railway, Fly.io ou Render; variáveis secretas no host (`DATABASE_URL` com o nome do banco, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `RESEND_API_KEY`, `EMAIL_FROM`, `APPLE_*`, `GOOGLE_*`, `EXPO_ACCESS_TOKEN`). O `origin` do plugin `expo-router` vem de `EXPO_PUBLIC_API_URL` (`app.config.ts`, `APP_CONFIG.appOrigin`): defini-la por ambiente no EAS. **Domínios**: a API e as páginas legais ficam no mesmo servidor, em `app.vezzo.cloud` (`hml.vezzo.cloud` e `dev.vezzo.cloud` nos outros perfis do `eas.json`). As lojas usam `https://app.vezzo.cloud/privacy` e `https://app.vezzo.cloud/terms`; basta o DNS de `app.vezzo.cloud` apontar para o servidor.
4. **Resend**: verificar o domínio de envio (SPF/DKIM) e trocar `EMAIL_FROM` de `onboarding@resend.dev` para um endereço do domínio.
5. **Sign in with Apple**: habilitar a capability no App ID, criar o Services ID e a chave `.p8`, preencher `APPLE_CLIENT_ID`, `APPLE_CLIENT_SECRET` (JWT, expira em até 6 meses: agendar a renovação) e `APPLE_APP_BUNDLE_IDENTIFIER`. `usesAppleSignIn` está `false` nos três perfis de `app.config.ts`: virar `true` junto com esta configuração.
6. **Google**: tela de consentimento OAuth publicada; client IDs de iOS/Android/Web.
7. **Push**: credencial APNs/FCM configurada no projeto EAS (`eas credentials`); `EXPO_ACCESS_TOKEN` no servidor.
8. **Política de privacidade e Termos**: as páginas já existem no app e na web (`/privacy` e `/terms`, textos em `src/i18n/legal/`). Falta: preencher razão social, CNPJ, e-mail de contato e comarca em `src/shared/legal/config.ts` (conferir com `bun scripts/check-legal.ts`, que falha enquanto houver pendência), revisar os textos com assessoria jurídica, publicar o servidor (a URL pública será `https://app.vezzo.cloud/privacy`) e informar essa URL nas lojas. Os textos citam "Expo" como hospedagem (`hostingProvider`): ajustar se o host real for Railway/Fly.io/Render (ver `docs/11`). As lojas exigem a URL da política; a Apple também exige o questionário "Privacidade do app" e o Google a seção "Segurança dos dados" (ver tabela abaixo).
9. **Ícones e splash**: o splash já usa a marca (`#BADC4E` no claro, `#000000` no escuro, em `app.config.ts`). Falta trocar o fundo do ícone adaptativo do Android, ainda `#E6F4FE` do template (`android.adaptiveIcon.backgroundColor`, nos três perfis), pela arte de `docs/06` antes do build de produção.
10. **Textos e imagens das lojas**: textos em `docs/loja/pt-BR.md` e `docs/loja/en.md` (rascunhos). Google Play (pronto, 9:16, 1080 × 1920): banners `docs/loja/feature-graphic-{pt-BR,en}.png` (1024 × 500) e 8 capturas por idioma em `docs/loja/screenshots/{pt-BR,en}/` (Hoje, Histórico, Sequência, Criar com "a cada N dias", Timer, Presente por meta, **Timer ao vivo** e **Exclusão em lote**; o Play aceita no máximo 8, então Anotações e Tema, as da rodada anterior, ficam em `docs/loja/screenshots/reserva/{pt-BR,en}/` para trocar quando quiser), geradas do app real no emulador Android com o usuário de demonstração (`scripts/store-demo.ts`; procedimento em "Como refazer as capturas" abaixo). Pendente: tablet 7"/10" (opcional no Play) e iOS: o app tem `supportsTablet: false`, então só iPhone (6,9" e 6,5"); iPad 13" só se `supportsTablet` for ligado. As capturas de `screenshots/` são do design, não servem para a loja.
11. **Google Play Console**: criar o app (pt-BR padrão, en-US adicional) e preencher Acesso ao app (o app exige login: informar a conta de revisão `delivered+vezzo-review@resend.dev`, e-mail já verificado, criada com `DEMO_EMAIL=... bun --env-file=.env scripts/store-demo.ts seed en DARK`; a senha não fica no repositório. Refazer o seed perto do envio, pois a sequência de 12 dias envelhece, e confirmar que o servidor de produção usa o mesmo banco), Segurança dos dados (tabela abaixo) e a URL de exclusão de conta, `https://app.vezzo.cloud/account-deletion` (página pública, em pt-BR e en, que descreve os passos no app, o contato para quem não tem acesso, os dados apagados e as cópias de segurança mantidas por até 30 dias; só funciona depois do deploy do servidor e do preenchimento de `src/shared/legal/config.ts`), classificação de conteúdo, público-alvo e anúncios (nenhum). **A checar na 1.4:** o app declara `POST_PROMOTED_NOTIFICATIONS` (timer ao vivo, `docs/07`); conferir no formulário de declaração de permissões da Play Console se ela exige alguma declaração (não foi verificado). A 1.4 também traz código nativo novo (`modules/vezzo-live`): não vai por OTA, precisa de build novo e `appVersion` nova. O `eas submit` precisa de uma conta de serviço do Google e de um primeiro envio manual do `.aab`; o `eas.json` envia para a faixa `internal`.

## Como refazer as capturas (Android)
0. O app do emulador precisa ser um build com o módulo `vezzo-live` (`bunx expo prebuild --platform android` e `bunx expo run:android`) e com a permissão de notificações concedida (`adb shell pm grant com.itbuilder.vezzo.development android.permission.POST_NOTIFICATIONS`; sem ela a notificação ao vivo simplesmente não é postada e o app não avisa). O emulador usado tem 1080 × 2424 (Pixel, Android 17).
1. Servidor local no ar (`bunx expo start --dev-client`), emulador aberto e `adb reverse tcp:8081 tcp:8081`.
2. `DEMO_PASSWORD=<senha> bun --env-file=.env scripts/store-demo.ts seed pt-BR|en` recria o usuário de demonstração (6 hábitos, sequência de 12 dias, hoje 3/6, histórico de 60 dias com falhas; "Meditar" com presente de 30 dias, 13 cumpridos, e 4 anotações; "Regar as plantas" a cada 3 dias, que vence hoje). O seed precisa ser refeito no dia da captura e ao trocar de idioma (os nomes dos hábitos são gravados no idioma). `... cleanup` remove tudo.
3. Entrar no app com o e-mail de demonstração, escolher o idioma em Perfil → Idioma e desligar o "Tools button" do menu do dev client (senão a engrenagem aparece nas capturas).
4. Barra de status limpa: `adb shell settings put global sysui_demo_allowed 1` e broadcasts `com.android.systemui.demo` (`clock hhmm 0941`, `battery level 100`, `network wifi show level 4 fully true`, `mobile hide`, `notifications visible false`).
5. Abrir cada tela por deep link (`vezzo-development://home|habits|theme|streak`; o detalhe do hábito com presente, o histórico, o timer e as anotações usam o id do "Meditar": `vezzo-development://habit/<id>`, `.../history` (aba Estatísticas), `.../timer` (contagem regressiva de 10 min, capturada com ~20 s de andamento e depois descartada pelo botão Descartar + confirmação) e `.../notes`; a captura "Criar" é o formulário Novo hábito com o nome "Regar as plantas", o emoji 🌿 e "A cada N dias" em 3). Antes, limpe as notificações do sistema do emulador (o ícone de escudo do Centro de Segurança aparece na barra de status mesmo no modo demo) e capturar com `adb exec-out screencap -p`. A tela do emulador passa de 2:1 (fora do limite do Play), por isso as imagens finais são compostas em 1080 × 1920 com legenda e moldura por `bun scripts/store-compose.ts <captura.png> <saida.png> "<legenda>" "<destaque>"` (Chrome headless, fonte Manrope).
6. **Timer ao vivo** (`07-timer-ao-vivo` / `07-live-timer`): iniciar o timer do "Meditar" (`.../timer`, contagem regressiva de 10 min) e esperar ~20 s. Com `adb shell am broadcast -a com.android.systemui.demo -e command notifications -e visible true`, abrir a gaveta (`adb shell cmd statusbar expand-notifications`) e capturar; fechar (`collapse`), esconder as notificações de novo e capturar a tela do timer em seguida (≤ 2 s depois, para os dois relógios baterem). A composição recorta só o cartão da notificação e o sobrepõe à tela do celular: `bun scripts/store-compose.ts <tela.png> <saida.png> "<legenda>" "<destaque>" --overlay <gaveta.png> --crop 46,629,988,297`. Descartar o timer ao final e conferir que `adb shell dumpsys notification --noredact` não lista mais o app. A Now Bar da Samsung **não** aparece no emulador (é uma tela da One UI): as capturas mostram a atualização ao vivo do Android, sem desenhar nada que o app não faça.
7. **Exclusão em lote** (`08-exclusao-em-lote` / `08-bulk-delete`): `vezzo-development://habits`, tocar Selecionar (a lista sobe, pois o botão Novo hábito some), marcar Beber água, Treinar e Registrar gastos (1ª, 3ª e 5ª linhas), rolar até o fim para o botão Excluir (3) ficar livre da barra de abas e capturar **sem confirmar**; depois Cancelar.
8. A tela Progresso ficou fora das capturas porque o percentual de semana e mês contava os dias futuros no denominador (66% e "-34% vs semana passada" numa sexta com tudo feito). A regra foi corrigida (conta só até hoje); a tela já pode entrar numa próxima rodada de capturas.

## Vídeo promocional (Google Play e página de vendas)

O app é pago, então a ficha precisa convencer antes da compra. O vídeo (50 s, 1920×1080, sem narração, pt-BR e en) mostra
o app real (gravações do emulador) com legendas animadas e a mensagem "pague uma vez, sem anúncios, sem assinatura".
Fica em `video/` (projeto isolado com Remotion; veja `video/README.md` para renderizar e regravar as cenas).

- **Gerar:** `cd video && bun install && bunx remotion render src/index.ts promo-pt-BR out/vezzo-promo-pt-BR.mp4` (e
  `promo-en`). Os MP4 e as gravações não vão para o Git.
- **Play Console:** a Play só aceita **link do YouTube**. Suba o MP4 no YouTube como "não listado" e cole a URL em
  *Presença na loja → Listagem principal da loja → Vídeo promocional*. O vídeo não tem trilha: no YouTube Studio
  (*Editor → Áudio*) dá para adicionar uma faixa livre de direitos da Biblioteca de Áudio.
- **Página de vendas:** preencha `PROMO_VIDEO` em `src/shared/landing.ts` (uma URL por idioma). Com URL, o vídeo
  aparece em destaque no topo da página (no lugar da demo "Hoje", que desce para logo abaixo); sem URL, some. Ela começa como um cartão com botão de
  play e só carrega o player (`youtube-nocookie.com`) depois do toque, então a página não puxa scripts nem cookies do
  YouTube enquanto ninguém assiste. Fora da web, o botão abre o YouTube.
- **O que o vídeo não promete:** sem preço (varia por região) e sem Now Bar da Samsung (nunca validada em aparelho
  real; o texto diz "atualização ao vivo no Android").

## Questionários de privacidade das lojas (rascunho de respostas)
| Dado | Coleta | Vinculado ao usuário | Finalidade |
|---|---|---|---|
| E-mail e nome | Sim | Sim | Conta e comunicação (recuperação de senha) |
| Hábitos e registros diários | Sim | Sim | Funcionalidade do app |
| Token de push | Sim | Sim | Lembretes |
| Fuso horário e idioma | Sim | Sim | Datas locais e textos |
| Diagnóstico de falhas (Sentry) | Sim, sem PII | Não | Estabilidade |
| Rastreamento entre apps / publicidade | Não | n/a | n/a |

## Classificação de conteúdo (IARC)
- Google Play: questionário IARC enviado em 13/11/2026; classificações ativas.
- **Global Rating ID**: `def12f18-1ed7-88e8-8300-3fc1d9f4685e` (produto "Vezzo: Daily Habits", empresa IT Builder). Use em outras lojas que licenciam o IARC (ex.: Samsung Galaxy Store, Microsoft Store) quando pedirem o Global Rating ID ou o certificado IARC.
- A App Store (Apple) não usa esse ID; tem questionário próprio no App Store Connect.
- Refazer o questionário só se uma atualização mudar as respostas (chat entre usuários, conteúdo gerado por usuários, compras, localização). Pedido de revisão (rating check) leva de 1 a 3 dias úteis.

## Checklist de teste manual antes de publicar
- `/privacy` e `/terms` abrem sem login na web, em pt-BR e en; links em boas-vindas, Criar conta, Entrar e Perfil → Sobre.
- Development build em iPhone, iPad e emulador de dobrável (Pixel Fold): modo dual, rotação sem perder seleção.
- VoiceOver/TalkBack nos check circles e na tab bar; Dynamic Type em 130%.
- Notificações: ações Concluir/Adiar/Pular com o app aberto, em segundo plano e fechado; 4º adiamento recusado.
- Fluxos: cadastro, login por e-mail, Apple, Google, recuperação de senha, exclusão de conta.
