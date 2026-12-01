// Đồng hồ nghỉ giữa hiệp: đếm theo mốc thời gian thật (không lệch khi app bị tạm dừng),
// hết giờ thì kêu "bíp" (Web Audio) và rung nếu máy hỗ trợ.
(function (G) {
  const box = document.getElementById('timer');
  const label = document.getElementById('tnum');
  let end = 0, iv = null, hideT = null, ctx = null, lock = null, fired = false;

  // iPhone chỉ cho phát âm thanh sau khi người dùng chạm → mở khoá khi bấm nút nghỉ
  function unlockAudio() {
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      const o = ctx.createOscillator(), g = ctx.createGain();
      g.gain.value = 0; o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.01);
    } catch (e) { ctx = null; }
  }
  function beep() {
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') ctx.resume();
      const t0 = ctx.currentTime;
      [0, 0.35, 0.7].forEach(dt => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = 880;
        g.gain.setValueAtTime(0.0001, t0 + dt);
        g.gain.exponentialRampToValueAtTime(0.5, t0 + dt + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.25);
        o.connect(g); g.connect(ctx.destination); o.start(t0 + dt); o.stop(t0 + dt + 0.3);
      });
    } catch (e) { }
  }
  async function keepAwake(on) {
    try {
      if (on && !lock && navigator.wakeLock) lock = await navigator.wakeLock.request('screen');
      if (!on && lock) { await lock.release(); lock = null; }
    } catch (e) { lock = null; }
  }

  function show(on) {
    box.classList.toggle('on', on);
    document.body.classList.toggle('timing', on);
    if (!on) box.classList.remove('end');
  }

  function tick() {
    const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    label.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    if (s <= 0 && !fired) {
      fired = true;
      clearInterval(iv); iv = null;
      label.textContent = 'Vào hiệp!';
      box.classList.add('end');
      beep();
      try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (e) { }
      keepAwake(false);
      clearTimeout(hideT);
      hideT = setTimeout(() => show(false), 6000);
    }
  }

  function start(sec) {
    unlockAudio();
    clearTimeout(hideT); clearInterval(iv);
    end = Date.now() + sec * 1000; fired = false;
    box.classList.remove('end');
    show(true); keepAwake(true);
    iv = setInterval(tick, 250); tick();
  }
  function add(sec) {
    if (!box.classList.contains('on')) return;
    if (fired) { start(sec); return; }
    end += sec * 1000; tick();
  }
  function stop() { clearInterval(iv); iv = null; clearTimeout(hideT); show(false); keepAwake(false); }

  document.getElementById('t15').addEventListener('click', () => add(15));
  document.getElementById('tstop').addEventListener('click', stop);
  // Quay lại app sau khi khoá màn hình → cập nhật ngay
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && iv) { tick(); keepAwake(true); }
  });

  G.timer = { start, stop };
})(window.GL = window.GL || {});
