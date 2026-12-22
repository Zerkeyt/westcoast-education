
import { daysUntil, isDate } from './dates.js';
import { courseRules } from './course-rules.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const courseFormats = ['Klassrum', 'Distans'];

function requiredText(value, label, maximum) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text || text.length > maximum) {
    throw new Error(`Ange ${label.toLocaleLowerCase('sv')} med högst ${maximum} tecken.`);
  }
  return text;
}

export function validateEmail(value) {
  const email = requiredText(value, 'E-postadress', 150).toLowerCase();
  if (!emailPattern.test(email)) throw new Error('Ange en giltig e-postadress.');
  return email;
}

export function validateCustomer(details) {
  const customer = {
    name: requiredText(details.name, 'Kundnamn', 100),
    address: requiredText(details.address, 'Faktureringsadress', 300),
    email: validateEmail(details.email),
    phone: requiredText(details.phone, 'Mobilnummer', 25),
  };

  if (!/^[+\d() .-]{6,25}$/.test(customer.phone) || customer.phone.replace(/\D/g, '').length < 6) {
    throw new Error('Ange ett giltigt mobilnummer med minst sex siffror.');
  }
  return customer;
}

export function validateCourse(details, date) {
  const course = {
    ...details,
    title: requiredText(details.title, 'Kurstitel', 100),
    number: requiredText(details.number, 'Kursnummer', 30),
    teacher: requiredText(details.teacher, 'Lärare', 100),
    teacherEmail: validateEmail(details.teacherEmail),
    description: requiredText(details.description, 'Beskrivning', 1000),
  };

  if (!Number.isInteger(course.days) || course.days < 1 || course.days > 365) {
    throw new Error('Antal dagar ska vara ett heltal mellan 1 och 365.');
  }
  if (!Number.isFinite(course.price) || course.price < 0 || course.price > 1_000_000) {
    throw new Error('Kostnaden ska vara mellan 0 och 1 000 000 kr.');
  }
  if (!Number.isFinite(course.teacherFee) || course.teacherFee < 0) {
    throw new Error('Ange ett giltigt lärararvode.');
  }
  if (
    !Array.isArray(course.formats) ||
    !course.formats.length ||
    !course.formats.every((format) => courseFormats.includes(format))
  ) {
    throw new Error('Välj minst en giltig studieform.');
  }
  if (!isDate(course.date) || daysUntil(course.date, date) <= courseRules.enrollmentDays) {
    throw new Error('En ny kurs måste starta mer än tre veckor efter dagens datum.');
  }
  return course;
}
