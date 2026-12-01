// Nhắc tập không cần máy chủ: tạo file lịch (.ics) cho các buổi tập sắp tới.
// iPhone thêm vào app Lịch, Lịch tự báo đúng giờ kể cả khi không mở Sổ tập.
(function (G) {
  const { addDays, dayType } = G.L;
  const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;

  // Escape chữ theo chuẩn iCalendar
  const icsText = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

  // Gập dòng dài > 75 byte (tiếng Việt có ký tự 2–3 byte)
  function fold(line) {
    const enc = new TextEncoder();
    if (enc.encode(line).length <= 75) return line;
    const out = []; let cur = '', bytes = 0;
    for (const ch of line) {
      const b = enc.encode(ch).length;
      const limit = out.length ? 74 : 75; // dòng nối có 1 dấu cách đầu
      if (bytes + b > limit) { out.push(cur); cur = ''; bytes = 0; }
      cur += ch; bytes += b;
    }
    out.push(cur);
    return out.map((s, i) => (i ? ' ' : '') + s).join('\r\n');
  }

  /**
   * Tạo nội dung .ics cho các buổi tập từ ngày `from` trong `n` ngày.
   * @param settings {start, shifts}  @param plan G.PLAN  @param time 'HH:MM' giờ địa phương
   * @param remindMin số phút báo trước (0 = đúng giờ)
   */
  function buildIcs(settings, plan, from, n, time, remindMin) {
    if (!TIME.test(time || '')) throw new Error('Giờ không hợp lệ');
    const hhmm = time.replace(':', '') + '00';
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//So tap gym//VI', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Sổ tập gym'];
    let count = 0;
    for (let i = 0; i < n; i++) {
      const d = addDays(from, i);
      const t = dayType(d, settings);
      if (!t || t === 'shift' || t === 'rest') continue;
      const P = plan[t];
      if (!P.ex.length) continue;
      const ymd = d.replace(/-/g, '');
      const mins = P.ex.reduce((m, e) => m + e.s * (e.rest / 60 + 1), 0);
      const dur = Math.max(30, Math.min(150, Math.round(mins / 15) * 15));
      L.push('BEGIN:VEVENT',
        'UID:' + ymd + '-' + t + '@so-tap-gym',
        'DTSTAMP:' + stamp,
        'DTSTART:' + ymd + 'T' + hhmm,
        'DURATION:PT' + dur + 'M',
        'SUMMARY:' + icsText('Tập ' + P.name + ' — Sổ tập gym'),
        'DESCRIPTION:' + icsText(P.sub + '\n' + P.ex.map(e => '• ' + e.n + ' ' + e.s + '×' + e.r).join('\n')),
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsText('Đến giờ tập ' + P.name),
        'TRIGGER:-PT' + Math.max(0, remindMin | 0) + 'M', 'END:VALARM',
        'END:VEVENT');
      count++;
    }
    L.push('END:VCALENDAR');
    return { ics: L.map(fold).join('\r\n') + '\r\n', count };
  }

  G.R = { buildIcs, fold, icsText, TIME };
})(window.GL = window.GL || {});
