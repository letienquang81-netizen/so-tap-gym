// Danh sách bài sửa được trong app. Bản sửa lưu ở settings.plan = { push: [Ex], pull: [Ex], legs: [Ex] }.
// Ngày nào chưa sửa thì dùng danh sách mặc định trong data.js.
(function (G) {
  const DAYS = ['push', 'pull', 'legs'];
  const clone = o => JSON.parse(JSON.stringify(o));
  G.DEFAULT_PLAN = clone(G.PLAN);

  /**
   * Kiểm tra & chuẩn hoá một bài từ dữ liệu form / file.
   * @returns {{ok:true, ex} | {ok:false, error}}
   */
  function validateEx(x) {
    if (!x || typeof x !== 'object') return { ok: false, error: 'Dữ liệu bài không hợp lệ.' };
    const n = String(x.n ?? '').trim().slice(0, 60);
    if (!n) return { ok: false, error: 'Cần nhập tên bài.' };
    const int = v => { const k = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(k) ? k : NaN; };
    const s = Math.round(int(x.s)), top = Math.round(int(x.top)), rest = Math.round(int(x.rest)), inc = int(x.inc === '' ? 0 : x.inc);
    if (!(s >= 1 && s <= 10)) return { ok: false, error: 'Số hiệp từ 1 đến 10.' };
    if (!(top >= 1 && top <= 300)) return { ok: false, error: 'Mốc (lần/giây tối đa) từ 1 đến 300.' };
    if (!(rest >= 0 && rest <= 600)) return { ok: false, error: 'Thời gian nghỉ từ 0 đến 600 giây.' };
    if (!(inc >= 0 && inc <= 50)) return { ok: false, error: 'Mức tăng tạ từ 0 đến 50 kg.' };
    const u = x.u === 'giây' ? 'giây' : 'lần';
    const r = String(x.r ?? '').trim().slice(0, 20) || String(top);
    const id = /^[a-z0-9_-]{1,40}$/i.test(x.id || '') ? x.id : newId();
    return { ok: true, ex: { id, n, s, r, top, rest, inc: +inc.toFixed(2), u } };
  }

  let seq = 0;
  function newId() { return 'c' + Date.now().toString(36) + (seq++).toString(36); }

  /** Làm sạch settings.plan đọc từ file / bộ nhớ. Bỏ ngày không hợp lệ, bỏ id trùng. */
  function cleanPlan(p) {
    if (!p || typeof p !== 'object') return undefined;
    const out = {}, seen = new Set();
    for (const t of DAYS) {
      if (!Array.isArray(p[t])) continue;
      const list = [];
      for (const x of p[t].slice(0, 30)) {
        const v = validateEx(x);
        if (v.ok && !seen.has(v.ex.id)) { seen.add(v.ex.id); list.push(v.ex); }
      }
      out[t] = list;
    }
    return Object.keys(out).length ? out : undefined;
  }

  /** Áp settings.plan vào G.PLAN (sửa tại chỗ để mọi module thấy bản mới). */
  function applyPlan(settings) {
    const p = settings && settings.plan;
    for (const t of DAYS) G.PLAN[t].ex = clone(p && p[t] ? p[t] : G.DEFAULT_PLAN[t].ex);
  }

  /** Ngày t đã khác bản mặc định chưa? */
  const isCustom = (settings, t) => !!(settings && settings.plan && settings.plan[t]);

  G.P = { DAYS, validateEx, cleanPlan, applyPlan, isCustom, newId };
})(window.GL = window.GL || {});
