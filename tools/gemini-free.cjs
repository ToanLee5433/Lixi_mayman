// Private editorial tool. It only sends these fixed briefs, never site data.
// Neither this tool nor its *unreviewed* drafts are included in Hosting.
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const projectId = 'lixi-may-man';
const keyPath = /^projects\/912090490369\/locations\/global\/keys\/[a-f0-9-]{36}$/i;
const service = 'generativelanguage.googleapis.com';
const endpoint = 'https://' + service + '/v1beta/models/gemini-3.5-flash-lite:generateContent';
const ai = vm.runInNewContext(fs.readFileSync(path.join(root,'ai.js'),'utf8') + '\nTetAI');
const people = ['cả nhà', 'ông bà', 'bố mẹ', 'người thương', 'hội bạn', 'đồng nghiệp', 'thầy cô'];
const voices = ['ấm áp', 'dí dỏm, lịch sự', 'trang trọng'];
const themes = ['sum vầy','sức khỏe bình an','tài lộc','ở xa nhớ nhà','tri ân','tình bạn','nghề giáo','tình yêu'];
const defaults = [0,1,1,7,5,2,6];
const jobs = [];
function add(kind, choice, tone, brief, theme) {
    jobs.push({id:jobs.length + 1, kind, choice, tone, ...(kind === 'wish' ? {theme} : {}), brief});
}
people.forEach((name, choice) => {
    const wish = (tone, theme) => add('wish', choice, tone,
        'Chúc ' + name + ', ' + themes[theme] + ', ' + voices[tone], theme);
    voices.forEach((_, tone) => wish(tone, defaults[choice]));
    wish(0, 3);
    wish(0, 4);
});
for (const choice of [0,1]) for (let tone = 0; tone < 3; tone++) {
    add('couplet', choice, tone, 'Câu đối ' + (choice ? 7 : 5) + ' tiếng mỗi vế, ' + themes[tone]);
    add('challenge', choice, tone, 'Thử thách cho ' + (choice ? 'hội bạn' : 'cả nhà') + ' cùng ' +
        ['kể một kỷ niệm','đoán ý','diễn không lời'][tone]);
}
for (const [choice, group] of ['cả nhà','hội bạn','đồng nghiệp'].entries()) {
    voices.forEach((voice,tone) => add('invite', choice, tone, 'Mời ' + group + ' vào phòng lì xì, ' + voice));
}
const prompt = [
    'Soạn bản nháp cho biên tập viên làm bộ thiệp Tết Việt. Viết tiếng Việt tự nhiên, cụ thể, có hình ảnh đời thường, không sáo rỗng, mỗi mục khác nhau.',
    'Trả về đúng một mảng JSON, mỗi phần tử có id là số nguyên như đề bài và text là nội dung hoàn chỉnh. Không tiêu đề, đánh số, đường dẫn, thông tin cá nhân, biểu tượng, hashtag, tiền, cá cược hay hứa hẹn trúng thưởng.',
    'Lời chúc xưng hô đúng vai, có cụm chỉ người nhận y như đề, tối đa 120 ký tự. Lời mời có cụm “phòng lì xì”. Thử thách thực hiện an toàn trong 30 giây, nêu rõ nhóm. Mỗi mục một dòng, tối đa 136 ký tự.',
    'Riêng câu đối phải có đúng hai dòng ngăn cách bởi ký tự xuống dòng, đếm đúng số tiếng, hai vế đối nhau, kết thúc vế đầu thanh trắc, vế sau thanh bằng.',
    ...jobs.map(({id,brief}) => id + '. ' + brief)
].join('\n');

async function cloud(action, name) {
    const args = {
        billing: ['billing','projects','describe',projectId,'--format=json(projectId,billingEnabled,billingAccountName)'],
        list: ['services','api-keys','list','--format=json(name,displayName,restrictions)'],
        key: ['services','api-keys','get-key-string',name,'--format=json(keyString)']
    }[action];
    if (!args || (action === 'key' && !keyPath.test(name))) throw new Error('Invalid metadata');
    args.push('--quiet', '--project=' + projectId, '--verbosity=error');
    // Windows uses the gcloud.cmd launcher. Only the validated resource name
    // comes from a service. Secret output stays in the child pipe, not argv.
    const windows = process.platform === 'win32';
    const argv = windows ? ['-NoLogo','-NoProfile','-NonInteractive','-Command',
        '& gcloud.cmd ' + args.map(arg => "'" + arg + "'").join(' ') + '; exit $LASTEXITCODE'] : args;
    const result = await promisify(execFile)(windows ? 'powershell.exe' : 'gcloud', argv, {
        windowsHide:true, timeout:20000, maxBuffer:262144,
        env:{...process.env, CLOUDSDK_CORE_DISABLE_FILE_LOGGING:'true', CLOUDSDK_CORE_LOG_HTTP:'false'}
    });
    return JSON.parse(result.stdout.replace(/^\uFEFF/, ''));
}

