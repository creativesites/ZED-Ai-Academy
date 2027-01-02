import 'package:cs_frame/cs_frame.dart';
import 'package:cs_live/cs_live.dart';

import 'src/art.dart';
import 'src/router.dart';

/// Matches the version in pubspec.yaml.
const version = '0.1.0';

void main() => runCsApp(
  name: 'CS Learn',
  welcome: 'Your courses, on your phone and your computer. Sign in with your email.',
  version: version,
  storeName: 'cs_learn',
  teaching: false,
  router: studentRouter,
  art: const ThreeBooks(),
  wrap: (router, child) => LiveScope(go: router.push, child: child),
);
