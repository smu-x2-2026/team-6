# 콜로니 키우기 아이폰 앱

웹 게임을 Flutter로 감싼 앱이다. 게임은 앱 안의 파일로 열려서 인터넷 없이 된다. 아이폰만 준비했고, 안드로이드와 스토어 배포는 나중에 한다.

## 준비 (처음 한 번)
1. macOS를 26.6 이상으로 업데이트한다. 최신 Xcode(27.3)가 이 버전부터 설치된다.
2. App Store에서 Xcode를 설치하고 한 번 열어 약관에 동의한다. 구성 요소는 **iOS만** 고른다.
3. Flutter를 `~/development/flutter`에 둔다(3.50.4). 아이폰용만 받으려면:
   `git clone --depth 1 -b stable https://github.com/flutter/flutter.git ~/development/flutter`
   `~/development/flutter/bin/flutter precache --ios --no-android --no-web --no-macos --no-linux --no-windows`
4. 아이폰을 케이블로 연결하고 "이 컴퓨터를 신뢰"를 누른다. 설정 → 개인정보 보호 및 보안 → 개발자 모드를 켠다.

## 내 아이폰에 설치하기
`sh mobile/run-iphone.sh`

- 처음에는 Xcode가 열린다. Signing & Capabilities의 Team에서 내 Apple 계정(Personal Team)을 고르고, 같은 명령을 다시 실행한다.
- Xcode에 'No signing certificate' 오류가 보이면 Team을 고른 채로 명령을 다시 실행한다. 빌드하면서 Xcode가 모자란 Apple 인증서를 채운다.
- 아이폰에서 '신뢰하지 않는 개발자'라고 막히면 설정 → 일반 → VPN 및 기기 관리에서 내 계정을 신뢰한다.
- 유료 개발자 계정이 없으면 앱이 7일 뒤에 열리지 않는다. 같은 명령을 다시 실행하면 된다. 앱을 지우지 않으면 기록은 남는다.

## 알아 둘 점
- 게임 파일은 `docs/game/colony-pet.html`을 복사해서 쓴다. 웹 게임을 고치면 이 파일을 새로 만들고 다시 설치한다.
- 빌드는 `~/development/colony-pet-ios`에서 한다. 바탕 화면은 iCloud와 동기화되어 서명이 실패할 수 있다. 고른 서명 팀도 이 폴더에만 남고 Git에 올라가지 않는다.
- 소리는 무음 모드에서도 난다(`lib/sound.dart`). 게임을 하는 동안 다른 앱의 음악은 멈춘다.
- 기록은 앱 안에만 저장된다. 웹의 기록과 이어지지 않는다.
- 확인한 것: 분석과 테스트 4개 통과. 맥의 WebKit(아이폰과 같은 엔진)에서 인터넷을 막고 한 판 완료, 다시 켜도 기록이 남음.
- 아이폰 13(iOS 18.7)에 Xcode 27.3으로 빌드해 설치했고, 첫 화면이 노치와 아래쪽 막대에 가려지지 않는다.
- 실제 아이폰에서 소리가 나는 것을 사용자가 확인했다. 결과 공유 창과 도감 등록은 가상 아이폰에서 확인했다.
- 미확인: 실제 아이폰의 비행기 모드에서 열리는지.
