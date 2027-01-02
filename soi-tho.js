// Người máy chơi thử ở luồng riêng (Web Worker) để đo cán cân bộ vai mà màn hình không khựng.
importScripts('soi-core.js?v=6', 'soi-may.js?v=3');
onmessage = e => {
    const { id, lenh, bai, soVan } = e.data;
    if (lenh === 'do') {
        const cuoi = bai.length > 12 ? 200 : soVan || 400, mocs = [40, cuoi]; // làng đông thì mỗi ván lâu hơn nhiều; số hiện dần
        let tong = null;
        for (let k = 0, moc = 0; moc < mocs.length; moc++) {
            for (; k < mocs[moc]; k++) {
                const r = SoiMay.van(bai, 7919 + k);
                tong ||= { van: 0, phe: { lang: 0, soi: 0, ho: 0, dia: 0, doi: 0, hoa: 0 }, rieng: {} };
                if (r) { tong.van++; tong.phe[r.phe]++; for (const v of r.rieng) tong.rieng[v] = (tong.rieng[v] || 0) + 1; }
                if (k === 14 || k % 20 === 19) postMessage({ id, ...SoiMay.tiLe(tong) });
            }
        }
        postMessage({ id, ...SoiMay.tiLe(tong), xong: true });
    } else if (lenh === 'can') {
        const r = SoiMay.canTu(bai, { khiThu: thu => postMessage({ id, thu }) });
        postMessage({ id, ...r, xong: true });
    }
};
