# CS Learn Academy, prototype

The app for owners and teachers. One layout for computer and phone, no 3D world and no avatars. The only 3D object is the book being made.

Open `index.html` from a local server. On a screen under 700px it fills the screen like the real app.

| File | What it holds |
| --- | --- |
| `app.js` | State, every screen, every action. State is plain JSON; `change()` remembers the old one, so each action can be undone |
| `desk.js` | The 3D book: front, back, or open at the lesson being written |
| `student.html`, `student.js` | A student's phone. It runs the student app's own `library.js`, fed by `postMessage` |
| `data.js` | The sample academy |
| links | `library.js`, `book.js`, `student.css` come from `../guided`, `kit.js` from `../refined`. Edit them there |

## Screens

- **Today**: one decision at a time (payment, homework, spoken exam, people who are stuck, a draft).
- **Courses**: start empty, or from notes. A blank line starts a new lesson; Claude can draft it instead when the page allows it.
- **One course**: Lessons, Cover, Price and people, Check. Publishing is blocked until the required checks pass.
- **Classes**: files in drawers, register, timetable, people.
- **People**: find someone, see their shelf, give a course, confirm a payment.
- **Academy**: name, finish, plan price, team. Teachers don't see this or any payment.

## How it maps to the site

| Here | Site |
| --- | --- |
| Price and people | `price_type`, `price_amount`, `is_public_marketplace` |
| Give it to a class | `setCourseClassLinks` |
| Open the book | approving a pending enrolment |
| Files, signed by | `classroom-materials.ts` |
| Register, timetable | `markAttendance`, `postClassSchedule` |
| Homework, spoken exam | `gradeClassroomSubmission`, `decideVivaReviewAction` |

New on the site if this is built: drawn covers (colour and pattern), sorting files by type, "stuck at the same place", and undo.

Sample only: no payment, message or file leaves the browser. For files, only the name and size are used.
