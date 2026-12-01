// Danh sách bài tập. Sửa / thêm bài ở đây.
// Mỗi bài: id (không đổi sau khi đã ghi dữ liệu), tên, số hiệp, số lần, mốc (lần tối đa),
// nghỉ (giây), tăng (kg, 0 = không dùng tạ), đơn vị ('lần' hoặc 'giây').
(function (G) {
  const E = (id, n, s, r, top, rest, inc, u) => ({ id, n, s, r, top, rest, inc, u: u || 'lần' });

  G.PLAN = {
    push: {
      name: 'Đẩy', sub: 'Ngực · Vai · Tay sau', ex: [
        E('incline', 'Đẩy ngực tạ đơn ghế dốc', 3, '8–10', 10, 90, 2),
        E('bench', 'Đẩy ngực ghế phẳng / máy', 3, '10', 10, 90, 2),
        E('sdp', 'Đẩy vai tạ đơn ngồi', 3, '10', 10, 75, 2),
        E('lateral', 'Dang vai ngang', 3, '12–15', 15, 60, 1),
        E('fly', 'Ép ngực cáp', 2, '12–15', 15, 60, 2.5),
        E('pushdown', 'Đẩy cáp tay sau', 3, '12', 12, 45, 2.5),
        E('ohe', 'Đẩy cáp tay sau qua đầu', 2, '12', 12, 45, 2.5),
      ]
    },
    pull: {
      name: 'Kéo', sub: 'Lưng · Tay trước · Vai sau', ex: [
        E('pulldown', 'Kéo xô', 3, '8–10', 10, 90, 2.5),
        E('cablerow', 'Kéo cáp ngồi', 3, '10–12', 12, 90, 2.5),
        E('dbrow', 'Chèo tạ đơn một tay (mỗi bên)', 3, '10', 10, 75, 2),
        E('facepull', 'Face pull', 3, '15', 15, 60, 2.5),
        E('curl', 'Cuốn tay trước tạ đơn', 3, '10–12', 12, 60, 1),
        E('hammer', 'Cuốn tay búa', 2, '12', 12, 45, 1),
      ]
    },
    legs: {
      name: 'Chân + bụng', sub: 'Đùi · Mông · Bắp chân · Bụng', ex: [
        E('goblet', 'Goblet squat', 3, '8–10', 10, 120, 2.5),
        E('rdl', 'Romanian deadlift tạ đơn', 3, '10', 10, 90, 2.5),
        E('legpress', 'Đạp đùi', 3, '12', 12, 90, 5),
        E('legcurl', 'Móc đùi sau máy', 2, '12', 12, 60, 2.5),
        E('calf', 'Nhón bắp chân', 3, '15', 15, 45, 5),
        E('knee', 'Treo xà co gối', 3, '10', 10, 45, 0),
        E('plank', 'Plank', 3, '30–45', 45, 45, 0, 'giây'),
      ]
    },
    rest: { name: 'Nghỉ', sub: 'Đi bộ nhẹ, ngủ đủ, ăn đủ đạm', ex: [] },
  };

  // Thứ tự chu kỳ 4 ngày
  G.ORDER = ['push', 'pull', 'legs', 'rest'];

  // Mục tiêu hằng ngày mặc định [thấp, cao, đơn vị]. Sửa được trong tab Cài đặt.
  G.DEFAULT_TARGETS = { kcal: [2200, 2400, 'kcal'], pro: [140, 160, 'g'], steps: [8000, 10000, 'bước'] };
  // Mục tiêu đang dùng (app ghi đè từ settings.targets khi khởi động)
  G.TARGETS = JSON.parse(JSON.stringify(G.DEFAULT_TARGETS));
})(window.GL = window.GL || {});
