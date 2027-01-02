// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'store.dart';

// ignore_for_file: type=lint
class $SavedTable extends Saved with TableInfo<$SavedTable, SavedData> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $SavedTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _userIdMeta = const VerificationMeta('userId');
  @override
  late final GeneratedColumn<String> userId = GeneratedColumn<String>('user_id', aliasedName, false, type: DriftSqlType.string, requiredDuringInsert: true);
  static const VerificationMeta _keyMeta = const VerificationMeta('key');
  @override
  late final GeneratedColumn<String> key = GeneratedColumn<String>('key', aliasedName, false, type: DriftSqlType.string, requiredDuringInsert: true);
  static const VerificationMeta _jsonMeta = const VerificationMeta('json');
  @override
  late final GeneratedColumn<String> json = GeneratedColumn<String>('json', aliasedName, false, type: DriftSqlType.string, requiredDuringInsert: true);
  static const VerificationMeta _atMeta = const VerificationMeta('at');
  @override
  late final GeneratedColumn<DateTime> at = GeneratedColumn<DateTime>('at', aliasedName, false, type: DriftSqlType.dateTime, requiredDuringInsert: true);
  @override
  List<GeneratedColumn> get $columns => [userId, key, json, at];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'saved';
  @override
  VerificationContext validateIntegrity(Insertable<SavedData> instance, {bool isInserting = false}) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('user_id')) {
      context.handle(_userIdMeta, userId.isAcceptableOrUnknown(data['user_id']!, _userIdMeta));
    } else if (isInserting) {
      context.missing(_userIdMeta);
    }
    if (data.containsKey('key')) {
      context.handle(_keyMeta, key.isAcceptableOrUnknown(data['key']!, _keyMeta));
    } else if (isInserting) {
      context.missing(_keyMeta);
    }
    if (data.containsKey('json')) {
      context.handle(_jsonMeta, json.isAcceptableOrUnknown(data['json']!, _jsonMeta));
    } else if (isInserting) {
      context.missing(_jsonMeta);
    }
    if (data.containsKey('at')) {
      context.handle(_atMeta, at.isAcceptableOrUnknown(data['at']!, _atMeta));
    } else if (isInserting) {
      context.missing(_atMeta);
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {userId, key};
  @override
  SavedData map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return SavedData(
      userId: attachedDatabase.typeMapping.read(DriftSqlType.string, data['${effectivePrefix}user_id'])!,
      key: attachedDatabase.typeMapping.read(DriftSqlType.string, data['${effectivePrefix}key'])!,
      json: attachedDatabase.typeMapping.read(DriftSqlType.string, data['${effectivePrefix}json'])!,
      at: attachedDatabase.typeMapping.read(DriftSqlType.dateTime, data['${effectivePrefix}at'])!,
    );
  }

  @override
  $SavedTable createAlias(String alias) {
    return $SavedTable(attachedDatabase, alias);
  }
}

