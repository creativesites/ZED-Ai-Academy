import 'package:cs_api/cs_api.dart';

/// Money, dates and names as people write them.
String money(num amount, String currency) {
  final whole = amount == amount.roundToDouble();
  final digits = whole ? amount.round().toString() : amount.toStringAsFixed(2);
  final dot = digits.indexOf('.');
  final head = (dot < 0 ? digits : digits.substring(0, dot)).replaceAllMapped(RegExp(r'(\d)(?=(\d{3})+$)'), (m) => '${m[1]},');
  final n = head + (dot < 0 ? '' : digits.substring(dot));
  return currency == 'ZMW' ? 'K$n' : '$currency $n';
}

String priceOf(Price? p) => p == null ? 'Free' : money(p.amount, p.currency);

const _days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const _months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

String clock(DateTime at) {
  final t = at.toLocal();
  return '${t.hour.toString().padLeft(2, '0')}:${t.minute.toString().padLeft(2, '0')}';
}

/// Today, Tomorrow, Yesterday, a weekday in the coming week, or a date.
String day(DateTime at, {DateTime? now}) {
  final t = at.toLocal(), n = (now ?? DateTime.now()).toLocal();
  final apart = DateTime.utc(t.year, t.month, t.day).difference(DateTime.utc(n.year, n.month, n.day)).inDays;
  return switch (apart) {
    0 => 'Today',
    1 => 'Tomorrow',
    -1 => 'Yesterday',
    > 1 && < 7 => _days[t.weekday - 1],
    _ => '${t.day} ${_months[t.month - 1]}${t.year == n.year ? '' : ' ${t.year}'}',
  };
}

String capital(String s) => s.isEmpty ? s : s[0].toUpperCase() + s.substring(1);

/// "1 lesson", "4 lessons". Pass [many] when adding an s isn't enough.
String count(int n, String one, [String? many]) => '$n ${n == 1 ? one : many ?? '${one}s'}';

extension MethodName on PaymentMethod {
  String get label => switch (this) {
    PaymentMethod.mtn => 'MTN MoMo',
    PaymentMethod.airtel => 'Airtel Money',
    PaymentMethod.zamtel => 'Zamtel Money',
    PaymentMethod.bank => 'Bank transfer',
    PaymentMethod.cash => 'Cash',
    PaymentMethod.unknown => 'Another way',
  };
  bool get isPhone => this == PaymentMethod.mtn || this == PaymentMethod.airtel || this == PaymentMethod.zamtel;
}

extension RoleName on MembershipRole {
  String get label => switch (this) {
    MembershipRole.owner => 'Owner',
    MembershipRole.admin => 'Admin',
    MembershipRole.teacher => 'Teacher',
    MembershipRole.student || MembershipRole.unknown => 'Student',
  };
  bool get isStaff => this == MembershipRole.owner || this == MembershipRole.admin || this == MembershipRole.teacher;

  /// Teachers never see money.
  bool get handlesMoney => this == MembershipRole.owner || this == MembershipRole.admin;
}
