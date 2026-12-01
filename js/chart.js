// Biểu đồ đường SVG một chuỗi, chạm / rê để xem giá trị từng điểm.
(function (G) {
  const NS = 'http://www.w3.org/2000/svg';

  /**
   * @param el    khung .fig (có chiều cao cố định)
   * @param pts   [{l: nhãn trục x, y: số, tip: chữ trong ô xem}]
   * @param unit  đơn vị (kg, cm)
   */
  function lineChart(el, pts, unit) {
    const W = el.clientWidth, H = el.clientHeight;
    if (!W || !pts.length) return;
    const fmt = G.M.fmtN;
    const pl = 40, pr = 14, pt = 22, pb = 26;
    const ys = pts.map(p => p.y);
    let lo = Math.min(...ys), hi = Math.max(...ys);
    if (hi - lo < 1) { const m = (hi + lo) / 2; lo = m - .5; hi = m + .5; }
    const pad = (hi - lo) * .15; lo -= pad; hi += pad;
    const X = i => pl + (pts.length < 2 ? (W - pl - pr) / 2 : i * (W - pl - pr) / (pts.length - 1));
    const Y = v => pt + (hi - v) / (hi - lo) * (H - pt - pb);

    let s = '';
    for (let j = 0; j <= 3; j++) {
      const v = lo + (hi - lo) * j / 3;
      s += `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/>` +
        `<text x="${pl - 6}" y="${Y(v) + 4}" text-anchor="end" class="ax">${fmt(v)}</text>`;
    }
    const step = Math.ceil(pts.length / (W < 520 ? 4 : 8));
    pts.forEach((p, i) => {
      if (i % step === 0 || i === pts.length - 1) {
        // Bỏ nhãn kế cuối nếu quá sát nhãn cuối
        if (i !== pts.length - 1 && pts.length - 1 - i < step / 2) return;
        s += `<text x="${X(i)}" y="${H - 6}" text-anchor="middle" class="ax">${p.l}</text>`;
      }
    });
    s += `<polyline class="ln" points="${pts.map((p, i) => X(i) + ',' + Y(p.y)).join(' ')}"/>`;
    pts.forEach((p, i) => { s += `<circle class="dot" cx="${X(i)}" cy="${Y(p.y)}" r="4"/>`; });
    const last = pts[pts.length - 1], lx = X(pts.length - 1);
    // Nhãn điểm cuối: đặt phía không có đường đi tới (đường đi xuống → nhãn ở dưới)
    const prev = pts[pts.length - 2];
    const below = prev && prev.y > last.y;
    s += `<text x="${lx - 6}" y="${Y(last.y) + (below ? 20 : -10)}" text-anchor="end" class="lab">${fmt(last.y)} ${unit}</text>`;
    s += `<line class="xh" y1="${pt - 8}" y2="${H - pb}" x1="0" x2="0" visibility="hidden"/>` +
      `<circle class="xd" r="6" visibility="hidden"/>`;

    const first = pts[0];
    el.innerHTML = `<svg role="img" aria-label="Từ ${fmt(first.y)} đến ${fmt(last.y)} ${unit}, ${pts.length} điểm">${s}</svg><div class="tip" hidden></div>`;

    // Lớp chạm / rê chuột
    const svg = el.querySelector('svg'), tip = el.querySelector('.tip');
    const xh = svg.querySelector('.xh'), xd = svg.querySelector('.xd');
    function show(clientX) {
      const r = svg.getBoundingClientRect();
      const x = clientX - r.left;
      let i = 0, best = Infinity;
      pts.forEach((_, k) => { const d = Math.abs(X(k) - x); if (d < best) { best = d; i = k; } });
      const p = pts[i];
      xh.setAttribute('x1', X(i)); xh.setAttribute('x2', X(i)); xh.setAttribute('visibility', 'visible');
      xd.setAttribute('cx', X(i)); xd.setAttribute('cy', Y(p.y)); xd.setAttribute('visibility', 'visible');
      tip.hidden = false;
      tip.innerHTML = `<b>${fmt(p.y)} ${unit}</b><span>${p.tip || p.l}</span>`;
      const tw = tip.offsetWidth;
      tip.style.left = Math.max(0, Math.min(W - tw, X(i) - tw / 2)) + 'px';
    }
    function hide() { tip.hidden = true; xh.setAttribute('visibility', 'hidden'); xd.setAttribute('visibility', 'hidden'); }
    svg.addEventListener('pointerdown', e => show(e.clientX));
    svg.addEventListener('pointermove', e => show(e.clientX));
    svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hide(); });
  }

  G.chart = { lineChart };
})(window.GL = window.GL || {});
