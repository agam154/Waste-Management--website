const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

// Safe LocalStorage helpers
const load = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const save = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
};

function toast(message, bad = false) {
  const t = $('#toast');
  t.textContent = message;
  t.className = bad ? 'show bad' : 'show';
  clearTimeout(t.timer);
  t.timer = setTimeout(() => t.className = '', 3500);
}

// Mobile menu, theme, back to top
$('#menu').onclick = e => e.currentTarget.setAttribute('aria-expanded', $('#nav').classList.toggle('open'));
document.body.classList.toggle('dark', load('dark', false));
$('#theme').onclick = () => save('dark', document.body.classList.toggle('dark'));
addEventListener('scroll', () => $('#top').classList.toggle('show', scrollY > 300));
$('#top').onclick = () => scrollTo({ top: 0, behavior: 'smooth' });

// Animated statistics
$$('[data-count]').forEach(el => {
  const end = +el.dataset.count;
  let step = 0;
  const timer = setInterval(() => {
    el.textContent = Math.round(end * ++step / 40).toLocaleString('en-IN') + (el.dataset.suffix || '');
    if (step === 40) clearInterval(timer);
  }, 30);
});

// Expandable service cards (mouse and keyboard)
$$('.service').forEach(card => {
  const flip = () => card.setAttribute('aria-expanded', card.classList.toggle('open'));
  card.onclick = flip;
  card.onkeydown = e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); }
  };
});

// Waste category filter
$$('[data-filter]').forEach(btn => btn.onclick = () => {
  $$('[data-filter]').forEach(b => b.classList.toggle('on', b === btn));
  $$('[data-cat]').forEach(c => c.hidden = btn.dataset.filter !== 'all' && c.dataset.cat !== btn.dataset.filter);
});

// Form validation
const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local time
function check(input) {
  const v = input.value.trim();
  let msg = '';
  if (input.required && !v) msg = 'This field is required.';
  else if (input.type === 'email' && !/^\S+@\S+\.\S+$/.test(v)) msg = 'Enter a valid email address.';
  else if (input.type === 'tel' && !/^[6-9]\d{9}$/.test(v)) msg = 'Enter a 10-digit Indian mobile number.';
  else if (input.type === 'date' && v < today) msg = 'Choose today or a later date.';
  input.classList.toggle('invalid', !!msg);
  input.setAttribute('aria-invalid', !!msg);
  input.nextElementSibling.textContent = msg;
  return !msg;
}
function handle(form, onValid) {
  if (!form) return;
  form.onsubmit = e => {
    e.preventDefault();
    const fields = [...form.querySelectorAll('input, select, textarea')];
    if (fields.map(check).includes(false)) return toast('Please fix the highlighted fields.', true);
    onValid(Object.fromEntries(new FormData(form)));
  };
}

// Saved collection requests
function showRequests() {
  const list = $('#list');
  if (!list) return;
  const requests = load('requests', []);
  list.textContent = requests.length ? '' : 'No requests yet. Fill in the form above.';
  requests.forEach((r, i) => {
    const li = document.createElement('li');
    li.textContent = `${r.date}: ${r.category} waste for ${r.name} `;
    const del = document.createElement('button');
    del.textContent = 'Cancel request';
    del.onclick = () => {
      requests.splice(i, 1);
      save('requests', requests);
      showRequests();
      toast('Request cancelled.');
    };
    li.append(del);
    list.append(li);
  });
}
const request = $('#request');
if (request) $('#date').min = today;
handle(request, data => {
  if (!save('requests', [...load('requests', []), data])) return toast('Could not save in this browser.', true);
  request.reset();
  showRequests();
  toast('Request saved (demo only, not sent).');
});
handle($('#contact'), () => {
  $('#contact').reset();
  toast('Message validated (demo only, not sent).');
});
showRequests();

// Dashboard
const sample = { Wet: 5400, Dry: 4600, Hazardous: 900, Electronic: 1600 };
function showDashboard() {
  if (!$('#bars')) return;
  const data = load('stats', sample);
  const total = Object.values(data).reduce((a, b) => a + b, 0);
  $('#total').textContent = total.toLocaleString('en-IN');
  $('#recycled').textContent = Math.round((data.Dry + data.Electronic + data.Wet) * 0.72).toLocaleString('en-IN');
  $('#pending').textContent = load('requests', []).length;
  $('#bars').innerHTML = Object.entries(data).map(([name, kg]) =>
    `<div>${name}: ${Number(kg)} kg<span class="bar" style="width:${kg / total * 100}%"></span></div>`).join('');
}
if ($('#simulate')) {
  $('#simulate').onclick = () => {
    const data = { ...load('stats', sample) };
    const keys = Object.keys(data);
    const key = keys[Math.floor(Math.random() * keys.length)];
    const kg = 50 + Math.floor(Math.random() * 200);
    data[key] += kg;
    save('stats', data);
    showDashboard();
    toast(`Added ${kg} kg of ${key.toLowerCase()} waste.`);
  };
  $('#reset').onclick = () => { save('stats', sample); showDashboard(); toast('Sample data reset.'); };
}
showDashboard();
