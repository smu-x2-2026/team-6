/// 웹에서 만드는 소리는 아이폰의 무음 모드에서 모두 꺼진다. 음악 앱처럼 재생하라고 알려서 무음 모드에서도 들리게 한다.
/// 게임이 소리를 준비하기 전에 정해야 해서 맨 앞에 넣는다. 대신 게임을 하는 동안 다른 앱의 음악은 멈춘다.
const _playback = '<script>try{navigator.audioSession.type="playback"}catch(e){}</script>';

String withSound(String html) => html.replaceFirst('<head>', '<head>$_playback');
