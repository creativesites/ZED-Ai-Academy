/// The sample academy. The people are made up, and the numbers can't receive money.
const academy = {'id': 'org_sample', 'slug': 'sample', 'name': 'Kapiri Business School', 'logoUrl': null, 'tint': '#7c5c3c'};

const student = 'chipo', owner = 'mercy';
const people = {
  'chipo': ('Chipo Banda', 'student'),
  'grace': ('Grace Tembo', 'student'),
  'joseph': ('Joseph Zulu', 'teacher'),
  'kelvin': ('Kelvin Mwila', 'student'),
  'mercy': ('Mercy Phiri', 'owner'),
  'natasha': ('Natasha Zimba', 'student'),
  'paul': ('Paul Mumba', 'student'),
};

const accounts = [
  {'method': 'mtn', 'name': 'Sample only. Don’t send money', 'number': '096 000 0000'},
  {'method': 'airtel', 'name': 'Sample only. Don’t send money', 'number': '097 000 0000'},
];

typedef Block = (String type, Map<String, Object?> content);
typedef Q = ({String text, List<String> options, List<int> right, String why});

class SampleLesson {
  const SampleLesson(this.id, this.title, this.blocks, {this.quiz = const []});
  final String id, title;
  final List<Block> blocks;
  final List<Q> quiz;
}

class SampleCourse {
  const SampleCourse(this.id, this.title, this.description, this.level, this.price, this.chapters, {this.draft = false});
  final String id, title, description, level;
  final int? price;
  final Map<String, List<SampleLesson>> chapters;
  final bool draft;
  List<SampleLesson> get lessons => [for (final c in chapters.values) ...c];
}

const courses = [
  SampleCourse('pricing', 'Pricing with confidence', 'Set a price that pays you properly, and say it without apologising.', 'beginner', null, {
    'Know your costs': [
      SampleLesson('p1', 'Costs that stay still', [
        (
          'learning_objectives',
          {
            'title': 'By the end you can',
            'objectives': ['Tell fixed costs from changing ones', 'Add up what you pay before you sell anything'],
          },
        ),
        (
          'text',
          {
            'html': '<h2>Rent doesn’t care how busy you are</h2><p>Some costs are the same whether you sell one chitenge or a hundred. Rent is one. So is your <strong>shop licence</strong>. These are <em>fixed costs</em>.</p><p>Other costs grow with every sale:</p><ul><li>the cloth itself</li><li>the bag you pack it in</li><li>the mobile money fee</li></ul>',
          },
        ),
        ('callout', {'variant': 'tip', 'title': 'Quick check', 'body': 'If you closed for a week, which costs would still arrive? Those are fixed.'}),
        (
          'comparison_table',
          {
            'title': 'One month at Grace’s shop',
            'headers': ['Cost', 'Fixed', 'Changes'],
            'rows': [
              {
                'label': 'Rent, K1,500',
                'values': [true, false],
              },
              {
                'label': 'Cloth, K60 a piece',
                'values': [false, true],
              },
              {
                'label': 'Licence, K100',
                'values': [true, false],
              },
            ],
          },
        ),
        (
          'checklist',
          {
            'title': 'Do this today',
            'items': ['Write down every cost from last month', 'Mark each one fixed or changing', 'Add up the fixed ones'],
          },
        ),
      ]),
      SampleLesson(
        'p2',
        'The point where you break even',
        [
          ('text', {'html': '<h2>The quiet line in the middle</h2><p>Below it, each month costs you money. Above it, each sale is yours to keep.</p>'}),
          (
            'steps',
            {
              'title': 'Find your point',
              'steps': [
                {'title': 'Add your fixed costs', 'body': 'Grace pays K1,600 a month.'},
                {'title': 'Work out what each sale leaves', 'body': 'She sells for K100 and pays K60, so K40.'},
                {'title': 'Divide', 'body': '1,600 ÷ 40 = 40 sales.'},
              ],
            },
          ),
          (
            'key_takeaway',
            {
              'title': 'Remember',
              'points': ['Break-even is a number of sales, not a feeling', 'A lower price moves the line further away'],
            },
          ),
        ],
        quiz: [
          (
            text: 'Fixed costs are K2,000. Each sale leaves K50. How many sales to break even?',
            options: ['20', '40', '100'],
            right: [1],
            why: '2,000 ÷ 50 = 40.',
          ),
          (text: 'Which of these are fixed?', options: ['Rent', 'Packaging', 'Licence'], right: [0, 2], why: 'Packaging grows with every sale.'),
        ],
      ),
    ],
    'Set the price': [
      SampleLesson('p3', 'Say the price out loud', [
        ('text', {'html': '<p>Say the number, then stop talking. The quiet that follows is the buyer thinking, not saying no.</p>'}),
        (
          'case_study',
          {
            'title': 'Grace raises her price',
            'body': 'She went from K90 to K100 and lost two customers out of thirty.',
            'outcome': 'She earned more with less work.',
          },
        ),
      ]),
    ],
  }),
  SampleCourse('whatsapp', 'Sell on WhatsApp', 'Turn chats into orders, and orders into regular customers.', 'beginner', 250, {
    'Get ready': [
      SampleLesson('w1', 'A profile people trust', [
        ('text', {'html': '<p>Your photo, your hours, and one line on what you sell. A buyer decides in seconds whether you are a real shop.</p>'}),
        (
          'checklist',
          {
            'title': 'Before you share your number',
            'items': ['A clear photo of you or your shop', 'Your opening hours', 'What you sell, in one line'],
          },
        ),
      ]),
    ],
    'Start selling': [
      SampleLesson('w2', 'From hello to order', [
        ('text', {'html': '<p>Answer within the hour, and end every message with a question.</p>'}),
        ('callout', {'variant': 'tip', 'title': 'Try it', 'body': '“We have it in blue and green. Which one shall I keep for you?”'}),
      ]),
    ],
  }),
  SampleCourse('website', 'Your first website', 'Put one clear page online this week.', 'beginner', null, {
    'Plan': [
      SampleLesson('s1', 'One page, one job', [
        ('text', {'html': '<p>What should someone do on this page? Call you, visit you, or order. Pick one.</p>'}),
        (
          'key_takeaway',
          {
            'title': 'Remember',
            'points': ['One page does one job', 'Put the button where a thumb can reach it'],
          },
        ),
      ]),
    ],
  }),
  SampleCourse('cash', 'Cash before profit', 'Why a busy shop can still run out of money.', 'intermediate', 180, {
    'Cash': [
      SampleLesson('c1', 'Where the cash went', [
        ('text', {'html': '<p>Draft.</p>'}),
      ]),
    ],
  }, draft: true),
];

