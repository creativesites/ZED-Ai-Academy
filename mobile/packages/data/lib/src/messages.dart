import 'package:cs_api/cs_api.dart';
import 'package:uuid/uuid.dart';

/// Sent with a write, so a second try doesn't do it twice.
String newKey() => const Uuid().v4();

/// Something written here that the server hasn't taken yet.
class Unsent {
  const Unsent(this.key, this.text);
  final String key, text;
}

/// What has been loaded of one room, oldest first. The newest page is fetched again and again,
/// and older ones once each, so they are put together here with no gaps and nothing twice.
class Thread {
  Thread(MessagePage first) : messages = first.messages, more = first.more;
  List<Message> messages;

  /// There are older ones to get.
  bool more;

  void newest(MessagePage p) {
    final at = p.more && p.messages.isNotEmpty ? messages.indexWhere((m) => m.id == p.messages.first.id) : 0;
    // It doesn't reach back to what is here, or this is all of it. Older ones can be fetched again.
    if (at <= 0) {
      messages = p.messages;
      more = p.more;
    } else {
      messages = [...messages.take(at), ...p.messages];
    }
  }

  void earlier(MessagePage p) {
    final here = {for (final m in messages) m.id};
    messages = [
      for (final m in p.messages)
        if (!here.contains(m.id)) m,
      ...messages,
    ];
    more = p.more;
  }

  /// Throws away what is here, for when what may be seen has changed.
  void restart(MessagePage p) {
    messages = p.messages;
    more = p.more;
  }

  void remove(String id) => messages = [
    for (final m in messages)
      if (m.id != id) m,
  ];
}
