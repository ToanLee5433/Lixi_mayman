// Tách từng mảng của nét vẽ SVG thành lớp riêng để nan-dat-set.py đắp nổi.
// node tools/art3d/tach-lop.cjs <thư mục tạm>
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const HoiArt = new Function(fs.readFileSync(path.join(__dirname, 'net-ve-hoi.js'), 'utf8') + ';return HoiArt')();
const nguoi = new Function(fs.readFileSync(path.join(__dirname, 'net-ve-ho-hang.js'), 'utf8') + ';return drawPerson')();
const names = [...fs.readFileSync(path.join(__dirname, 'net-ve-hoi.js'), 'utf8').matchAll(/^        ([a-z]+): `/gm)].map(m => m[1]);
const art = {};
for (const name of names) if (!['batlac', 'banquan', 'loto', 'dovui', 'but', 'phao', 'nhip'].includes(name)) art['h-' + name] = [HoiArt.svg(name), 400, 400];
for (const key of ['co', 'chu', 'bac', 'ba']) for (const mood of ['hoi', 'ung', 'gat']) art['n-' + key + '-' + mood] = [nguoi(key, mood), 400, 440];
const g = '<g stroke="#2a1410" stroke-width="4">';
art['h-bat'] = ['<svg viewBox="0 0 200 130">' + g + '<path d="M74 24c0-19 52-19 52 0" fill="#fffaf0"/><path d="M14 118C14 52 52 22 100 22s86 30 86 96c0 6-172 6-172 0Z" fill="#1d4f91"/></g><path d="M20 98q13-15 27 0t27 0 27 0 27 0 27 0 25-2" fill="none" stroke="#fffaf0" stroke-width="7"/><g fill="#fffaf0" stroke="none"><path d="M100 48l6 11 12 2-9 8 2 12-11-6-11 6 2-12-9-8 12-2Z"/><circle cx="58" cy="66" r="5"/><circle cx="142" cy="66" r="5"/></g></svg>', 640, 416];
art['h-mam'] = ['<svg viewBox="60 180 280 95">' + g + '<path d="M152 226h96l16 42H136Z" fill="#1d4f91"/><path d="M66 186h268c-4 36-62 50-134 50S70 222 66 186Z" fill="#1d4f91"/></g><path d="M92 206q18-13 36 0t36 0 36 0 36 0 36 0 34-1" fill="none" stroke="#fffaf0" stroke-width="5"/></svg>', 840, 285];
(async () => {
    const browser = await chromium.launch(), page = await browser.newPage(), index = {};
    for (const [name, [source, w, h]] of Object.entries(art)) {
        const layers = await page.evaluate(async ([source, w, h]) => {
            document.body.innerHTML = source;
            const svg = document.querySelector('svg'); svg.setAttribute('width', w); svg.setAttribute('height', h); svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
            const leaves = [...svg.querySelectorAll('path,circle,ellipse,rect,line')], ink = ['rgb(43, 23, 19)', 'rgb(42, 20, 16)'], found = [];
            for (const leaf of leaves) {
                const style = getComputedStyle(leaf), width = parseFloat(style.strokeWidth);
                if (style.fill !== 'none') found.push([leaf, style.fill, true, ink.includes(style.stroke) ? width * .75 : 0]);
                if (style.stroke !== 'none' && (style.fill === 'none' || !ink.includes(style.stroke))) found.push([leaf, style.stroke, false, width]);
            }
            const done = [];
            for (const [leaf, color, filled, width] of found) {
                const copy = svg.cloneNode(true), all = [...copy.querySelectorAll('path,circle,ellipse,rect,line')];
                all.forEach((node, i) => {
                    if (leaves[i] !== leaf) return node.setAttribute('visibility', 'hidden');
                    node.setAttribute('fill', filled ? '#fff' : 'none'); node.setAttribute('stroke', width ? '#fff' : 'none'); node.setAttribute('stroke-width', width); node.setAttribute('stroke-linejoin', 'round'); node.setAttribute('stroke-linecap', 'round');
                });
                const image = new Image(); image.src = 'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(copy)); await image.decode();
                const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; canvas.getContext('2d').drawImage(image, 0, 0, w, h);
                done.push([color, canvas.toDataURL().split(',')[1]]);
            }
            return done;
        }, [source, w, h]);
        index[name] = layers.map(([color], i) => color);
        layers.forEach(([, data], i) => fs.writeFileSync(path.join(out, name + '.' + i + '.png'), Buffer.from(data, 'base64')));
    }
    fs.writeFileSync(path.join(out, 'lop.json'), JSON.stringify(index)); await browser.close();
})();
