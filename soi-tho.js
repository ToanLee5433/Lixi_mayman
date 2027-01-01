// Người máy chơi thử ở luồng riêng (Web Worker) để đo cán cân bộ vai mà màn hình không khựng.
importScripts('soi-core.js?v=3', 'soi-may.js?v=1');
onmessage = e => {
    const { id, lenh, bai, soVan } = e.data;
    if (lenh === 'do') {
        const mocs = [40, 100, soVan || 160];
        let tong = null;
        for (let k = 0, moc = 0; moc < mocs.length; moc++) {
            for (; k < mocs[moc]; k++) {
                const r = SoiMay.van(bai, 7919 + k);
                tong ||= { van: 0, phe: { lang: 0, soi: 0, ho: 0, dia: 0, doi: 0, hoa: 0 } };
                if (r) { tong.van++; tong.phe[r.phe]++; }
                if (k === 14 || k % 20 === 19) postMessage({ id, ...SoiMay.tiLe(tong) });
            }
        }
        postMessage({ id, ...SoiMay.tiLe(tong), xong: true });
    } else if (lenh === 'can') {
        const r = SoiMay.canTu(bai, { khiThu: thu => postMessage({ id, thu }) });
        postMessage({ id, ...r, xong: true });
    }
};
