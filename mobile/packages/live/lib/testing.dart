/// Only for integration tests.
library;

import 'package:connectivity_plus_platform_interface/connectivity_plus_platform_interface.dart';

/// The calls ask the system about its network first. A test machine has nobody to answer.
void pretendOnline() => ConnectivityPlatform.instance = _Online();

class _Online extends ConnectivityPlatform {
  @override
  Future<List<ConnectivityResult>> checkConnectivity() async => [ConnectivityResult.ethernet];
  @override
  Stream<List<ConnectivityResult>> get onConnectivityChanged => const Stream.empty();
}
