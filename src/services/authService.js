// Dead2Deal — Mock Auth Service
// Phase 5 prototype: Frontend-only. No real passwords stored.
// Designed so real backend API calls can replace these functions later.

const STORAGE_KEY = 'dead2deal_auth';

/* ── Mock user accounts ─────────────────────────────────────────
   For demo purposes: two pre-seeded accounts.
   Replace this with real API calls in Phase 6+.
──────────────────────────────────────────────────────────────── */
const MOCK_ACCOUNTS = [
  {
    id: 'user_001',
    name: 'Raj Mehta',
    company: 'KSB India Pvt. Ltd.',
    email: 'raj@ksbindia.com',
    phone: '+91 98765 43210',
    role: 'seller',
    category: 'Industrial Machinery',
    location: 'Noida, UP',
    verified: true,
    avatarColor: '#059669',
    initials: 'RM',
    memberSince: 'Mar 2023',
    // password: 'seller123'  (NOT stored — comparison done below)
  },
  {
    id: 'user_002',
    name: 'Priya Sharma',
    company: 'BuildRight Infra Ltd.',
    email: 'priya@buildright.in',
    phone: '+91 87654 32109',
    role: 'buyer',
    category: 'Construction & Infrastructure',
    location: 'Mumbai, MH',
    verified: true,
    avatarColor: '#0284c7',
    initials: 'PS',
    memberSince: 'Jun 2023',
    // password: 'buyer123'
  },
];

// Simulated password map — never stored in real DB as plaintext
const MOCK_PASSWORDS = {
  'raj@ksbindia.com':   'seller123',
  'priya@buildright.in': 'buyer123',
};

/* ── Session helpers ── */
function saveSession(user) {
  // Only store non-sensitive user info
  const sessionData = { ...user };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessionData));
}

function clearSession() {
  localStorage.removeItem(STORAGE_KEY);
}

export function getStoredSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/* ── Auth operations ─────────────────────────────────────────────
   All return { success, user?, error? }
   Swap these for real fetch() calls when backend is ready.
──────────────────────────────────────────────────────────────── */

export async function loginWithEmail(email, password) {
  // Simulate network delay
  await new Promise(r => setTimeout(r, 800));

  const account = MOCK_ACCOUNTS.find(
    a => a.email.toLowerCase() === email.toLowerCase()
  );

  if (!account) {
    return { success: false, error: 'Invalid email or password.' };
  }

  if (MOCK_PASSWORDS[account.email] !== password) {
    return { success: false, error: 'Invalid email or password.' };
  }

  saveSession(account);
  return { success: true, user: account };
}

export async function registerUser(formData) {
  // Simulate network delay
  await new Promise(r => setTimeout(r, 1000));

  // Mock: always succeeds for prototype
  // In production: POST to /api/auth/register
  const newUser = {
    id: `user_${Date.now()}`,
    name: formData.name,
    company: formData.company,
    email: formData.email,
    phone: formData.phone,
    role: formData.role,
    category: formData.category,
    location: formData.location,
    verified: false,
    avatarColor: formData.role === 'seller' ? '#059669' : '#0284c7',
    initials: formData.name
      .split(' ')
      .map(w => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 2),
    memberSince: new Date().toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }),
  };

  saveSession(newUser);
  return { success: true, user: newUser };
}

export async function sendPasswordReset(email) {
  // Simulate network delay
  await new Promise(r => setTimeout(r, 700));
  // Mock: always returns success (never reveal if email exists)
  return { success: true };
}

export function logout() {
  clearSession();
}
