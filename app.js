(() => {
  const $ = id => document.getElementById(id);
  const btn = $('btn'), countEl = $('count'), tail = $('tail'), note = $('note');
  const ghost = $('ghost'), noEl = $('no'), hap = $('hap'), canvas = $('fx');
  const ctx2d = canvas.getContext('2d');
  const KEY = 'pushbutton.count';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let count = parseInt(localStorage.getItem(KEY) || '0', 10) || 0;

  const NOTES = {
    1: 'And so it begins.',
    5: 'Warming up.',
    10: 'Double digits. Respect.',
    25: 'A quarter hundred.',
    42: 'The answer, apparently.',
    50: 'Halfway to something.',
    69: 'Nice.',
    100: 'Triple digits. Committed.',
    250: 'This is a lifestyle now.',
    500: 'Your thumb deserves an award.',
    1000: 'Legend. Touch grass maybe?'
  };
  const IDLE = ['Go on. Press it.', 'Again?', 'Satisfying, isn’t it.', 'Keep going.', 'One more won’t hurt.'];

  /* ---------- rendering ---------- */
  function setNum(n, animate) {
    const s = n.toLocaleString();
    const prev = countEl.textContent;
    countEl.textContent = '';
    [...s].forEach((ch, i) => {
      const d = document.createElement('span');
      d.className = 'd';
      d.textContent = ch;
      // roll only digits that changed (compare from the right)
      if (animate && ch !== prev[prev.length - (s.length - i)]) d.classList.add('roll');
      countEl.appendChild(d);
    });
    countEl.setAttribute('aria-label', String(n));
    tail.textContent = n === 1 ? 'time' : 'times';
    ghost.textContent = n;
    noEl.textContent = String(n).padStart(3, '0');
    document.documentElement.style.setProperty('--hue', (255 + n * 9) % 360);
  }

  function say(text) {
    note.classList.add('swap');
    setTimeout(() => { note.textContent = text; note.classList.remove('swap'); }, 220);
  }

  /* ---------- sound ---------- */
  let ac;
  function tone() {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const t = ac.currentTime;
      const notes = [0, 3, 7, 10, 12, 15, 19]; // minor-pentatonic-ish ladder
      const semi = notes[count % notes.length] + 12 * Math.floor((count % 21) / 7);
      const f = 261.63 * Math.pow(2, semi / 12);
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      const o2 = ac.createOscillator(), g2 = ac.createGain();
      o2.type = 'sine'; o2.frequency.setValueAtTime(110, t);
      o2.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      g2.gain.setValueAtTime(0.25, t);
      g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      o.connect(g).connect(ac.destination); o2.connect(g2).connect(ac.destination);
      o.start(t); o.stop(t + 0.55); o2.start(t); o2.stop(t + 0.16);
    } catch (e) {}
  }

  /* ---------- particles ---------- */
  let W, H, dpr, parts = [];
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.width = innerWidth * dpr; H = canvas.height = innerHeight * dpr;
  }
  addEventListener('resize', resize); resize();

  function burst(big) {
    const r = btn.getBoundingClientRect();
    const cx = (r.left + r.width / 2) * dpr, cy = (r.top + r.height / 2) * dpr;
    const hue = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hue'));
    const n = big ? 160 : 34;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (big ? 4 + Math.random() * 12 : 2 + Math.random() * 7) * dpr;
      parts.push({
        x: cx + Math.cos(a) * r.width * .3 * dpr, y: cy + Math.sin(a) * r.width * .3 * dpr,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v - (big ? 3 : 1) * dpr,
        life: 1, decay: .012 + Math.random() * .014,
        size: (1 + Math.random() * (big ? 4 : 3)) * dpr,
        hue: hue + (Math.random() * 120 - 40)
      });
    }
    if (!loop.running) { loop.running = true; requestAnimationFrame(loop); }
  }
  function loop() {
    ctx2d.clearRect(0, 0, W, H);
    ctx2d.globalCompositeOperation = 'lighter';
    parts = parts.filter(p => p.life > 0);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.vy += .12 * dpr; p.vx *= .985; p.life -= p.decay;
      ctx2d.fillStyle = `hsla(${p.hue},100%,65%,${Math.max(p.life, 0)})`;
      ctx2d.beginPath(); ctx2d.arc(p.x, p.y, p.size * Math.max(p.life, .2), 0, 6.283); ctx2d.fill();
    }
    if (parts.length) requestAnimationFrame(loop); else { loop.running = false; ctx2d.clearRect(0, 0, W, H); }
  }

  function ring() {
    const r = btn.getBoundingClientRect(), d = document.createElement('div');
    d.className = 'ring';
    const size = Math.max(innerWidth, innerHeight) * 1.6;
    d.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;width:${size}px;height:${size}px`;
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 950);
  }

  /* ---------- interaction ---------- */
  btn.addEventListener('pointerdown', () => btn.classList.add('down'));
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(e =>
    btn.addEventListener(e, () => btn.classList.remove('down')));

  // parallax tilt toward the finger
  function tilt(e) {
    const r = btn.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width - .5) * 2, y = ((e.clientY - r.top) / r.height - .5) * 2;
    btn.style.setProperty('--ry', (x * 14) + 'deg');
    btn.style.setProperty('--rx', (-y * 14) + 'deg');
    btn.style.setProperty('--gx', (x * 10) + 'px');
    btn.style.setProperty('--gy', (y * 8) + 'px');
  }
  btn.addEventListener('pointermove', tilt);
  btn.addEventListener('pointerdown', tilt);
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(e =>
    btn.addEventListener(e, () => ['--rx', '--ry', '--gx', '--gy'].forEach(p => btn.style.removeProperty(p))));

  btn.addEventListener('click', () => {
    count++;
    localStorage.setItem(KEY, String(count));
    setNum(count, true);
    tone();
    hap.checked = !hap.checked;                 // iOS taptic tick
    if (navigator.vibrate) navigator.vibrate(12);
    const milestone = NOTES[count] || (count % 100 === 0 ? 'Another hundred. Unreal.' : null);
    if (!reduce) {
      ring(); burst(!!milestone);
      ghost.classList.add('bump'); setTimeout(() => ghost.classList.remove('bump'), 140);
    }
    say(milestone || (count % 7 === 0 ? IDLE[Math.floor(Math.random() * IDLE.length)] : note.textContent));
  });

  /* ---------- clock ---------- */
  const clock = $('clock');
  const tick = () => clock.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  tick(); setInterval(tick, 15000);

  setNum(count, false);
  if (count > 0) note.textContent = 'Welcome back.';

  if ('serviceWorker' in navigator) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