function isFree(info) {
    return info?.projectId === projectId && info.billingEnabled === false && info.billingAccountName === '';
}
function valid(job, text) {
    if (typeof text !== 'string' || text.length < 14 || text.length > (['wish','couplet'].includes(job.kind) ? 136 : 160)) return false;
    if (!/^[\p{Script=Latin} ,.!?…“”‘’()–—\n0-9-]+$/u.test(text) ||
        /https?|www\.|(?:\d[\s.-]*){4}|AIza|bấm vào|liên kết|chuyển khoản|mật khẩu|mã otp|đặt cược|nạp tiền|trúng thưởng/iu.test(text)) return false;
    if (job.kind === 'couplet') {
        const lines = text.split('\n');
        const trac = word => /[\u0301\u0303\u0309\u0323]/u.test(word.normalize('NFD'));
        return lines.length === 2 && lines.every((line, i) => {
            const words = line.trim().split(/\s+/);
            return words.length === (job.choice ? 7 : 5) && trac(words.at(-1)) === (i === 0);
        });
    }
    if (text.includes('\n')) return false;
    const lc = text.toLowerCase();
    if (job.kind === 'wish') return lc.includes(people[job.choice]);
    if (job.kind === 'invite') return lc.includes('phòng lì xì');
    return lc.includes(job.choice ? 'hội bạn' : 'cả nhà');
}

function local(job) {
    const topic = job.kind === 'wish' && [3,4].includes(job.theme) ? themes[job.theme] : '';
    return ai.generate(topic, job).text;
}
function complete(status, suggestions = []) {
    const used = new Set();
    const items = jobs.map(job => {
        const matching = suggestions.filter(s => s?.id === job.id);
        const raw = matching.length === 1 ? matching[0].text : undefined;
        const text = typeof raw === 'string' ? raw.trim().normalize('NFC').replace(/\r\n?/g,'\n') : '';
        const keep = valid(job, text) && !used.has(text.toLowerCase());
        if (keep) used.add(text.toLowerCase());
        return {id:job.id, source:keep ? 'gemini' : 'local', text:keep ? text : local(job)};
    });
    return {status: status === 'ok' && !used.size ? 'invalid' : status, items};
}

async function draft(options = {}) {
    const get = options.cloud || cloud;
    const request = options.request || fetch;
    let key;
    try {
        if (!isFree(await get('billing'))) return complete('billing');
        const list = await get('list');
        const candidates = list.filter(k => k.displayName === 'Default Gemini Key' && keyPath.test(k.name) &&
            k.restrictions?.apiTargets?.length === 1 && k.restrictions.apiTargets[0].service === service);
        if (candidates.length !== 1) return complete('key');
        const result = await get('key', candidates[0].name);
        if (typeof result.keyString !== 'string' || !/^[A-Za-z0-9._-]{20,512}$/.test(result.keyString)) return complete('key');
        key = result.keyString;
        // Re-check immediately before sending, after key discovery. Fail closed.
        if (!isFree(await get('billing'))) return complete('billing');
    } catch { return complete('auth'); }

    const signal = AbortSignal.timeout(options.timeoutMs ?? 45000);
    try {
        const response = await request(endpoint, {
            method:'POST', redirect:'error', signal, credentials:'omit', cache:'no-store',
            headers:{ 'Content-Type':'application/json', 'x-goog-api-key':key },
            body:JSON.stringify({
                contents:[{role:'user', parts:[{text:prompt}]}],
                generationConfig:{ responseMimeType:'application/json', maxOutputTokens:8192 }
            })
        });
        if (!response.ok) {
            await response.body?.cancel();
            return complete(response.status === 429 ? 'quota' : 'http-' + response.status);
        }
        const reply = await response.json();
        const result = reply.candidates?.[0];
        if (reply.promptFeedback?.blockReason || result?.finishReason !== 'STOP' ||
            result.safetyRatings?.some(r => r.blocked) || result.citationMetadata?.citationSources?.length) return complete('blocked');
        const body = result.content.parts.filter(p => !p.thought).map(p => p.text).join('');
        if (!body || body.length > 65536 || body.includes(key)) return complete('invalid');
        const records = JSON.parse(body);
        if (!Array.isArray(records) || records.length > jobs.length) return complete('invalid');
        return complete('ok', records);
    } catch { return complete(signal.aborted ? 'timeout' : 'unavailable'); }
}

module.exports = { draft, jobs, valid, isFree };

if (require.main === module) {
    const output = path.join(root, '.firebase', 'tet-draft.json');
    draft().then(({status, items}) => {
        const count = items.filter(i => i.source === 'gemini').length;
        fs.mkdirSync(path.dirname(output), {recursive:true});
        fs.writeFileSync(output, JSON.stringify(items, null, 2) + '\n', {mode:0o600});
        console.log({status, gemini:count, local:items.length - count});
        console.log('Bản nháp riêng trong .firebase/tet-draft.json. Bộ sưu tập công khai chưa thay đổi.');
    }).catch(() => { console.error('Không thể lập bản nháp.'); process.exitCode = 1; });
}
