// 웹으로 만든 게임(assets/game.html)을 앱 안에서 연다. 게임 규칙과 화면은 웹과 같은 파일이다.
import 'dart:async';

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_wkwebview/webview_flutter_wkwebview.dart';

import 'links.dart';
import 'sound.dart';

const paper = Color(0xFFF7F9EF);
const ink = Color(0xFF26304D);

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const ColonyApp());
}

class ColonyApp extends StatelessWidget {
  const ColonyApp({super.key});

  @override
  Widget build(BuildContext context) =>
      const MaterialApp(title: '콜로니 키우기', debugShowCheckedModeBanner: false, home: GameScreen());
}

enum GameState { loading, ready, failed }

class GameScreen extends StatefulWidget {
  const GameScreen({super.key});

  @override
  State<GameScreen> createState() => _GameScreenState();
}

class _GameScreenState extends State<GameScreen> {
  late final WebViewController web;
  GameState state = GameState.loading;

  @override
  void initState() {
    super.initState();
    // 소리를 켤 때 아이폰이 따로 허락을 기다리지 않게 한다
    web =
        WebViewController.fromPlatformCreationParams(
            WebKitWebViewControllerCreationParams(mediaTypesRequiringUserAction: const {}),
          )
          ..setJavaScriptMode(JavaScriptMode.unrestricted)
          ..setBackgroundColor(paper)
          ..enableZoom(false)
          ..setOverScrollMode(WebViewOverScrollMode.never)
          ..setNavigationDelegate(
            NavigationDelegate(
              onPageFinished: (_) => show(GameState.ready),
              onNavigationRequest: (request) {
                if (staysInApp(request.url)) return NavigationDecision.navigate;
                unawaited(openOutside(request.url));
                return NavigationDecision.prevent;
              },
              onWebResourceError: (error) {
                // 메모리가 모자라 아이폰이 화면을 닫았으면 다시 연다. 기록은 저장되어 있다.
                if (error.errorType == WebResourceErrorType.webContentProcessTerminated) {
                  unawaited(load());
                } else if (error.isForMainFrame ?? false) {
                  show(GameState.failed);
                }
              },
            ),
          );
    unawaited(load());
  }

  void show(GameState next) {
    if (mounted) setState(() => state = next);
  }

  Future<void> load() async {
    show(GameState.loading);
    try {
      await web.loadHtmlString(withSound(await rootBundle.loadString('assets/game.html')), baseUrl: gameUrl);
    } catch (_) {
      show(GameState.failed);
    }
  }

  Future<void> openOutside(String url) async {
    final uri = Uri.tryParse(url);
    if (uri == null || uri.scheme != 'https') return;
    try {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    } on PlatformException {
      // 열 수 없는 주소면 게임에 그대로 머문다
    }
  }

  @override
  Widget build(BuildContext context) => AnnotatedRegion<SystemUiOverlayStyle>(
    value: SystemUiOverlayStyle.dark,
    child: Scaffold(
      backgroundColor: paper,
      body: SafeArea(
        child: Stack(
          children: [
            WebViewWidget(controller: web),
            if (state != GameState.ready) Cover(failed: state == GameState.failed, onRetry: load),
          ],
        ),
      ),
    ),
  );
}

/// 게임이 뜨기 전이나 열지 못했을 때 보이는 화면
class Cover extends StatelessWidget {
  const Cover({super.key, required this.failed, required this.onRetry});

  final bool failed;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) => ColoredBox(
    color: paper,
    child: Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(failed ? '게임을 열지 못했어요.' : '미생물을 깨우는 중…', style: const TextStyle(color: ink, fontSize: 18)),
          if (failed) TextButton(onPressed: onRetry, child: const Text('다시 열기')),
        ],
      ),
    ),
  );
}
