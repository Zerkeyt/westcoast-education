
export const courseRules = {
  enrollmentDays: 21,
  teacherFeeDays: 14,
  minimumParticipants: 6,
};

export function isCourseAvailable(course, date) {
  return Boolean(course && course.status !== 'cancelled' && course.date > date);
}
