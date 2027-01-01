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

const DS = {
    'nen-dem': [() => C.nen('dem'), 840, 1680, .86], 'nen-ngay': [() => C.nen('ngay'), 840, 1680, .86],
    'nen-chieu': [() => C.nen('chieu'), 840, 1680, .86], 'nen-sanh': [() => C.nen('dem', { khongLo: true }), 840, 1680, .86],
    noi: [C.noi, 360, 300], lua: [C.lua, 300, 180], 'den-long': [C.denLong, 160, 240],
    'soi-dau': [() => N.svg(520, 520, N.soi(), '0 0 400 400'), 520, 520],
    'soi-bong': [() => N.svg(520, 520, N.soi({ bong: true }), '0 0 400 400'), 520, 520],
    'the-soi': [C.theSoi, 600, 900], 'the-boi': [() => C.theDan('ba', 31), 600, 900], 'the-dan': [() => C.theDan('chu', 41), 600, 900]
};
for (const k of N.CHIN) {
    DS['n-' + k] = [() => nguoiNgoi(N.DAN[k]), 300, 394];
    DS['ngu-' + k] = [() => nguoiNgoi({ ...N.DAN[k], mat: 'nham', mieng: 'mim', may: 'hien' }), 300, 394];
}

const chon = process.argv.slice(2), ten = chon.length ? chon : Object.keys(DS);
mkdirSync(RA, { recursive: true });
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const page = await browser.newPage();
for (const t of ten) {
    const [ve, w, h, chat = .9] = DS[t];
    const url = await page.evaluate(async ({ s, w, h, chat }) => {
        const anh = new Image();
        anh.src = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' }));
        await anh.decode();
        const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
        c.getContext('2d').drawImage(anh, 0, 0, w, h);
        return c.toDataURL('image/webp', chat);
    }, { s: ve(), w, h, chat });
    const buf = Buffer.from(url.split(',')[1], 'base64');
    writeFileSync(path.join(RA, t + '.webp'), buf);
    console.log(t, Math.round(buf.length / 1024) + ' KB');
}
await browser.close();
