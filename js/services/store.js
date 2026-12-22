
import { initialCourses } from '../data/courses.js';
import { getOnDemandCourse } from '../data/on-demand.js';
import { today, isDate } from '../utils/dates.js';
import { isCourseAvailable } from '../utils/course-rules.js';
import { validateCustomer, validateCourse, validateEmail } from '../utils/validation.js';
import { addTransaction } from './transactions.js';
import { requireAdmin } from './admin-auth.js';
import { processCourseSchedule } from './scheduling.js';
import { activeSubscription, ownsCourse, purchaseOnDemand, subscribe, endSubscription, processSubscriptions } from './commerce.js';

const STORAGE_KEY = 'westcoast-education-v1';
let needsMigration = false;

const emptyState = () => ({
  version: 3,
  courses: structuredClone(initialCourses),
  customers: [],
  bookings: [],
  currentCustomerId: null,
  transactions: [],
  purchases: [],
  subscriptions: [],
  progress: [],
});

function migrateState(saved) {
  const result = emptyState();

  for (const key of Object.keys(result)) {
    if (Array.isArray(result[key]) && Array.isArray(saved[key])) {
      result[key] = saved[key];
    }
  }

  result.currentCustomerId = saved.currentCustomerId || null;
  needsMigration = saved.version !== result.version;

  result.courses = result.courses.map((course) => ({
    status: 'scheduled',
    teacherEmail: `${course.id}@teachers.example.test`,
    teacherFee: course.days * 2500,
    ...course,
  }));
  result.bookings = result.bookings.map((booking) => ({
    status: 'booked',
    bookedOn: booking.bookedAt?.slice(0, 10) || today(),
    ...booking,
  }));
  return result;
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && ['courses', 'customers', 'bookings'].every((key) => Array.isArray(saved[key]))) {
      return migrateState(saved);
    }
  } catch {
    // Saknad eller oläsbar lagring ska inte hindra en ny session.
  }
  return migrateState(emptyState());
}

const state = loadState();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    needsMigration = false;
  } catch {
    window.dispatchEvent(new CustomEvent('storage-warning'));
  }
}

export const getCourses = () => [...state.courses];
export const getCourse = (id) => state.courses.find((course) => course.id === id);
export const getCurrentCustomer = () =>
  state.customers.find((customer) => customer.id === state.currentCustomerId);
export const getCustomer = (id) => state.customers.find((customer) => customer.id === id);
export const getBookings = () => [...state.bookings];
export const getEffectiveDate = today;
export const getAvailableCourses = () => {
  const date = today();
  return state.courses.filter((course) => isCourseAvailable(course, date));
};
export const getTransactions = () => [...state.transactions].reverse();
export const getPurchases = () => [...state.purchases];
export const getSubscription = () =>
  activeSubscription(state, getCurrentCustomer()?.id, getEffectiveDate());
export function hasCourseAccess(id) {
  const customer = getCurrentCustomer();
  return Boolean(customer && (ownsCourse(state, customer.id, id) || getSubscription()));
}

export function getProgress(id) {
  const customerId = getCurrentCustomer()?.id;
  return state.progress.filter((item) => item.customerId === customerId && item.courseId === id);
}

function requireCustomer() {
  const customer = getCurrentCustomer();
  if (!customer) throw new Error('Logga in eller skapa ett konto först.');
  return customer;
}

function hasActiveBooking(customerId, courseId) {
  return state.bookings.some(
    (booking) =>
      booking.customerId === customerId &&
      booking.courseId === courseId &&
      booking.status === 'booked',
  );
}

function requireBookableCourse(courseId, format) {
  const course = getCourse(courseId);

  if (!course) throw new Error('Välj en giltig kurs.');
  if (!isCourseAvailable(course, getEffectiveDate())) {
    throw new Error('Kursen är inställd eller har redan startat.');
  }
  if (!course.formats.includes(format)) {
    throw new Error('Välj ett tillgängligt studieformat.');
  }

  return course;
}

export function runAutomation(date = today()) {
  if (!isDate(date)) throw new Error('Datumet är ogiltigt.');

  const coursesChanged = processCourseSchedule(state, date);
  const subscriptionsChanged = processSubscriptions(state, date);

  if (coursesChanged || subscriptionsChanged || needsMigration) persist();
}

