import 'dart:io';

import 'package:cs_api/cs_api.dart';
import 'package:path_provider/path_provider.dart';

/// Files on this device for one person: ones they opened, which stay for when there's no connection, and ones waiting to be sent.
/// They are in the app's own folder, and go when the person signs out.
class Files {
  Files(this._api, this._user);
  final Api _api;
  final String _user;

  /// Tests keep files somewhere else.
  static Future<Directory> Function() root = getApplicationSupportDirectory;
  Future<Directory> _folder(String name) async => Directory('${(await root()).path}/people/${_plain(_user)}/$name');

  /// A name that is safe on every system. The ending stays, so the right app opens it.
  static String _plain(String name) {
    final s = name.replaceAll(RegExp(r'[^\p{L}\p{N}._ -]', unicode: true), '_').replaceFirst(RegExp(r'^\.+'), '_');
    return s.length <= 80 ? s : s.substring(s.length - 80);
  }

  Future<File> _place(FileRef ref) async => File('${(await _folder('kept')).path}/${_plain(ref.key)}/${_plain(ref.name)}');

  /// The copy here, if there is one.
  Future<File?> kept(FileRef ref) async {
    final file = await _place(ref);
    return await file.exists() ? file : null;
  }

  final _coming = <String, Future<File>>{};
  Future<File> get(FileRef ref, {void Function(double)? onProgress}) async =>
      await kept(ref) ??
      await (_coming[ref.key] ??=
          () async {
            final to = await _place(ref);
            await _api.download(ref, to, onProgress: onProgress);
            return to;
          }().whenComplete(() {
            // Not returned: it would wait for itself.
            _coming.remove(ref.key)?.ignore();
          }));

  /// Puts a copy where the system won't tidy it away before it is sent.
  Future<File> hold(File from, String name, {required String of}) async {
    final folder = Directory('${(await _folder('waiting')).path}/${_plain(of)}/${DateTime.now().microsecondsSinceEpoch}');
    await folder.create(recursive: true);
    return from.copy('${folder.path}/${_plain(name)}');
  }

  /// The part of the address that stays the same when the app is updated.
  static String shortOf(File held) => held.uri.pathSegments.reversed.take(3).toList().reversed.join('/');
  Future<File?> held(String short) async {
    final file = File('${(await _folder('waiting')).path}/$short');
    return await file.exists() ? file : null;
  }

  Future<void> letGo({required String of}) async {
    final d = Directory('${(await _folder('waiting')).path}/${_plain(of)}');
    if (await d.exists()) await d.delete(recursive: true);
  }

  /// Sends a file, and gives what the server needs to find it.
  Future<Uploaded> send(File file, String name, {required String academy, required UploadRequestUse use, void Function(double)? onProgress}) async {
    final to = await _api.startUpload(UploadRequest(academyId: academy, use: use, name: name, size: await file.length()));
    await _api.upload(to, file, onProgress: onProgress);
    return Uploaded(path: to.path, name: name);
  }

  /// How much room the opened files take.
  Future<int> size() async {
    final d = await _folder('kept');
    if (!await d.exists()) return 0;
    var n = 0;
    await for (final f in d.list(recursive: true)) {
      if (f is File) n += await f.length();
    }
    return n;
  }

  Future<void> clear() async {
    final d = await _folder('kept');
    if (await d.exists()) await d.delete(recursive: true);
  }

  Future<void> forget() async {
    final d = (await _folder('kept')).parent;
    if (await d.exists()) await d.delete(recursive: true);
  }
}
