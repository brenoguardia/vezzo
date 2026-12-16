# 09 · Estado, formulários e sincronização

## Zustand
Persistência com `persist` + `createJSONStorage(() => mmkvStorage)`. Um store por assunto, sem selector gigante: usar seletores finos (`useStore(s => s.x)`).

```ts
// useThemeStore: persistido
{ accent: Accent; mode: "dark"|"light"|"system"; setAccent(a); setMode(m) }
// derivado: useTheme() resolve tokens (06) a partir de accent + mode + esquema do sistema

// useOnboardingStore: persistido até concluir
{ displayName: string; selected: Record<slug, { goalValue; days: number[] }>;
  toggle(slug); setGoal(slug, v); setDays(slug, d); reset() }

// useHabitsStore: persistido
{ habits: Habit[]; logs: Record<`${habitId}:${date}`, Log>; scheduledIds: Record<habitId, string[]>;
  selectedHabitId?: string;
  hydrate(habits, logs); toggleDone(habitId, date); addValue(habitId, date, delta); skip(habitId, date);
  upsertHabit(h); archiveHabit(id); removeHabit(id); removeHabits(ids) }
// removeHabits(ids) apaga hábitos, logs (`id:*`), `scheduledIds` e a seleção de uma vez (exclusão em lote)

// useSyncStore: persistido
{ queue: LogUpsert[]; lastSyncAt?: string; enqueue(item); dropHabits(ids); flush() }
// dropHabits descarta da fila os itens de hábitos excluídos (o servidor os rejeitaria)

// useTimerStore: persistido (sobrevive ao app em segundo plano ou fechado)
{ active: TimerState | null; setActive(s); clear() }
// só existe um timer por vez; o tempo vem de instantes (`src/shared/timer.ts`), nunca de ticks
```
Outros stores pequenos: `rewards` (progresso do presente), `notes` (anotações carregadas), `snooze` (adiamentos do dia), `hydration` (estado da primeira carga), `profile` e `toast`.

**Exclusão em lote:** o modo de seleção da aba Hábitos é estado local da tela (`selecting`, `selected`), não vai para o store. Ao confirmar, `deleteHabitsEverywhere` (`src/features/habits/bulk-delete.ts`) chama `POST /v1/habits/bulk-delete` e só então limpa o cliente: `removeHabits`, `dropHabits` e, se o timer em andamento era de um hábito excluído, `discardActiveTimer()` (que também encerra a notificação ao vivo).
`flush()` roda: ao abrir o app, ao voltar para primeiro plano, ao recuperar rede (`NetInfo`) e a cada gravação (debounce 1 s). Envia `POST /v1/logs/batch`; remove da fila os itens confirmados; reenvio com backoff exponencial (2 s até 60 s). Conflito: vence o `updatedAt` mais recente do servidor para o mesmo `(habitId, date)`.

Hidratação: após login, `GET /v1/profile`, `GET /v1/habits`, `GET /v1/logs?from=<hoje-90d>`. Estatísticas (`src/shared/stats.ts` e `src/lib/habit-stats.ts`) são funções puras sobre o store.

Logout: limpar stores de dados (não o tema; `clearHabitData` também zera o timer e encerra a notificação ao vivo), cancelar notificações agendadas, `DELETE /v1/push/register`.

## React Hook Form + Zod
Padrão para todo formulário:
```tsx
const form = useForm<SignUpInput>({ resolver: zodResolver(signUpInput), mode: "onChange" });
<Controller control={form.control} name="email" render={({ field, fieldState }) => (
  <Field label={t("auth.email")} value={field.value} onChangeText={field.onChange}
         onBlur={field.onBlur} error={fieldState.error?.message} />
)} />
```
Componentes `Field`, `PasswordField`, `EmojiField`, `DayPills`, `Stepper` aceitam `error` e `onChangeText`/`onChange` e funcionam com `Controller`. Mensagens de erro do Zod vêm de chaves i18n (`z.setErrorMap` ou mensagens por regra).

Formulários e seus schemas (`src/shared`):
| Tela | Schema |
|---|---|
| Criar conta / Login | `signUpInput` / `signInInput` |
| Esqueci minha senha | `{ email }` |
| Nova senha | `resetPasswordInput` |
| Onboarding nome | `{ displayName }` (`onboardingComplete.shape.displayName`) |
| Onboarding metas | `onboardingComplete.shape.habits` via `useFieldArray` |
| Criar/editar hábito | `habitInput` |
| Perfil | `profileUpdate` |

Validação: login, cadastro e esqueci minha senha usam `mode: "onTouched"` (o erro só aparece ao sair do campo e depois revalida a cada tecla): com `onChange` a mensagem surgia no 1º caractere e empurrava o layout em ~23 dp. Os demais formulários seguem em `onChange`.

Regras: botão primário desabilitado enquanto `!formState.isValid || isSubmitting`; foco no primeiro campo inválido; teclado adequado (`email-address`, `textContentType`, `autoComplete`); erros de servidor mapeados com `setError`.

## Teclado
O teclado nunca pode cobrir o campo focado nem a ação principal da tela (Expo: guides/keyboard-handling). Biblioteca: `react-native-keyboard-controller` (exige dev build; `KeyboardProvider` em `src/app/_layout.tsx`).
- **Telas com campos** rolam dentro de `KeyboardScrollView` (`src/components/layout`): `KeyboardAwareScrollView` com folga de 112 dp (cobre o erro do campo e a linha de botões logo abaixo, como Cancelar/Salvar da anotação).
- **Botão ancorado ao fim** (auth, onboarding, ajustes): a casca (`AuthScreen`, `OnboardingShell`, `SettingsShell`) envolve o scroll em `KeyboardAvoidingView` da mesma biblioteca (`behavior="padding"`), para o rodapé ficar logo acima do teclado. Sem isso o campo fica visível, mas "Continuar" some atrás do teclado.
- Não usar `ScrollView` puro nem o `KeyboardAvoidingView` do React Native em tela com campo de texto.
- Toque: o `Field` inteiro foca o input (≥ 64 dp) e `SwitchRow` alterna pela linha toda; botões pequenos usam `hitSlop` para chegar a 44 pt.

## i18n
`pt-BR` (padrão) e `en`. Idioma inicial por `expo-localization`; usuário pode alterar em Perfil. Chaves agrupadas por tela (`auth.*`, `onboarding.*`, `home.*`, `notif.*`). Textos do design estão em `design/Vezzo Habit App.dc.html` (objeto `t` na classe lógica), usar como fonte.

## Testes recomendados
- `src/shared/stats.ts`: sequência com dias sem agendamento, hábito criado no meio, `SKIPPED`, virada de fuso; conclusão semanal (só até hoje), melhor dia, variação vs mesmo trecho da semana anterior.
- `src/store/profile.ts`: perfil em cache só vale para o mesmo usuário; falha de rede com cache não vira erro.
- `notifications/schedule.ts`: conversão de dias e gatilhos.
- Schemas Zod: `isSingleEmoji`, `passwordRule`, `hhmm`.
- Rotas de API: autorização (usuário A não acessa dados de B), idempotência de `/logs`, `onboarding/complete` transacional.
