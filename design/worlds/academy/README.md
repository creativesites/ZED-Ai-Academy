# CS Learn Academy, prototype

The app for owners and teachers. One layout for computer and phone, no 3D world and no avatars. The only 3D object is the book being made.

Open `index.html` from a local server. On a screen under 700px it fills the screen like the real app.

| File | What it holds |
| --- | --- |
| `app.js` | State, every screen, every action. State is plain JSON; `change()` remembers the old one, so each action can be undone |
| `desk.js` | The 3D book: front, back, or open at the lesson being written |
| `student.html`, `student.js` | A student's phone. It runs the student app's own `library.js`, fed by `postMessage` |
| `teach.js`, `live.css` | The live class: the plan, teaching, and finishing up |
| `seat.html`, `seat.js`, `seat.run.js` | A student's phone in that class. It runs the student app's own `live.js` |
| `data.js` | The sample academy |
| links | `library.js`, `book.js`, `live.js`, `slides.js`, `student.css`, `v-*.jpg` come from `../guided`, `kit.js` from `../refined`. Edit them there |

## Screens

- **Today**: one decision at a time (payment, homework, spoken exam, people who are stuck, a draft).
- **Courses**: start empty, or from notes. A blank line starts a new lesson; Claude can draft it instead when the page allows it.
- **One course**: Lessons, Cover, Price and people, Check. Publishing is blocked until the required checks pass.
- **Classes**: files in drawers, register, timetable, people.
- **People**: find someone, see their shelf, give a course, confirm a payment.
- **Academy**: name, finish, plan price, team. Teachers don't see this or any payment.

## The live class

- **Before**: a class is a plan of steps (talk, slides, poll, try it, small groups, questions, before you go). Reorder, retime, edit. Start is blocked while a poll or slide step is incomplete.
- **During**: Next (or the right arrow) moves the plan on, and every student's screen with it. The same faces regroup by who voted what, who has finished, which table, how sure they are. Anything that needs the teacher appears in one spot, one at a time.
- **After**: the register is already filled in. Unsure people can get a tutor lesson, leftover questions can be answered, and everyone gets the recap. Until it is finished it waits on Today.

The teacher's page sends `{t:'lead', kind, at, slide, q, opts, shown, board, ...}` to the student's phone; the phone sends back vote, hand, lost, found, feeling and questions. In the real app that is one realtime channel per class. The call frame stays outside this, so Jitsi only carries sound and picture.

`S.reg` is keyed by class time, not by class, so each session has its own register.

## How it maps to the site

| Here | Site |
| --- | --- |
| Price and people | `price_type`, `price_amount`, `is_public_marketplace` |
| Give it to a class | `setCourseClassLinks` |
| Open the book | approving a pending enrolment |
| Files, signed by | `classroom-materials.ts` |
| Register, timetable | `markAttendance`, `postClassSchedule` |
| Live class | `LiveStudio.tsx`, `toggleClassroomSession`, `classroom_session_questions` |
| Register that fills itself in | `markAutoAttendance` |
| Homework, spoken exam | `gradeClassroomSubmission`, `decideVivaReviewAction` |

New on the site if this is built: drawn covers (colour and pattern), sorting files by type, "stuck at the same place", undo, the class plan that moves students' screens, and steering small groups by poll answer.

Sample only: no payment, message or file leaves the browser. For files, only the name and size are used.
