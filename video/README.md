# Vídeo promocional do Vezzo

Projeto **isolado** (pacote próprio, fora do app) que gera o vídeo da ficha da Google Play e da página de vendas.
Gravações reais do app no emulador + legendas animadas em código ([Remotion](https://www.remotion.dev)). 1920×1080,
30 fps, 50 s, sem narração (funciona com o som desligado). Um arquivo por idioma: `pt-BR` e `en`.

> Licença do Remotion: gratuita para uso individual e empresas pequenas; confira os termos em remotion.dev/license
> se a equipe crescer.

## Estrutura

```
video/
  src/                 composição (React): Promo.tsx, Scene.tsx, ui.tsx, copy.ts (textos pt-BR/en), theme.ts
  record/              scripts de gravação no emulador Android (lib.sh, scenes.sh, normalize.sh)
  public/fonts/        Manrope (a mesma do app)
  raw/                 gravações brutas .webm            (ignorado pelo Git)
  public/clips/        gravações convertidas p/ 30 fps    (ignorado pelo Git)
  out/                 MP4 finais                          (ignorado pelo Git)
```

## Renderizar (sem regravar)

```bash
cd video
bun install
bunx remotion studio src/index.ts                                   # prévia no navegador
bun run render:pt
bun run render:en
```

O ffmpeg vem embutido no Remotion (`bunx remotion ffmpeg|ffprobe ...`); não precisa instalar nada.

## Regravar as cenas

Mesmo preparo das capturas de loja (`docs/12-publicacao.md`, "Como refazer as capturas"): emulador com o app de
desenvolvimento instalado, Metro (`bunx expo start --dev-client`) com `adb reverse tcp:8081 tcp:8081`, conta de
demonstração semeada (`scripts/store-demo.ts seed <pt-BR|en> DARK`), permissão `POST_NOTIFICATIONS` concedida e o
"Tools button" do dev client desligado.

```bash
cd <raiz do repositório>
source video/record/lib.sh && demo_on          # relógio 9:41, bateria cheia, Wi-Fi
export HABIT_ID=<id do hábito "Meditar"/"Meditate" no banco>
video/record/scenes.sh pt-BR hoje              # também: lote, historico, tema, meta, timer
video/record/normalize.sh                      # .webm (24 fps) -> public/clips/*.cfr.mp4 (30 fps)
```

Armadilhas conhecidas:

- **Use `adb emu screenrecord`** (já está em `lib.sh`). O `adb shell screenrecord` grava só 1 quadro no emulador.
- As cenas `meta` e `timer` precisam do hábito em **0/10 min**: toque em "Desfazer" no detalhe do hábito antes de gravar
  (ordem: `meta`, desfazer de novo, `timer`). Depois de gravar, faça um novo seed e reabra o app (descarta o timer
  em andamento).
- A cena `timer` só mostra o cartão ao vivo na gaveta se `notif_icons true` (o `scenes.sh` já liga e desliga).
- Coordenadas dos toques valem para 1080×2424 (Pixel_10a); em outro tamanho, ajuste `scenes.sh`.
- Ao terminar: pare o Metro, `adb reverse --remove tcp:8081`, `demo_off`.

## O que o vídeo NÃO promete

Sem preço (varia por região), sem alegar Now Bar da Samsung (só dizemos "atualização ao vivo no Android"), sem
dados reais: só a conta de demonstração.

## Publicar

A Play só aceita **link do YouTube**: suba os MP4 (um por idioma, ou só o pt-BR) como "não listado", e cole a URL no
Play Console em *Presença na loja → Listagem principal da loja → Vídeo promocional*. Para a página de vendas, preencha
`PROMO_VIDEO` em `src/shared/landing.ts` (veja `docs/12-publicacao.md`). Sem trilha sonora: no YouTube Studio dá para
adicionar uma faixa da Biblioteca de Áudio (livre de direitos) em *Editor*.
