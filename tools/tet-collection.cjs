// Convert reviewed copy to a small, static list. Data is never evaluated.
const fs = require('node:fs');
const path = require('node:path');
const { jobs, valid } = require('./gemini-free.cjs');
const prefix = 'const TetCollection = ';
const root = path.join(__dirname, '..');
const output = path.join(root, 'art', 'tet-collection.js');

function create(items) {
    if (!Array.isArray(items) || !items.length || items.length > jobs.length) throw new Error('Unexpected number of items');
    const ids = new Set(), texts = new Set();
    return items.map(({id, text}) => {
        const job = jobs.find(task => task.id === id);
        if (!job || !valid(job, text) || ids.has(id) || texts.has(text.toLowerCase())) {
            throw new Error('Invalid or duplicate suggestion ' + (Number.isInteger(id) ? id : ''));
        }
        ids.add(id);
        texts.add(text.toLowerCase());
        const {kind, choice, tone, theme} = job;
        return {kind, choice, tone, ...(kind === 'wish' ? {theme} : {}), text};
    });
}

function render(entries) {
    return prefix + '[\n    ' + entries.map(e => JSON.stringify(e)).join(',\n    ') + '\n];\n';
}

function verify() {
    const source = fs.readFileSync(output, 'utf8').replace(/\r\n/g, '\n');
    const items = JSON.parse(source.slice(prefix.length, -2));
    const records = items.map(item => {
        const job = jobs.find(j => j.kind === item.kind && j.choice === item.choice && j.tone === item.tone && j.theme === item.theme);
        return {id:job?.id, text:item.text};
    });
    if (source !== render(create(records))) throw new Error('Unexpected code in the Tết collection');
    return items.length;
}

if (require.main === module) {
    const items = JSON.parse(fs.readFileSync(path.join(root,'.firebase','tet-draft.json'), 'utf8'));
    if (process.argv[2] === '--accept') {
        const entries = create(items);
        fs.writeFileSync(output, render(entries));
        console.log('Đã cập nhật', verify(), 'mục trong bộ sưu tập cục bộ. Chưa triển khai.');
    } else {
        for (const item of items) console.log(item.id, item.source, jobs[item.id - 1]?.brief, '\n', item.text);
        console.log('Kiểm tra, sửa hoặc bỏ mục không phù hợp trong .firebase/tet-draft.json trước khi dùng --accept.');
    }
}
module.exports = {verify, create};
