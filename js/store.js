// Lưu dữ liệu trên máy (localStorage). Cấu trúc giống hệt bản web cũ:
// { days: { 'YYYY-MM-DD': Day }, settings: { start, shifts } }
(function (G) {
  const KEY = 'gymlog';
  let S = { days: {}, settings: null };
  try {
    const c = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (c && typeof c.days === 'object') S = c;
  } catch (e) { /* dữ liệu hỏng → bắt đầu trống */ }
  if (!S.days) S.days = {};

  let timer = null, pending = false, onStatus = () => {};

  function writeNow() {
    clearTimeout(timer); timer = null;
    if (!pending) return;
    pending = false;
    try { localStorage.setItem(KEY, JSON.stringify(S)); onStatus('Đã lưu'); }
    catch (e) { onStatus('Không lưu được — bộ nhớ trình duyệt đầy?'); }
  }
  // Tự lưu sau ~0,7 giây kể từ lần gõ cuối
  function save() { pending = true; clearTimeout(timer); timer = setTimeout(writeNow, 700); }

  // iPhone có thể tắt app bất cứ lúc nào khi chuyển nền → lưu ngay
  addEventListener('pagehide', writeNow);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') writeNow(); });

  G.store = {
    get data() { return S; },
    day: d => S.days[d] || {},
    ensureDay: d => S.days[d] || (S.days[d] = {}),
    save, writeNow,
    setStatusHandler: fn => { onStatus = fn; },
  };
})(window.GL = window.GL || {});
