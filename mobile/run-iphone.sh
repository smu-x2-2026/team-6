#!/bin/bash
# 연결한 아이폰에 콜로니 키우기 앱을 설치하고 켠다. 쓰는 법: sh mobile/run-iphone.sh
# 바탕 화면은 iCloud와 동기화되어 앱 서명이 실패할 수 있어서, 바깥 폴더에 복사해 거기서 빌드한다.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
WORK="$HOME/development/colony-pet-ios"
export PATH="$HOME/development/flutter/bin:$PATH"

command -v flutter >/dev/null || { echo "Flutter가 없어요. mobile/README.md의 '준비'를 봐 주세요."; exit 1; }
if [ -z "${DEVELOPER_DIR:-}" ]; then
  [ -d /Applications/Xcode.app ] || { echo "Xcode가 없어요. App Store에서 Xcode를 먼저 설치해 주세요."; exit 1; }
  export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
fi
xcodebuild -version >/dev/null 2>&1 || { echo "Xcode를 한 번 열어서 약관에 동의하고, iOS 구성 요소를 설치해 주세요."; exit 1; }

mkdir -p "$WORK"
cp "$HERE/../docs/game/colony-pet.html" "$HERE/assets/game.html"
# 처음 한 번 고른 서명 팀은 복사본의 project.pbxproj에만 남는다. 그래서 있으면 덮어쓰지 않는다.
KEEP=()
[ -f "$WORK/ios/Runner.xcodeproj/project.pbxproj" ] && KEEP=(--exclude "ios/Runner.xcodeproj/project.pbxproj")
rsync -a --exclude build --exclude .dart_tool --exclude .idea --exclude "* 2*" --exclude ios/Flutter/ephemeral ${KEEP[@]+"${KEEP[@]}"} "$HERE/" "$WORK/"
cd "$WORK"
flutter pub get >/dev/null

if ! grep -q "DEVELOPMENT_TEAM = [A-Z0-9]" ios/Runner.xcodeproj/project.pbxproj; then
  flutter build ios --config-only --release --no-codesign >/dev/null
  echo "처음 한 번만 서명할 계정을 골라 주세요. Xcode를 열게요."
  echo "  1. 왼쪽 맨 위 Runner → 가운데 TARGETS의 Runner → Signing & Capabilities"
  echo "  2. Team에서 내 이름 (Personal Team)을 고른다. 없으면 Add an Account로 Apple 계정에 로그인한다"
  echo "  3. Xcode를 닫고 이 명령을 다시 실행한다"
  open ios/Runner.xcworkspace
  exit 0
fi
# release로 설치해야 케이블을 뽑아도 앱이 열리고, 크기도 작다.
flutter run --release --no-resident "$@"
