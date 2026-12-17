#!/bin/zsh
# Coreografias das cenas do vídeo (1080x2424, conta de demonstração; ver video/README.md).
# Uso: record/scenes.sh <idioma pt-BR|en> <cena>   (HABIT_ID = id do "Meditar"/"Meditate" no banco)
source "$(dirname "$0")/lib.sh"
LANG_CODE=${1:?idioma}; SCENE=${2:?cena}; HABIT_ID=${HABIT_ID:-}
P="$LANG_CODE"

hoje() { sleep 1.5; tap 955 2080; sleep 4.5; }          # marca "Regar as plantas": anel e contagem sobem
lote() {                                                  # Selecionar, marca 3, cancela
  sleep 1.2; tap 895 295; sleep 1.6; tap 540 552; sleep 0.9; tap 540 951; sleep 0.9; tap 540 1350; sleep 2.2
  swipe 540 1700 540 1500 400; sleep 2.5; tap 910 225; sleep 1
}
presente() { sleep 1.5; swipe 540 1700 540 900 600; sleep 2.5; swipe 540 900 540 1700 600; sleep 1.5; }
historico() { sleep 1.5; tap 155 810; sleep 1.4; tap 922 810; sleep 1.4; tap 778 604; sleep 3.2; tap 300 604; sleep 1.5; }
timer() {                                                 # inicia o timer e puxa a gaveta: cartão ao vivo com contagem e barra
  sleep 1.2; tap 540 1255; sleep 2.5; tap 540 1088; sleep 5; adb shell cmd statusbar expand-notifications; sleep 9; adb shell cmd statusbar collapse; sleep 1.5
}
meta() { sleep 1.2; tap 760 898; sleep 3; swipe 540 1800 540 700 700; sleep 3; }   # +10 min: meta batida, presente avança
tema() {                                                  # prévia ao vivo: cores e modo (sem aplicar)
  sleep 1.2
  for xy in "291 969" "459 969" "627 969" "795 969" "123 1137" "291 1137"; do tap ${=xy}; sleep 1; done
  tap 540 1420; sleep 1.8; tap 123 969; sleep 1.6; tap 221 1420; sleep 1.2
}

case $SCENE in
  hoje) link home; sleep 6; rec "$P-hoje" 9 hoje ;;
  lote) link habits; sleep 6; rec "$P-lote" 14 lote ;;
  presente) link "habit/$HABIT_ID"; sleep 6; rec "$P-presente" 10 presente ;;
  historico) link "habit/$HABIT_ID/history"; sleep 6; rec "$P-historico" 9 historico ;;
  timer) link "habit/$HABIT_ID"; sleep 6; notif_icons true; rec "$P-timer" 20 timer; notif_icons false ;;
  meta) link "habit/$HABIT_ID"; sleep 6; rec "$P-meta" 10 meta ;;
  tema) link theme; sleep 5; rec "$P-tema" 14 tema ;;
  *) echo "cena desconhecida: $SCENE"; exit 1 ;;
esac
