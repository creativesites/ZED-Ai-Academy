import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:timezone/timezone.dart' as tz;

/// Something the phone says at a set time, with no connection and the app closed.
class Reminder {
  const Reminder({required this.at, required this.title, required this.body, required this.path});
  final DateTime at;
  final String title, body;

  /// The page it opens.
  final String path;
}

/// What the device does outside the app: reminders, and staying awake for a class while it is locked.
/// This one does nothing. It is for devices that can't, and for tests.
class Phone {
  const Phone();
  bool get canRemind => false;

  /// The page someone asked for by touching a notification. Set it back to null once open.
  ValueNotifier<String?>? get opened => null;
  Future<void> start() async {}

  /// Asks to show notifications. False when the person or their phone says no.
  Future<bool> allow() async => false;

  /// These, and no others.
  Future<void> plan(List<Reminder> reminders) async {}

  /// Keeps sound going while the phone is locked, until [letGo].
  Future<void> keep({required String title, required String body, required String path, required bool mic}) async {}
  Future<void> letGo() async {}
}

class RealPhone extends Phone {
  RealPhone();
  final _plugin = FlutterLocalNotificationsPlugin();
  static const _class = 9999;

  static bool get _android => defaultTargetPlatform == TargetPlatform.android;
  static bool get works => !kIsWeb && (_android || defaultTargetPlatform == TargetPlatform.iOS || defaultTargetPlatform == TargetPlatform.macOS);

  @override
  bool get canRemind => true;
  @override
  final ValueNotifier<String?> opened = ValueNotifier(null);

  AndroidFlutterLocalNotificationsPlugin? get _onAndroid => _plugin.resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>();

  @override
  Future<void> start() async {
    // Permission is asked for later, when someone turns reminders on.
    const apple = DarwinInitializationSettings(requestAlertPermission: false, requestBadgePermission: false, requestSoundPermission: false);
    await _plugin.initialize(
      settings: const InitializationSettings(android: AndroidInitializationSettings('ic_notification'), iOS: apple, macOS: apple),
      onDidReceiveNotificationResponse: (r) => _open(r.payload),
    );
    final launch = await _plugin.getNotificationAppLaunchDetails();
    if (launch?.didNotificationLaunchApp ?? false) _open(launch!.notificationResponse?.payload);
  }

  void _open(String? path) {
    if (path != null && path.startsWith('/')) opened.value = path;
  }

  @override
  Future<bool> allow() async {
    if (_android) return await _onAndroid?.requestNotificationsPermission() ?? false;
    final ios = _plugin.resolvePlatformSpecificImplementation<IOSFlutterLocalNotificationsPlugin>();
    if (ios != null) return await ios.requestPermissions(alert: true, sound: true) ?? false;
    final mac = _plugin.resolvePlatformSpecificImplementation<MacOSFlutterLocalNotificationsPlugin>();
    return await mac?.requestPermissions(alert: true, sound: true) ?? false;
  }

  Future<void> _last = Future.value();

  @override
  Future<void> plan(List<Reminder> reminders) => _last = _last.catchError((Object _) {}).then((_) async {
    await _plugin.cancelAllPendingNotifications();
    for (final (i, r) in reminders.indexed) {
      await _plugin.zonedSchedule(
        id: i + 1,
        title: r.title,
        body: r.body,
        payload: r.path,
        scheduledDate: tz.TZDateTime.from(r.at, tz.UTC),
        // Exact alarms need a permission that stores keep for clocks and calendars.
        androidScheduleMode: AndroidScheduleMode.inexactAllowWhileIdle,
        notificationDetails: const NotificationDetails(
          android: AndroidNotificationDetails(
            'reminders',
            'Classes and homework',
            channelDescription: 'Before a class starts, and before homework is due',
            category: AndroidNotificationCategory.reminder,
          ),
        ),
      );
    }
  });

  @override
  Future<void> keep({required String title, required String body, required String path, required bool mic}) async {
    // An iPhone does this itself while sound is playing.
    if (!_android) return;
    await _onAndroid?.startForegroundService(
      id: _class,
      title: title,
      body: body,
      payload: path,
      // Starting again by itself would be a class with nobody in it.
      startType: AndroidServiceStartType.startNotSticky,
      foregroundServiceTypes: {
        AndroidServiceForegroundType.foregroundServiceTypeMediaPlayback,
        if (mic) AndroidServiceForegroundType.foregroundServiceTypeMicrophone,
      },
      notificationDetails: const AndroidNotificationDetails(
        'class',
        'A class you’re in',
        channelDescription: 'Shows while you’re in a live class',
        importance: Importance.low,
        priority: Priority.low,
        ongoing: true,
        autoCancel: false,
        showWhen: false,
        category: AndroidNotificationCategory.call,
      ),
    );
  }

  @override
  Future<void> letGo() async => _android ? _onAndroid?.stopForegroundService() : null;
}