export function registerCustomer(details) {
  const validated = validateCustomer(details);
  if (state.customers.some((customer) => customer.email === validated.email)) {
    throw new Error('E-postadressen finns redan. Välj Logga in.');
  }

  const customer = { ...validated, id: crypto.randomUUID() };
  state.customers.push(customer);
  state.currentCustomerId = customer.id;
  persist();
}

export function loginCustomer(email) {
  const normalizedEmail = validateEmail(email);
  const customer = state.customers.find((item) => item.email === normalizedEmail);
  if (!customer) throw new Error('Inget konto hittades. Skapa ett konto först.');
  state.currentCustomerId = customer.id;
  persist();
}

export function logoutCustomer() {
  state.currentCustomerId = null;
  persist();
}

export function bookCourse(courseId, format, details) {
  runAutomation();
  const customer = requireCustomer();
  const course = requireBookableCourse(courseId, format);

  if (hasActiveBooking(customer.id, courseId)) {
    throw new Error('Du har redan bokat den här kursen. Se Mina kurser.');
  }

  const booking = createBooking(customer.id, course, format, validateCustomer(details));
  addTransaction(
    state,
    {
      customerId: customer.id,
      reference: booking.id,
      label: course.title,
      amount: course.price,
      type: 'booking',
    },
    getEffectiveDate(),
  );
  persist();
}

function createBooking(customerId, course, format, details) {
  const booking = {
    id: crypto.randomUUID(),
    courseId: course.id,
    customerId,
    format,
    details,
    bookedAt: new Date().toISOString(),
    bookedOn: getEffectiveDate(),
    price: course.price,
    status: 'booked',
  };
  state.bookings.push(booking);
  return booking;
}

export function settleCancellation(bookingId, targetId = '', format = '') {
  runAutomation();
  const customer = requireCustomer();
  const booking = state.bookings.find(
    (item) => item.id === bookingId && item.customerId === customer.id,
  );
  if (!booking || booking.status !== 'cancelled') {
    throw new Error('Bokningen kan inte återbetalas eller bokas om.');
  }

  let amount = -booking.price;
  let label = 'Återbetalning av inställd kurs';

  if (targetId) {
    const target = requireBookableCourse(targetId, format);

    if (hasActiveBooking(customer.id, targetId)) {
      throw new Error('Du har redan bokat den kursen.');
    }

    const replacement = createBooking(customer.id, target, format, booking.details);
    booking.replacementId = replacement.id;
    booking.status = 'rebooked';
    amount = target.price - booking.price;
    label = `Prisskillnad vid ombokning till ${target.title}`;
  } else {
    booking.status = 'refunded';
  }

  addTransaction(
    state,
    {
      customerId: customer.id,
      reference: booking.id,
      label,
      amount,
      type: targetId ? 'rebooking' : 'refund',
    },
    getEffectiveDate(),
  );
  persist();
}

function saveCustomerAction(action, ...args) {
  runAutomation();
  action(state, requireCustomer(), ...args, getEffectiveDate());
  persist();
}

export const buyCourse = (id) => saveCustomerAction(purchaseOnDemand, id);
export const startSubscription = () => saveCustomerAction(subscribe);
export const cancelSubscription = () => saveCustomerAction(endSubscription);

export function completeLesson(courseId, lessonId) {
  const customer = requireCustomer();
  const course = getOnDemandCourse(courseId);
  const lessonExists = course?.lessons.some((lesson) => lesson.id === lessonId);

  if (!hasCourseAccess(courseId) || !lessonExists) {
    throw new Error('Du behöver tillgång till kursen.');
  }

  if (
    !state.progress.some(
      (item) =>
        item.customerId === customer.id && item.courseId === courseId && item.lessonId === lessonId,
    )
  ) {
    state.progress.push({ customerId: customer.id, courseId, lessonId });
    persist();
  }
}

export function addCourse(details) {
  requireAdmin();
  const course = validateCourse(details, getEffectiveDate());
  if (state.courses.some((item) => item.number.toLowerCase() === course.number.toLowerCase())) {
    throw new Error('Kursnumret används redan. Välj ett unikt kursnummer.');
  }

  state.courses.push({
    ...course,
    id: crypto.randomUUID(),
    status: 'scheduled',
    popular: false,
    rating: null,
    topics: ['Kursinnehåll presenteras av läraren inför kursstart.'],
  });
  persist();
}
