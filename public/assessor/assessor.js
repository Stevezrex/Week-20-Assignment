const form = document.getElementById('signin');
const note = form.querySelector('.form-note');
const button = form.querySelector('button');
const SAID = { wrong_passcode: 'That passcode is not right.', locked: 'Too many tries. Wait 15 minutes.', not_configured: 'No passcode is set up for this site.' };

async function call(payload) {
  try {
    const res = await fetch('/api/assessor-data', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
    return (await res.json()) || { error: 'offline' };
  } catch { return { error: 'offline' }; }
}

async function openDesk() {
  const { start } = await import('/assessor/dashboard.js');
  await start(call);
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  button.disabled = true;
  note.textContent = '';
  const res = await call({ action: 'login', passcode: form.elements.namedItem('passcode').value });
  button.disabled = false;
  if (res.ok) { openDesk(); return; }
  note.textContent = SAID[res.error] || 'Waiting for signal';
});

if (sessionStorage.getItem('asopo.a') === '1') openDesk();
