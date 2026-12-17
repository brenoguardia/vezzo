#!/bin/zsh
# Helpers de gravação do emulador (ver video/README.md). Uso: source record/lib.sh
export PATH=$PATH:$HOME/Library/Android/sdk/platform-tools
PKG=com.itbuilder.vezzo.development
RAW="${RAW:-$(cd "$(dirname "$0")/.." && pwd)/raw}"
mkdir -p "$RAW"

# link <deep-link>: abre uma rota do app
link() { adb shell am start -a android.intent.action.VIEW -d "vezzo-development://$1" $PKG >/dev/null 2>&1; }
tap() { adb shell input tap "$1" "$2"; }
swipe() { adb shell input swipe "$1" "$2" "$3" "$4" "${5:-300}"; }
# demo mode da barra de status: relógio 9:41, bateria cheia, Wi-Fi
demo_on() {
  adb shell settings put global sysui_demo_allowed 1
  for c in "-e command enter" "-e command clock -e hhmm 0941" "-e command battery -e level 100 -e plugged false" \
    "-e command network -e wifi show -e level 4 -e fully true" "-e command network -e mobile hide" \
    "-e command notifications -e visible ${1:-false}"; do
    adb shell am broadcast -a com.android.systemui.demo ${=c} >/dev/null
  done
}
demo_off() { adb shell am broadcast -a com.android.systemui.demo -e command exit >/dev/null; adb shell settings put global sysui_demo_allowed 0; }
notif_icons() { adb shell am broadcast -a com.android.systemui.demo -e command notifications -e visible "$1" >/dev/null; }

# rec <nome> <segundos> <função de coreografia>: grava a tela (gravador do emulador, WebM 24 fps)
# enquanto a coreografia roda. O `adb shell screenrecord` NÃO serve: no emulador ele grava só 1 quadro.
rec() {
  local name=$1 secs=$2 fn=$3
  adb emu screenrecord start --time-limit $secs "$RAW/$name.webm" >/dev/null
  sleep 1
  $fn
  sleep 1
  adb emu screenrecord stop >/dev/null 2>&1; sleep 2
  echo "gravado: $RAW/$name.webm"
}
