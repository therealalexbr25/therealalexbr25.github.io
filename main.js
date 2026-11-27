// Annotation layer: boxes draw in as each labelled element scrolls into view.
const boxes = document.querySelectorAll('.box');
const toggle = document.getElementById('annToggle');
const body = document.body;

// Label count and class list (class = the part before " · "), skipping hidden boxes.
function renderCounts() {
  const shown = [...boxes].filter((b) => !b.closest('[hidden]'));
  const counts = new Map();
  shown.forEach((b) => {
    const cls = b.dataset.label.split(' · ')[0];
    counts.set(cls, (counts.get(cls) || 0) + 1);
  });
  document.getElementById('annCount').textContent = shown.length;
  document.getElementById('classList').innerHTML = [...counts]
    .map(([cls, n]) => `<li><span class="sw${cls === 'education' ? ' edu' : ''}"></span>${cls}<b>${n}</b></li>`)
    .join('');
}
renderCounts();

const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); }
  }
}, { threshold: 0.25 });
boxes.forEach((b) => io.observe(b));

// Labels are off by default; remember the reader's choice between visits.
if (localStorage.getItem('showLabels') === 'on') setLabels(true);
toggle.addEventListener('click', () => setLabels(!body.classList.contains('annotate')));

function setLabels(on) {
  const text = on ? 'Hide AI labels' : 'Show AI labels';
  body.classList.toggle('annotate', on);
  toggle.setAttribute('aria-pressed', String(on));
  toggle.setAttribute('aria-label', text);
  toggle.querySelector('.toggle-text').textContent = text;
  localStorage.setItem('showLabels', on ? 'on' : 'off');
}

// Labelling-tool crosshair with a coordinate readout, for mouse users only.
const hero = document.querySelector('.hero');
const read = hero.querySelector('.ch-read');
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    const x = Math.round(e.clientX - r.left), y = Math.round(e.clientY - r.top);
    hero.style.setProperty('--cx', x + 'px');
    hero.style.setProperty('--cy', y + 'px');
    read.textContent = `x ${x}  y ${y}`;
  });
} else {
  body.classList.add('no-hover');
}

// Show the portrait only if assets/headshot.jpg exists.
const portrait = document.querySelector('.portrait');
const img = portrait.querySelector('img');
const showPortrait = () => { portrait.hidden = false; renderCounts(); };
img.addEventListener('load', showPortrait);
if (img.complete && img.naturalWidth) showPortrait();
