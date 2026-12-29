import 'package:cs_frame/cs_frame.dart';
import 'package:cs_live/cs_live.dart';

import 'src/router.dart';

/// Matches the version in pubspec.yaml.
const version = '0.1.0';

void main() => runCsApp(
  name: 'CS Learn Academy',
  welcome: 'For the people who run an academy and teach in it. Sign in with your email.',
  version: version,
  storeName: 'cs_academy',
  teaching: true,
  router: academyRouter,
  wrap: (router, child) => LiveScope(go: router.push, child: child),
);
