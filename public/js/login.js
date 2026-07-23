function safeNextPath(value) {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return '/';
  }
  return value;
}

const params = new URLSearchParams(window.location.search);
const nextInput = document.getElementById('next');
const message = document.getElementById('auth-message');
const password = document.getElementById('password');
const togglePassword = document.getElementById('toggle-password');
const form = document.querySelector('.auth-form');
const submitButton = document.getElementById('submit-login');

if (nextInput) {
  nextInput.value = safeNextPath(params.get('next'));
}

if (message && params.get('error') === '1') {
  message.textContent = 'The username or password was not accepted.';
  message.hidden = false;
}

if (message && params.get('logged_out') === '1') {
  message.textContent = 'You have been signed out.';
  message.classList.add('success');
  message.hidden = false;
}

togglePassword?.addEventListener('click', () => {
  const showingPassword = password.type === 'text';
  password.type = showingPassword ? 'password' : 'text';
  togglePassword.textContent = showingPassword ? 'Show' : 'Hide';
  togglePassword.setAttribute('aria-pressed', (!showingPassword).toString());
});

form?.addEventListener('submit', () => {
  submitButton.disabled = true;
  submitButton.textContent = 'Signing in...';
});
