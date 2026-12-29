import 'package:cs_design/cs_design.dart';
import 'package:flutter/foundation.dart';
import 'package:youtube_player_iframe/youtube_player_iframe.dart';

import 'rich_text.dart';

/// Accepts an id or any kind of YouTube address.
String? youtubeId(Object? value) {
  if (value is! String) return null;
  final s = value.trim();
  if (RegExp(r'^[\w-]{11}$').hasMatch(s)) return s;
  return RegExp(r'(?:v=|youtu\.be/|embed/|shorts/|live/)([\w-]{11})').firstMatch(s)?.group(1);
}

class LessonVideo extends StatefulWidget {
  const LessonVideo({required this.id, this.title, super.key});
  final String id;
  final String? title;

  @override
  State<LessonVideo> createState() => _LessonVideoState();
}

class _LessonVideoState extends State<LessonVideo> {
  YoutubePlayerController? _player;

  /// Windows and Linux have no built-in web view, so the video opens in the browser there.
  static bool get _plays => kIsWeb || const {TargetPlatform.android, TargetPlatform.iOS, TargetPlatform.macOS}.contains(defaultTargetPlatform);

  void _play() {
    if (!_plays) {
      openLink(context, 'https://www.youtube.com/watch?v=${widget.id}');
      return;
    }
    setState(
      () => _player = YoutubePlayerController.fromVideoId(
        videoId: widget.id,
        autoPlay: true,
        params: const YoutubePlayerParams(showFullscreenButton: true, strictRelatedVideos: true),
      ),
    );
  }

  @override
  void dispose() {
    _player?.close();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final title = widget.title?.trim() ?? '';
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ClipRRect(
          borderRadius: BorderRadius.circular(16),
          child: AspectRatio(
            aspectRatio: 16 / 9,
            // The player starts only when asked, so opening a lesson costs no data.
            child: _player != null
                ? YoutubePlayer(controller: _player!)
                : Semantics(
                    button: true,
                    label: title.isEmpty ? 'Play the video' : 'Play $title',
                    excludeSemantics: true,
                    child: Material(
                      color: const Color(0xFF26282A),
                      child: InkWell(
                        onTap: _play,
                        child: Stack(
                          fit: StackFit.expand,
                          children: [
                            Opacity(
                              opacity: .7,
                              child: Image.network(
                                'https://i.ytimg.com/vi/${widget.id}/hqdefault.jpg',
                                fit: BoxFit.cover,
                                errorBuilder: (_, _, _) => const SizedBox.shrink(),
                              ),
                            ),
                            Center(
                              child: Container(
                                width: 64,
                                height: 64,
                                decoration: const BoxDecoration(color: Color(0xFFF0F1F2), shape: BoxShape.circle),
                                child: const Icon(Icons.play_arrow_rounded, size: 34, color: Color(0xFF1B1C1E)),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
          ),
        ),
        const SizedBox(height: 8),
        Text([if (title.isNotEmpty) title, if (!_plays) 'Opens in your browser'].join(' · '), style: context.quiet),
      ],
    );
  }
}
