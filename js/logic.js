// Logic thuần (không đụng giao diện) — có test trong tests.html
(function (G) {
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parse = s => { const [a, b, c] = s.split('-').map(Number); return new Date(a, b - 1, c); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
  // Số ngày từ a đến b (dùng giờ trưa để tránh lệch do giờ mùa hè)
  const diffDays = (a, b) => Math.round((parse(b).setHours(12) - parse(a).setHours(12)) / 864e5);
  const today = () => ymd(new Date());
  const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const fmtDay = s => { const d = parse(s); return WD[d.getDay()] + ', ' + pad(d.getDate()) + '/' + pad(d.getMonth() + 1); };
  // Đọc số người dùng gõ ("22,5" hoặc "22.5"); trả null nếu trống/không hợp lệ
  const num = v => { if (v == null || String(v).trim() === '') return null; const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };

  /**
   * Loại buổi của ngày d.
   * @returns null (trước ngày bắt đầu) | 'shift' (nghỉ do lùi lịch) | 'push'|'pull'|'legs'|'rest'
   * index = (số ngày từ start đến d − số lần lùi lịch trong [start, d)) mod 4
   */
  function dayType(d, settings, order) {
    order = order || G.ORDER;
    const st = settings && settings.start;
    if (!st) return null;
    if (d < st) return null;
    const sh = (settings.shifts || []);
    if (sh.includes(d)) return 'shift';
    const before = new Set(sh.filter(x => x >= st && x < d)).size;
    const i = diffDays(st, d) - before;
    return order[((i % order.length) + order.length) % order.length];
  }

  /** Các buổi gần nhất (trước ngày `before`) có ghi số lần cho bài exid, mới nhất trước. */
  function priorSessions(exid, before, days, n) {
    const out = [];
    const ds = Object.keys(days).filter(d => d < before).sort().reverse();
    for (const d of ds) {
      const w = ((days[d] || {}).w || {})[exid];
      if (w && w.some(s => s && num(s[1]) != null)) { out.push(w); if (out.length >= n) break; }
    }
    return out;
  }

  /** Mức tạ của một buổi = mức tạ của hiệp đầu tiên có ghi kg. */
  function sessionKg(w) {
    for (const s of w) { const k = s && num(s[0]); if (k != null) return k; }
    return null;
  }

  /** Buổi "đủ lần": đủ số hiệp, mỗi hiệp ≥ mốc, và (nếu dùng tạ) mọi hiệp cùng mức kg. */
  function isFull(ex, w, kg) {
    if (w.length < ex.s) return false;
    return w.slice(0, ex.s).every(s => {
      if (!s) return false;
      const r = num(s[1]);
      if (r == null || r < ex.top) return false;
      if (ex.inc && num(s[0]) !== kg) return false;
      return true;
    });
  }

  /**
   * Gợi ý cho bài ex vào ngày d.
   * @returns {{txt:string, kg:number|null, up?:boolean}}
   */
  function advice(ex, d, days) {
    const L = priorSessions(ex.id, d, days, 2);
    if (!L.length) return { txt: 'Lần đầu: chọn mức tạ còn dư 3–4 lần.', kg: null };
    const last = L[0];
    const kg = sessionKg(last);
    const reps = last.filter(s => s && (num(s[1]) != null)).map(s => num(s[1])).join('/');
    const lt = 'Lần trước: ' + (kg != null ? fmtKg(kg) + ' kg × ' : '') + reps + ' ' + ex.u;
    if (L.length >= 2) {
      const kg2 = sessionKg(L[1]);
      if (ex.inc && kg != null && kg === kg2 && isFull(ex, L[0], kg) && isFull(ex, L[1], kg)) {
        const nk = +(kg + ex.inc).toFixed(2);
        return { txt: 'Đủ lần 2 buổi liền → hôm nay tăng lên ' + fmtKg(nk) + ' kg', kg: nk, up: true };
      }
      if (!ex.inc && isFull(ex, L[0], null) && isFull(ex, L[1], null)) {
        return { txt: 'Đủ mốc 2 buổi liền → hôm nay thử vượt mốc ' + ex.top + ' ' + ex.u, kg, up: true };
      }
    }
    return { txt: lt, kg };
  }

  const fmtKg = k => String(+k.toFixed(2)).replace('.', ',');

  G.L = { pad, ymd, parse, addDays, diffDays, today, fmtDay, num, dayType, priorSessions, sessionKg, isFull, advice, fmtKg };
})(window.GL = window.GL || {});
