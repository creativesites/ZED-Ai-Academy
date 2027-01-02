/// A tutor that always teaches the same short lesson, so the screens can be tried with no server.
class SampleTutor {
  SampleTutor(this.now);
  final DateTime Function() now;

  static const scenario = 'a0000000-0000-4000-8000-00000000d001';
  final _turns = <String, int>{}, _over = <String>{};
  var _count = 0;
  bool practiceOn = true;
  int minutes = 60;

  static Map<String, dynamic> _e(
    String type, {
    String? text,
    String? title,
    String? kind,
    List<String>? items,
    List<String>? options,
    String? checkId,
    String? detail,
  }) => {
    'type': type,
    'text': text,
    'title': title,
    'kind': kind,
    'items': items,
    'rows': null,
    'options': options,
    'checkId': checkId,
    'detail': detail,
    'revealed': null,
  };

  /// Null when the path isn't the tutor's.
  Map<String, dynamic>? answer(String method, List<String> path, Map<String, dynamic> body) {
    switch ((method, path)) {
      case ('GET', ['tutor']):
        return {
          'available': true,
          'practice': [
            {
              'scenarioId': scenario,
              'title': 'Say your price',
              'goal': 'Tell a customer your price and keep to it.',
              'minutes': 8,
              'teacher': 'Dr Tembo',
              'lessonId': null,
              'courseTitle': 'Pricing with confidence',
              'required': false,
              'done': _over.isNotEmpty,
            },
          ],
          'courses': [
            {'courseId': 'pricing', 'title': 'Pricing with confidence', 'tint': '#7c5c3c'},
          ],
          'past': [
            for (final id in _over) {'sessionId': id, 'title': 'Say your price', 'at': now().toUtc().toIso8601String(), 'finished': true},
          ],
        };
      case ('POST', ['tutor', 'sessions']):
        final id = 'sample-${++_count}';
        _turns[id] = 0;
        return {
          'sessionId': id,
          'title': 'Say your price',
          'goal': 'Tell a customer your price and keep to it.',
          'teacher': 'Dr Tembo',
          'maxMinutes': 8,
          'startedAt': now().toUtc().toIso8601String(),
          'ended': false,
          'events': [
            _e('say', text: 'Good to see you. Today we practise saying a price and then staying quiet.'),
            _e('show_board', title: 'Say a price', kind: 'steps', items: ['Name the number', 'Stop talking', 'Wait for them']),
            _e(
              'ask_choice',
              title: 'A customer says it’s too much. What do you do first?',
              options: ['Drop the price', 'Ask what they compared it with'],
              checkId: 'c1',
            ),
          ],
        };
      case ('POST', ['tutor', 'sessions', final id, 'turns']):
        final n = _turns[id] = (_turns[id] ?? 0) + 1;
        final values = ((body['answer'] as Map?)?['values'] as List?)?.join(', ');
        final heard = body['text'] as String? ?? values ?? 'My price is fifty kwacha.';
        return switch (n) {
          1 => {
            'heard': heard,
            'ended': false,
            'events': [
              _e('say', text: 'Ask first. Often they’re comparing you with something that isn’t the same.'),
              _e('show_card', text: 'K50', detail: 'One bag, delivered'),
              _e('ask_fill', title: 'My price is ___ kwacha, and that includes ___.', checkId: 'c2'),
            ],
          },
          2 => {
            'heard': heard,
            'ended': false,
            'events': [
              _e('say', text: 'Now say it to me out loud, as you’d say it to a customer.'),
              _e('ask_order', title: 'Put these in the order you’d do them', items: ['Wait', 'Say the number', 'Answer their question'], checkId: 'c3'),
            ],
          },
          _ => {
            'heard': heard,
            'ended': true,
            'events': [_e('say', text: 'That was clear and calm. We’ll stop there.'), _e('end_session')],
          },
        };
      case ('POST', ['tutor', 'sessions', _, 'voice']):
        return {'url': null, 'audio': null};
      case ('POST', ['tutor', 'sessions', final id, 'finish']):
        _over.add(id);
        return _report;
      case ('GET', ['tutor', 'sessions', _, 'report']):
        return _report;
      case ('GET', ['academies', _, 'tutor']):
        return _overview;
      case ('PUT', ['academies', _, 'tutor']):
        practiceOn = body['practiceOn'] as bool;
        minutes = body['minutesPerMonth'] as int;
        return _overview;
    }
    return null;
  }

  static const _report = {
    'title': 'Say your price',
    'scores': [
      {'name': 'Getting it done', 'score': 80},
      {'name': 'Accuracy', 'score': 70},
    ],
    'strengths': ['You named the number without apologising.'],
    'fixes': [
      {'said': 'Maybe around fifty?', 'correct': 'It’s fifty kwacha.', 'note': 'Say one number, with no “maybe”.'},
    ],
    'next': 'Say one price out loud to a real customer this week.',
  };

  Map<String, dynamic> get _overview => {
    'settings': {'practiceOn': practiceOn, 'minutesPerMonth': minutes},
    'sessions': 14,
    'students': 5,
    'minutes': 63,
    'stuck': [
      {'what': 'Working out the break-even number', 'students': 3, 'example': 'Divided the rent by the price, not by what each sale leaves.'},
      {'what': 'Keeping to the price when pushed', 'students': 2, 'example': 'Offered a discount before being asked.'},
    ],
    'struggling': [
      {
        'person': {'id': 'kelvin', 'name': 'Kelvin Mwila', 'email': 'kelvin@example.com', 'avatarUrl': null},
        'about': ['Working out the break-even number'],
      },
    ],
  };
}
