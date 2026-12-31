import 'package:cs_api/cs_api.dart';
import 'package:flutter/foundation.dart';

/// One thing the apps show: where it is saved, how to read it, and how to get it again.
@immutable
class Doc<T> {
  const Doc(this.key, this.parse, this.fetch);
  final String key;
  final T Function(Map<String, dynamic>) parse;
  final Future<Map<String, dynamic>> Function(Api) fetch;

  @override
  bool operator ==(Object other) => other is Doc && other.key == key;
  @override
  int get hashCode => key.hashCode;
}

abstract final class Docs {
  static final me = Doc('me', Me.fromJson, (a) async => (await a.getMe()).toJson());
  static final notices = Doc('notices', NoticeList.fromJson, (a) async => (await a.getNotices()).toJson());

  static final myCourses = Doc('courses', CourseList.fromJson, (a) async => (await a.getMyCourses()).toJson());
  static final catalogue = Doc('catalogue', CourseList.fromJson, (a) async => (await a.browseCourses()).toJson());
  static final timetable = Doc('timetable', ClassList.fromJson, (a) async => (await a.getTimetable()).toJson());
  static final tutor = Doc<TutorHome>('tutor', TutorHome.fromJson, (a) async => (await a.getTutor()).toJson());
  static Doc<TutorOverview> tutorOverview(String academy) =>
      Doc('tutor-overview:$academy', TutorOverview.fromJson, (a) async => (await a.getTutorOverview(academy)).toJson());
  static Doc<ClassRecap> recap(String key) => Doc('recap:$key', ClassRecap.fromJson, (a) async => (await a.getRecap(key)).toJson());
  static Doc<CourseDetail> course(String id) => Doc('course:$id', CourseDetail.fromJson, (a) async => (await a.getCourse(id)).toJson());
  static Doc<Lesson> lesson(String id) => Doc('lesson:$id', Lesson.fromJson, (a) async => (await a.getLesson(id)).toJson());
  static Doc<Checkout> checkout(String id) => Doc('checkout:$id', Checkout.fromJson, (a) async => (await a.getCheckout(id)).toJson());

  static final homework = Doc('homework', HomeworkList.fromJson, (a) async => (await a.getHomework()).toJson());
  static Doc<HomeworkPage> homeworkPage(String id) => Doc('homework:$id', HomeworkPage.fromJson, (a) async => (await a.openHomework(id)).toJson());
  static final files = Doc('files', ClassFileList.fromJson, (a) async => (await a.getFiles()).toJson());

  static final rooms = Doc('rooms', RoomList.fromJson, (a) async => (await a.getRooms()).toJson());
  static Doc<MessagePage> room(String id) => Doc('room:$id', MessagePage.fromJson, (a) async => (await a.openRoom(id)).toJson());

  static Doc<GroupList> groups(String academy) => Doc('groups:$academy', GroupList.fromJson, (a) async => (await a.getGroups(academy)).toJson());
  static Doc<HomeworkRowList> academyHomework(String academy) =>
      Doc('academy-homework:$academy', HomeworkRowList.fromJson, (a) async => (await a.getHomeworkToMark(academy)).toJson());
  static Doc<MarkingPage> marking(String id) => Doc('marking:$id', MarkingPage.fromJson, (a) async => (await a.getMarking(id)).toJson());
  static Doc<ClassFileList> academyFiles(String academy) =>
      Doc('academy-files:$academy', ClassFileList.fromJson, (a) async => (await a.getAcademyFiles(academy)).toJson());

  static Doc<TimetableEntries> entries(String academy) =>
      Doc('entries:$academy', TimetableEntries.fromJson, (a) async => (await a.getEntries(academy)).toJson());
  static Doc<EntryPage> entry(String id) => Doc('entry:$id', EntryPage.fromJson, (a) async => (await a.getEntry(id)).toJson());
  static Doc<PastRegisterList> registers(String academy) =>
      Doc('registers:$academy', PastRegisterList.fromJson, (a) async => (await a.getRegisters(academy)).toJson());
  static Doc<PastRegisterPage> register(String id) => Doc('register:$id', PastRegisterPage.fromJson, (a) async => (await a.getRegister(id)).toJson());

  static Doc<Today> today(String academy) => Doc('today:$academy', Today.fromJson, (a) async => (await a.getToday(academy)).toJson());
  static Doc<AcademyCourseList> academyCourses(String academy) =>
      Doc('academy-courses:$academy', AcademyCourseList.fromJson, (a) async => (await a.getAcademyCourses(academy)).toJson());
  static Doc<StudioCourse> studioCourse(String id) => Doc('studio:$id', StudioCourse.fromJson, (a) async => (await a.getStudioCourse(id)).toJson());
  static Doc<StudioLesson> studioLesson(String id) => Doc('studio-lesson:$id', StudioLesson.fromJson, (a) async => (await a.getStudioLesson(id)).toJson());
  static Doc<ReportedList> reports(String academy) => Doc('reports:$academy', ReportedList.fromJson, (a) async => (await a.getReports(academy)).toJson());
  static Doc<PeoplePage> people(String academy) => Doc('people:$academy', PeoplePage.fromJson, (a) async => (await a.getPeople(academy)).toJson());
  static Doc<PersonDetail> person(String academy, String id) =>
      Doc('person:$academy:$id', PersonDetail.fromJson, (a) async => (await a.getPerson(academy, id)).toJson());
  static Doc<PaymentAccounts> accounts(String academy) =>
      Doc('accounts:$academy', PaymentAccounts.fromJson, (a) async => (await a.getPaymentAccounts(academy)).toJson());
}
