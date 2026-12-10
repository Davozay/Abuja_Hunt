// Serious password policy for admin accounts.
// Returns an array of human-readable reasons; empty = accepted.
const DENY = [
  'password', 'admin', 'abuja', 'hunt', 'abujahunt', 'nigeria', 'lagos',
  'qwerty', 'letmein', 'welcome', 'changeme', 'hunter', 'football', 'monkey',
  'dragon', 'master', 'shadow', 'sunshine', 'princess', 'iloveyou',
  '123456', '12345678', '123456789', '123123', '111111', 'abc123',
  'qwerty123', 'admin123', 'password123',
];

function validatePassword(pw, username) {
  if (typeof pw !== 'string') return ['Invalid password.'];
  const reasons = [];
  if (pw.length < 12) reasons.push('At least 12 characters.');
  if (pw.length > 128) reasons.push('At most 128 characters.');
  if (!/[a-z]/.test(pw)) reasons.push('At least one lowercase letter.');
  if (!/[A-Z]/.test(pw)) reasons.push('At least one UPPERCASE letter.');
  if (!/[0-9]/.test(pw)) reasons.push('At least one number.');
  if (!/[^A-Za-z0-9]/.test(pw)) reasons.push('At least one symbol (e.g. !@#$%).');
  const low = pw.toLowerCase();
  if (DENY.some((d) => low.includes(d))) {
    reasons.push('Too common — avoid dictionary words like “password” or “abuja”.');
  }
  if (username && username.length >= 4 && low.includes(String(username).toLowerCase())) {
    reasons.push('Must not contain your username.');
  }
  if (/(.)\1\1/.test(pw)) reasons.push('Avoid 3+ repeated characters in a row.');
  return reasons;
}

module.exports = { validatePassword };
