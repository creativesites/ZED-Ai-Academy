# Build plan

The order the apps get built in, and why. `APPS_ARCHITECTURE.md` says how they are built; this file replaces its build order. Every part is finished end to end before the next one starts: database, API, both apps, tests, and a look at every screen.

## The order

| | Part | Student app | Academy app | Why here |
| --- | --- | --- | --- | --- |
| Done | **1. One course** | Library, lessons, quizzes, offline, paying | Today, payments, courses, people | Nothing else matters if a student can't learn |
| Built, needs real phones | **2. Live class** | Join, vote, ask, raise a hand, groups, recap | Plan, teach, finish, register | The riskiest part, and what academies will pay for |
| Built, needs real phones | **3. Everyday work** | Files, homework, messages, reminders on the phone, a class that carries on when the phone is locked | Files, marking, timetable, register history | One academy can run a week without the website |
| Built, needs the real model | **4. Dr Tembo** | Text, voice, the board, practice after a class | What students are stuck on, limits on use | The tutor's server side exists, so this is mostly screens |
| Built | **5. Making courses** | | Course studio with the book, lesson editor, tutor lesson setup | The last thing that still needs the website |
| Started early | **6. The worlds** | Campus, library, classroom, hallway, garden and your page are in. The tutor studio opens a session, and library books come off the shelf. Other people in the rooms, hands-on models and live video on the classroom wall wait for presence and 3D course content, which don't exist yet | | They sit on finished screens, so every room has something real in it |
| | **7. Stores and iPhone** | Google Play, Windows, iPhone | The same | Needs accounts, a signing key and a Mac build service |
| | **8. The website** | Redesigned to match | The same | Last, as agreed |

## Inside every part

1. Database and rules, with a test for who may see what.
2. API, with a test over HTTP.
3. Screens, phone first, then wide.
4. Both apps driven against the real server by a test.
5. Every screen looked at: phone and computer, light and dark, large text, no connection.

## What every screen must do

- One main action, where the thumb is. At most one thing asking for attention at a time.
- Say what is happening in plain words: loading, waiting, offline, refused.
- Nothing jumps. Things move from where they were, and movement stops when the phone asks for less of it.
- Targets of 44 or more, text of 13 or more, and never colour alone.
- Work on a small, cheap Android phone and a weak connection first.

## Part 2 in detail

| Step | What | Checked by |
| --- | --- | --- |
| a | Class state on the server: plan, steps, votes, hands, questions, groups, register, recap | API tests with a teacher and several students |
| b | The call, on LiveKit. The class carries on without it when the connection is poor | A real call between the app and another device, against a local LiveKit server |
| c | Teacher: plan, teach, finish | The academy app teaching a whole class |
| d | Student: waiting, in class, recap | The student app sitting in that class |

The class and the call are separate. Votes, slides and questions go through our API, and the call only tells the apps to look again. Without a call they look every few seconds by themselves.

**Later, on purpose:** recording and captions (they need storage and a speech service, and cost money per hour), sharing a screen from a phone, uploading a slide deck, and the 3D classroom, which takes the place of the faces in part 6.

## Part 3 in detail

| Step | What | State |
| --- | --- | --- |
| a | Homework and files: set, answer with words, a link, a file or photos of paper, mark, ask for another try. Files stay on the phone once opened | Done |
| b | Messages: the rooms the website already has, with replies, files and unread counts | Done |
| c | Timetable editing, and every past register | Done |
| d | Reminders made by the phone itself, and a class that keeps its sound when the phone is locked | Done |

It uses the tables the website already uses, so homework set in one shows in the other.

**Later, on purpose:** notifications sent to a phone that isn't using the app (they need a Firebase account), private messages between two people, and a way for students to report a message. Google and Apple ask for that last one, so it comes no later than part 7. Until then, teachers can remove any message.
