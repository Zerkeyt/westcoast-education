
import test from 'node:test';
import assert from 'node:assert/strict';
import { processCourseSchedule } from '../js/services/scheduling.js';
import { purchaseOnDemand, subscribe, endSubscription, processSubscriptions, activeSubscription, ownsCourse } from '../js/services/commerce.js';
import { addMonths, daysUntil } from '../js/utils/dates.js';
import { loginAdmin } from '../js/services/admin-auth.js';
import { administrators } from '../js/data/administrators.js';

function fixture(participants = 0) {
  return {
    courses: [
      {
        id: 'course-a',
        number: 'A',
        title: 'Testkurs',
        date: '2030-02-01',
        status: 'scheduled',
        price: 1000,
        days: 2,
        formats: ['Distans'],
        teacher: 'Testlärare',
        teacherEmail: 'teacher@example.test',
        teacherFee: 5000,
      },
    ],
    customers: Array.from({ length: Math.max(1, participants) }, (_, index) => ({
      id: `c${index}`,
      email: `c${index}@example.test`,
      name: 'Testkund',
    })),
    bookings: Array.from({ length: participants }, (_, index) => ({
      id: `b${index}`,
      customerId: `c${index}`,
      courseId: 'course-a',
      status: 'booked',
      bookedOn: '2030-01-01',
      format: 'Distans',
      price: 1000,
      details: { email: `c${index}@example.test` },
    })),
    transactions: [],
    subscriptions: [],
    purchases: [],
    progress: [],
    currentCustomerId: 'c0',
  };
}

test('Fem deltagare: ingen tidig avbokning, men inställd exakt 21 dagar före start', () => {
  const state = fixture(5);
  processCourseSchedule(state, '2030-01-10');
  assert.equal(state.courses[0].status, 'scheduled');
  processCourseSchedule(state, '2030-01-11');
  assert.equal(state.courses[0].status, 'cancelled');
  assert.ok(state.bookings.every((booking) => booking.status === 'cancelled'));
  assert.equal(state.courses[0].teacherCompensation, 0);
  assert.equal(processCourseSchedule(state, '2030-01-19'), false);
});

test('Sex deltagare: kursen bekräftas och upprepade kontroller ändrar inget', () => {
  const state = fixture(6);
  processCourseSchedule(state, '2030-01-11');
  assert.equal(state.courses[0].status, 'confirmed');
  assert.equal(processCourseSchedule(state, '2030-01-18'), false);
  assert.ok(state.bookings.every((booking) => booking.status === 'booked'));
});

test('Sen avbokning registrerar arvode, men exakt två veckor före ger inget arvode', () => {
  const onTime = fixture(5);
  processCourseSchedule(onTime, '2030-01-18');
  assert.equal(onTime.courses[0].teacherCompensation, 0);
  const late = fixture(5);
  processCourseSchedule(late, '2030-01-19');
  assert.equal(late.courses[0].teacherCompensation, 5000);
});

test('Köp skapar tillgång och transaktion utan att samma kurs kan köpas två gånger', () => {
  const state = fixture();
  const customer = state.customers[0];
  purchaseOnDemand(state, customer, 'od-web', '2030-01-01');
  assert.equal(ownsCourse(state, customer.id, 'od-web'), true);
  assert.equal(state.transactions.length, 1);
  assert.throws(() => purchaseOnDemand(state, customer, 'od-web', '2030-01-01'));
  assert.equal(state.transactions.length, 1);
});

test('Prenumeration förnyas på kalenderdatum utan dubbla debiteringar eller datumdrift', () => {
  const state = fixture();
  subscribe(state, state.customers[0], '2030-01-31');
  assert.equal(state.subscriptions[0].periodEnd, '2030-02-28');
  processSubscriptions(state, '2030-02-28');
  assert.equal(state.subscriptions[0].periodEnd, '2030-03-31');
  assert.equal(state.transactions.length, 2);
  processSubscriptions(state, '2030-02-28');
  assert.equal(state.transactions.length, 2);
  assert.throws(() => subscribe(state, state.customers[0], '2030-03-01'));
});

test('Uppsägning behåller tillgång perioden ut och behåller separata kursköp', () => {
  const state = fixture();
  const customer = state.customers[0];
  purchaseOnDemand(state, customer, 'od-web', '2030-01-01');
  subscribe(state, customer, '2030-01-01');
  endSubscription(state, customer, '2030-01-05');
  assert.ok(activeSubscription(state, customer.id, '2030-01-31'));
  processSubscriptions(state, '2030-02-01');
  assert.equal(activeSubscription(state, customer.id, '2030-02-01'), undefined);
  assert.equal(ownsCourse(state, customer.id, 'od-web'), true);
  assert.equal(state.transactions.length, 2);
});

test('Datumhantering klarar månadsskiften, skottår och sommartid', () => {
  assert.equal(addMonths('2028-01-31', 1), '2028-02-29');
  assert.equal(daysUntil('2030-04-01', '2030-03-31'), 1);
});

