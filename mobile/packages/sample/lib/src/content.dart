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
