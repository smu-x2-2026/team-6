import 'package:colony_pet/links.dart';
import 'package:colony_pet/main.dart';
import 'package:colony_pet/sound.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('게임 주소만 앱 안에서 열고, 나머지는 사파리로 연다', () {
    expect(staysInApp(gameUrl), isTrue);
    expect(staysInApp('about:blank'), isTrue);
    expect(staysInApp('https://en.wikipedia.org/wiki/Escherichia_coli'), isFalse);
    expect(staysInApp('https://colony-pet.vercel.app.evil.example/'), isFalse);
    expect(staysInApp('http://colony-pet.vercel.app/'), isFalse);
  });

  test('앱에 넣은 게임 파일이 온전하고, 그림 주소가 밖을 가리키지 않는다', () async {
    final html = await rootBundle.loadString('assets/game.html');
    expect(html.length, greaterThan(1000000));
    expect(html.trimRight(), endsWith('</html>'));
    expect(RegExp(r'<(script|img|link)[^>]+(src|href)="https?://').hasMatch(html), isFalse);
  });

  test('소리 설정이 게임의 다른 코드보다 먼저 들어간다', () async {
    final html = withSound(await rootBundle.loadString('assets/game.html'));
    final at = html.indexOf('navigator.audioSession.type="playback"');
    expect(at, greaterThan(0));
    expect(html.indexOf('<script'), lessThan(at));
    expect(html.indexOf('<script', at), greaterThan(at));
    expect('<script'.allMatches(html.substring(0, at)).length, 1);
  });

  testWidgets('열지 못하면 다시 열기 버튼이 나온다', (tester) async {
    var tried = 0;
    await tester.pumpWidget(MaterialApp(home: Cover(failed: true, onRetry: () => tried++)));
    await tester.tap(find.text('다시 열기'));
    expect(tried, 1);
    await tester.pumpWidget(MaterialApp(home: Cover(failed: false, onRetry: () {})));
    expect(find.text('다시 열기'), findsNothing);
  });
}