async function loadStore(state) {
  const session = new Map();
  globalThis.sessionStorage = {
    getItem: (key) => session.get(key) ?? null,
    setItem: (key, value) => session.set(key, value),
    removeItem: (key) => session.delete(key),
  };
  let saved = JSON.stringify(state);
  globalThis.localStorage = {
    getItem: () => saved,
    setItem: (key, value) => {
      saved = value;
    },
  };
  return import(`../js/services/store.js?test=${crypto.randomUUID()}`);
}

const customerDetails = {
  name: 'Testkund',
  address: 'Testgatan 1, 411 01 Göteborg',
  email: 'c0@example.test',
  phone: '0701234567',
};

test('Bokning kräver konto och sparar en transaktion med referens; dubblett stoppas', async () => {
  const state = fixture();
  state.currentCustomerId = null;
  const store = await loadStore(state);
  assert.throws(() => store.bookCourse('course-a', 'Distans', customerDetails));
  store.loginCustomer('c0@example.test');
  store.bookCourse('course-a', 'Distans', customerDetails);
  assert.equal(store.getBookings().length, 1);
  assert.equal(store.getTransactions()[0].reference, store.getBookings()[0].id);
  assert.equal(store.getTransactions()[0].amount, 1000);
  assert.throws(() => store.bookCourse('course-a', 'Distans', customerDetails));
});

test('Inställd kurs kan inte bokas och återbetalning kan bara göras en gång av rätt kund', async () => {
  const store = await loadStore(fixture(2));
  store.runAutomation('2030-01-11');
  assert.throws(() => store.bookCourse('course-a', 'Distans', {}));
  assert.throws(() => store.settleCancellation('b1'));
  store.settleCancellation('b0');
  assert.equal(store.getBookings()[0].status, 'refunded');
  assert.equal(store.getTransactions()[0].amount, -1000);
  assert.throws(() => store.settleCancellation('b0'));
  assert.equal(store.getTransactions().length, 1);
});

test('Ombokning behåller historiken och reglerar prisskillnaden', async () => {
  const state = fixture(1);
  state.courses.push({
    ...state.courses[0],
    id: 'course-b',
    number: 'B',
    price: 700,
    date: '2030-03-01',
  });
  const store = await loadStore(state);
  store.runAutomation('2030-01-11');
  assert.throws(() => store.settleCancellation('b0', 'course-b', 'Klassrum'));
  assert.equal(store.getBookings().length, 1);
  store.settleCancellation('b0', 'course-b', 'Distans');
  const bookings = store.getBookings();
  assert.equal(bookings[0].status, 'rebooked');
  assert.equal(bookings[1].courseId, 'course-b');
  assert.equal(bookings[1].status, 'booked');
  assert.equal(store.getTransactions()[0].amount, -300);
  assert.throws(() => store.settleCancellation('b0', 'course-b', 'Distans'));
});

test('Kurskontroll validerar datum och sparad historik finns kvar efter omladdning', async () => {
  const store = await loadStore(fixture(1));
  store.runAutomation('2030-01-11');
  assert.throws(() => store.runAutomation('2030-02-31'));
  const reloaded = await import(`../js/services/store.js?test=${crypto.randomUUID()}`);
  assert.equal(reloaded.getBookings()[0].status, 'cancelled');
});

test('On-demand-köp kräver konto och framsteg kräver tillgång', async () => {
  const store = await loadStore(fixture());
  assert.throws(() => store.completeLesson('od-web', 'structure'));
  store.logoutCustomer();
  assert.throws(() => store.buyCourse('od-web'));
  store.loginCustomer('c0@example.test');
  store.buyCourse('od-web');
  store.completeLesson('od-web', 'structure');
  store.completeLesson('od-web', 'structure');
  assert.equal(store.getProgress('od-web').length, 1);
  assert.equal(store.hasCourseAccess('od-web'), true);
  assert.equal(store.hasCourseAccess('od-js'), false);
});

test('Gemensamt prenumerationsflöde kräver konto och sparar uppsägningen', async () => {
  const store = await loadStore(fixture());
  store.logoutCustomer();
  assert.throws(() => store.startSubscription());
  store.loginCustomer('c0@example.test');
  store.startSubscription();
  assert.equal(store.getSubscription().status, 'active');
  assert.equal(store.hasCourseAccess('od-js'), true);
  store.logoutCustomer();
  assert.throws(() => store.cancelSubscription());
  store.loginCustomer('c0@example.test');
  store.cancelSubscription();
  assert.equal(store.getSubscription().status, 'ending');
  assert.equal(store.hasCourseAccess('od-js'), true);
  assert.equal(store.getTransactions().length, 1);
  const reloaded = await import(`../js/services/store.js?test=${crypto.randomUUID()}`);
  assert.equal(reloaded.getSubscription().status, 'ending');
});

test('Kontroller utan ändringar skriver inte om lagringen', async () => {
  const store = await loadStore({ ...fixture(6), version: 3 });
  let writes = 0;
  globalThis.localStorage.setItem = () => {
    writes += 1;
  };

  store.runAutomation('2030-01-10');
  assert.equal(writes, 0);
  store.runAutomation('2030-01-11');
  assert.equal(writes, 1);
  store.runAutomation('2030-01-11');
  assert.equal(writes, 1);
});

