/// 게임이 저장 공간의 이름으로 쓰는 주소. 이 주소로 접속하지는 않는다(게임은 앱 안의 파일로 연다).
/// 바꾸면 도감과 스티커가 처음부터 다시 시작된다.
const gameUrl = 'https://colony-pet.vercel.app/';

/// 앱 안에서 열 주소인지. 아니면(위키피디아 등) 사파리로 연다.
bool staysInApp(String url) {
  final uri = Uri.tryParse(url);
  if (uri == null) return false;
  if (uri.scheme == 'about') return true;
  final game = Uri.parse(gameUrl);
  return uri.scheme == game.scheme && uri.host == game.host && (uri.path.isEmpty || uri.path == '/');
}
