# Guided campus

The Object direction, taken into seven separate worlds that a learner moves between like pages in an app. Open `index.html` through a local server.

- `places.js`: each world's scene and its stops (where you stand, what the camera sees, the next step, labels).
- `content.js`: sample people, conversations, discussion posts and the scripted replies.
- `app.js`: navigation, character movement queue, conversations, the book sequence and the focus system (any 3D surface can grow into a full-page view).
- `book.js`: the 3D book, its text and its turning pages.
- `people.rig.js`: this folder's own rig, with separate arm and leg blending, hand reaching, planted feet, gaze and lip movement.
- `components.js`: the nine teaching components. Each one describes its own fields, checks its own data, draws itself and marks the answer. Nothing here calls AI.
- `lesson.js`: the sample lesson, the three tutors and the runner that plays a lesson, including mistakes, hints, a second way in, questions and the closing report.
- `setup.js`: the academy's lesson form. It edits the same data the runner plays.
- `gallery.js`, `s-*.jpg`, `p-*.jpg`, `*.jpg`: captured screens, portraits and place thumbnails.
- `kit.js`, `people.js`, `worlds.js`, `mark.*` are links to `../refined/`, which holds the materials, the adult characters and their licence notes.

At 700px and below the app fills the screen and the presentation around it is hidden.

To add a place, add one entry to `PLACES` and a thumbnail of the same name.

## The tutor

A lesson is up to five steps. A step has a goal, what the tutor says, one component, a reply for a right answer, a reply per known mistake and a hint. Words in `[brackets]` are written on the board as they are spoken. One component element moves between the speech bubble, the blackboard and the full page, so an answer in progress is never lost.

The page marks every answer. Live Claude, when the viewer allows it, answers questions, may add one checked picture, judges a free explanation and drafts a lesson from notes. Replies that contain the answer are withheld. With no AI the lesson still runs from start to finish.

How this lines up with the existing engine in `src/lib/tutor`:

| Here | Engine today |
| --- | --- |
| step: goal, say, component | `FlowStep`: goal, boardContent, checkQuestion |
| choice, number, order, fill | `ask_choice`, `ask_numeric`, `ask_order`, `ask_fill` |
| blocks, board lines | `show_board` chart, bullets |
| sort, graph, draw, explain | new widget kinds |
| mistakes, hint, second way in | new fields on a step |

In this prototype the answers are in the page. In the product they should stay on the server, as the engine already does.
