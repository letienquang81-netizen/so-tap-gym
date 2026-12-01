// Logic thuần cho Giai đoạn 2: mục tiêu ăn uống, trung bình tuần, thống kê, gợi ý điều chỉnh.
// Có test trong tests.html.
(function (G) {
  const { num, addDays, parse, ymd } = G.L;
  const fmtN = (n, d = 1) => n.toLocaleString('vi-VN', { maximumFractionDigits: d });

  /** Thanh tiến độ calo / đạm / bước so với mục tiêu [thấp, cao]. */
  function meterInfo(k, v, targets) {
    const [a, b, u] = (targets || G.TARGETS)[k];
    const n = num(v) || 0;
    let txt;
    if (n < a) txt = 'còn ' + fmtN(a - n, 0) + ' ' + u;
    else if (n <= b) txt = 'đạt mục tiêu';
    else txt = 'vượt ' + fmtN(n - b, 0) + ' ' + u;
    return { n, lo: a, hi: b, unit: u, pct: Math.min(100, n / b * 100), ok: n >= a && n <= b, over: n > b, txt };
  }

  /** Thứ hai của tuần chứa ngày d. */
  function weekKey(d) { const x = parse(d); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return ymd(x); }

  const datesWith = (days, f) => Object.keys(days).sort().filter(d => num((days[d] || {})[f]) != null);

  /** Trung bình theo tuần (tuần bắt đầu thứ 2) của trường f, n tuần gần nhất có dữ liệu. */
  function weeklyAvg(days, f, n = 12) {
    const g = {};
    for (const d of datesWith(days, f)) (g[weekKey(d)] = g[weekKey(d)] || []).push(num(days[d][f]));
    return Object.keys(g).sort().slice(-n).map(wk => ({
      key: wk, l: wk.slice(8) + '/' + wk.slice(5, 7), count: g[wk].length,
      y: +(g[wk].reduce((s, x) => s + x, 0) / g[wk].length).toFixed(2),
    }));
  }

  /** n lần đo gần nhất của trường f. */
  function lastMeasures(days, f, n = 16) {
    return datesWith(days, f).slice(-n).map(d => ({ key: d, l: d.slice(8) + '/' + d.slice(5, 7), y: num(days[d][f]) }));
  }

  /** Số buổi đã tập 7 / 28 ngày qua (tính cả hôm nay) và trung bình 7 ngày (chỉ các ngày có ghi). */
  function quickStats(days, today) {
    let done7 = 0, done28 = 0; const k = [], p = [], c = [];
    for (let i = 0; i < 28; i++) {
      const D = days[addDays(today, -i)];
      if (!D) continue;
      if (D.done) { done28++; if (i < 7) done7++; }
      if (i < 7) {
        if (num(D.kcal) != null) k.push(num(D.kcal));
        if (num(D.pro) != null) p.push(num(D.pro));
        if (num(D.carb) != null) c.push(num(D.carb));
      }
    }
    const avg = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null;
    return { done7, done28, kcal: avg(k), pro: avg(p), carb: avg(c) };
  }

  /** Bảng mức tạ: mỗi bài đã có hiệp ghi đủ kg + số lần → mức gần nhất, cao nhất, ngày gần nhất. */
  function liftTable(days, plan) {
    plan = plan || G.PLAN;
    const rows = [];
    const ds = Object.keys(days).sort();
    for (const t of G.ORDER) for (const ex of plan[t].ex) {
      if (!ex.inc) continue;
      let best = null, last = null, ld = '';
      for (const d of ds) {
        const w = ((days[d] || {}).w || {})[ex.id];
        if (!w) continue;
        let dayMax = null;
        for (const st of w) {
          const kg = st && num(st[0]);
          if (kg != null && num(st[1]) != null && (dayMax == null || kg > dayMax)) dayMax = kg;
        }
        if (dayMax != null) { last = dayMax; ld = d; if (best == null || dayMax > best) best = dayMax; }
      }
      if (last != null) rows.push({ ex, last, best, date: ld });
    }
    return rows;
  }

  /**
   * Quy tắc điều chỉnh: 3 tuần liền cân nặng TB tuần không giảm → gợi ý.
   * - Cân nặng: TB tuần vừa xong (tuần trước tuần hiện tại) ≥ TB tuần cách đó 3 tuần.
   * - Nếu có 2 lần đo % mỡ cách nhau ≥ 21 ngày và % mỡ đang giảm → không gợi ý
   *   (cân đứng mà mỡ giảm = đang lên cơ, đúng hướng).
   * Trả null nếu chưa đủ dữ liệu hoặc vẫn đang giảm.
   */
  function adjustHint(days, today) {
    const w3 = addDays(weekKey(today), -7), w0 = addDays(w3, -21);
    const wk = {};
    for (const x of weeklyAvg(days, 'wt', 1000)) wk[x.key] = x.y;
    if (wk[w3] == null || wk[w0] == null) return null;
    if (wk[w3] < wk[w0]) return null;
    const bs = datesWith(days, 'bf').filter(d => d <= today);
    const now = bs[bs.length - 1];
    const then = now && bs.filter(d => d <= addDays(now, -21)).pop();
    if (then && num(days[now].bf) < num(days[then].bf)) return null;
    return {
      wt: [wk[w0], wk[w3]],
      txt: `3 tuần liền cân chưa giảm: TB tuần ${fmtN(wk[w0])} → ${fmtN(wk[w3])} kg. ` +
        'Thử bớt 150–200 kcal/ngày (chủ yếu bớt tinh bột), giữ nguyên đạm.',
    };
  }

  G.M = { fmtN, meterInfo, weekKey, weeklyAvg, lastMeasures, quickStats, liftTable, adjustHint };
})(window.GL = window.GL || {});
