/// Who is signed in. Clerk is behind this, so its beta package can be replaced without touching a screen.
abstract interface class Auth {
  /// Reads the saved sign-in. Works with no connection.
  Future<void> start();

  /// Null when signed out.
  String? get userId;

  /// Every change of [userId].
  Stream<String?> get changes;

  /// A short-lived token for the API, or null when signed out. Throws [AuthOffline] with no connection.
  Future<String?> token({bool fresh = false});

  /// Sends a six-digit code. Makes an account if there isn't one.
  Future<void> sendCode(String email);
  Future<void> enterCode(String code);

  Future<void> signOut();
}

/// Words that can be shown as they are.
class AuthProblem implements Exception {
  const AuthProblem(this.message);
  final String message;
  @override
  String toString() => message;
}

class AuthOffline extends AuthProblem {
  const AuthOffline() : super('No connection. Check your internet and try again.');
}
