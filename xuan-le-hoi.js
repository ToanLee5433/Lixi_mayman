// Lễ hội chùa Keo (xã Vũ Tiên, Hưng Yên) theo lịch âm. Không đụng tới trang để chạy thử được bằng node.
// Nguồn: dsvh.gov.vn/le-hoi-chua-keo-1348 (hội thu, lễ kỵ); chuakeo.com.vn (lễ khai chỉ mở đầu hội xuân).
const XuanHoi = (() => {
    const HOI = [ // ngay: [tháng âm, ngày âm]; tháng nhuận không mở hội
        { id: 'xuan', ten: 'Hội xuân chùa Keo', goi: 'mùng 4 Tết', ngay: [[1, 4]], loi: 'Mùng 4 tháng Giêng làm lễ khai chỉ, mở cửa đền Thánh. Rồi sân chùa thi chạy giải, kéo lửa nấu cơm, bắt vịt, leo cầu ngô, đánh cờ tướng.', canh: 'Sân trên web có kéo lửa nấu cơm, cầu ngô, chuồng vịt và bàn cờ; thi chạy giải chưa dựng.' },
        { id: 'ky', ten: 'Lễ kỵ Đức Thánh', goi: 'ngày 3 tháng 6 âm', ngay: [[6, 3]], loi: 'Ngày 3 tháng 6 âm lịch, chùa làm lễ tưởng niệm Thiền sư Không Lộ.' },
        { id: 'phuon', ten: 'Dựng phướn vào hội thu', goi: '11 tháng 9 âm', ngay: [[9, 11], [9, 12]], loi: 'Từ ngày 11 tháng 9 âm, cây phướn được dựng trước tam quan, báo hội sắp mở.' },
        { id: 'thu', ten: 'Hội thu chùa Keo', goi: '13 đến 15 tháng 9 âm', ngay: [[9, 13], [9, 14], [9, 15]], loi: 'Hội nhớ Thiền sư Không Lộ, sinh ngày 14 tháng 9: rước kiệu, long đình, thuyền rồng, ngựa gỗ đỏ trắng, chèo thuyền cò cốc, đêm rằm chèo cạn chầu Thánh.', canh: 'Sân trên web mới dựng đám rước kiệu và đôi ngựa gỗ; thuyền rồng và hội chèo chưa dựng.' }
    ];
    const hom = (iso, amLich) => { const a = amLich(iso); return a.nhuan ? null : HOI.find(h => h.ngay.some(([t, n]) => t === a.thang && n === a.ngay)) || null; };
    /** Hội lớn (xuân hoặc thu) gần nhất kể từ ngày iso, kèm ngày dương và số ngày còn lại. */
    const sapToi = (iso, amLich, cong) => { for (let i = 0; i < 400; i++) { const d = cong(iso, i), h = hom(d, amLich); if (h && (h.id === 'xuan' || h.id === 'thu')) return { ...h, iso: d, con: i }; } return null; };
    const ngayVN = iso => iso.split('-').reverse().map(Number).join('/');
    return { HOI, hom, sapToi, ngayVN, theoId: id => HOI.find(h => h.id === id) || null };
})();
if (typeof module !== 'undefined') module.exports = XuanHoi;
