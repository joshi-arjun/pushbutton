(() => {
  const btn = document.getElementById('btn');
  const countEl = document.getElementById('count');
  const msg = document.getElementById('msg');
  const KEY = 'pushbutton.count';

  let count = parseInt(localStorage.getItem(KEY) || '0', 10) || 0;

  function render(animate) {
    countEl.textContent = count.toLocaleString();
    msg.lastChild.textContent = count === 1 ? ' time' : ' times';
    if (animate) {
      countEl.classList.remove('pop');
      void countEl.offsetWidth;
      countEl.classList.add('pop');
    }
  }

  // Soft click sound (created on first interaction, as iOS requires)
  let ctx;
  function click() {
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(90, t + 0.08);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.1);
    } catch (e) {}
  }

  btn.addEventListener('click', () => {
    count++;
    localStorage.setItem(KEY, String(count));
    render(true);
    click();
    if (navigator.vibrate) navigator.vibrate(10);
  });

  render(false);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
