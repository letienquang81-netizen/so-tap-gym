// Logic thuần: BMR theo Katch–McArdle, TDEE, calo & macro cho từng ngày (tái cấu trúc cơ thể / skinny fat).
// Có test trong tests.html.
(function (G) {
  const { num } = G.L;

  // Hệ số vận động (nhân với BMR)
  const ACT = [
    [1.2, 'Ít vận động (không tập)'],
    [1.375, 'Nhẹ (tập 1–3 buổi/tuần)'],
    [1.55, 'Vừa (tập 3–5 buổi/tuần)'],
    [1.725, 'Nhiều (tập 6–7 buổi/tuần)'],
    [1.9, 'Rất nhiều (lao động nặng)'],
  ];
  const DEFAULT_ACT = 1.55;

  // Chiến lược cho skinny fat (giảm mỡ, giữ/tăng cơ cùng lúc):
  // - Ngày tập: thâm hụt 16%, nhiều tinh bột để có sức tập.
  // - Ngày nghỉ: thâm hụt 25%, bớt tinh bột.
  // - Đạm cao, cố định: 2,4 g / kg khối lượng nạc.
  // - Béo: 0,9 g / kg cân nặng ngày tập, 0,83 g / kg ngày nghỉ.
  // - Tinh bột = phần calo còn lại.
  const DEFICIT = { train: 0.16, rest: 0.25 };
  const PRO_PER_LBM = 2.4, FAT_PER_KG = { train: 0.9, rest: 0.83 };

  /** Lần ghi gần nhất (≤ ngày d) của trường f. */
  function latest(days, f, d) {
    const k = Object.keys(days).filter(x => x <= d && num((days[x] || {})[f]) != null).sort().pop();
    return k ? { v: num(days[k][f]), date: k } : null;
  }

  /**
   * Tính mục tiêu ăn cho một ngày.
   * @param wt cân nặng kg  @param bf % mỡ (vd 22)  @param act hệ số vận động
   * @param train true = ngày tập, false = ngày nghỉ
   * @returns null nếu số liệu không hợp lệ
   */
  function plan(wt, bf, act, train) {
    if (!(wt >= 30 && wt <= 250) || !(bf >= 3 && bf <= 60)) return null;
    act = ACT.some(a => a[0] === act) ? act : DEFAULT_ACT;
    const lbm = wt * (1 - bf / 100);
    const bmr = 370 + 21.6 * lbm;
    const tdee = bmr * act;
    const kcal = Math.round(tdee * (1 - (train ? DEFICIT.train : DEFICIT.rest)) / 10) * 10;
    const pro = Math.round(lbm * PRO_PER_LBM);
    const fat = Math.round(wt * (train ? FAT_PER_KG.train : FAT_PER_KG.rest));
    const carb = Math.max(0, Math.round((kcal - pro * 4 - fat * 9) / 4));
    return {
      lbm: +lbm.toFixed(1), fatKg: +(wt - lbm).toFixed(1), bmr: Math.round(bmr), tdee: Math.round(tdee),
      kcal, pro, carb, fat, train, act,
    };
  }

  // Chia đạm / tinh bột / béo cho từng bữa. Ngày tập dồn thêm tinh bột vào bữa trước tập.
  const MEALS = {
    train: [['Sáng', .25, .25, .30], ['Trưa', .30, .30, .30], ['Trước tập', .15, .20, .10], ['Tối', .30, .25, .30]],
    rest: [['Sáng', .25, .30, .30], ['Trưa', .30, .30, .30], ['Bữa phụ', .15, .10, .10], ['Tối', .30, .30, .30]],
  };

  /** Chia mục tiêu ngày p (từ plan) thành các bữa; bữa cuối nhận phần dư nên tổng luôn khớp p. */
  function meals(p) {
    const left = { pro: p.pro, carb: p.carb, fat: p.fat };
    const rows = MEALS[p.train ? 'train' : 'rest'];
    return rows.map(([name, ...share], i) => {
      const m = { name };
      ['pro', 'carb', 'fat'].forEach((k, j) => {
        m[k] = i === rows.length - 1 ? left[k] : Math.round(p[k] * share[j]);
        left[k] -= m[k];
      });
      m.kcal = m.pro * 4 + m.carb * 4 + m.fat * 9;
      return m;
    });
  }

  /** Khoảng mục tiêu cho thanh tiến độ calo / đạm. */
  const ranges = p => ({ kcal: [p.kcal - 100, p.kcal + 100, 'kcal'], pro: [p.pro, p.pro + 20, 'g'], carb: [Math.max(0, p.carb - 20), p.carb + 20, 'g'] });

  G.N = { ACT, DEFAULT_ACT, DEFICIT, PRO_PER_LBM, FAT_PER_KG, latest, plan, meals, ranges };
})(window.GL = window.GL || {});
