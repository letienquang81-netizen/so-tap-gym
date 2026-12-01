// Giao diện: 3 tab Hôm nay · Tiến độ · Cài đặt
(function (G) {
  const { PLAN, L, M, B, P, R, N, store, timer } = G;
  let charts = [];
  const { num, today, addDays, fmtDay, fmtKg } = L;
  const S = store.data;
  const app = document.getElementById('app');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Tìm bài theo id trong danh sách đang dùng (có thể đã sửa)
  const findEx = id => Object.values(PLAN).flatMap(p => p.ex).find(x => x.id === id);

  if (!S.settings || !S.settings.start) { S.settings = { start: today(), shifts: [] }; store.save(); }
  if (!Array.isArray(S.settings.shifts)) S.settings.shifts = [];
  // Đặt lại chu kỳ một lần: buổi tập đầu tiên là 02/12/2026 (Ngày 1 = Đẩy), xoá các lần lùi lịch cũ
  if (S.settings.cycleV !== 2) { S.settings.start = '2026-12-02'; S.settings.shifts = []; S.settings.cycleV = 2; store.save(); }
  P.applyPlan(S.settings);

  let tab = 'today', cur = today(), seenToday = today(), msg = '';
  store.setStatusHandler(t => { msg = t; const el = document.getElementById('st'); if (el) el.textContent = t; });

  const typeOf = d => L.dayType(d, S.settings);

  // Vòng chu kỳ 4 đoạn
  function ring(t) {
    const r = 48, C = 2 * Math.PI * r, seg = C / 4, gap = 6;
    const ci = t === 'shift' ? 3 : G.ORDER.indexOf(t);
    let s = '';
    for (let i = 0; i < 4; i++) {
      const on = i === ci;
      const col = on ? (i === 3 ? '#8a9096' : '#d7263d') : '#3a3e42';
      s += `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${col}" stroke-width="${on ? 14 : 10}" stroke-dasharray="${seg - gap} ${C - seg + gap}" stroke-dashoffset="${-(i * seg) + C / 4}" stroke-linecap="round"/>`;
    }
    const lab = ci >= 0 ? 'Ngày ' + (ci + 1) + '/4' : '';
    return `<svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true">${s}<text x="60" y="60" text-anchor="middle" fill="#f3f3ee" font-family="Barlow Condensed, sans-serif" font-weight="700" font-size="22">${lab}</text><text x="60" y="78" text-anchor="middle" fill="#9da1a6" font-size="11">chu kỳ</text></svg>`;
  }

  function exComplete(ex, w) { return L.isFull(ex, w, null); }

  function vToday() {
    const d = cur, t = typeOf(d), D = store.day(d);
    const P = t === 'shift' ? PLAN.rest : (t ? PLAN[t] : null);
    const isToday = d === today();
    let h = `<div class="top"><div class="wrap"><div class="nav">
      <button class="ib" data-go="-1" aria-label="Ngày trước">‹</button>
      <b>${fmtDay(d)}${isToday ? ' · hôm nay' : ''}</b>
      <button class="ib" data-go="1" aria-label="Ngày sau">›</button>
      ${isToday ? '' : '<button class="ib sm" data-go="0">Hôm nay</button>'}</div>`;
    if (!P) h += `<h1>Chưa bắt đầu</h1><p class="sub">Ngày này nằm trước ngày bắt đầu chu kỳ (${fmtDay(S.settings.start)}).</p>`;
    else h += `<div class="hero">${ring(t)}<div><span class="tag${P.ex.length ? '' : ' rest'}">${t === 'shift' ? 'Nghỉ do lùi lịch' : (t === 'rest' ? 'Ngày nghỉ' : 'Buổi tập')}</span><h1>${P.name}</h1><p>${P.sub}</p></div></div>`;
    h += `<p class="status" id="st" role="status">${esc(msg)}</p></div></div><div class="wrap">`;

    if (P && P.ex.length) {
      P.ex.forEach((ex, idx) => {
        const w = (D.w || {})[ex.id] || [];
        const a = L.advice(ex, d, S.days);
        const ph = a.kg != null ? fmtKg(a.kg) : '';
        const done = exComplete(ex, w);
        h += `<div class="card ex${done ? ' complete' : ''}" data-card="${ex.id}"><h3><span class="t">${esc(ex.n)}<span class="check">${done ? '✓ đủ mốc' : ''}</span></span><button class="ib sm" data-pact="edit" data-from="today" data-d="${t}" data-i="${idx}" aria-label="Sửa ${esc(ex.n)}">Sửa</button></h3>
          <div class="meta">${ex.s} × ${ex.r} ${ex.u} · nghỉ ${ex.rest}s${ex.inc ? '' : ' · không cần tạ'}</div>
          <div class="hint${a.up ? ' up' : ''}">${esc(a.txt)}</div>`;
        for (let i = 0; i < ex.s; i++) {
          const s = w[i] || [];
          const r = num(s[1]);
          h += `<div class="set"><span>Hiệp ${i + 1}</span>
            <div class="fld"><input inputmode="decimal" enterkeyhint="next" data-ex="${ex.id}" data-i="${i}" data-f="0" value="${esc(s[0] ?? '')}" placeholder="${esc(ph)}" aria-label="${esc(ex.n)} hiệp ${i + 1} mức tạ"><i>kg</i></div>
            <div class="fld"><input inputmode="numeric" pattern="[0-9]*" enterkeyhint="done" class="${r != null && r >= ex.top ? 'hit' : ''}" data-ex="${ex.id}" data-i="${i}" data-f="1" value="${esc(s[1] ?? '')}" placeholder="${ex.top}" aria-label="${esc(ex.n)} hiệp ${i + 1} số ${ex.u}"><i>${ex.u === 'giây' ? 's' : 'lần'}</i></div>
            <button class="rest" data-rest="${ex.rest}" aria-label="Bắt đầu nghỉ ${ex.rest} giây">${ex.rest}s</button></div>`;
        }
        h += `</div>`;
      });
      h += `<button class="btn ghost" data-pact="add" data-from="today" data-d="${t}">+ Thêm bài vào buổi ${P.name}</button>`;
      h += `<button class="btn ${D.done ? 'done' : ''}" data-done>${D.done ? '✓ Đã hoàn thành buổi tập' : 'Đánh dấu hoàn thành buổi tập'}</button>`;
      if (d >= today()) h += `<div class="card"><p class="muted" style="margin:0 0 10px">Bận ${isToday ? 'hôm nay' : 'ngày này'}? Lùi cả chu kỳ sang ngày mai, buổi ${P.name} không bị bỏ.</p><button class="btn ghost" data-shift>Lùi lịch sang ngày mai</button></div>`;
    } else if (P) {
      h += `<div class="card"><h2>Ngày hồi phục</h2><p class="muted" style="margin:0">Không tập tạ. Đi bộ 30–45 phút, ngủ 7–8 tiếng, vẫn ăn đủ đạm.</p>${t === 'shift' ? '<br><button class="btn ghost" data-unshift>Bỏ lùi lịch</button>' : ''}</div>`;
    }
    h += `<div class="card" id="nut">${vNut()}</div>`;
    h += vBody(D);
    h += `</div>`;
    return h;
  }

  // ---------- Thẻ Cơ thể & ăn uống ----------
  const METERS = [['kcal', 'Calo', [100, 300, 500]], ['pro', 'Đạm', [10, 25, 40]], ['steps', 'Bước chân', [1000, 3000]]];

  function meterHtml(k, v) {
    const m = M.meterInfo(k, v, dayTargets());
    return `<div class="h"><span>${M.fmtN(m.n, 0)} / ${M.fmtN(m.lo, 0)}–${M.fmtN(m.hi, 0)} ${m.unit}</span><span class="${m.ok ? 'ok' : ''}">${m.ok ? '✓ ' : ''}${m.txt}</span></div>
      <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${m.hi}" aria-valuenow="${m.n}" aria-label="${k}"><div class="${m.ok ? 'ok' : ''}" style="width:${m.pct}%"></div></div>`;
  }

  function vBody(D) {
    let h = `<div class="card"><h2>Cơ thể & ăn uống</h2><div class="row2">
      <div><label class="l" for="m-wt">Cân nặng</label><div class="fld"><input id="m-wt" inputmode="decimal" data-m="wt" value="${esc(D.wt ?? '')}" placeholder="${esc(lastVal('wt'))}"><i>kg</i></div></div>
      <div><label class="l" for="m-waist">Vòng bụng</label><div class="fld"><input id="m-waist" inputmode="decimal" data-m="waist" value="${esc(D.waist ?? '')}" placeholder="${esc(lastVal('waist'))}"><i>cm</i></div></div>
      <div><label class="l" for="m-bf">Mỡ cơ thể</label><div class="fld"><input id="m-bf" inputmode="decimal" data-m="bf" value="${esc(D.bf ?? '')}" placeholder="${esc(lastVal('bf'))}"><i>%</i></div></div></div>
      <p class="muted" style="margin:6px 0 0">Cân sau khi thức dậy. Vòng bụng đo ngang rốn, 2 tuần/lần. % mỡ đo bằng InBody hoặc thước kẹp, 2–4 tuần/lần. Số mờ là lần ghi trước.</p>`;
    for (const [k, l, q] of METERS) {
      h += `<div class="meter"><label class="l" for="m-${k}">${l}</label>
        <div class="fld"><input id="m-${k}" inputmode="numeric" pattern="[0-9]*" data-m="${k}" value="${esc(D[k] ?? '')}"><i>${dayTargets()[k][2]}</i></div>
        <div id="mt-${k}">${meterHtml(k, D[k])}</div>
        <div class="quick">${q.map(x => `<button data-plus="${k}" data-v="${x}">+${M.fmtN(x, 0)}</button>`).join('')}</div></div>`;
    }
    h += `<label class="l" for="m-note">Ghi chú</label><input id="m-note" class="note" data-m="note" value="${esc(D.note ?? '')}" placeholder="Ngủ, cảm giác, đau mỏi…"></div>`;
    return h;
  }

  // ---------- Ăn hôm nay (Katch–McArdle) ----------
  const isTrain = d => ['push', 'pull', 'legs'].includes(typeOf(d));
  const act = () => S.settings.act || N.DEFAULT_ACT;
  const fc = n => String(n).replace('.', ',');

  function nutPlan(d) {
    const w = N.latest(S.days, 'wt', d), b = N.latest(S.days, 'bf', d);
    return { w, b, p: w && b ? N.plan(w.v, b.v, act(), isTrain(d)) : null };
  }

  // Mục tiêu cho thanh tiến độ: calo & đạm tự tính khi đã có cân nặng + % mỡ
  function dayTargets() {
    const { p } = nutPlan(cur);
    return p ? { ...G.TARGETS, ...N.ranges(p) } : G.TARGETS;
  }

  function vNut() {
    const { w, b, p } = nutPlan(cur);
    const f = n => M.fmtN(n, 0), f1 = n => M.fmtN(n, 1);
    const when = x => x.date === cur ? 'hôm nay' : fmtDay(x.date);
    let h = `<h2>Ăn ${cur === today() ? 'hôm nay' : 'ngày này'}</h2>`;
    if (!p) {
      const miss = [!w && 'cân nặng', !b && '% mỡ cơ thể'].filter(Boolean).join(' và ');
      if (miss) h += `<p class="muted" style="margin:0">Nhập <b>${miss}</b> ở thẻ "Cơ thể & ăn uống" bên dưới để tính calo, đạm, tinh bột theo công thức Katch–McArdle.</p>`;
      else h += `<p class="muted" style="margin:0">Số liệu chưa hợp lệ: cân nặng 30–250 kg, % mỡ 3–60%.</p>`;
      return h;
    }
    h += `<p class="muted" style="margin:0 0 6px">${p.train ? 'Ngày tập: ăn hơi thiếu, nhiều tinh bột để có sức tập.' : 'Ngày nghỉ: bớt tinh bột, giữ nguyên đạm.'}</p>
      <div class="kcal"><span class="num">${f(p.kcal)}</span> kcal</div>
      <div class="macros">
        <div class="mac"><div class="num">${f(p.pro)}<small> g</small></div><b>Đạm</b><small>${f(p.pro * 4)} kcal</small></div>
        <div class="mac"><div class="num">${f(p.carb)}<small> g</small></div><b>Tinh bột</b><small>${f(p.carb * 4)} kcal</small></div>
        <div class="mac"><div class="num">${f(p.fat)}<small> g</small></div><b>Chất béo</b><small>${f(p.fat * 9)} kcal</small></div>
      </div>
      <p class="muted" style="margin:10px 0 0">Theo cân ${f1(w.v)} kg (${when(w)}) · mỡ ${f1(b.v)}% (${when(b)}).</p>
      <label class="l" for="act" style="margin-top:12px">Mức vận động</label>
      <select id="act">${N.ACT.map(([v, l]) => `<option value="${v}"${v === p.act ? ' selected' : ''}>${fc(v)} · ${l}</option>`).join('')}</select>`;
    return h;
  }

  // Vẽ lại thẻ "Ăn hôm nay" và thanh calo/đạm khi đổi cân nặng, % mỡ hay mức vận động
  function refreshNut() {
    const el = document.getElementById('nut');
    if (!el) return;
    el.innerHTML = vNut();
    const D = store.day(cur);
    for (const k of ['kcal', 'pro']) { const m = document.getElementById('mt-' + k); if (m) m.innerHTML = meterHtml(k, D[k]); }
  }

  // Lần đo gần nhất trước ngày đang xem (gợi ý mờ trong ô)
  function lastVal(f) {
    const d = Object.keys(S.days).filter(x => x < cur && num(S.days[x][f]) != null).sort().pop();
    return d ? S.days[d][f] : '';
  }

  // ---------- Tab Tiến độ ----------
  function vProg() {
    const t = today();
    const q = M.quickStats(S.days, t);
    const show = v => v == null ? '–' : M.fmtN(v, 0);
    const wk = M.weeklyAvg(S.days, 'wt', 12);
    const ws = M.lastMeasures(S.days, 'waist', 16);
    const curWk = wk.length && wk[wk.length - 1].key === M.weekKey(t) ? wk[wk.length - 1] : null;
    const adj = M.adjustHint(S.days, t);
    const lifts = M.liftTable(S.days);

    let h = `<div class="top"><div class="wrap"><h1>Tiến độ</h1><p class="sub">Vòng bụng và mức tạ nói thật hơn cân nặng.</p></div></div><div class="wrap">`;
    if (adj) h += `<div class="card adjust"><h2>Gợi ý điều chỉnh</h2><p>${esc(adj.txt)}</p></div>`;
    h += `<div class="card"><div class="stats">
      <div class="stat"><div class="num">${q.done7}</div><small>buổi tập 7 ngày qua</small></div>
      <div class="stat"><div class="num">${q.done28}</div><small>buổi tập 4 tuần qua</small></div>
      <div class="stat"><div class="num">${curWk ? M.fmtN(curWk.y) : '–'}</div><small>kg TB tuần này</small></div>
      <div class="stat"><div class="num">${show(q.pro)}</div><small>g đạm TB/ngày</small></div>
      <div class="stat"><div class="num">${show(q.kcal)}</div><small>kcal TB/ngày</small></div>
      <div class="stat"><div class="num">${show(q.steps)}</div><small>bước TB/ngày</small></div>
      </div><p class="muted" style="margin:10px 0 0">Trung bình 7 ngày, chỉ tính ngày có ghi.</p></div>`;

    h += `<div class="card"><h2>Cân nặng trung bình tuần</h2>`;
    if (wk.length > 1) {
      // So 2 tuần đã xong gần nhất (tuần hiện tại chưa đủ ngày cân nên dễ lệch)
      const done = wk.filter(x => x.key < M.weekKey(t));
      const n = done.length, a = done[n - 2], b = done[n - 1];
      const line = n >= 2 && L.diffDays(a.key, b.key) === 7
        ? `Tuần vừa xong: ${b.y - a.y > 0 ? '+' : ''}${M.fmtN(b.y - a.y, 2)} kg so với tuần trước đó`
        : 'Cần 2 tuần liền có cân để so sánh';
      h += `<p class="muted" style="margin:0 0 8px">${line} · mục tiêu −0,25 đến −0,5 kg/tuần</p><div class="fig" data-chart="wt"></div>`;
    } else h += `<p class="empty">Cân mỗi sáng ít nhất 2 tuần để thấy xu hướng.</p>`;
    h += `</div><div class="card"><h2>Vòng bụng</h2>`;
    if (ws.length > 1) h += `<div class="fig" data-chart="waist"></div>`;
    else h += `<p class="empty">Đo vòng bụng ngang rốn mỗi 2 tuần.${ws.length ? ' Cần thêm 1 lần đo nữa.' : ''}</p>`;
    h += `</div>`;

    h += `<div class="card"><h2>Mức tạ theo bài</h2>`;
    if (lifts.length) {
      h += `<table><thead><tr><th>Bài</th><th class="r">Gần nhất</th><th class="r">Cao nhất</th><th class="r">Ngày</th></tr></thead><tbody>`;
      for (const r of lifts) h += `<tr class="${r.last === r.best ? 'pr' : ''}"><td>${esc(r.ex.n)}</td><td class="r">${fmtKg(r.last)} kg</td><td class="r best">${fmtKg(r.best)} kg</td><td class="r">${fmtDay(r.date)}</td></tr>`;
      h += `</tbody></table>`;
    } else h += `<p class="empty">Ghi buổi tập đầu tiên để bắt đầu theo dõi.</p>`;
    h += `</div></div>`;
    return h;
  }

  function drawCharts() {
    charts.forEach(o => o.disconnect()); charts = [];
    app.querySelectorAll('.fig[data-chart]').forEach(el => {
      const f = el.dataset.chart;
      const pts = f === 'wt'
        ? M.weeklyAvg(S.days, 'wt', 12).map(p => ({ ...p, tip: 'tuần ' + p.l + ' · ' + p.count + ' lần cân' }))
        : M.lastMeasures(S.days, 'waist', 16).map(p => ({ ...p, tip: fmtDay(p.key) }));
      let lastW = 0;
      const ro = new ResizeObserver(() => { if (el.clientWidth !== lastW) { lastW = el.clientWidth; G.chart.lineChart(el, pts, f === 'wt' ? 'kg' : 'cm'); } });
      ro.observe(el); charts.push(ro);
    });
  }

  // ---------- Tab Cài đặt ----------
  const TLABEL = { kcal: 'Calo', pro: 'Đạm', steps: 'Bước chân' };
  let pendingImport = null, importMsg = '';

  function applyTargets() {
    const t = S.settings.targets || {};
    for (const k of Object.keys(G.DEFAULT_TARGETS)) {
      const d = G.DEFAULT_TARGETS[k];
      G.TARGETS[k] = t[k] ? [t[k][0], t[k][1], d[2]] : d.slice();
    }
  }

  function backupAge() {
    const last = localStorage.getItem('gymlog-backup');
    if (!last) return 'Chưa sao lưu lần nào.';
    const n = L.diffDays(last, today());
    return 'Sao lưu gần nhất: ' + fmtDay(last) + (n > 0 ? ` (${n} ngày trước)` : ' (hôm nay)') + '.';
  }

  function vSet() {
    const st = S.settings, sh = st.shifts;
    const nDays = Object.keys(S.days).length;
    let h = `<div class="top"><div class="wrap"><h1>Cài đặt</h1><p class="sub">Dữ liệu chỉ nằm trên máy này. Nhớ sao lưu định kỳ.</p></div></div><div class="wrap">
      <div class="card"><h2>Chu kỳ</h2><label class="l" for="start">Ngày bắt đầu (Ngày 1 = Đẩy)</label>
      <input type="date" id="start" value="${esc(st.start)}">
      <p class="muted">Đẩy → Kéo → Chân + bụng → Nghỉ, lặp lại. Đã lùi lịch ${sh.length} lần.</p>
      ${sh.length ? '<button class="btn ghost" data-clearshift>Xoá mọi lần lùi lịch</button>' : ''}</div>`;

    h += `<div class="card"><h2>Mục tiêu hằng ngày</h2>`;
    for (const k of ['kcal', 'pro', 'steps']) {
      const [lo, hi, u] = G.TARGETS[k];
      h += `<label class="l">${TLABEL[k]} (${u})</label><div class="row2" style="margin-bottom:10px">
        <div class="fld"><input inputmode="numeric" pattern="[0-9]*" data-t="${k}" data-j="0" value="${lo}" aria-label="${TLABEL[k]} tối thiểu"><i>từ</i></div>
        <div class="fld"><input inputmode="numeric" pattern="[0-9]*" data-t="${k}" data-j="1" value="${hi}" aria-label="${TLABEL[k]} tối đa"><i>đến</i></div></div>`;
    }
    h += `<p class="muted" id="tmsg" style="margin:0 0 10px">Khi đã nhập cân nặng và % mỡ, calo và đạm tự tính mỗi ngày theo Katch–McArdle (thẻ "Ăn hôm nay"). Hai mục trên chỉ dùng khi chưa có % mỡ.</p>
      ${st.targets ? '<button class="btn ghost" data-resettargets>Về mục tiêu mặc định</button>' : ''}</div>`;

    const nEx = P.DAYS.map(t => PLAN[t].ex.length);
    const nCustom = P.DAYS.filter(t => P.isCustom(st, t)).length;
    h += `<div class="card"><h2>Bài tập</h2><p class="muted" style="margin:0 0 10px">Đẩy ${nEx[0]} bài · Kéo ${nEx[1]} bài · Chân ${nEx[2]} bài${nCustom ? ` · đã sửa ${nCustom} ngày` : ' · danh sách mặc định'}.</p>
      <button class="btn ghost" data-pact="open">Sửa danh sách bài</button></div>`;

    const rm = st.remind || { time: '18:00', before: 0 };
    h += `<div class="card"><h2>Nhắc tập</h2>
      <p class="muted" style="margin:0 0 10px">Thêm các buổi tập 8 tuần tới vào app <b>Lịch</b> của iPhone. Lịch sẽ báo đúng giờ, kể cả khi không mở Sổ tập.</p>
      <div class="row2" style="margin-bottom:12px">
        <div><label class="l" for="rtime">Giờ tập</label><input type="time" id="rtime" value="${esc(rm.time)}"></div>
        <div><label class="l" for="rbefore">Báo trước</label><select id="rbefore">${[0, 15, 30, 60].map(m => `<option value="${m}"${m === rm.before ? ' selected' : ''}>${m ? m + ' phút' : 'Đúng giờ'}</option>`).join('')}</select></div></div>
      <button class="btn" style="margin:0 0 10px" data-ics="open">Thêm vào Lịch</button>
      <button class="btn ghost" data-ics="file">Lưu file lịch (.ics)</button>
      <p class="muted" id="icsmsg" style="margin:8px 0 0">Lùi lịch hoặc đổi ngày bắt đầu thì xoá các sự kiện cũ trong Lịch và thêm lại.</p></div>`;

    h += `<div class="card"><h2>Sao lưu</h2><p class="muted" style="margin:0 0 10px">${nDays} ngày đã ghi. ${backupAge()}</p>
      <button class="btn" style="margin:0 0 10px" data-export>Lưu file sao lưu (.json)</button>
      <button class="btn ghost" data-copy>Sao chép dữ liệu (JSON)</button>
      <p class="muted" id="cpmsg" style="margin:8px 0 0">Gợi ý: chọn "Lưu vào Tệp" (iCloud Drive) để không mất khi đổi máy.</p></div>`;

    h += `<div class="card"><h2>Khôi phục</h2>`;
    if (pendingImport) {
      const s = pendingImport.summary;
      h += `<p style="margin:0 0 10px">File có <b>${s.days} ngày</b>${s.from ? ` (${fmtDay(s.from)}/${s.from.slice(0, 4)} → ${fmtDay(s.to)}/${s.to.slice(0, 4)})` : ''}, ${s.sessions} buổi đã hoàn thành${s.hasSettings ? ', kèm cài đặt chu kỳ' : ''}.</p>
        <button class="btn" style="margin:0 0 10px" data-merge>Gộp vào dữ liệu hiện tại</button>
        <button class="btn ghost" style="margin:0 0 10px" data-replace>Thay toàn bộ dữ liệu</button>
        <button class="btn ghost" data-cancelimp>Huỷ</button>
        <p class="muted" style="margin:8px 0 0">Gộp: ngày trùng sẽ lấy theo file, các ngày khác giữ nguyên.</p>`;
    } else {
      h += `<label class="btn ghost" style="display:flex;align-items:center;justify-content:center;margin:0 0 12px" for="impfile">Chọn file sao lưu…</label>
        <input type="file" id="impfile" accept=".json,application/json,text/plain" hidden>
        <label class="l" for="imp">Hoặc dán dữ liệu JSON (kể cả từ bản web cũ)</label>
        <textarea id="imp" rows="4" placeholder='{"days":{…},"settings":{…}}'></textarea>
        <button class="btn ghost" style="margin-top:10px" data-imp>Đọc dữ liệu đã dán</button>`;
    }
    h += `<p class="muted" id="impmsg" role="status" style="margin:8px 0 0">${esc(importMsg)}</p></div>`;
    h += `<p class="muted" style="text-align:center;margin:20px 0">Sổ tập gym · dữ liệu lưu cục bộ, không gửi đi đâu.</p></div>`;
    return h;
  }

  // ---------- Sửa danh sách bài ----------
  let planOpen = false, planDay = 'push', editIdx = null, planMsg = '', planFrom = null;
  const DAYNAME = { push: 'Đẩy', pull: 'Kéo', legs: 'Chân + bụng' };

  function vPlan() {
    const list = PLAN[planDay].ex;
    let h = `<div class="top"><div class="wrap"><div class="nav"><button class="ib sm" data-pact="close">‹ ${planFrom === 'today' ? 'Hôm nay' : 'Cài đặt'}</button><b></b></div>
      <h1>Sửa bài tập</h1><p class="sub">Đổi tên hay số hiệp vẫn giữ lịch sử của bài. Xoá bài chỉ ẩn khỏi lịch tập, dữ liệu cũ vẫn còn.</p></div></div><div class="wrap">
      <div class="seg" role="tablist">${P.DAYS.map(t => `<button role="tab" aria-selected="${t === planDay}" class="${t === planDay ? 'on' : ''}" data-pact="day" data-d="${t}">${DAYNAME[t]}</button>`).join('')}</div>`;
    if (planMsg) h += `<p class="muted" role="status" style="margin:10px 0 0">${esc(planMsg)}</p>`;

    if (editIdx != null) {
      const ex = editIdx >= 0 ? list[editIdx] : { n: '', s: 3, r: '10', top: 10, rest: 60, inc: 2.5, u: 'lần' };
      h += `<div class="card"><h2>${editIdx >= 0 ? 'Sửa bài' : 'Thêm bài vào ngày ' + DAYNAME[planDay]}</h2>
        <label class="l" for="pe-n">Tên bài</label><input id="pe-n" class="note" value="${esc(ex.n)}" maxlength="60" placeholder="VD: Đẩy ngực máy">
        <div class="row2" style="margin-top:10px">
          <div><label class="l" for="pe-s">Số hiệp</label><input id="pe-s" inputmode="numeric" pattern="[0-9]*" value="${ex.s}"></div>
          <div><label class="l" for="pe-r">Số lần (hiển thị)</label><input id="pe-r" class="note" value="${esc(ex.r)}" placeholder="8–10"></div>
          <div><label class="l" for="pe-top">Mốc để tính "đủ"</label><input id="pe-top" inputmode="numeric" pattern="[0-9]*" value="${ex.top}"></div>
          <div><label class="l" for="pe-u">Đơn vị</label><select id="pe-u"><option value="lần"${ex.u === 'lần' ? ' selected' : ''}>lần</option><option value="giây"${ex.u === 'giây' ? ' selected' : ''}>giây</option></select></div>
          <div><label class="l" for="pe-rest">Nghỉ (giây)</label><input id="pe-rest" inputmode="numeric" pattern="[0-9]*" value="${ex.rest}"></div>
          <div><label class="l" for="pe-inc">Tăng tạ (kg)</label><input id="pe-inc" inputmode="decimal" value="${String(ex.inc).replace('.', ',')}"></div>
        </div>
        <p class="muted" style="margin:8px 0 4px">Tăng tạ = 0 nghĩa là bài không dùng tạ.</p>
        <p id="pemsg" role="alert" style="margin:0 0 12px;color:var(--red);font-weight:600;min-height:1.5em"></p>
        <button class="btn" style="margin:0 0 10px" data-pact="save">Lưu</button>
        <button class="btn ghost" data-pact="cancel">Huỷ</button>
        ${editIdx >= 0 ? '<button class="btn ghost danger" style="margin-top:10px" data-pact="del">Xoá bài này</button>' : ''}</div>`;
    } else {
      h += `<div class="card">`;
      if (!list.length) h += `<p class="empty">Chưa có bài nào.</p>`;
      list.forEach((ex, i) => {
        h += `<div class="pex"><div class="pinfo"><b>${esc(ex.n)}</b><small>${ex.s} × ${esc(ex.r)} ${ex.u} · nghỉ ${ex.rest}s · ${ex.inc ? '+' + String(ex.inc).replace('.', ',') + ' kg' : 'không tạ'}</small></div>
          <div class="pbtn"><button class="ib sm" data-pact="up" data-i="${i}" aria-label="Đưa ${esc(ex.n)} lên"${i ? '' : ' disabled'}>↑</button><button class="ib sm" data-pact="down" data-i="${i}" aria-label="Đưa ${esc(ex.n)} xuống"${i < list.length - 1 ? '' : ' disabled'}>↓</button><button class="ib sm" data-pact="edit" data-i="${i}">Sửa</button></div></div>`;
      });
      h += `<button class="btn" style="margin:14px 0 0" data-pact="add">+ Thêm bài</button></div>`;
      if (P.isCustom(S.settings, planDay)) h += `<button class="btn ghost" data-pact="reset">Về danh sách mặc định của ngày ${DAYNAME[planDay]}</button>`;
    }
    h += `</div>`;
    return h;
  }

  function saveList(t, list) {
    const p = S.settings.plan = S.settings.plan || {};
    p[t] = list;
    P.applyPlan(S.settings); store.save(); store.writeNow();
  }

  function planAction(ds) {
    const list = PLAN[planDay].ex.map(x => ({ ...x }));
    const i = +ds.i;
    planMsg = '';
    switch (ds.pact) {
      case 'open': planOpen = true; planFrom = null; editIdx = null; break;
      case 'close': planOpen = false; planFrom = null; editIdx = null; break;
      case 'day': planDay = ds.d; editIdx = null; break;
      case 'up': if (i > 0) { [list[i - 1], list[i]] = [list[i], list[i - 1]]; saveList(planDay, list); } break;
      case 'down': if (i < list.length - 1) { [list[i + 1], list[i]] = [list[i], list[i + 1]]; saveList(planDay, list); } break;
      case 'edit': case 'add':
        // Mở từ màn hình Hôm nay: vào thẳng form sửa/thêm của ngày đó, xong thì quay lại
        if (ds.from) { planOpen = true; planFrom = ds.from; planDay = ds.d; }
        editIdx = ds.pact === 'add' ? -1 : i; break;
      case 'cancel': editIdx = null; if (planFrom === 'today') planOpen = false; break;
      case 'reset':
        if (!confirm(`Đưa ngày ${DAYNAME[planDay]} về danh sách bài mặc định?`)) return;
        delete S.settings.plan[planDay];
        if (!Object.keys(S.settings.plan).length) delete S.settings.plan;
        P.applyPlan(S.settings); store.save(); store.writeNow();
        planMsg = 'Đã về danh sách mặc định.';
        break;
      case 'save': {
        const g = id => document.getElementById(id).value;
        const old = editIdx >= 0 ? list[editIdx] : null;
        const v = P.validateEx({ id: old ? old.id : undefined, n: g('pe-n'), s: g('pe-s'), r: g('pe-r'), top: g('pe-top'), rest: g('pe-rest'), inc: g('pe-inc'), u: g('pe-u') });
        if (!v.ok) { const m = document.getElementById('pemsg'); m.textContent = v.error; m.scrollIntoView({ block: 'center' }); return; }
        if (old) list[editIdx] = v.ex; else list.push(v.ex);
        saveList(planDay, list);
        planMsg = '✓ Đã lưu "' + v.ex.n + '".';
        editIdx = null;
        if (planFrom === 'today') { planOpen = false; msg = planMsg; }
        break;
      }
      case 'del': deleteEx(); return;
    }
    render();
    if (['open', 'close', 'day', 'edit', 'add', 'save', 'cancel'].includes(ds.pact)) scrollTo(0, 0);
  }

  function deleteEx() {
    const list = PLAN[planDay].ex.map(x => ({ ...x }));
    const ex = list[editIdx];
    if (!ex || !confirm(`Xoá "${ex.n}" khỏi ngày ${DAYNAME[planDay]}? Các lần đã ghi vẫn được giữ.`)) return;
    list.splice(editIdx, 1);
    saveList(planDay, list);
    planMsg = 'Đã xoá "' + ex.n + '".';
    editIdx = null;
    if (planFrom === 'today') { planOpen = false; msg = planMsg; }
    render(); scrollTo(0, 0);
  }

  // ---------- Nhắc tập qua app Lịch ----------
  function remindSettings() {
    const t = document.getElementById('rtime').value, b = +document.getElementById('rbefore').value;
    if (!R.TIME.test(t)) return null;
    S.settings.remind = { time: t, before: b };
    store.save(); store.writeNow();
    return S.settings.remind;
  }

  async function doIcs(mode) {
    const msg = document.getElementById('icsmsg');
    const rm = remindSettings();
    if (!rm) { msg.textContent = 'Chọn giờ tập trước.'; return; }
    const { ics, count } = R.buildIcs(S.settings, PLAN, today(), 56, rm.time, rm.before);
    if (!count) { msg.textContent = 'Không có buổi tập nào trong 8 tuần tới.'; return; }
    const name = 'lich-tap-' + today() + '.ics';
    if (mode === 'open') {
      // Safari mở file lịch → hiện bảng "Thêm tất cả" vào app Lịch
      const w = window.open('data:text/calendar;charset=utf-8,' + encodeURIComponent(ics), '_blank');
      msg.textContent = w ? `Đã mở ${count} buổi tập. Chọn "Thêm tất cả" để đưa vào Lịch.`
        : 'Không mở được. Dùng nút "Lưu file lịch", rồi mở file trong app Tệp.';
      return;
    }
    const file = new File([ics], name, { type: 'text/calendar' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Lịch tập' }); msg.textContent = `Đã tạo ${count} buổi tập. Mở file trong app Tệp để thêm vào Lịch.`; return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    msg.textContent = `Đã tạo file ${name} (${count} buổi tập).`;
  }

  function markBackedUp() { try { localStorage.setItem('gymlog-backup', today()); } catch (e) { } }

  async function doExport() {
    store.writeNow();
    const json = B.exportJson(S);
    const name = 'so-tap-gym-' + today() + '.json';
    const msg = document.getElementById('cpmsg');
    const file = new File([json], name, { type: 'application/json' });
    // iPhone: mở bảng Chia sẻ → "Lưu vào Tệp"
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Sao lưu Sổ tập gym' }); markBackedUp(); render(); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    markBackedUp();
    msg.textContent = 'Đã tạo file ' + name + '.';
  }

  async function doCopy() {
    store.writeNow();
    const json = B.exportJson(S);
    const msg = document.getElementById('cpmsg');
    try {
      await navigator.clipboard.writeText(json);
      markBackedUp();
      msg.textContent = 'Đã sao chép. Dán vào Ghi chú hoặc gửi cho chính bạn để cất giữ.';
    } catch (e) {
      msg.textContent = 'Không sao chép tự động được. Dữ liệu đã đặt vào ô bên dưới, hãy chọn hết và sao chép.';
      const t = document.getElementById('imp');
      if (t) { t.value = json; t.focus(); t.select(); }
    }
  }

  function readImport(text) {
    const r = B.parseBackup(text);
    if (!r.ok) { pendingImport = null; importMsg = r.error; }
    else { pendingImport = r; importMsg = ''; }
    render();
    const el = document.querySelector('[data-merge]') || document.getElementById('impmsg');
    if (el) el.scrollIntoView({ block: 'center' });
  }

  function finishImport(replace) {
    if (!pendingImport) return;
    if (replace && !confirm('Thay toàn bộ? Mọi dữ liệu hiện có trên máy sẽ bị xoá và thay bằng file sao lưu.')) return;
    const n = pendingImport.summary.days;
    if (replace) B.replaceWith(S, pendingImport.data); else B.mergeBackup(S, pendingImport.data);
    if (!Array.isArray(S.settings.shifts)) S.settings.shifts = [];
    applyTargets(); P.applyPlan(S.settings);
    store.save(); store.writeNow();
    pendingImport = null;
    importMsg = `✓ Đã khôi phục ${n} ngày.`;
    render();
  }

  function render() {
    app.innerHTML = planOpen ? vPlan() : tab === 'today' ? vToday() : tab === 'prog' ? vProg() : vSet();
    drawCharts();
    document.querySelectorAll('#tabs button').forEach(b => {
      const on = b.dataset.tab === tab;
      b.classList.toggle('on', on);
      b.setAttribute('aria-current', on ? 'page' : 'false');
    });
  }

  // Cập nhật dấu ✓ của thẻ bài mà không vẽ lại cả trang (giữ bàn phím mở)
  function refreshCard(exid) {
    const ex = findEx(exid);
    const card = app.querySelector(`[data-card="${exid}"]`);
    if (!ex || !card) return;
    const done = exComplete(ex, (store.day(cur).w || {})[exid] || []);
    card.classList.toggle('complete', done);
    card.querySelector('.check').textContent = done ? '✓ đủ mốc' : '';
  }

  app.addEventListener('input', e => {
    const el = e.target;
    if (el.dataset.m) {
      const D = store.ensureDay(cur), k = el.dataset.m;
      D[k] = el.value;
      const m = document.getElementById('mt-' + k);
      if (m) m.innerHTML = meterHtml(k, el.value);
      if (k === 'wt' || k === 'bf') refreshNut();
      store.save();
      return;
    }
    if (!el.dataset.ex) return;
    const D = store.ensureDay(cur);
    D.w = D.w || {};
    const w = D.w[el.dataset.ex] = D.w[el.dataset.ex] || [];
    const i = +el.dataset.i;
    for (let j = 0; j <= i; j++) w[j] = w[j] || ['', ''];
    w[i][+el.dataset.f] = el.value;
    if (el.dataset.f === '1') {
      // Ghi số lần mà ô kg còn trống → tự điền mức tạ gợi ý
      const kg = el.closest('.set').querySelector('[data-f="0"]');
      if (!kg.value && el.value && num(kg.placeholder) != null) { kg.value = kg.placeholder; w[i][0] = kg.value; }
      const ex = findEx(el.dataset.ex);
      if (ex) el.classList.toggle('hit', num(el.value) != null && num(el.value) >= ex.top);
    }
    refreshCard(el.dataset.ex);
    store.save();
  });

  app.addEventListener('change', e => {
    const el = e.target;
    if (el.id === 'start' && /^\d{4}-\d\d-\d\d$/.test(el.value)) {
      S.settings.start = el.value; store.save(); store.writeNow();
    } else if (el.dataset.t) {
      // Sửa mục tiêu: kiểm tra hợp lệ rồi lưu vào settings.targets
      const k = el.dataset.t;
      const ins = app.querySelectorAll(`[data-t="${k}"]`);
      const lo = num(ins[0].value);
      let hi = num(ins[1].value);
      // Nâng "từ" vượt "đến" → đẩy "đến" lên, giữ nguyên khoảng cách cũ
      if (el.dataset.j === '0' && lo != null && hi != null && lo > hi) {
        hi = lo + (G.TARGETS[k][1] - G.TARGETS[k][0]);
        ins[1].value = hi;
      }
      const msg = document.getElementById('tmsg');
      if (lo == null || hi == null || lo <= 0 || hi < lo) {
        msg.textContent = `${TLABEL[k]}: số "từ" phải lớn hơn 0 và không lớn hơn số "đến".`;
        ins[0].value = G.TARGETS[k][0]; ins[1].value = G.TARGETS[k][1];
        return;
      }
      const t = S.settings.targets = S.settings.targets || {};
      const d = G.DEFAULT_TARGETS[k];
      if (lo === d[0] && hi === d[1]) delete t[k]; else t[k] = [lo, hi];
      if (!Object.keys(t).length) delete S.settings.targets;
      applyTargets(); store.save(); store.writeNow();
      msg.textContent = `✓ Đã lưu mục tiêu ${TLABEL[k].toLowerCase()}: ${M.fmtN(lo, 0)}–${M.fmtN(hi, 0)} ${d[2]}.`;
    } else if (el.id === 'act') {
      S.settings.act = +el.value; store.save(); store.writeNow(); refreshNut();
    } else if (el.id === 'rtime' || el.id === 'rbefore') {
      remindSettings();
    } else if (el.id === 'impfile' && el.files && el.files[0]) {
      const f = el.files[0];
      if (f.size > 20 * 1024 * 1024) { importMsg = 'File quá lớn, không phải file sao lưu.'; render(); return; }
      f.text().then(readImport, () => { importMsg = 'Không đọc được file.'; render(); });
    }
  });

  app.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const ds = b.dataset;
    if (ds.go != null) { const g = +ds.go; cur = g === 0 ? today() : addDays(cur, g); render(); scrollTo(0, 0); }
    else if (ds.rest) timer.start(+ds.rest);
    else if (ds.plus) {
      // Nút cộng nhanh: cộng dồn vào ô
      const k = ds.plus, D = store.ensureDay(cur);
      D[k] = String((num(D[k]) || 0) + +ds.v);
      store.save();
      document.getElementById('m-' + k).value = D[k];
      document.getElementById('mt-' + k).innerHTML = meterHtml(k, D[k]);
    }
    else if ('done' in ds) { const D = store.ensureDay(cur); D.done = !D.done; store.save(); render(); }
    else if ('shift' in ds) {
      if (!S.settings.shifts.includes(cur)) S.settings.shifts.push(cur);
      store.save(); store.writeNow(); render(); scrollTo(0, 0);
    }
    else if ('unshift' in ds) { S.settings.shifts = S.settings.shifts.filter(x => x !== cur); store.save(); store.writeNow(); render(); }
    else if (ds.pact) planAction(ds);
    else if (ds.ics) doIcs(ds.ics);
    else if ('export' in ds) doExport();
    else if ('copy' in ds) doCopy();
    else if ('imp' in ds) readImport(document.getElementById('imp').value);
    else if ('merge' in ds) finishImport(false);
    else if ('replace' in ds) finishImport(true);
    else if ('cancelimp' in ds) { pendingImport = null; importMsg = ''; render(); }
    else if ('resettargets' in ds) { delete S.settings.targets; applyTargets(); store.save(); store.writeNow(); render(); }
    else if ('clearshift' in ds) {
      if (confirm('Xoá mọi lần lùi lịch? Lịch tập sẽ tính lại như chưa từng lùi.')) { S.settings.shifts = []; store.save(); store.writeNow(); render(); }
    }
  });

  document.getElementById('tabs').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    tab = b.dataset.tab; planOpen = false; planFrom = null; editIdx = null; planMsg = ''; render(); scrollTo(0, 0);
  });

  // Mở lại app sau nửa đêm → nhảy sang ngày mới nếu đang xem "hôm nay"
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    const t = today();
    if (t !== seenToday) { if (cur === seenToday) cur = t; seenToday = t; render(); }
  });

  applyTargets();
  // Xin trình duyệt giữ dữ liệu lâu dài (giảm nguy cơ bị tự xoá)
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { }
  render();
})(window.GL = window.GL || {});
