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
- `library.js`: courses, class files, search, enrolment and the reader. `book.js` draws them as books.
- `live.js`: the timetable, the live class and the recap. `#meet` stands in for the Jitsi frame. `LIVE.lead()` hands the class to a teacher's screen (see `../academy`).
- `slides.js`: the slides, shared with the academy app.
- `v-*.jpg`: stills that stand in for people's cameras.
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

## The live class and Jitsi

The site already embeds Jitsi through JaaS (`@jitsi/react-sdk`, `src/components/live-studio/LiveStudio.tsx`). This design keeps that and changes where it sits.

- **One frame, never moved in the page.** Moving an iframe to another parent reloads it and drops the call. `#meet` stays where it is and only its left, top, width and height change. In Next.js it belongs in a layout above the classroom, library and other routes, so it survives navigation.
- **Four sizes:** wall, above the tools, corner, full screen. On the wall the camera is square to the screen, so a flat frame lines up with the 3D room.
- **Our buttons on the wall, Jitsi's in full screen.** The dock would call `executeCommand` (`toggleAudio`, `toggleVideo`, `toggleRaiseHand`, `toggleTileView`, `setVideoQuality`, `hangup`) and listen for the matching events. Start with an empty `toolbarButtons` list; showing Jitsi's toolbar again at full size needs a trial with your version.
- **In the Godot app** the call can't be drawn as part of the 3D scene. It would be a web view or Jitsi's mobile SDK laid over the game view, positioned from the same rectangle.
- **Hosting it yourself:** Jitsi Meet is open source (Apache 2.0). The embed API is the same, so this design doesn't change. You would run the servers, issue your own tokens, and add Jibri for recording.
- Captions and recording depend on the hosting plan or your own servers. They are drawn here, not connected.

| Here | Site today |
| --- | --- |
| Timetable | `class_schedules`, `TimetableTab`, `schedule-client` |
| Time with a lecturer | `live-sessions.ts` bookings |
| Polls, questions, class board | `live-studio-tools.ts` |
| Present | `markAutoAttendance` |
| Recap | `capsule_json` |
| I'm lost, Catch me up, Save this, hands-on, small groups, how sure you feel, asking quietly | new |

## The library

One list (`COURSES`, `FILES` and what this student has) feeds the shelves, the drawers, the search page and the reader, so 3D and list views can't disagree. Every 3D object is also a real button of the same size and has a plain page behind it.

| Here | Site today |
| --- | --- |
| Book on My courses | `enrollments.status = 'active'` |
| Line under the cover | `lesson_progress` |
| Band: Free, K450, With a plan | `courses.price_type` (`free`, `one_time`, `subscription_only`, `both`) and `price_amount` |
| Band: Held for you | `enrollments.status = 'pending_payment'`. Today an admin confirms by hand; a payment webhook could set it to `active` |
| Course given by the academy, hidden from others | `enrollments.source`, `courses.company_id`, `is_public_marketplace` |
| Try it free | `lessons.is_preview` |
| Code | `coupons` |
| Drawers, To read, Saved, Updated | `classroom_folders`, `requires_acknowledgement`, document bookmarks and versions |
| Certificate, spoken exam | `certificates`, `require_certificate_viva` |
| Search across everything, Keep on this phone | new |

Access has to be decided on the server: a list of courses sent to the app should already leave out the ones this student can't see. The shelf shows six; the rest are in the list view. The checkout is a sample and takes no details.
