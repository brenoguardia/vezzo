# 07 · Notificações e ações rápidas (`expo-notifications`)

Consulte a documentação atual do Expo Notifications (SDK em uso). Notificações exigem development build (`expo-dev-client`) para push remoto e para os testes completos de ações.

## Estratégia
- **Lembretes locais** agendados no aparelho (funcionam offline). Fonte: `Habit.reminders` e `Habit.days`.
- **Push remoto** (Expo Push) só para casos futuros (resumo semanal, reengajamento). Token enviado a `POST /v1/push/register`.

## Permissão
Pedir no fim do onboarding (após a tela de metas), com texto próprio antes do prompt do sistema: "Quer receber lembretes dos seus hábitos?". Se negado, mostrar em Perfil → Lembretes um aviso com atalho para os Ajustes. Android 13+: criar canal `habits` (`importance: DEFAULT`) antes de pedir.

## Categoria e ações
```ts
await Notifications.setNotificationCategoryAsync("HABIT_REMINDER", [
  { identifier: "COMPLETE", buttonTitle: t("notif.complete"), options: { opensAppToForeground: false } },
  { identifier: "SNOOZE_1H", buttonTitle: t("notif.snooze"),  options: { opensAppToForeground: false } },
  { identifier: "SKIP",      buttonTitle: t("notif.skip"),    options: { opensAppToForeground: false, isDestructive: false } },
]);
```
Registrar a categoria ao iniciar o app e sempre que o idioma mudar. Títulos: Concluir / Adiar 1h / Pular (en: Done / Snooze 1h / Skip).

## Agendamento
Para cada hábito ativo e cada horário em `reminders`, para cada dia em `days`, agendar um gatilho semanal (`SchedulableTriggerInputTypes.WEEKLY`, `weekday` 1=domingo ... 7=sábado no Expo; converter do nosso 0=segunda). Conteúdo:
```ts
{ title: t("notif.title", { habit: habit.name }),      // "Hora de ler"
  body:  motivationalBody(habit, profile),               // "Ana, 15 páginas hoje mantêm sua sequência de 12 dias."
  categoryIdentifier: "HABIT_REMINDER",
  data: { habitId, date: "YYYY-MM-DD" }, sound: "default" }
```
Guardar os identificadores retornados em `useHabitsStore.scheduledIds[habitId]` para cancelar e reagendar quando o hábito ou o fuso mudar. Função `rescheduleAll()` roda: após login, ao editar hábitos, ao mudar fuso/idioma e ao abrir o app (reconciliação). iOS limita 64 notificações locais pendentes; com gatilhos semanais repetidos isso raramente é um problema, mas priorizar os próximos horários se ultrapassar.

Notificação agregada opcional (segunda, 8h): resumo da semana.

## Hábitos "a cada N dias"
Em vez de gatilhos semanais, geram **um disparo único por horário**, no próximo vencimento (`nextDue`): hoje, se vencido e o horário ainda não passou; senão amanhã. É agendado como `TIME_INTERVAL` e reagendado a cada registro do hábito (o fingerprint do `useNotificationRuntime` inclui o último registro de cada hábito com intervalo) e sempre que o app abre.
## Avisos do timer
O timer do hábito (`docs/05-telas.md`, 7c) agenda notificações locais com `data.kind = "timer"`, separadas dos lembretes (`kind = "reminder"`): `rescheduleAll` não as cancela e o timer não mexe nos lembretes. Ao iniciar, pausar, retomar ou voltar ao app, `syncTimerNotifications` cancela as pendentes e agenda os próximos fins de fase (até 4): fim do foco (hora da pausa), fim da pausa (volte ao foco) e timer concluído. Sem permissão, só cancela. Usam o canal `habits` e contam no limite de 64 pendentes do iOS. No Android, sem a permissão de alarmes exatos, o sistema pode atrasar o aviso em até cerca de 45 s.

## Timer ao vivo no Android (Live Updates / Now Bar)
Com o timer em andamento, o app mantém uma notificação **em andamento** (`ongoing`) que pede promoção (`setRequestPromotedOngoing`). No Android 16 QPR2+ (API 36.1) ela vira uma atualização ao vivo, que a **Now Bar** da Samsung (One UI 8) deve exibir; em versões ou aparelhos sem isso aparece como notificação em andamento comum. O relógio é do sistema (cronômetro ou contagem regressiva), sem ticks de JS; a regressiva e os intervalos mostram também a barra de progresso do timer inteiro. **O sistema não anima a barra** (só o cronômetro anda sozinho): o JS informa `progressEndsAt` (instante em que o timer inteiro chega a 100%) e o módulo nativo recalcula o avanço linear e reenvia a notificação por um `Handler` (a cada ~1 a 30 s, conforme a duração), parando ao pausar, descartar ou chegar ao fim. Pausado, mostra "Pausado · mm:ss" sem relógio. Tocar abre `habit/[id]/timer`.
- **Código:** módulo nativo local `modules/vezzo-live` (Expo Modules API, Kotlin; no-op em iOS e web), modelo puro `src/shared/timer-live.ts` (`liveView`) e `syncTimerLive` em `src/lib/notifications/live.ts`, chamado junto de `syncTimerNotifications` (`actions.ts`, `useTimerRuntime.ts`) e no logout (`clearHabitData`). O manifest ganha `POST_PROMOTED_NOTIFICATIONS` (`app.config.ts`, `withPromotedNotifications`); canal próprio `timer-live`, sem som.
- **Limite:** o reenvio da barra vive no processo do app: se o Android o encerrar, a barra congela (o relógio segue certo, pois é do sistema). Com o app fechado o JavaScript não roda e não troca de fase (foco → pausa). A notificação se remove sozinha no fim da fase (`setTimeoutAfter`) e os avisos agendados do timer continuam; ao reabrir o app ela volta com a fase certa.
- **Validado:** emulador Android 17 (API 37): o sistema marca a notificação como `PROMOTED_ONGOING` com `ProgressStyle`, cronômetro regressivo e barra; com o app em segundo plano, `android.progress` sobe 1% a cada ~6 s num timer de 10 min. **Não validado:** a Now Bar em si (só num Samsung real) e o fluxo completo com o timer real (o emulador estava sem conta logada).