class SavedData extends DataClass implements Insertable<SavedData> {
  final String userId;
  final String key;
  final String json;
  final DateTime at;
  const SavedData({required this.userId, required this.key, required this.json, required this.at});
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['user_id'] = Variable<String>(userId);
    map['key'] = Variable<String>(key);
    map['json'] = Variable<String>(json);
    map['at'] = Variable<DateTime>(at);
    return map;
  }

  SavedCompanion toCompanion(bool nullToAbsent) {
    return SavedCompanion(userId: Value(userId), key: Value(key), json: Value(json), at: Value(at));
  }

  factory SavedData.fromJson(Map<String, dynamic> json, {ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return SavedData(
      userId: serializer.fromJson<String>(json['userId']),
      key: serializer.fromJson<String>(json['key']),
      json: serializer.fromJson<String>(json['json']),
      at: serializer.fromJson<DateTime>(json['at']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'userId': serializer.toJson<String>(userId),
      'key': serializer.toJson<String>(key),
      'json': serializer.toJson<String>(json),
      'at': serializer.toJson<DateTime>(at),
    };
  }

  SavedData copyWith({String? userId, String? key, String? json, DateTime? at}) =>
      SavedData(userId: userId ?? this.userId, key: key ?? this.key, json: json ?? this.json, at: at ?? this.at);
  SavedData copyWithCompanion(SavedCompanion data) {
    return SavedData(
      userId: data.userId.present ? data.userId.value : this.userId,
      key: data.key.present ? data.key.value : this.key,
      json: data.json.present ? data.json.value : this.json,
      at: data.at.present ? data.at.value : this.at,
    );
  }

  @override
  String toString() {
    return (StringBuffer('SavedData(')
          ..write('userId: $userId, ')
          ..write('key: $key, ')
          ..write('json: $json, ')
          ..write('at: $at')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(userId, key, json, at);
  @override
  bool operator ==(Object other) =>
      identical(this, other) || (other is SavedData && other.userId == this.userId && other.key == this.key && other.json == this.json && other.at == this.at);
}

class SavedCompanion extends UpdateCompanion<SavedData> {
  final Value<String> userId;
  final Value<String> key;
  final Value<String> json;
  final Value<DateTime> at;
  final Value<int> rowid;
  const SavedCompanion({
    this.userId = const Value.absent(),
    this.key = const Value.absent(),
    this.json = const Value.absent(),
    this.at = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  SavedCompanion.insert({required String userId, required String key, required String json, required DateTime at, this.rowid = const Value.absent()})
    : userId = Value(userId),
      key = Value(key),
      json = Value(json),
      at = Value(at);
  static Insertable<SavedData> custom({
    Expression<String>? userId,
    Expression<String>? key,
    Expression<String>? json,
    Expression<DateTime>? at,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (userId != null) 'user_id': userId,
      if (key != null) 'key': key,
      if (json != null) 'json': json,
      if (at != null) 'at': at,
      if (rowid != null) 'rowid': rowid,
    });
  }

  SavedCompanion copyWith({Value<String>? userId, Value<String>? key, Value<String>? json, Value<DateTime>? at, Value<int>? rowid}) {
    return SavedCompanion(userId: userId ?? this.userId, key: key ?? this.key, json: json ?? this.json, at: at ?? this.at, rowid: rowid ?? this.rowid);
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (userId.present) {
      map['user_id'] = Variable<String>(userId.value);
    }
    if (key.present) {
      map['key'] = Variable<String>(key.value);
    }
    if (json.present) {
      map['json'] = Variable<String>(json.value);
    }
    if (at.present) {
      map['at'] = Variable<DateTime>(at.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('SavedCompanion(')
          ..write('userId: $userId, ')
          ..write('key: $key, ')
          ..write('json: $json, ')
          ..write('at: $at, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $OutboxTable extends Outbox with TableInfo<$OutboxTable, Waiting> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $OutboxTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _idMeta = const VerificationMeta('id');
  @override
  late final GeneratedColumn<int> id = GeneratedColumn<int>(
    'id',
    aliasedName,
    false,
    hasAutoIncrement: true,
    type: DriftSqlType.int,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways('PRIMARY KEY AUTOINCREMENT'),
  );
  static const VerificationMeta _userIdMeta = const VerificationMeta('userId');
  @override
  late final GeneratedColumn<String> userId = GeneratedColumn<String>('user_id', aliasedName, false, type: DriftSqlType.string, requiredDuringInsert: true);
  static const VerificationMeta _kindMeta = const VerificationMeta('kind');
  @override
  late final GeneratedColumn<String> kind = GeneratedColumn<String>('kind', aliasedName, false, type: DriftSqlType.string, requiredDuringInsert: true);
  static const VerificationMeta _targetMeta = const VerificationMeta('target');
  @override
  late final GeneratedColumn<String> target = GeneratedColumn<String>('target', aliasedName, false, type: DriftSqlType.string, requiredDuringInsert: true);
  static const VerificationMeta _courseIdMeta = const VerificationMeta('courseId');
  @override
  late final GeneratedColumn<String> courseId = GeneratedColumn<String>('course_id', aliasedName, false, type: DriftSqlType.string, requiredDuringInsert: true);
  static const VerificationMeta _bodyMeta = const VerificationMeta('body');
  @override
  late final GeneratedColumn<String> body = GeneratedColumn<String>(
    'body',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
    defaultValue: const Constant('{}'),
  );
  static const VerificationMeta _keyMeta = const VerificationMeta('key');
  @override
  late final GeneratedColumn<String> key = GeneratedColumn<String>('key', aliasedName, false, type: DriftSqlType.string, requiredDuringInsert: true);
  @override
  List<GeneratedColumn> get $columns => [id, userId, kind, target, courseId, body, key];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'outbox';
  @override
  VerificationContext validateIntegrity(Insertable<Waiting> instance, {bool isInserting = false}) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('id')) {
      context.handle(_idMeta, id.isAcceptableOrUnknown(data['id']!, _idMeta));
    }
    if (data.containsKey('user_id')) {
      context.handle(_userIdMeta, userId.isAcceptableOrUnknown(data['user_id']!, _userIdMeta));
    } else if (isInserting) {
      context.missing(_userIdMeta);
    }
    if (data.containsKey('kind')) {
      context.handle(_kindMeta, kind.isAcceptableOrUnknown(data['kind']!, _kindMeta));
    } else if (isInserting) {
      context.missing(_kindMeta);
    }
    if (data.containsKey('target')) {
      context.handle(_targetMeta, target.isAcceptableOrUnknown(data['target']!, _targetMeta));
    } else if (isInserting) {
      context.missing(_targetMeta);
    }
    if (data.containsKey('course_id')) {
      context.handle(_courseIdMeta, courseId.isAcceptableOrUnknown(data['course_id']!, _courseIdMeta));
    } else if (isInserting) {
      context.missing(_courseIdMeta);
    }
    if (data.containsKey('body')) {
      context.handle(_bodyMeta, body.isAcceptableOrUnknown(data['body']!, _bodyMeta));
    }
    if (data.containsKey('key')) {
      context.handle(_keyMeta, key.isAcceptableOrUnknown(data['key']!, _keyMeta));
    } else if (isInserting) {
      context.missing(_keyMeta);
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {id};
  @override
  Waiting map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return Waiting(
      id: attachedDatabase.typeMapping.read(DriftSqlType.int, data['${effectivePrefix}id'])!,
      userId: attachedDatabase.typeMapping.read(DriftSqlType.string, data['${effectivePrefix}user_id'])!,
      kind: attachedDatabase.typeMapping.read(DriftSqlType.string, data['${effectivePrefix}kind'])!,
      target: attachedDatabase.typeMapping.read(DriftSqlType.string, data['${effectivePrefix}target'])!,
      courseId: attachedDatabase.typeMapping.read(DriftSqlType.string, data['${effectivePrefix}course_id'])!,
      body: attachedDatabase.typeMapping.read(DriftSqlType.string, data['${effectivePrefix}body'])!,
      key: attachedDatabase.typeMapping.read(DriftSqlType.string, data['${effectivePrefix}key'])!,
    );
  }

  @override
  $OutboxTable createAlias(String alias) {
    return $OutboxTable(attachedDatabase, alias);
  }
}

class Waiting extends DataClass implements Insertable<Waiting> {
  final int id;
  final String userId;

  /// `lesson` or `quiz`.
  final String kind;
  final String target;
  final String courseId;
  final String body;

  /// Sent with every try, so the server counts it once.
  final String key;
  const Waiting({
    required this.id,
    required this.userId,
    required this.kind,
    required this.target,
    required this.courseId,
    required this.body,
    required this.key,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['id'] = Variable<int>(id);
    map['user_id'] = Variable<String>(userId);
    map['kind'] = Variable<String>(kind);
    map['target'] = Variable<String>(target);
    map['course_id'] = Variable<String>(courseId);
    map['body'] = Variable<String>(body);
    map['key'] = Variable<String>(key);
    return map;
  }

  OutboxCompanion toCompanion(bool nullToAbsent) {
    return OutboxCompanion(
      id: Value(id),
      userId: Value(userId),
      kind: Value(kind),
      target: Value(target),
      courseId: Value(courseId),
      body: Value(body),
      key: Value(key),
    );
  }

  factory Waiting.fromJson(Map<String, dynamic> json, {ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return Waiting(
      id: serializer.fromJson<int>(json['id']),
      userId: serializer.fromJson<String>(json['userId']),
      kind: serializer.fromJson<String>(json['kind']),
      target: serializer.fromJson<String>(json['target']),
      courseId: serializer.fromJson<String>(json['courseId']),
      body: serializer.fromJson<String>(json['body']),
      key: serializer.fromJson<String>(json['key']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'id': serializer.toJson<int>(id),
      'userId': serializer.toJson<String>(userId),
      'kind': serializer.toJson<String>(kind),
      'target': serializer.toJson<String>(target),
      'courseId': serializer.toJson<String>(courseId),
      'body': serializer.toJson<String>(body),
      'key': serializer.toJson<String>(key),
    };
  }

  Waiting copyWith({int? id, String? userId, String? kind, String? target, String? courseId, String? body, String? key}) => Waiting(
    id: id ?? this.id,
    userId: userId ?? this.userId,
    kind: kind ?? this.kind,
    target: target ?? this.target,
    courseId: courseId ?? this.courseId,
    body: body ?? this.body,
    key: key ?? this.key,
  );
  Waiting copyWithCompanion(OutboxCompanion data) {
    return Waiting(
      id: data.id.present ? data.id.value : this.id,
      userId: data.userId.present ? data.userId.value : this.userId,
      kind: data.kind.present ? data.kind.value : this.kind,
      target: data.target.present ? data.target.value : this.target,
      courseId: data.courseId.present ? data.courseId.value : this.courseId,
      body: data.body.present ? data.body.value : this.body,
      key: data.key.present ? data.key.value : this.key,
    );
  }

  @override
  String toString() {
    return (StringBuffer('Waiting(')
          ..write('id: $id, ')
          ..write('userId: $userId, ')
          ..write('kind: $kind, ')
          ..write('target: $target, ')
          ..write('courseId: $courseId, ')
          ..write('body: $body, ')
          ..write('key: $key')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(id, userId, kind, target, courseId, body, key);
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is Waiting &&
          other.id == this.id &&
          other.userId == this.userId &&
          other.kind == this.kind &&
          other.target == this.target &&
          other.courseId == this.courseId &&
          other.body == this.body &&
          other.key == this.key);
}

class OutboxCompanion extends UpdateCompanion<Waiting> {
  final Value<int> id;
  final Value<String> userId;
  final Value<String> kind;
  final Value<String> target;
  final Value<String> courseId;
  final Value<String> body;
  final Value<String> key;
  const OutboxCompanion({
    this.id = const Value.absent(),
    this.userId = const Value.absent(),
    this.kind = const Value.absent(),
    this.target = const Value.absent(),
    this.courseId = const Value.absent(),
    this.body = const Value.absent(),
    this.key = const Value.absent(),
  });
  OutboxCompanion.insert({
    this.id = const Value.absent(),
    required String userId,
    required String kind,
    required String target,
    required String courseId,
    this.body = const Value.absent(),
    required String key,
  }) : userId = Value(userId),
       kind = Value(kind),
       target = Value(target),
       courseId = Value(courseId),
       key = Value(key);
  static Insertable<Waiting> custom({
    Expression<int>? id,
    Expression<String>? userId,
    Expression<String>? kind,
    Expression<String>? target,
    Expression<String>? courseId,
    Expression<String>? body,
    Expression<String>? key,
  }) {
    return RawValuesInsertable({
      if (id != null) 'id': id,
      if (userId != null) 'user_id': userId,
      if (kind != null) 'kind': kind,
      if (target != null) 'target': target,
      if (courseId != null) 'course_id': courseId,
      if (body != null) 'body': body,
      if (key != null) 'key': key,
    });
  }

  OutboxCompanion copyWith({
    Value<int>? id,
    Value<String>? userId,
    Value<String>? kind,
    Value<String>? target,
    Value<String>? courseId,
    Value<String>? body,
    Value<String>? key,
  }) {
    return OutboxCompanion(
      id: id ?? this.id,
      userId: userId ?? this.userId,
      kind: kind ?? this.kind,
      target: target ?? this.target,
      courseId: courseId ?? this.courseId,
      body: body ?? this.body,
      key: key ?? this.key,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (id.present) {
      map['id'] = Variable<int>(id.value);
    }
    if (userId.present) {
      map['user_id'] = Variable<String>(userId.value);
    }
    if (kind.present) {
      map['kind'] = Variable<String>(kind.value);
    }
    if (target.present) {
      map['target'] = Variable<String>(target.value);
    }
    if (courseId.present) {
      map['course_id'] = Variable<String>(courseId.value);
    }
    if (body.present) {
      map['body'] = Variable<String>(body.value);
    }
    if (key.present) {
      map['key'] = Variable<String>(key.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('OutboxCompanion(')
          ..write('id: $id, ')
          ..write('userId: $userId, ')
          ..write('kind: $kind, ')
          ..write('target: $target, ')
          ..write('courseId: $courseId, ')
          ..write('body: $body, ')
          ..write('key: $key')
          ..write(')'))
        .toString();
  }
}

abstract class _$Store extends GeneratedDatabase {
  _$Store(QueryExecutor e) : super(e);
  $StoreManager get managers => $StoreManager(this);
  late final $SavedTable saved = $SavedTable(this);
  late final $OutboxTable outbox = $OutboxTable(this);
  @override
  Iterable<TableInfo<Table, Object?>> get allTables => allSchemaEntities.whereType<TableInfo<Table, Object?>>();
  @override
  List<DatabaseSchemaEntity> get allSchemaEntities => [saved, outbox];
}

typedef $$SavedTableCreateCompanionBuilder = SavedCompanion Function({
  required String userId,
  required String key,
  required String json,
  required DateTime at,
  Value<int> rowid,
});
typedef $$SavedTableUpdateCompanionBuilder = SavedCompanion Function({
  Value<String> userId,
  Value<String> key,
  Value<String> json,
  Value<DateTime> at,
  Value<int> rowid,
});

class $$SavedTableFilterComposer extends Composer<_$Store, $SavedTable> {
  $$SavedTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get userId => $composableBuilder(column: $table.userId, builder: (column) => ColumnFilters(column));

  ColumnFilters<String> get key => $composableBuilder(column: $table.key, builder: (column) => ColumnFilters(column));

  ColumnFilters<String> get json => $composableBuilder(column: $table.json, builder: (column) => ColumnFilters(column));

  ColumnFilters<DateTime> get at => $composableBuilder(column: $table.at, builder: (column) => ColumnFilters(column));
}

class $$SavedTableOrderingComposer extends Composer<_$Store, $SavedTable> {
  $$SavedTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get userId => $composableBuilder(column: $table.userId, builder: (column) => ColumnOrderings(column));

  ColumnOrderings<String> get key => $composableBuilder(column: $table.key, builder: (column) => ColumnOrderings(column));

  ColumnOrderings<String> get json => $composableBuilder(column: $table.json, builder: (column) => ColumnOrderings(column));

  ColumnOrderings<DateTime> get at => $composableBuilder(column: $table.at, builder: (column) => ColumnOrderings(column));
}

class $$SavedTableAnnotationComposer extends Composer<_$Store, $SavedTable> {
  $$SavedTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get userId => $composableBuilder(column: $table.userId, builder: (column) => column);

  GeneratedColumn<String> get key => $composableBuilder(column: $table.key, builder: (column) => column);

  GeneratedColumn<String> get json => $composableBuilder(column: $table.json, builder: (column) => column);

  GeneratedColumn<DateTime> get at => $composableBuilder(column: $table.at, builder: (column) => column);
}

class $$SavedTableTableManager
    extends
        RootTableManager<
          _$Store,
          $SavedTable,
          SavedData,
          $$SavedTableFilterComposer,
          $$SavedTableOrderingComposer,
          $$SavedTableAnnotationComposer,
          $$SavedTableCreateCompanionBuilder,
          $$SavedTableUpdateCompanionBuilder,
          (SavedData, BaseReferences<_$Store, $SavedTable, SavedData>),
          SavedData,
          PrefetchHooks Function()
        > {
  $$SavedTableTableManager(_$Store db, $SavedTable table)
    : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () => $$SavedTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () => $$SavedTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () => $$SavedTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback: ({
            Value<String> userId = const Value.absent(),
            Value<String> key = const Value.absent(),
            Value<String> json = const Value.absent(),
            Value<DateTime> at = const Value.absent(),
            Value<int> rowid = const Value.absent(),
          }) => SavedCompanion(userId: userId, key: key, json: json, at: at, rowid: rowid),
          createCompanionCallback: ({
            required String userId,
            required String key,
            required String json,
            required DateTime at,
            Value<int> rowid = const Value.absent(),
          }) => SavedCompanion.insert(userId: userId, key: key, json: json, at: at, rowid: rowid),
          withReferenceMapper: (p0) =>
              p0.map((e) => (e.readTable<$SavedTable, SavedData>(table), BaseReferences<_$Store, $SavedTable, SavedData>(db, table, e))).toList(),
          prefetchHooksCallback: null,
        ),
      );
}

typedef $$SavedTableProcessedTableManager =
    ProcessedTableManager<
      _$Store,
      $SavedTable,
      SavedData,
      $$SavedTableFilterComposer,
      $$SavedTableOrderingComposer,
      $$SavedTableAnnotationComposer,
      $$SavedTableCreateCompanionBuilder,
      $$SavedTableUpdateCompanionBuilder,
      (SavedData, BaseReferences<_$Store, $SavedTable, SavedData>),
      SavedData,
      PrefetchHooks Function()
    >;
typedef $$OutboxTableCreateCompanionBuilder = OutboxCompanion Function({
  Value<int> id,
  required String userId,
  required String kind,
  required String target,
  required String courseId,
  Value<String> body,
  required String key,
});
typedef $$OutboxTableUpdateCompanionBuilder = OutboxCompanion Function({
  Value<int> id,
  Value<String> userId,
  Value<String> kind,
  Value<String> target,
  Value<String> courseId,
  Value<String> body,
  Value<String> key,
});

class $$OutboxTableFilterComposer extends Composer<_$Store, $OutboxTable> {
  $$OutboxTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<int> get id => $composableBuilder(column: $table.id, builder: (column) => ColumnFilters(column));

  ColumnFilters<String> get userId => $composableBuilder(column: $table.userId, builder: (column) => ColumnFilters(column));

  ColumnFilters<String> get kind => $composableBuilder(column: $table.kind, builder: (column) => ColumnFilters(column));

  ColumnFilters<String> get target => $composableBuilder(column: $table.target, builder: (column) => ColumnFilters(column));

  ColumnFilters<String> get courseId => $composableBuilder(column: $table.courseId, builder: (column) => ColumnFilters(column));

  ColumnFilters<String> get body => $composableBuilder(column: $table.body, builder: (column) => ColumnFilters(column));

  ColumnFilters<String> get key => $composableBuilder(column: $table.key, builder: (column) => ColumnFilters(column));
}

class $$OutboxTableOrderingComposer extends Composer<_$Store, $OutboxTable> {
  $$OutboxTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<int> get id => $composableBuilder(column: $table.id, builder: (column) => ColumnOrderings(column));

  ColumnOrderings<String> get userId => $composableBuilder(column: $table.userId, builder: (column) => ColumnOrderings(column));

  ColumnOrderings<String> get kind => $composableBuilder(column: $table.kind, builder: (column) => ColumnOrderings(column));

  ColumnOrderings<String> get target => $composableBuilder(column: $table.target, builder: (column) => ColumnOrderings(column));

  ColumnOrderings<String> get courseId => $composableBuilder(column: $table.courseId, builder: (column) => ColumnOrderings(column));

  ColumnOrderings<String> get body => $composableBuilder(column: $table.body, builder: (column) => ColumnOrderings(column));

  ColumnOrderings<String> get key => $composableBuilder(column: $table.key, builder: (column) => ColumnOrderings(column));
}

class $$OutboxTableAnnotationComposer extends Composer<_$Store, $OutboxTable> {
  $$OutboxTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<int> get id => $composableBuilder(column: $table.id, builder: (column) => column);

  GeneratedColumn<String> get userId => $composableBuilder(column: $table.userId, builder: (column) => column);

  GeneratedColumn<String> get kind => $composableBuilder(column: $table.kind, builder: (column) => column);

  GeneratedColumn<String> get target => $composableBuilder(column: $table.target, builder: (column) => column);

  GeneratedColumn<String> get courseId => $composableBuilder(column: $table.courseId, builder: (column) => column);

  GeneratedColumn<String> get body => $composableBuilder(column: $table.body, builder: (column) => column);

  GeneratedColumn<String> get key => $composableBuilder(column: $table.key, builder: (column) => column);
}

class $$OutboxTableTableManager
    extends
        RootTableManager<
          _$Store,
          $OutboxTable,
          Waiting,
          $$OutboxTableFilterComposer,
          $$OutboxTableOrderingComposer,
          $$OutboxTableAnnotationComposer,
          $$OutboxTableCreateCompanionBuilder,
          $$OutboxTableUpdateCompanionBuilder,
          (Waiting, BaseReferences<_$Store, $OutboxTable, Waiting>),
          Waiting,
          PrefetchHooks Function()
        > {
  $$OutboxTableTableManager(_$Store db, $OutboxTable table)
    : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () => $$OutboxTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () => $$OutboxTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () => $$OutboxTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback: ({
            Value<int> id = const Value.absent(),
            Value<String> userId = const Value.absent(),
            Value<String> kind = const Value.absent(),
            Value<String> target = const Value.absent(),
            Value<String> courseId = const Value.absent(),
            Value<String> body = const Value.absent(),
            Value<String> key = const Value.absent(),
          }) => OutboxCompanion(id: id, userId: userId, kind: kind, target: target, courseId: courseId, body: body, key: key),
          createCompanionCallback: ({
            Value<int> id = const Value.absent(),
            required String userId,
            required String kind,
            required String target,
            required String courseId,
            Value<String> body = const Value.absent(),
            required String key,
          }) => OutboxCompanion.insert(id: id, userId: userId, kind: kind, target: target, courseId: courseId, body: body, key: key),
          withReferenceMapper: (p0) =>
              p0.map((e) => (e.readTable<$OutboxTable, Waiting>(table), BaseReferences<_$Store, $OutboxTable, Waiting>(db, table, e))).toList(),
          prefetchHooksCallback: null,
        ),
      );
}

typedef $$OutboxTableProcessedTableManager =
    ProcessedTableManager<
      _$Store,
      $OutboxTable,
      Waiting,
      $$OutboxTableFilterComposer,
      $$OutboxTableOrderingComposer,
      $$OutboxTableAnnotationComposer,
      $$OutboxTableCreateCompanionBuilder,
      $$OutboxTableUpdateCompanionBuilder,
      (Waiting, BaseReferences<_$Store, $OutboxTable, Waiting>),
      Waiting,
      PrefetchHooks Function()
    >;

class $StoreManager {
  final _$Store _db;
  $StoreManager(this._db);
  $$SavedTableTableManager get saved => $$SavedTableTableManager(_db, _db.saved);
  $$OutboxTableTableManager get outbox => $$OutboxTableTableManager(_db, _db.outbox);
}
