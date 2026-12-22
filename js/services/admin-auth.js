
import { administrators } from '../data/administrators.js';
import { validateEmail } from '../utils/validation.js';

const SESSION_KEY = 'westcoast-admin-session';
export const adminPages = ['admin', 'operations'];

export function getCurrentAdmin() {
  try {
    const session = JSON.parse(sessionStorage.getItem(SESSION_KEY));
    const admin = administrators.find((item) => item.id === session?.id);
    return admin ? { id: admin.id, name: admin.name, email: admin.email } : null;
  } catch {
    return null;
  }
}

export function loginAdmin(email, password) {
  const normalizedEmail = validateEmail(email);
  const admin = administrators.find(
    (item) => item.email === normalizedEmail && item.password === password,
  );
  if (!admin) throw new Error('Fel e-postadress eller lösenord för administratörskontot.');

  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ id: admin.id }));
  } catch {
    throw new Error(
      'Inloggningen kunde inte sparas. Tillåt webbläsarens sessionslagring och försök igen.',
    );
  }
}

export function logoutAdmin() {
  sessionStorage.removeItem(SESSION_KEY);
}

export function requireAdmin() {
  const admin = getCurrentAdmin();
  if (!admin) throw new Error('Logga in som administratör för att utföra den här åtgärden.');
  return admin;
}
