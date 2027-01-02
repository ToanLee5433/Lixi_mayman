// Dựng hình Sói Về Ăn Tết ra art/2d/soi/*.webp: node tools/art2d/soi.mjs [tên...]
// Chỉ cần Chromium có sẵn của Playwright; máy người chơi tải ảnh đã dựng, không phải vẽ gì.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as N from './soi-net.mjs';
import * as C from './soi-canh.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const RA = path.resolve(import.meta.dirname, '../../art/2d/soi');
const nguoiNgoi = (o) => N.svg(400, 526, N.nguoi({ ...o, ngoi: true }));

// Ông Từ giữ đình, người dẫn chuyện.
const ongTu = mieng => N.svg(400, 470, N.nguoi({ ...N.DAN.bac, ao: ['#37306b', '#17123a'], co: '#f2c14e', nep: '#f2c14e', mieng, tay: null }));
const DS = {
    'nen-dem': [() => C.nen('dem'), 840, 1680, .86], 'nen-ngay': [() => C.nen('ngay'), 840, 1680, .86],
    'nen-chieu': [() => C.nen('chieu'), 840, 1680, .86], 'nen-sanh': [() => C.nen('dem', { khongLo: true }), 840, 1680, .86],
    // các lớp cho cảnh động
    ...Object.fromEntries(['dem', 'chieu', 'ngay'].map(g => ['lop-troi-' + g, [() => C.nen(g, { lop: 'troi' }), 840, 1000, .86]])),
    ...Object.fromEntries(['dem', 'ngay'].flatMap(g => ['xa', 'giua', 'san'].map(l => [`lop-${l}-${g}`, [() => C.nen(g, { lop: l }), 840, 1680, .86]]))),
    'lop-dao': [() => C.nen('dem', { lop: 'dao' }), 420, 840],
    trang: [C.matTrang, 240, 240], 'mat-troi': [C.matTroi, 240, 240], 'ca-chep': [C.caChep, 420, 320], 'mu-tao': [C.muTao, 220, 110], 'the-lung': [C.theLung, 450, 675],
    'ong-tu': [() => ongTu('mim'), 300, 353], 'ong-tu-noi': [() => ongTu('ho'), 300, 353],
    noi: [C.noi, 360, 300], lua: [C.lua, 300, 180], 'den-long': [C.denLong, 160, 240],
    'soi-dau': [() => N.svg(520, 520, N.soi(), '0 0 400 400'), 520, 520],
    'soi-bong': [() => N.svg(520, 520, N.soi({ bong: true }), '0 0 400 400'), 520, 520],
    // thẻ vai và huy hiệu tròn cắt từ chính thẻ đó
    ...Object.fromEntries(C.VAI_THE.flatMap(v => [...(v === 'tao' ? [] : [['the-' + v, [() => C.theVai(v), 450, 675, .84]]]), ['vai-' + v, [() => C.theVai(v), 192, 192, .86, [300, 314, 222]]]])),
    'mo-go': [C.moGo, 240, 200], dui: [C.dui, 60, 160], 'quat-mo': [C.quatMo, 195, 240], 'cuon-so': [C.cuonSo, 195, 135], 'may-tao': [C.mayTao, 225, 90]
};
for (const k of N.CHIN) {
    DS['n-' + k] = [() => nguoiNgoi(N.DAN[k]), 300, 394];
    DS['chop-' + k] = [() => nguoiNgoi({ ...N.DAN[k], mat: 'nham' }), 300, 394];
    DS['so-' + k] = [() => nguoiNgoi({ ...N.DAN[k], mat: 'to', mieng: 'chu_o', may: 'lo' }), 300, 394];
    DS['ngu-' + k] = [() => nguoiNgoi({ ...N.DAN[k], mat: 'nham', mieng: 'mim', may: 'hien' }), 300, 394];
}

const chon = process.argv.slice(2), ten = chon.length ? chon : Object.keys(DS);
mkdirSync(RA, { recursive: true });
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const page = await browser.newPage();
for (const t of ten) {
    const [ve, w, h, chat = .9, cat = null] = DS[t];
    const url = await page.evaluate(async ({ s, w, h, chat, cat }) => {
        const anh = new Image();
        anh.src = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' }));
        await anh.decode();
        const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
        const x = c.getContext('2d');
        if (!cat) x.drawImage(anh, 0, 0, w, h);
        else { // huy hiệu: khoanh tròn một vùng của hình gốc
            const [cx, cy, r] = cat;
            x.beginPath(); x.arc(w / 2, h / 2, w / 2, 0, 7); x.clip(); x.drawImage(anh, cx - r, cy - r, r * 2, r * 2, 0, 0, w, h);
            x.beginPath(); x.arc(w / 2, h / 2, w / 2 - 3, 0, 7); x.lineWidth = 6; x.strokeStyle = '#f2c14e'; x.stroke();
        }
        return c.toDataURL('image/webp', chat);
    }, { s: ve(), w, h, chat, cat });
    const buf = Buffer.from(url.split(',')[1], 'base64');
    writeFileSync(path.join(RA, t + '.webp'), buf);
    console.log(t, Math.round(buf.length / 1024) + ' KB');
}
await browser.close();
