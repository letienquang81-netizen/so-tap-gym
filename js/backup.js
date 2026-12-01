// Sao lưu / khôi phục JSON. Định dạng = Store:
// { days: {YYYY-MM-DD: Day}, settings: {start, shifts, targets?, plan?, remind?} }
// Nhập được dữ liệu từ bản web cũ (nút "Sao chép dữ liệu (JSON)").
(function (G) {
  const DATE = /^\d{4}-\d\d-\d\d$/;
  // waist / steps / note: không còn nhập trong app, vẫn giữ khi khôi phục dữ liệu cũ
  const FIELDS = ['wt', 'waist', 'bf', 'kcal', 'pro', 'carb', 'steps', 'note'];
  const str = v => v == null ? '' : String(v);

  /** Làm sạch một ngày: chỉ giữ các trường đã biết, ép về chuỗi như người dùng gõ. */
  function cleanDay(v) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
    const d = {};
    for (const f of FIELDS) if (v[f] != null && str(v[f]) !== '') d[f] = str(v[f]).slice(0, f === 'note' ? 2000 : 20);
    if (v.done === true) d.done = true;
    if (v.w && typeof v.w === 'object' && !Array.isArray(v.w)) {
      const w = {};
      for (const [id, sets] of Object.entries(v.w)) {
        if (!/^[a-z0-9_-]{1,40}$/i.test(id) || !Array.isArray(sets)) continue;
        w[id] = sets.slice(0, 20).map(s => Array.isArray(s) ? [str(s[0]).slice(0, 10), str(s[1]).slice(0, 10)] : ['', '']);
      }
      if (Object.keys(w).length) d.w = w;
    }
    return d;
  }

  function cleanTargets(t) {
    if (!t || typeof t !== 'object') return undefined;
    const out = {};
    for (const k of ['kcal', 'pro', 'carb']) {
      const x = t[k];
      if (Array.isArray(x) && isFinite(x[0]) && isFinite(x[1]) && +x[0] > 0 && +x[1] >= +x[0]) out[k] = [+x[0], +x[1]];
    }
    return Object.keys(out).length ? out : undefined;
  }

  /**
   * Đọc chuỗi JSON sao lưu.
   * @returns {{ok:true, data, summary:{days, from, to, sessions, hasSettings}} | {ok:false, error:string}}
   */
  function parseBackup(text) {
    let o;
    try { o = JSON.parse(String(text || '').trim().replace(/^﻿/, '')); }
    catch (e) { return { ok: false, error: 'Không đọc được: nội dung không phải JSON.' }; }
    if (!o || typeof o !== 'object' || !o.days || typeof o.days !== 'object' || Array.isArray(o.days))
      return { ok: false, error: 'Không đúng định dạng sao lưu của Sổ tập gym (thiếu "days").' };
    const days = {};
    for (const [d, v] of Object.entries(o.days)) {
      if (!DATE.test(d)) continue;
      const c = cleanDay(v);
      if (c && Object.keys(c).length) days[d] = c;
    }
    let settings = null;
    const s = o.settings;
    if (s && typeof s === 'object' && DATE.test(s.start || '')) {
      settings = { start: s.start, shifts: Array.isArray(s.shifts) ? [...new Set(s.shifts.filter(x => DATE.test(x)))].sort() : [] };
      const t = cleanTargets(s.targets);
      if (t) settings.targets = t;
      const p = G.P && G.P.cleanPlan(s.plan);
      if (p) settings.plan = p;
      if (s.remind && typeof s.remind === 'object' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s.remind.time || ''))
        settings.remind = { time: s.remind.time, before: Math.max(0, Math.min(120, s.remind.before | 0)) };
      if (G.N && G.N.ACT.some(a => a[0] === s.act)) settings.act = s.act;
      if (s.cycleV === 2) settings.cycleV = 2;
    }
    const keys = Object.keys(days).sort();
    if (!keys.length && !settings) return { ok: false, error: 'File sao lưu không có dữ liệu nào.' };
    return {
      ok: true, data: { days, settings },
      summary: { days: keys.length, from: keys[0] || null, to: keys[keys.length - 1] || null, sessions: keys.filter(d => days[d].done).length, hasSettings: !!settings },
    };
  }

  /** Gộp dữ liệu sao lưu vào S: ngày trùng thì lấy bản trong file; cài đặt thay bằng bản trong file (nếu có). */
  function mergeBackup(S, data) {
    let replaced = 0, added = 0;
    for (const [d, v] of Object.entries(data.days)) { if (S.days[d]) replaced++; else added++; S.days[d] = v; }
    if (data.settings) S.settings = data.settings;
    return { replaced, added };
  }

  /** Thay toàn bộ S bằng dữ liệu sao lưu. */
  function replaceWith(S, data) {
    S.days = data.days;
    if (data.settings) S.settings = data.settings;
  }

  function exportJson(S) { return JSON.stringify({ days: S.days, settings: S.settings, app: 'so-tap-gym', exported: new Date().toISOString() }); }

  G.B = { parseBackup, mergeBackup, replaceWith, exportJson, cleanDay, cleanTargets };
})(window.GL = window.GL || {});