test('Äldre lagringsfält tas bort utan att bokningar och köp försvinner', async () => {
  const state = { ...fixture(1), version: 2 };
  state.messages = [{ id: 'previous-message', body: 'Tidigare innehåll' }];
  state.purchases.push({ id: 'purchase-1', courseId: 'od-web', customerId: 'c0', price: 399 });
  const store = await loadStore(state);
  store.runAutomation('2030-01-01');
  const saved = JSON.parse(localStorage.getItem('westcoast-education-v1'));
  assert.equal(Object.hasOwn(saved, 'messages'), false);
  assert.equal(saved.version, 3);
  const reloaded = await import(`../js/services/store.js?test=${crypto.randomUUID()}`);
  assert.equal(reloaded.getPurchases()[0].id, 'purchase-1');
  assert.equal(reloaded.getBookings()[0].id, 'b0');
  assert.equal(reloaded.getCurrentCustomer().id, 'c0');
});

test('Registrering normaliserar kundfält och förhindrar dubbla e-postadresser', async () => {
  const store = await loadStore({ ...fixture(), customers: [], currentCustomerId: null });
  store.registerCustomer({ ...customerDetails, name: ' Testkund ', email: ' C0@EXAMPLE.TEST ' });
  const customer = store.getCurrentCustomer();
  assert.equal(customer.name, 'Testkund');
  assert.equal(customer.email, 'c0@example.test');
  assert.equal(customer.address, customerDetails.address);
  assert.equal(customer.phone, customerDetails.phone);
  assert.throws(() => store.registerCustomer(customerDetails), /finns redan/);
  store.logoutCustomer();
  assert.equal(store.getCurrentCustomer(), undefined);
  store.loginCustomer(' C0@EXAMPLE.TEST ');
  assert.equal(store.getCurrentCustomer().id, customer.id);
});

test('Bokning kräver alla kundfält och felaktiga fält skapar ingen bokning', async () => {
  const store = await loadStore(fixture());
  for (const field of ['name', 'address', 'email', 'phone']) {
    assert.throws(() =>
      store.bookCourse('course-a', 'Distans', { ...customerDetails, [field]: '   ' }),
    );
  }
  assert.throws(() =>
    store.bookCourse('course-a', 'Distans', { ...customerDetails, email: 'saknar-adress' }),
  );
  assert.throws(() =>
    store.bookCourse('course-a', 'Distans', { ...customerDetails, phone: 'abcdefg' }),
  );
  assert.equal(store.getBookings().length, 0);
  assert.equal(store.getTransactions().length, 0);
  store.bookCourse('course-a', 'Distans', customerDetails);
  assert.deepEqual(store.getBookings()[0].details, customerDetails);
});

test('Administration skapar kurs med obligatoriska uppgifter och bevarar kursen i arrayer', async () => {
  const store = await loadStore(fixture());
  loginAdmin(administrators[0].email, administrators[0].password);
  const details = {
    title: ' Ny kurs ',
    number: ' WCE-999 ',
    days: 3,
    price: 5900,
    date: '2030-06-01',
    category: 'Webbutveckling',
    formats: ['Klassrum', 'Distans'],
    teacher: 'Testlärare',
    teacherEmail: 'teacher@example.test',
    teacherFee: 7500,
    description: 'En praktisk kurs.',
    image: 'assets/course-web.svg',
  };
  store.addCourse(details);
  const courses = store.getCourses();
  assert.ok(Array.isArray(courses));
  const course = courses.find((item) => item.number === 'WCE-999');
  assert.equal(course.title, 'Ny kurs');
  assert.equal(course.days, 3);
  assert.equal(course.price, 5900);
  assert.deepEqual(course.formats, ['Klassrum', 'Distans']);
  assert.equal(store.getCourse(course.id).id, course.id);
  assert.throws(() => store.addCourse({ ...details, number: ' wce-999 ' }), /används redan/);

  for (const invalid of [
    { title: '   ' },
    { number: undefined },
    { days: 0 },
    { days: 2.5 },
    { price: -1 },
    { price: NaN },
    { formats: [] },
    { formats: ['Ogiltig'] },
    { date: '2030-02-31' },
    { date: '2000-01-01' },
    { teacherEmail: 'fel' },
  ]) {
    assert.throws(() => store.addCourse({ ...details, number: 'WCE-998', ...invalid }));
  }
  assert.equal(store.getCourses().length, 2);
  const reloaded = await import(`../js/services/store.js?test=${crypto.randomUUID()}`);
  assert.equal(reloaded.getCourse(course.id).number, 'WCE-999');
});

test('Ett vanligt kundkonto kan inte skapa kurser', async () => {
  const store = await loadStore(fixture());
  assert.ok(store.getCurrentCustomer());
  assert.throws(() => store.addCourse({}), /Logga in som administratör/);
  assert.equal(store.getCourses().length, 1);
});
