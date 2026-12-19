// Shift log: add shifts, refuse invalid or overlapping ones, sum hours per employee.
const KEY = 'shift-log.v1';
const form = document.getElementById('shift-form');
const errorBox = document.getElementById('error');
const list = document.getElementById('shifts');
const empty = document.getElementById('empty');
const reportBody = document.querySelector('#report tbody');

let shifts = load();

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
}
function save() { localStorage.setItem(KEY, JSON.stringify(shifts)); }

function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

// Minutes worked. A shift whose end is earlier than its start ends the next day.
function durationMinutes(start, end) {
  const d = toMinutes(end) - toMinutes(start);
  return d > 0 ? d : d + 24 * 60;
}

// [from, to) in minutes since the shift's date, so overnight shifts extend past 1440.
function interval(s) {
  const from = toMinutes(s.start);
  return [from, from + durationMinutes(s.start, s.end)];
}

function overlaps(a, b) {
  if (a.employee.toLowerCase() !== b.employee.toLowerCase()) return false;
  const dayA = Date.parse(a.date) / 60000, dayB = Date.parse(b.date) / 60000;
  const [a1, a2] = interval(a).map(x => x + dayA);
  const [b1, b2] = interval(b).map(x => x + dayB);
  return a1 < b2 && b1 < a2;
}

function validate(s) {
  if (!s.employee || !s.date || !s.start || !s.end) return 'Fill in employee, date, start and end.';
  if (s.start === s.end) return 'Start and end cannot be the same time.';
  const clash = shifts.find(x => overlaps(x, s));
  if (clash) return `${s.employee} already has a shift ${clash.start}–${clash.end} on ${clash.date}.`;
  return '';
}

function fmtHours(min) {
  const h = min / 60;
  return Number.isInteger(h) ? String(h) : h.toFixed(2);
}

function render() {
  list.replaceChildren();
  empty.hidden = shifts.length > 0;
  for (const s of shifts) {
    const li = document.createElement('li');
    const text = document.createElement('span');
    text.textContent = `${s.employee} · ${s.date} · ${s.start}–${s.end} · ${fmtHours(durationMinutes(s.start, s.end))} h`;
    const del = document.createElement('button');
    del.type = 'button';
    del.textContent = 'Delete';
    del.setAttribute('aria-label', `Delete shift of ${s.employee} on ${s.date} ${s.start}`);
    del.addEventListener('click', () => {
      shifts = shifts.filter(x => x.id !== s.id);
      save(); render();
    });
    li.append(text, del);
    list.append(li);
  }
  const totals = new Map();
  for (const s of shifts) totals.set(s.employee, (totals.get(s.employee) || 0) + durationMinutes(s.start, s.end));
  reportBody.replaceChildren();
  for (const [name, min] of [...totals].sort((a, b) => a[0].localeCompare(b[0]))) {
    const tr = document.createElement('tr');
    const td1 = document.createElement('td'); td1.textContent = name;
    const td2 = document.createElement('td'); td2.textContent = fmtHours(min);
    tr.append(td1, td2);
    reportBody.append(tr);
  }
}

form.addEventListener('submit', e => {
  e.preventDefault();
  const d = new FormData(form);
  const s = {
    id: crypto.randomUUID(),
    employee: String(d.get('employee') || '').trim(),
    date: String(d.get('date') || ''),
    start: String(d.get('start') || ''),
    end: String(d.get('end') || ''),
  };
  const err = validate(s);
  errorBox.textContent = err;
  if (err) return;
  shifts.push(s);
  save(); render();
  form.reset();
  document.getElementById('employee').focus();
});

render();