## Tratamento das ações
`Notifications.addNotificationResponseReceivedListener` (app em primeiro plano ou aberto) e `Notifications.registerTaskAsync` com `TaskManager` (execução em segundo plano) chamam um único `handleAction(response)`:
- `COMPLETE`: grava log `DONE` (`value = goalValue`, `source = NOTIFICATION`).
- `SNOOZE_1H`: agenda uma notificação única daqui a 60 min com a mesma categoria. Máximo de 3 adiamentos por dia por hábito.
- `SKIP`: grava log `SKIPPED`.
- Toque no corpo (`DEFAULT_ACTION_IDENTIFIER`): abre `habit/[id]`.
Gravação: no store persistido e na fila de sincronização (`clientId = uuid`). Se não houver rede, sincroniza depois. Idempotência pelo `clientId`.

Depois de `COMPLETE` ou `SKIP`, cancelar notificações pendentes do mesmo hábito para o dia (ex.: segundo lembrete).

## Hábitos com meta numérica
Para água, páginas e minutos, `COMPLETE` completa a meta inteira. Se o usuário quiser registrar parcial, abre o app no detalhe. Avaliar em versão futura ações com campo de texto (`textInput`, iOS).

## Texto das notificações (pt/en)
Título: "Hora de {hábito}" / "Time for {habit}". Corpo conforme situação: mantém sequência, falta pouco para a meta ("Faltam 500 ml para fechar a meta de água."), retomada após dia perdido. Máximo de 1 notificação por hábito e horário; nunca mais de 8 por dia no total.

## Testes
Ferramenta de debug em Perfil (somente dev) que dispara um lembrete em 5 s. Cobrir com testes de unidade: conversão de dias, geração de gatilhos, limite de adiamentos.

## Testado no simulador iOS (iPhone Duo, iOS 27.2)
- **Aberto, segundo plano e encerrado:** Concluir, Adiar 1h (limite de 3 por dia) e Pular funcionam e gravam `source = NOTIFICATION`. Com o app encerrado, a ação chega ao servidor em segundos porque o listener de resposta é registrado no **escopo do módulo** (`useNotificationRuntime.ts`), não depois do login. Validado com um lembrete semanal real, em build **Release**.
- **Dev client:** com o app encerrado o JavaScript não roda (o bundle vem do Metro), então essa ação não dá para testar nele.
- **Rodar o Release no simulador:** compile com assinatura ad hoc (`CODE_SIGN_IDENTITY="-"`); sem ela o `SecureStore` falha ("direito exigido não está presente") e o app mostra "Sem conexão". A API precisa ser o servidor de produção (`bun run build:server` e `node server.js`): o `expo start` recusa o cabeçalho `Origin: vezzo://` (CORS). `EXPO_PUBLIC_API_URL` entra no bundle por `.env.production.local`.
- A tela "Testar lembrete" existe só em `__DEV__`.

## Android (emulador Android 17, build Release)
- **Aberto e em segundo plano (dev client):** Concluir, Pular e Adiar 1h (limite de 3 por dia) funcionam, com `source = NOTIFICATION`.
- **Encerrado:** só funciona com o **listener registrado no ponto de entrada** (`index.ts` importa `src/lib/notifications/background.ts`). No Android, o toque numa ação sem abrir o app inicia o processo e entrega a resposta ao listener de JS que existir; o `expo-router` só carrega as rotas (`_layout`, hooks) ao renderizar, o que não acontece nesse início. Sem isso o JS registra "No task registered for key expo-task-manager" e a ação se perde. Depois de gravar, o listener envia a fila na hora (`flush`): o debounce de 1 s não cabe porque o processo é congelado em seguida. `registerTaskAsync` é para push remoto, não para toques em ações.
- **Alarmes inexatos:** os lembretes semanais usam janela de 1 h; no emulador dispararam com ~1 a 2 min de atraso.
- **Rodar o Release no emulador:** `usesCleartextTraffic="true"` no manifest (o Release bloqueia HTTP), servidor de produção local (`node server.js`), `adb reverse tcp:3000 tcp:3000` e `EXPO_PUBLIC_API_URL=http://localhost:3000` em `.env.production.local`. O Release não é depurável (`run-as` negado).
- **Simular "encerrado":** `adb shell am kill com.itbuilder.vezzo` com o app em segundo plano. `force-stop` cancela os alarmes agendados.