/// The class the sample teacher has planned.
const plan = [
  {
    'id': 'hi',
    'kind': 'talk',
    'title': 'Welcome',
    'minutes': 5,
    'slides': <Object>[],
    'question': '',
    'options': <String>[],
    'mix': false,
    'note': 'Ask who changed a price this week.',
  },
  {
    'id': 'fair',
    'kind': 'slides',
    'title': 'A fair price',
    'minutes': 15,
    'slides': [
      {
        'title': 'What is a fair price?',
        'lines': ['What it costs you to make', 'What others charge nearby', 'What it is worth to the buyer'],
      },
      {
        'title': 'Start from your costs',
        'lines': ['Cloth, K60', 'Bag and fee, K5', 'Your time, K15'],
      },
      {
        'title': 'Then add what you keep',
        'lines': ['K80 only pays you back', 'K100 leaves K20 on each sale'],
      },
    ],
    'question': '',
    'options': <String>[],
    'mix': false,
    'note': '',
  },
  {
    'id': 'pick',
    'kind': 'poll',
    'title': 'Your pick',
    'minutes': 5,
    'slides': <Object>[],
    'question': 'Which price would you choose?',
    'options': ['K80', 'K100', 'K120'],
    'mix': false,
    'note': '',
  },
  {
    'id': 'try',
    'kind': 'task',
    'title': 'Try it',
    'minutes': 10,
    'slides': <Object>[],
    'question': 'Work out the cost of one thing you sell.',
    'options': <String>[],
    'mix': false,
    'note': '',
  },
  {
    'id': 'talk',
    'kind': 'groups',
    'title': 'Talk it over',
    'minutes': 10,
    'slides': <Object>[],
    'question': 'Would your buyers pay K100? Why?',
    'options': <String>[],
    'mix': true,
    'note': '',
  },
  {
    'id': 'ask',
    'kind': 'questions',
    'title': 'Questions',
    'minutes': 10,
    'slides': <Object>[],
    'question': '',
    'options': <String>[],
    'mix': false,
    'note': '',
  },
  {'id': 'end', 'kind': 'close', 'title': 'Before you go', 'minutes': 5, 'slides': <Object>[], 'question': '', 'options': <String>[], 'mix': false, 'note': ''},
];

typedef SampleWork = ({
  String id,
  String title,
  String text,
  String? group,
  int dueInDays,
  int points,
  List<Map<String, Object?>> criteria,
  List<String> files,
});
const work = <SampleWork>[
  (
    id: 'h1',
    title: 'Price three things you sell',
    text: 'Pick three things from your shop. For each one, write what it costs you, what you charge, and what is left.\n\nUse the worksheet if it helps.',
    group: 'Evening group',
    dueInDays: 2,
    points: 20,
    criteria: [
      {'title': 'All costs counted', 'points': 10, 'note': 'Transport and packaging too.'},
      {'title': 'The sums are right', 'points': 10, 'note': null},
    ],
    files: ['Pricing worksheet.pdf'],
  ),
  (
    id: 'h2',
    title: 'Your costs last month',
    text: 'List every cost from last month and mark each one fixed or changing.',
    group: null,
    dueInDays: -1,
    points: 10,
    criteria: [],
    files: [],
  ),
];

