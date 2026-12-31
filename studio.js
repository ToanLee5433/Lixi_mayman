// The Vietnamese model runs on the device. Only favorites are persisted.
const Studio = (() => {
    const el = id => document.getElementById('studio-' + id);
    const presets = {
        wish: {
            label: 'Lời chúc', example: 'Chúc ông bà mạnh khỏe, ấm áp', subject: 'Viết cho ai?', choices: ['Cả nhà', 'Ông bà', 'Bố mẹ', 'Người thương', 'Bạn bè', 'Đồng nghiệp', 'Thầy cô'],
            style: 'Giọng văn', tones: ['Ấm áp', 'Dí dỏm', 'Trang trọng']
        },
        couplet: {
            label: 'Câu đối', example: 'Câu đối 7 chữ về sum vầy', subject: 'Độ dài', choices: ['5 chữ mỗi vế', '7 chữ mỗi vế'],
            style: 'Chủ đề', tones: ['Sum vầy', 'Bình an', 'Tài lộc']
        },
        challenge: {
            label: 'Thử thách', example: 'Cả nhà cùng đoán ý', subject: 'Chơi cùng', choices: ['Cả nhà', 'Hội bạn'],
            style: 'Cách chơi', tones: ['Kể chuyện', 'Đoán ý', 'Diễn vui']
        },
        invite: {
            label: 'Lời mời', example: 'Mời đồng nghiệp, trang trọng', subject: 'Mời ai', choices: ['Cả nhà', 'Hội bạn', 'Đồng nghiệp'],
            style: 'Giọng văn', tones: ['Thân tình', 'Dí dỏm', 'Trang trọng']
        }
    };
    const wishes = [
        [
            'một năm nhiều bữa cơm đông đủ, nhiều buổi chiều ngồi thật lâu bên ấm trà thơm.',
            'mỗi sớm mai được nghe một tin vui, mỗi tối về luôn có người đợi cửa.',
            'bốn mùa bình an, lòng lúc nào cũng ấm như căn bếp chiều cuối năm.'
        ],
        [
            'Tết này cười nhiều hơn đếm hạt dưa, vui lâu hơn cả nồi bánh chưng chờ chín!',
            'năm mới sức khỏe đầy như mâm ngũ quả, muộn phiền mỏng như lát mứt gừng!',
            'một năm lịch đầy ngày vui, túi đầy lộc mới, điện thoại đầy hẹn đi chơi!'
        ],
        [
            'một năm mới an khang, gia đình hòa thuận, phúc lộc đủ đầy.',
            'xuân mới vạn sự hanh thông, sức khỏe dồi dào, tâm an trí sáng.',
            'năm mới trọn niềm hạnh phúc, mọi dự định tốt đẹp đều thành hiện thực.'
        ]
    ];
    const couplets = [
        [
            ['Bếp hồng thơm bánh Tết\nNhà nhỏ rộn lời xuân', 'Mai vàng khoe sắc thắm\nCon cháu đón xuân về', 'Mứt ngọt mời thân hữu\nTrà thơm đón họ hàng'],
            ['Nắng ấm hong thềm cũ\nGió lành mở lối xuân', 'Tâm an ngàn việc thuận\nNhà thuận bốn mùa vui', 'Xuân về hoa hé nụ\nTết đến én chao trời'],
            ['Lộc biếc đâm chồi mới\nMai vàng nở trước sân', 'Phúc lớn đầy sân trước\nLộc vàng ngập cửa nhà', 'Đất tốt ươm mầm phúc\nMưa xuân gọi lộc về']
        ],
        [
            ['Bếp ấm quây quần thơm bánh Tết\nNhà vui sum họp ngát hương xuân', 'Con cháu gần xa về đón Tết\nÔng bà sớm tối hưởng mùa xuân', 'Mai thắm nghiêng cành chào bạn cũ\nTrà thơm nâng chén đón xuân sang'],
            ['Gió nhẹ đưa hương qua ngõ nhỏ\nXuân êm trải nắng khắp sân nhà', 'Một mái nhà xưa tràn nắng ấm\nBốn mùa hoa mới ngát hương lành', 'Đào hé bên thềm khoe sắc thắm\nÉn về trước ngõ báo tin vui'],
            ['Tết đến muôn nhà vui đón lộc\nXuân về trăm họ rộn mừng công', 'Lộc biếc đơm cành bên cửa sổ\nMai vàng khoe sắc trước hiên nhà', 'Đất đượm mưa xuân xanh lộc biếc\nNhà đầy nắng mới sáng mai vàng']
        ]
    ];
    const games = [
        [
            'Kể về món ăn ngày Tết mà bạn nhớ nhất. Mời @ kể tiếp bằng một kỷ niệm với món ấy.',
            'Mở đầu bằng “Tết năm ấy…”. Mỗi người trong @ nối thêm đúng một câu cho tới khi câu chuyện có kết thúc vui.',
            'Kể một điều nhỏ khiến bạn thấy biết ơn trong năm qua, rồi tặng @ một lời chúc từ điều đó.'
        ],
        [
            'Hãy tả một món mứt chỉ bằng màu sắc và âm thanh khi nhai. Để @ đoán xem đó là món gì!',
            'Chọn một người cùng chơi. Cả hai đếm đến ba rồi cùng nói tên một món Tết. Thử xem @ có bao nhiêu cặp trùng ý!',
            'Nghĩ đến một thứ chỉ thấy vào dịp Tết. Cho @ ba gợi ý, mỗi gợi ý chỉ dùng hai tiếng.'
        ],
        [
            'Diễn cảnh gói một chiếc bánh chưng to bằng cái bàn. Nhờ @ đoán bạn đang làm gì.',
            'Mời @ làm theo bạn. Dùng đôi tay diễn tả một nụ mai từ lúc hé nở tới lúc rung rinh trong gió.',
            'Đóng vai phát thanh viên, đọc bản tin dự báo “mưa lì xì” cho @ vào sáng mùng Một.'
        ]
    ];
    const invites = [
        [
            'Năm mới, mời @ vào phòng lì xì nhé! Mỗi người mang theo một lời chúc, mình cùng khai xuân cho rộn ràng.',
            'Tết này dù gần hay xa, mời @ cùng ghé phòng lì xì. Hẹn nhau một chút để chúc Tết và đón lộc đầu năm nhé!',
            'Trà đã rót, mai đã nở. Mời @ vào phòng lì xì, kể nhau nghe một chuyện vui và cùng đón năm mới!'
        ],
        [
            'Loa loa! Mời @ vào phòng lì xì đầu năm. Vé vào cửa là một nụ cười thật tươi!',
            'Mứt đã hết mà cuộc vui vẫn còn! Mời @ ghé phòng lì xì, cùng mở màn năm mới bằng một tràng cười.',
            'Mời @ xông đất phòng lì xì! Mang theo một chiếc bụng no bánh chưng và một cái đầu đầy câu chúc nhé!'
        ],
        [
            'Nhân dịp đầu xuân, trân trọng mời @ cùng tham gia phòng lì xì, trao lời chúc và đón năm mới an lành.',
            'Kính mời @ cùng khai xuân tại phòng lì xì. Chúc mỗi người một năm mới an vui, hạnh phúc và thành công.',
            'Để mở đầu một năm nhiều niềm vui, xin mời @ cùng gặp gỡ và đón lộc tại phòng lì xì đầu xuân.'
        ]
    ];
    function sample(kind, choice, tone, index) {
        if (kind === 'couplet') return couplets[choice][tone][index];
        if (kind === 'wish') {
            const address = ['cả nhà mình', 'ông bà', 'bố mẹ', 'người thương', 'các bạn', 'các anh chị em đồng nghiệp', 'thầy cô'][choice];
            const start = tone === 2
                ? ['Kính chúc', 'Cháu kính chúc', 'Con kính chúc', 'Thân chúc', 'Thân chúc', 'Kính chúc', 'Em kính chúc'][choice]
                : ['Chúc', 'Cháu chúc', 'Con chúc', 'Chúc', 'Chúc', 'Chúc', 'Em chúc'][choice];
            return [start, address, wishes[tone][index]].join(' ');
        }
        const group = ['cả nhà', 'hội bạn mình', 'các anh chị em đồng nghiệp'][choice];
        return (kind === 'invite' ? invites : games)[tone][index].replace('@', group);
    }

    const paths = {
        wish: 'M3 6h18v13H3z M3 7l9 7 9-7',
        couplet: 'M3 4h7v17l-3.5-2L3 21z M14 4h7v17l-3.5-2-3.5 2z M6.5 8v5 M17.5 8v5',
        challenge: 'M6 3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3V6q0-3 3-3z M7 7h.5m9 0h.5 M12 12h.5M7 17h.5m9 0h.5',
        invite: 'M3 10l18-7-7 18-3-8-8-3z M11 13L21 3',
        star: 'M10 3q1 8 9 9-8 1-9 9-1-8-9-9 8-1 9-9z M19 1v6m-3-3h6 M20 17v4m-2-2h4',
        heart: 'M12 21C9 18 2 14 2 8a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 6-7 10-10 13z',
        copy: 'M9 8h12v13H9z M5 16H3V3h12v2',
        share: 'M12 15V3m-4 4 4-4 4 4 M5 12H3v9h18v-9h-2',
        close: 'M6 6l12 12M6 18 18 6',
        shuffle: 'M4 10a8 8 0 0 1 14-3l2 2m0-5v5h-5m5 5a8 8 0 0 1-14 3l-2-2m0 5v-5h5',
        arrow: 'M4 12h16m-6-6 6 6-6 6'
    };
    const icon = name => `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
    const blossom = `<svg class="studio-sprig" aria-hidden="true" viewBox="0 0 108 84" width="108" height="84">
        <path d="M111 9Q65 28 35 24L7 15M67 22Q87 34 88 60M89 57L101 45" fill="none" stroke="#bd5338" stroke-width="2"/>
        <path fill="#df7d54" d="M51 25Q34 40 26 31Q31 25 51 25M80 37Q62 31 66 45Q75 46 80 37"/>
        <defs><g fill="#ffaca1" stroke="#fff4cf" id="studio-plum">
            <path d="M0-5C-12-22 12-22 4-5C17-19 24 4 6 1C23 8 4 22 2 6C0 23-20 10-5 3C-24 6-17-16 0-5Z"/>
            <circle cx="1" cy="1" r="4" fill="#ffb331"/>
        </g></defs>
        <use href="#studio-plum" transform="translate(61 22) rotate(-25)"/>
        <use href="#studio-plum" transform="translate(88 54) scale(.66)"/>
        <use href="#studio-plum" transform="translate(26 21) scale(.48)"/>
        <path fill="#ffb44d" d="M47 47q1 6 7 7-6 1-7 7-1-6-7-7 6-1 7-7m22 18q1 4 5 5-4 1-5 5-1-4-5-5 4-1 5-5"/>
    </svg>`;
    const storageKey = 'lixi-studio-favorites-v1';
    const drafts = new Map();
    const previous = new Map();
    const seenSuggestions = new Set();
    let dialog, current, cardRecipient, favorites = [];

    // The optional, pre-reviewed collection contains text only. The local
    // model still chooses the recipient, tone, and topic for each request.
    function chooseSuggestion(draft) {
        if (draft.person || draft.officeGame) return draft;
        const { kind, choice, tone } = draft;
        const defaultTheme = [0, 1, 1, 7, 5, 2, 6][choice];
        const limit = kind === 'wish' || kind === 'couplet' ? 136 : 160;
        try {
            if (typeof TetCollection === 'undefined' || !Array.isArray(TetCollection)) return draft;
            for (const item of TetCollection) {
                if (item?.kind !== kind || item.choice !== choice || item.tone !== tone || item.person || item.officeGame) continue;
                if (kind === 'wish' && (item.theme ?? defaultTheme) !== (draft.theme ?? defaultTheme)) continue;
                if (typeof item.text !== 'string' || item.text.length > limit * 3) continue;
                const text = item.text.trim().normalize('NFC').replace(/\r\n?/g, '\n');
                if (!text || text.length > limit || seenSuggestions.has(text) ||
                    /[<>\u0000-\u0009\u000b-\u001f\u202a-\u202e]/u.test(text)) continue;
                if (kind === 'couplet') {
                    const lines = text.split('\n');
                    if (lines.length !== 2 || lines.some(line => line.trim().split(/\s+/u).length !== (choice ? 7 : 5))) continue;
                }
                seenSuggestions.add(text);
                if (current?.text !== text) return { ...draft, text, curated: true };
            }
        } catch { /* Unavailable or malformed optional script. Keep the on-device result. */ }
        return draft;
    }
    function sourceName(item) {
        if (item.edited === true) return 'Lời của bạn';
        if (item.curated === true) return 'Bộ sưu tập Tết';
        if (item.may === true) return 'AI viết';
        return item.ai ? 'Gợi ý trên máy' : 'Mẫu có sẵn';
    }
    function readFavorites() {
        favorites = [];
        try {
            const list = JSON.parse(localStorage.getItem(storageKey));
            if (Array.isArray(list)) favorites = list.filter(item => item && typeof item.kind === 'string' && Object.hasOwn(presets, item.kind)
                && Number.isInteger(item.choice) && presets[item.kind].choices[item.choice]
                && Number.isInteger(item.tone) && presets[item.kind].tones[item.tone]
                && typeof item.text === 'string' && item.text.length <= 160 && typeof item.ai === 'boolean').slice(0, 30);
        } catch { /* Private browsing may limit storage. */ }
    }
    function notify(message = '') { el('notice').textContent = message; }
    function syncFavorites() {
        el('count').textContent = favorites.length;
        const saved = favorites.some(item => item.text === current.text);
        el('save').setAttribute('aria-pressed', String(saved));
        el('save-label').textContent = saved ? 'Đã lưu' : 'Lưu';
    }
    function save(list) {
        if (list.length > 30) return notify('Đã lưu 30 mục. Hãy bỏ một mục cũ để lưu thêm.');
        try {
            localStorage.setItem(storageKey, JSON.stringify(list));
            favorites = list;
            syncFavorites();
            notify();
        } catch { notify('Không lưu được trên thiết bị này. Bạn có thể sao chép nội dung.'); }
    }
    function library(show) {
        notify();
        el('editor').hidden = show;
        el('collection').hidden = !show;
        el('library').setAttribute('aria-pressed', String(show));
        el('title').textContent = show ? 'Mục yêu thích' : 'Trợ lý Tết AI';
        dialog.scrollTop = 0;
        if (!show) return;
        el('empty').hidden = !!favorites.length;
        const list = el('saved');
        list.replaceChildren();
        favorites.forEach((item, i) => {
            const row = document.createElement('li');
            const pick = document.createElement('button'), remove = document.createElement('button');
            const tag = document.createElement('strong');
            tag.textContent = presets[item.kind].label + ' · ' + presets[item.kind].choices[item.choice] + ' · ' + sourceName(item);
            pick.append(tag, item.text);
            pick.onclick = () => { library(false); showDraft(item); el('text').focus(); };
            remove.className = 'round-tool';
            remove.setAttribute('aria-label', 'Bỏ lưu mục ' + (i + 1));
            remove.innerHTML = icon('close');
            remove.onclick = () => {
                save(favorites.filter(x => x !== item));
                if (favorites.includes(item)) return;
                library(true);
                (list.children[Math.min(i, favorites.length - 1)]?.lastChild || el('back')).focus();
            };
            row.append(pick, remove);
            list.append(row);
        });
    }
    function showDraft(draft, remember = true) {
        const last = drafts.get(draft.kind);
        if (remember && last && draft.text !== last.text) {
            const history = previous.get(draft.kind) || [];
            previous.set(draft.kind, [last, ...history].slice(0, 5));
        }
        el('undo').hidden = !previous.get(draft.kind)?.length;
        current = draft;
        drafts.set(draft.kind, draft);
        const { kind, choice, tone, text } = draft;
        const config = presets[kind];
        dialog.querySelectorAll('[data-studio-kind]').forEach(btn => {
            btn.setAttribute('aria-pressed', String(btn.dataset.studioKind === kind));
        });
        el('idea').placeholder = config.example;
        el('subject').textContent = config.subject;
        el('choice').replaceChildren(...config.choices.map((name, i) => new Option(name, String(i))));
        el('choice').selectedIndex = choice;
        el('style').textContent = config.style;
        dialog.querySelectorAll('[data-studio-tone]').forEach((btn, i) => {
            btn.textContent = config.tones[i];
            btn.setAttribute('aria-pressed', String(tone === i));
        });
        el('text').textContent = text;
        el('text').classList.toggle('studio-pair', kind === 'couplet');
        el('source').textContent = sourceName(draft);
        el('apply').hidden = kind === 'invite';
        el('photo').hidden = !['wish','couplet'].includes(kind);
        el('apply-label').textContent = kind === 'challenge' ? 'Chơi thử 30 giây' : 'Đưa vào thiệp';
        syncFavorites();
        notify();
    }
    function revise(editing) {
        const input = el('revision');
        el('editor').hidden = editing;
        el('library').hidden = editing;
        el('revise').hidden = !editing;
        el('title').textContent = editing ? 'Chỉnh lời' : 'Trợ lý Tết AI';
        notify();
        if (editing) {
            input.maxLength = ['wish', 'couplet'].includes(current.kind) ? 136 : 160;
            input.value = current.text;
            input.oninput();
            input.focus();
            input.setSelectionRange(input.value.length, input.value.length);
        } else {
            input.value = '';
            if (dialog.open) el('edit').focus();
        }
    }
    function local(kind, choice = 0, tone = 0) {
        const first = Math.floor(Math.random() * 3);
        let text = sample(kind, choice, tone, first);
        if (text === current?.text) text = sample(kind, choice, tone, (first + 1) % 3);
        showDraft({ kind, choice, tone, text, ai: false });
    }
    function switchTo(kind) {
        if (drafts.has(kind)) showDraft(drafts.get(kind));
        else local(kind);
    }
    let asking = 0;
    async function generate() {
        const idea = el('idea').value.trim(), before = current, mine = ++asking;
        const local = TetAI.generate(idea, current);
        if (!AiMay.bat() || AiMay.riengTu(idea) || DeLocBrain.serious(idea)) {
            showDraft(chooseSuggestion(local));
            return lookAtText();
        }
        const button = el('generate'), label = el('generate-label'), old = label.textContent;
        button.disabled = true; label.textContent = 'Đang viết…';
        const text = await write(idea, local);
        button.disabled = false; label.textContent = old;
        // Người dùng đã đổi mẫu hay đóng hộp trong lúc chờ thì thôi
        if (mine !== asking || current !== before || !dialog.open) return;
        showDraft(text ? { ...local, text, may: true } : chooseSuggestion(local));
        lookAtText();
    }
    async function write(idea, { kind, choice, tone }) {
        const config = presets[kind], limit = ['wish', 'couplet'].includes(kind) ? 136 : 160;
        const yeuCau = { loai: config.label, [config.subject]: config.choices[choice], [config.style]: config.tones[tone], yTuong: idea, banTruoc: current.text };
        const thamSo = { toiDa: limit, cauDoi: kind === 'couplet' ? (choice ? 7 : 5) : 0, thuThach: kind === 'challenge' };
        const ai = await AiMay.hoi('viet', [{ vai: 'user', chu: JSON.stringify(yeuCau).slice(0, 700) }], thamSo);
        if (typeof ai?.vanBan !== 'string') return null;
        const text = ai.vanBan.trim().normalize('NFC').replace(/\r\n?/g, '\n');
        if (!text || text.length > limit || /[<>\u0000-\u0009\u000b-\u001f\u202a-\u202e*#`]/u.test(text)) return null;
        if (kind === 'couplet') {
            const lines = text.split('\n');
            if (lines.length !== 2 || lines.some(line => line.trim().split(/\s+/u).length !== (choice ? 7 : 5))) return null;
        }
        return text;
    }
    // Đổi giọng hay đổi mẫu ở phía dưới thì kéo tờ giấy lên cho thấy chữ mới
    function lookAtText() {
        const box = el('text').getBoundingClientRect();
        if (box.top < 0 || box.bottom > window.innerHeight - 56) el('text').scrollIntoView({ block: 'nearest' });
    }
    function apply() {
        const { kind, choice, text } = current;
        dialog.close();
        if (kind === 'challenge') {
            document.querySelector(choice ? '[data-party="friends"]' : '[data-party="family"]').click();
            document.getElementById('challenge-text').textContent = text;
            Tet.open('challenge');
            return;
        }
        const recipient = document.getElementById('card-recipient');
        if (kind === 'wish' && (!recipient.value.trim() || recipient.value === cardRecipient)) {
            cardRecipient = recipient.value = TetAI.recipient(current) || presets.wish.choices[choice];
        }
        document.getElementById('card-message').value = text;
        Tet.open('card');
    }
    async function copy() {
        try {
            await navigator.clipboard.writeText(current.text);
            notify('Đã sao chép.');
        } catch {
            const range = document.createRange();
            range.selectNodeContents(el('text'));
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
            notify('Chọn Sao chép trên thiết bị để giữ nội dung.');
        }
    }
    function init() {
        if (dialog) return;
        dialog = document.createElement('dialog');
        dialog.className = 'festival-dialog';
        dialog.id = 'studio-dialog';
        dialog.setAttribute('aria-labelledby', 'studio-title');
        // This markup contains only fixed UI labels and local vector paths.
        // AI and stored content are rendered using textContent or text nodes.
        dialog.innerHTML = `
            <div class="dialog-heading">
                <h2 id="studio-title" tabindex="-1" autofocus>Trợ lý Tết AI</h2>
                <button id="studio-library" aria-pressed="false" aria-label="Mục yêu thích" title="Mục yêu thích">${icon('heart')}<span id="studio-count"></span></button>
                <button class="round-tool" id="studio-close" aria-label="Đóng">${icon('close')}</button>
            </div>
            <fieldset id="studio-editor" aria-label="Soạn nội dung">
                <div class="studio-kinds" role="group" aria-label="Loại nội dung">
                    ${Object.entries(presets).map(([kind, config]) => `<button data-studio-kind="${kind}">${icon(kind)}${config.label}</button>`).join('')}
                </div>
                <label class="studio-who"><span id="studio-subject"></span><select id="studio-choice"></select></label>
                <div class="studio-paper" aria-live="polite" aria-atomic="true">
                    ${blossom}
                    <span id="studio-source"></span>
                    <p id="studio-text" tabindex="-1"></p>
                    <div class="studio-tools">
                        <button id="studio-undo" hidden>↶ Bản trước</button>
                        <button id="studio-edit">Chỉnh lời</button>
                    </div>
                </div>
                <div class="studio-actions">
                    <button id="studio-save">${icon('heart')}<span id="studio-save-label"></span></button>
                    <button id="studio-copy">${icon('copy')}Sao chép</button>
                    <button id="studio-share">${icon('share')}Chia sẻ</button>
                </div>
                <button id="studio-apply"><span id="studio-apply-label"></span>${icon('arrow')}</button>
                <div class="studio-more">
                    <span id="studio-style"></span>
                    <div class="studio-tones" role="group" aria-labelledby="studio-style">
                        <button data-studio-tone="0"></button><button data-studio-tone="1"></button><button data-studio-tone="2"></button>
                    </div>
                    <label class="studio-idea">Ý tưởng của bạn <span>· tuỳ chọn</span>
                        <input type="text" class="input-field" maxlength="160" id="studio-idea" autocomplete="off" placeholder="VD: Chúc ông bà mạnh khỏe, ấm áp" enterkeyhint="go">
                    </label>
                    <div class="studio-create">
                        <button id="studio-local">${icon('shuffle')}Đổi mẫu</button>
                        <button id="studio-generate" aria-describedby="studio-privacy">${icon('star')}<span id="studio-generate-label">Gợi ý mới</span></button>
                    </div>
                    <p id="studio-privacy"></p>
                </div>
                <button id="studio-photo" class="text-button">Thêm lời chúc vào ảnh Tết</button>
            </fieldset>
            <div id="studio-revise" hidden>
                <label for="studio-revision">Viết thêm kỷ niệm hoặc lời nhắn riêng</label>
                <textarea id="studio-revision" class="input-field" rows="5" aria-describedby="studio-length"></textarea>
                <p id="studio-length"></p>
                <div class="studio-create">
                    <button id="studio-cancel">Huỷ</button>
                    <button id="studio-done">Dùng bản này</button>
                </div>
            </div>
            <div id="studio-collection" hidden>
                <button id="studio-back">← Quay lại soạn</button>
                <p id="studio-empty">Chưa có mục nào. Bấm trái tim dưới gợi ý bạn thích để lưu trên thiết bị này.</p>
                <ul id="studio-saved"></ul>
            </div>
            <p id="studio-notice" role="status"></p>`;
        document.body.append(dialog);
        el('privacy').replaceWith(Object.assign(AiMay.dong('AI nhận diện ý bạn ngay trên máy, kể cả khi gõ không dấu.'), { id: 'studio-privacy' }));
        el('close').onclick = () => dialog.close();
        function clearIdea() {
            el('idea').value = '';
            el('generate-label').textContent = 'Gợi ý mới';
        }
        el('idea').oninput = () => { el('generate-label').textContent = el('idea').value.trim() ? 'AI gợi ý' : 'Gợi ý mới'; };
        el('idea').onkeydown = e => {
            if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); generate(); }
        };
        dialog.onclose = () => {
            clearIdea();
            if (!el('revise').hidden) revise(false);
        };
        dialog.oncancel = event => {
            if (el('revise').hidden) return;
            event.preventDefault();
            revise(false);
        };
        el('edit').onclick = () => revise(true);
        el('cancel').onclick = () => revise(false);
        el('revision').oninput = () => {
            const input = el('revision');
            el('length').textContent = input.value.length + ' / ' + input.maxLength + ' ký tự';
            el('done').disabled = !input.value.trim() || input.value.length > input.maxLength;
        };
        el('done').onclick = () => {
            const text = el('revision').value.trim();
            if (text !== current.text) showDraft({ ...current, text, edited: true });
            revise(false);
        };
        el('undo').onclick = () => {
            const last = previous.get(current.kind)?.shift();
            if (last) {
                clearIdea();
                showDraft(last, false);
                if (el('undo').hidden) el('edit').focus();
            }
        };
        dialog.onclick = event => {
            if (event.target !== dialog) return;
            const { top, left, right, bottom } = dialog.getBoundingClientRect();
            if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
        };
        el('library').onclick = () => library(el('collection').hidden);
        el('back').onclick = () => { library(false); el('library').focus(); };
        dialog.querySelectorAll('[data-studio-kind]').forEach(button => {
            button.onclick = () => { clearIdea(); switchTo(button.dataset.studioKind); };
        });
        dialog.querySelectorAll('[data-studio-tone]').forEach(button => {
            button.onclick = () => { clearIdea(); local(current.kind, current.choice, Number(button.dataset.studioTone)); lookAtText(); };
        });
        el('choice').onchange = () => { clearIdea(); local(current.kind, el('choice').selectedIndex, current.tone); };
        el('local').onclick = () => { clearIdea(); local(current.kind, current.choice, current.tone); lookAtText(); };
        el('generate').onclick = generate;
        el('apply').onclick = apply;
        el('photo').onclick = () => { dialog.close(); Photo.open(current.text); };
        el('copy').onclick = copy;
        el('share').hidden = !navigator.share;
        el('share').onclick = async () => {
            try { await navigator.share({ text: current.text }); }
            catch (e) { if (e.name !== 'AbortError') await copy(); }
        };
        el('save').onclick = () => {
            const filtered = favorites.filter(item => item.text !== current.text);
            save(filtered.length === favorites.length ? [current, ...favorites] : filtered);
        };
    }
    function open(kind = 'wish') {
        init();
        if (document.getElementById('festival-dialog').open) Tet.close();
        readFavorites();
        library(false);
        switchTo(Object.hasOwn(presets, kind) ? kind : 'wish');
        if (typeof XuongChu !== 'undefined') XuongChu.gan(dialog, ['challenge', 'invite'].includes(kind) ? null : 'loi', dialog.querySelector('.dialog-heading'));
        dialog.showModal();
        dialog.scrollTop = 0;
    }
    return { init, open };
})();
