import 'dart:convert';

import 'package:drift/drift.dart';
import 'package:drift_flutter/drift_flutter.dart';
import 'package:path_provider/path_provider.dart';

part 'store.g.dart';

/// The last answer the server gave, kept as it came.
class Saved extends Table {
  TextColumn get userId => text()();
  TextColumn get key => text()();
  TextColumn get json => text()();
  DateTimeColumn get at => dateTime()();
  @override
  Set<Column> get primaryKey => {userId, key};
}

/// Things done with no connection, waiting to be sent in order.
@DataClassName('Waiting')
class Outbox extends Table {
  IntColumn get id => integer().autoIncrement()();
  TextColumn get userId => text()();

  /// `lesson`, `quiz` or `message`.
  TextColumn get kind => text()();
  TextColumn get target => text()();
  TextColumn get courseId => text()();
  TextColumn get body => text().withDefault(const Constant('{}'))();

  /// Sent with every try, so the server counts it once.
  TextColumn get key => text()();
}

@DriftDatabase(tables: [Saved, Outbox])
class Store extends _$Store {
  Store(super.e);

  /// In the app's own folder, not among the person's documents.
  Store.open(String name)
    : super(
        driftDatabase(
          name: name,
          native: const DriftNativeOptions(databaseDirectory: getApplicationSupportDirectory),
        ),
      );

  @override
  int get schemaVersion => 1;

  static Map<String, dynamic> _decode(String s) => jsonDecode(s) as Map<String, dynamic>;

  Stream<Map<String, dynamic>?> watchDoc(String user, String key) => (select(
    saved,
  )..where((r) => r.userId.equals(user) & r.key.equals(key))).watchSingleOrNull().map((r) => r == null ? null : _decode(r.json)).distinct(_same);
  static bool _same(Map<String, dynamic>? a, Map<String, dynamic>? b) => jsonEncode(a) == jsonEncode(b);

  Future<Map<String, dynamic>?> readDoc(String user, String key) async {
    final r = await (select(saved)..where((r) => r.userId.equals(user) & r.key.equals(key))).getSingleOrNull();
    return r == null ? null : _decode(r.json);
  }

  Future<void> writeDoc(String user, String key, Map<String, dynamic> json) =>
      into(saved).insertOnConflictUpdate(SavedCompanion.insert(userId: user, key: key, json: jsonEncode(json), at: DateTime.now()));

  Future<void> removeDocs(String user, Iterable<String> keys) => (delete(saved)..where((r) => r.userId.equals(user) & r.key.isIn(keys))).go();

  Stream<Set<String>> watchKeys(String user, String prefix) =>
      (selectOnly(saved)
            ..addColumns([saved.key])
            ..where(saved.userId.equals(user) & saved.key.like('$prefix%')))
          .watch()
          .map((rows) => {for (final r in rows) r.read(saved.key)!.substring(prefix.length)});

  SimpleSelectStatement<$OutboxTable, Waiting> _mine(String user) => select(outbox)
    ..where((r) => r.userId.equals(user))
    ..orderBy([(r) => OrderingTerm(expression: r.id)]);
  Future<List<Waiting>> waiting(String user) => _mine(user).get();
  Stream<List<Waiting>> watchWaiting(String user) => _mine(user).watch();
  Future<void> queue(OutboxCompanion row) => into(outbox).insert(row);
  Future<void> sent(int id) => (delete(outbox)..where((r) => r.id.equals(id))).go();

  /// Leaves nothing of this person behind.
  Future<void> forget(String user) => transaction(() async {
    await (delete(saved)..where((r) => r.userId.equals(user))).go();
    await (delete(outbox)..where((r) => r.userId.equals(user))).go();
  });

  /// Who was signed in last, so the app opens at once with no connection.
  Future<String?> lastUser() async => (await readDoc('', 'session'))?['userId'] as String?;
  Future<void> setLastUser(String? id) => id == null ? removeDocs('', ['session']) : writeDoc('', 'session', {'userId': id});
}
