
import { daysUntil } from '../utils/dates.js';
import { courseRules } from '../utils/course-rules.js';

function cancelCourse(state, course, date) {
  course.status = 'cancelled';
  course.cancelledOn = date;
  course.teacherCompensation =
    daysUntil(course.date, date) < courseRules.teacherFeeDays ? course.teacherFee : 0;

  for (const booking of state.bookings) {
    if (booking.courseId === course.id && booking.status === 'booked') {
      booking.status = 'cancelled';
    }
  }
}

export function processCourseSchedule(state, date) {
  let changed = false;

  for (const course of state.courses) {
    if (course.status === 'cancelled' || course.enrollmentCheckedOn) continue;
    if (daysUntil(course.date, date) > courseRules.enrollmentDays) continue;

    const participants = state.bookings.filter(
      (booking) => booking.courseId === course.id && booking.status === 'booked',
    ).length;

    course.enrollmentCheckedOn = date;
    changed = true;

    if (participants < courseRules.minimumParticipants) {
      cancelCourse(state, course, date);
    } else {
      course.status = 'confirmed';
    }
  }

  return changed;
}