typedef SampleAnswer = ({String by, String homework, String text, String? link, int hoursAgo, num? grade, String? feedback});
const answers = <SampleAnswer>[
  (
    by: 'chipo',
    homework: 'h2',
    text: 'Rent K1,500 and licence K100 are fixed. Cloth and bags change.',
    link: null,
    hoursAgo: 48,
    grade: 8,
    feedback: 'Clear and complete. Next time add airtime, it is a cost too.',
  ),
  (by: 'kelvin', homework: 'h2', text: 'Rent, K900. Flour, sugar and oil change with every batch.', link: null, hoursAgo: 40, grade: null, feedback: null),
  (by: 'natasha', homework: 'h2', text: 'Sorry this is late. Rent is fixed, stock changes.', link: null, hoursAgo: 3, grade: null, feedback: null),
];

typedef SampleFile = ({
  String id,
  String title,
  String? note,
  String? folder,
  String? group,
  String? file,
  String? link,
  bool pinned,
  bool confirm,
  int daysAgo,
});
const files = <SampleFile>[
  (
    id: 'f1',
    title: 'How our classes work',
    note: 'Read this before your first class.',
    folder: null,
    group: null,
    file: 'How our classes work.pdf',
    link: null,
    pinned: true,
    confirm: true,
    daysAgo: 20,
  ),
  (
    id: 'f2',
    title: 'Notes from Monday',
    note: null,
    folder: null,
    group: 'Evening group',
    file: 'Notes from Monday.pdf',
    link: null,
    pinned: false,
    confirm: false,
    daysAgo: 1,
  ),
  (
    id: 'f3',
    title: 'Pricing worksheet',
    note: null,
    folder: 'Worksheets',
    group: null,
    file: 'Pricing worksheet.pdf',
    link: null,
    pinned: false,
    confirm: false,
    daysAgo: 3,
  ),
];

/// One page with a title, so there is something real to open.
String samplePdf(String words) {
  final page = 'BT /F1 24 Tf 60 760 Td ($words) Tj 0 -40 Td /F1 14 Tf (From the sample version of CS Learn.) Tj ET';
  final parts = [
    '<</Type/Catalog/Pages 2 0 R>>',
    '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>',
    '<</Length ${page.length}>>stream\n$page\nendstream',
    '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>',
  ];
  final out = StringBuffer('%PDF-1.4\n'), at = <int>[];
  for (final (i, p) in parts.indexed) {
    at.add(out.length);
    out.write('${i + 1} 0 obj$p\nendobj\n');
  }
  final start = out.length;
  out.write('xref\n0 6\n0000000000 65535 f \n');
  for (final a in at) {
    out.write('${'$a'.padLeft(10, '0')} 00000 n \n');
  }
  out.write('trailer<</Size 6/Root 1 0 R>>\nstartxref\n$start\n%%EOF\n');
  return '$out';
}

typedef SampleMessage = ({String by, String text, int minutesAgo, int? answers});
typedef SampleRoom = ({String id, String name, String? about, String? group, List<SampleMessage> messages});

const rooms = <SampleRoom>[
  (
    id: 'general',
    name: 'General Discussion',
    about: 'Questions and news for everyone.',
    group: null,
    messages: [
      (by: 'mercy', text: 'Welcome, everyone. Evening classes start at 18:00 this month.', minutesAgo: 4300, answers: null),
      (by: 'paul', text: 'Will the notes be shared after class?', minutesAgo: 1560, answers: null),
      (by: 'joseph', text: 'Yes, the same evening. You’ll find them in Files.', minutesAgo: 1500, answers: 1),
      (by: 'natasha', text: 'I raised my price for hemming to K45 and nobody complained.', minutesAgo: 95, answers: null),
      (by: 'joseph', text: 'Well done. Tell us how you said it in tomorrow’s class.', minutesAgo: 90, answers: 3),
    ],
  ),
  (
    id: 'help',
    name: 'Homework & Assignment Help',
    about: 'Stuck on something? Ask here.',
    group: null,
    messages: [(by: 'kelvin', text: 'Is transport part of the cost if I walk to the market?', minutesAgo: 40, answers: null)],
  ),
  (
    id: 'evening',
    name: 'Evening group',
    about: 'Just for us.',
    group: 'Evening group',
    messages: [(by: 'joseph', text: 'Bring one thing you sell tomorrow.', minutesAgo: 1000, answers: null)],
  ),
];
