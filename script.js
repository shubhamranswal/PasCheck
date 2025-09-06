const passwordInput = document.getElementById('password');
const strengthBar = document.getElementById('strengthBar');
const strengthText = document.getElementById('strengthText');

const checklist = {
  length: document.getElementById('length'),
  uppercase: document.getElementById('uppercase'),
  lowercase: document.getElementById('lowercase'),
  number: document.getElementById('number'),
  symbol: document.getElementById('symbol'),
  common: document.getElementById('common')
};

passwordInput.addEventListener('input', () => {
  const pwd = passwordInput.value;
  const analysis = zxcvbn(pwd);
  updateStrengthBar(analysis.score);
  updateChecklist(pwd);
});

function updateStrengthBar(score) {
  const colors = ['#f00', '#f90', '#fc3', '#9c3', '#0c0'];
  const labels = ['Very Weak', 'Weak', 'Fair', 'Strong', 'Excellent'];
  const width = (score + 1) * 20;

  strengthBar.style.width = width + '%';
  strengthBar.style.backgroundColor = colors[score];
  strengthText.textContent = `Strength: ${labels[score]}`;
}

function updateChecklist(pwd) {
  toggleClass(checklist.length, pwd.length >= 12);
  toggleClass(checklist.uppercase, /[A-Z]/.test(pwd));
  toggleClass(checklist.lowercase, /[a-z]/.test(pwd));
  toggleClass(checklist.number, /[0-9]/.test(pwd));
  toggleClass(checklist.symbol, /[^A-Za-z0-9]/.test(pwd));

  const isCommon = commonPasswords.includes(pwd.toLowerCase());
  toggleClass(checklist.common, !isCommon);
}

function toggleClass(element, pass) {
  element.className = pass ? 'pass' : 'fail';
}
