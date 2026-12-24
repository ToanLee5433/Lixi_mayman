// Small, on-device Vietnamese intent model. Each example is a labelled
// document. Train once on first use, then use cosine-weighted nearest
// neighbours on word and word-pair TF-IDF vectors. No prompt persistence.
const TetAI = (() => {
    const examples = {
        kind: [
            'lời chúc|chúc tết|thiệp mừng|viết thiệp|chúc năm mới|chúc cả nhà|chúc|năm mới|chúc tết ông bà|chúc năm mới bình an|chúc bạn bè|chúc hội bạn|chúc đồng nghiệp|chúc bố mẹ|chúc bạn|chúc thầy cô|chúc người yêu|tri ân|lời cảm ơn|cảm ơn|thiệp',
            'câu đối|hai vế|câu đối đỏ|đối xuân|đối tết|thơ đối|đôi câu thơ|ngũ ngôn|thất ngôn',
            'thử thách|trò chơi|đố vui|đoán ý|đoán chữ|kể chuyện|diễn tả|cùng chơi trò|đóng vai|diễn vui|giải đố|đoán từ',
            'lời mời|mời mọi người|rủ vào phòng|mời chơi|rủ bạn|tin nhắn mời|mời cả nhà|mời đồng nghiệp|mời hội bạn|mời bạn bè|mời vào phòng|mời chơi tết|rủ đồng nghiệp|vào phòng|tham gia|rủ cả nhà|mời gia đình'
        ],
        audience: [
            'đại gia đình|cả nhà|gia đình|họ hàng|nhà mình|người thân|anh chị em',
            'ông bà|ông nội|bà ngoại|bà nội|ông ngoại|ông|bà|nội ngoại|ông bà ngoại|ông bà nội|ông và bà',
            'cha mẹ|bố mẹ|ba má|ba ơi|ba yêu|bố|mẹ|mẹ yêu|phụ huynh|cha|má ơi|ba mẹ|ba và mẹ|cha và mẹ|ba và má|bố và mẹ|bố má|mẹ cha',
            'người yêu|người thương|crush|bạn trai|bạn gái|vợ|chồng|em yêu|anh yêu|nửa kia|người ấy|tình yêu|bà xã|ông xã',
            'hội bạn|bạn bè|bạn thân|tụi bạn|lớp mình|nhóm bạn|bạn học|bạn|nhóm lớp|đám bạn|chiến hữu|cả lớp',
            'đồng nghiệp|công ty|anh chị em công ty|anh chị em đồng nghiệp|sếp|đối tác|phòng ban|cơ quan|team|đồng đội|khách hàng|đồng sự|đồng nghiệp cũ',
            'thầy cô|thầy giáo|cô giáo|thầy|người lái đò|giáo viên'
        ],
        tone: [
            'ấm áp|tình cảm|dịu dàng|ngọt ngào|gần gũi|thân tình|biết ơn|dễ thương|chân thành|thân mật|cảm động|nhẹ nhàng|lãng mạn|ấm lòng',
            'hài|hài hước|vui nhộn|dí dỏm|vui vẻ|lầy lội|vui|tếu táo|hóm hỉnh|hài hước dí dỏm|bá đạo|lầy|vui tính',
            'trang trọng|nghiêm túc|lịch sự|kính chúc|trân trọng|lễ phép|truyền thống|kính trọng|tôn kính'
        ],
        theme: [
            'sum vầy|sum họp|đoàn viên|bữa cơm|quây quần|gia đình|bánh chưng|về quê',
            'sức khỏe|bình an|an lành|khỏe mạnh|mạnh khỏe|sống lâu|an khang|bình yên|sức khoẻ',
            'phát tài|tiền tài|may mắn|tài lộc|sự nghiệp|công việc|thăng tiến|thịnh vượng|thành công|làm ăn|kinh doanh|phát đạt|phát lộc|đắt khách|hanh thông|thuận lợi',
            'ở xa|xa nhà|nhớ nhà|không về quê|xa quê|xa cách|xa nhau|đi xa|nhớ quê|nơi xa|yêu xa|không về|không ở bên nhau|xa xứ|nước ngoài',
            'biết ơn|cảm ơn|tri ân|công ơn|cám ơn|lời cảm ơn'
        ],
        length: ['năm chữ|5 chữ|5 tiếng|ngũ ngôn|5 từ', 'bảy chữ|7 chữ|7 tiếng|thất ngôn|7 từ'],
        game: ['kể chuyện|kỷ niệm|hồi ức|chia sẻ|tâm sự', 'đoán ý|đoán chữ|đố vui|giải đố|đoán từ|đoán tên|đoán', 'diễn vui|đóng vai|hành động|biểu diễn|diễn tả|không nói|động tác|diễn xuất|kịch câm']
    };
    function fold(input) {
        return input.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
            .replace(/đ/g,'d').replace(/[^a-z0-9]+/g, ' ').trim();
    }
    function terms(input) {
        const words = fold(input).split(' ').filter(Boolean);
        return [...new Set([...words, ...words.slice(1).map((w,i) => words[i] + ' ' + w)])];
    }
    function train(classes) {
        const docs = classes.flatMap((items, label) => items.split('|').map(s => ({ label, words: terms(s) })));
        const frequency = new Map();
        for (const {words} of docs) for (const term of words) frequency.set(term,(frequency.get(term) || 0) + 1);
        const vector = words => {
            const v = new Map();
            let norm = 0;
            for (const t of words) if (frequency.has(t)) {
                const w = (1 + Math.log((docs.length + 1) / (frequency.get(t) + 1))) * (t.includes(' ') ? 2 : 1);
                v.set(t, w); norm += w * w;
            }
            for (const [t,w] of v) v.set(t,w/Math.sqrt(norm));
            return v;
        };
        const corpus = docs.map(({label, words}) => ({
            label, v: vector(words), pairs: words.filter(t => t.includes(' '))
        }));
        return (words, detailed) => {
            const input = vector(words);
            const nearest = corpus.map(({label, v, pairs}) => {
                // One common syllable cannot establish a multiword intent.
                // For instance “nhau” alone in “chúc nhau” does not mean “xa nhau”.
                if (pairs.length && !pairs.some(t => input.has(t))) return {label, score: 0};
                let score = 0;
                for (const [t,w] of v) score += w * (input.get(t) || 0);
                return {label, score};
            }).sort((a,b) => b.score - a.score).slice(0,3);
            if (nearest[0].score < 0.42) return null;
            const votes = classes.map(() => 0);
            for (const {label,score} of nearest) votes[label] += score ** 4;
            const label = votes.indexOf(Math.max(...votes));
            return detailed ? { label, score: nearest[0].score } : label;
        };
    }

    // Only predefined salutations may be exported. The prompt and proper names
    // typed into the suggestion box are never copied to a card or to favorites.
    const people = {
        kids: [0,'Các con','Chúc các con'], child: [0,'Con yêu','Chúc con yêu'], baby: [0,'Bé yêu','Chúc bé yêu'],
        grandkids: [0,'Các cháu','Chúc các cháu'], babies: [0,'Các bé','Chúc các bé'],
        ongNoi: [1,'Ông nội','Cháu kính chúc ông nội'], baNoi: [1,'Bà nội','Cháu kính chúc bà nội'],
        ongNgoai: [1,'Ông ngoại','Cháu kính chúc ông ngoại'], baNgoai: [1,'Bà ngoại','Cháu kính chúc bà ngoại'],
        ong: [1,'Ông','Cháu kính chúc ông'], ba: [1,'Bà','Cháu kính chúc bà'],
        father: [2,'Ba','Con chúc ba'], mother: [2,'Mẹ','Con chúc mẹ'], bo: [2,'Bố','Con chúc bố'],
        cha: [2,'Cha','Con chúc cha'], ma: [2,'Má','Con chúc má'], baMa: [2,'Ba má','Con kính chúc ba má'],
        vo: [3,'Vợ yêu','Chúc vợ yêu'], chong: [3,'Chồng yêu','Chúc chồng yêu'],
        friend: [4,'Bạn thân','Chúc bạn thân của mình'],
        boss: [5,'Sếp','Kính chúc sếp'], customer: [5,'Quý khách','Kính chúc Quý khách'],
        partner: [5,'Quý đối tác','Kính chúc Quý đối tác'], office: [5,'Công ty','Kính chúc toàn thể công ty'],
        thay: [6,'Thầy','Em kính chúc thầy'], co: [6,'Cô','Em kính chúc cô']
    };
    function personFor(s, raw) {
        if (/\bcac con\b/.test(s)) return 'kids';
        if (/\bcac chau\b/.test(s)) return 'grandkids';
        if (/\bcac be\b/.test(s)) return 'babies';
        if (/\b(con yeu|con gai|con trai)\b/.test(s) && !/\b(vo|chong|bo|me)\b/.test(s)) return 'child';
        if (/\bbe yeu\b/.test(s)) return 'baby';
        if (/\b(ong (va )?ba|ba va ong)\b/.test(s)) return;
        if (/\bong noi\b/.test(s)) return 'ongNoi';
        if (/\bong ngoai\b/.test(s)) return 'ongNgoai';
        if (/\bba noi\b/.test(s)) return 'baNoi';
        if (/\bba ngoai\b/.test(s)) return 'baNgoai';
        if (/\b(ong xa|chong)\b/.test(s)) return 'chong';
        if (/\b(ba xa|vo)\b/.test(s)) return 'vo';
        if (/\bba (va )?ma\b/.test(s)) return 'baMa';
        if (/\b((ba|bo|cha) (va )?me|me (va )?(ba|bo|cha))\b/.test(s)) return;
        if (/\bthay co\b/.test(s)) return;
        if (/\bco giao\b/.test(s)) return 'co';
        if (/\bthay\b/.test(s)) return 'thay';
        if (/\bsep\b/.test(s)) return 'boss';
        if (/\bkhach hang\b/.test(s)) return 'customer';
        if (/\bdoi tac\b/.test(s)) return 'partner';
        if (/\bcong ty\b/.test(s) && !/\b(dong nghiep|anh chi|chi em|team)\b/.test(s)) return 'office';
        if (/\bban than\b/.test(s) && !/\b(hoi|nhom|cac|dam|tui|nguoi) ban\b/.test(s)) return 'friend';
        if (/\bme\b/.test(s)) return 'mother';
        if (/\bbo\b/.test(s)) return 'bo';
        if (/\bcha\b/.test(s)) return 'cha';
        if (/\bong\b/.test(s)) return 'ong';
        if (raw.includes(' bà ')) return 'ba';
        if (raw.includes(' má ')) return 'ma';
        if (raw.includes(' ba ') && !/\bba (nguoi|ban|cau|chu|tu|anh|chi|em|lan|ngay)\b/.test(s)) return 'father';
    }
    function profile(draft) {
        if (draft.kind !== 'wish' || !Object.hasOwn(people, draft.person)) return;
        const person = people[draft.person];
        if (person[0] === draft.choice) return person;
    }
    let model;
    function infer(input, current) {
        model ||= Object.fromEntries(Object.entries(examples).map(([k,v]) => [k,train(v)]));
        const raw = ' ' + input.normalize('NFC').toLowerCase().replace(/[^\p{L}0-9]+/gu, ' ').trim() + ' ';
        const s = fold(raw);
        const words = terms(s);
        const predict = key => model[key](words);
        // A targeted request such as “câu đối chúc ông bà” should not become
        // a prose greeting. Keep “năm mới” distinct from an invitation.
        const length = predict('length');
        const intent = fold(raw.replace(/ mới /g, ' ').replace(/ mời /g, ' ru ')).replace(/\b(nam|xuan|tet) moi\b/g,'');
        const cue = intent.match(/\b(moi|ru|thu thach|tro choi|cau doi|hai ve)\b/)?.[0];
        const kind = cue === 'moi' || cue === 'ru' ? 'invite'
            : cue === 'thu thach' || cue === 'tro choi' ? 'challenge'
            : cue || length !== null ? 'couplet'
            : /\b(chuc|thiep|tri an|cam on)\b/.test(s) ? 'wish'
            : ['wish','couplet','challenge','invite'][predict('kind')] || current.kind;
        const person = kind === 'wish' ? personFor(s, raw) : undefined;
        const audience = people[person]?.[0] ?? predict('audience');
        const theme = /\b(tri an|cam on|biet on)\b/.test(s) ? 4
            : /\b(xa nha|o xa|nho nha|nho que|xa xu|xa que|xa nhau|yeu xa|noi xa|khong ve|nuoc ngoai)\b/.test(s) ? 3
            : /\b(suc khoe|manh khoe|khoe manh|binh an|song lau|an lanh)\b/.test(s) ? 1
            : predict('theme');
        let choice = current.kind === kind ? current.choice : 0;
        let tone = current.kind === kind ? current.tone : 0;
        if (kind === 'couplet') {
            choice = length ?? choice;
            if (theme !== null) tone = theme < 3 ? theme : 0;
        } else {
            if (audience !== null) choice = kind === 'wish' ? audience :
                audience === 5 && kind === 'invite' ? 2 : Number(audience >= 4);
            tone = predict(kind === 'challenge' ? 'game' : 'tone') ?? tone;
        }
        return {kind,choice,tone,theme,person,officeGame:kind === 'challenge' && audience === 5};
    }

    const pick = options => options[Math.floor(Math.random()*options.length)];
    const wishStarts = ['Chúc cả nhà mình', 'Cháu kính chúc ông bà', 'Con kính chúc bố mẹ', 'Chúc người thương', 'Chúc hội bạn mình', 'Chúc các anh chị em đồng nghiệp', 'Em kính chúc thầy cô'];
    const wishes = [
        ['một mùa xuân sum vầy bên những người thân yêu', 'Tết này quây quần bên mâm cơm ấm cúng', 'năm mới có thêm nhiều bữa cơm đông đủ'],
        ['năm mới thật nhiều sức khỏe', 'bốn mùa bình an, ngày ngày mạnh khỏe', 'xuân mới dồi dào sức khỏe', 'một năm mới bình an và khỏe mạnh'],
        ['năm mới làm ăn thuận lợi, tài lộc đủ đầy', 'năm mới đón nhiều cơ hội, gặt nhiều thành công', 'đầu xuân đón lộc, cuối năm như ý'],
        ['một mùa xuân ấm áp dù cách xa', 'năm mới bình an, sớm đến ngày đoàn tụ', 'đón Tết nơi xa mà vẫn thấy quê nhà thật gần'],
        ['một mùa xuân đầy ắp niềm vui', 'luôn nhận lại những điều tốt đẹp đã trao đi'],
        ['năm mới có thêm bao kỷ niệm đẹp', 'một năm nhiều chuyến đi và những cuộc hẹn vui', 'Tết này gặp nhau thật đông đủ'],
        ['mỗi ngày đến lớp đều đón một niềm vui', 'năm mới nhiều sức khỏe và niềm vui bên học trò', 'một mùa xuân ấm áp bên gia đình và học trò'],
        ['một năm mới ngọt ngào bên nhau', 'mỗi ngày đều có một lý do để mỉm cười', 'năm mới thật vui, mọi ước mơ đều thành hiện thực'],
        ['một năm mới hay ăn chóng lớn', 'năm mới chăm ngoan, học thêm bao điều hay', 'một mùa xuân đầy tiếng cười và những điều kỳ thú']
    ];
    const endings = [
        ['Mong ngày nào cũng ấm như căn bếp chiều cuối năm!', 'Mong niềm vui nở rộ như mai trước ngõ!', 'Mong tiếng cười mãi rộn ràng như sáng mùng Một!'],
        ['Chúc túi luôn đầy lộc, bụng luôn còn chỗ cho bánh chưng!', 'Chuyện buồn ngắn như cuống quýt, chuyện vui dài cả năm!', 'Dư tiếng cười, thiếu hẳn muộn phiền nhé!', 'Lộc về đúng hẹn, không kẹt xe dọc đường!', 'Nhiệm vụ hệ thống năm nay: cười nhiều, lo ít!', 'Ăn Tết hết mình, cân nặng để ra Giêng tính!'],
        ['Mong gia đình luôn an vui, vạn sự hanh thông!', 'Mong mọi dự định tốt đẹp đều thành hiện thực!', 'Kính chúc an khang, thịnh vượng và hạnh phúc!']
    ];
    const thanks = [
        'Cảm ơn cả nhà đã luôn bên nhau.', 'Cháu biết ơn những tháng ngày được yêu thương.',
        'Con cảm ơn những hy sinh thầm lặng mỗi ngày.', 'Cảm ơn vì đã cùng nhau đi qua thêm một năm.',
        'Cảm ơn vì lúc nào cũng có nhau.', 'Xin cảm ơn vì một năm đồng hành và sẻ chia.',
        'Em biết ơn từng bài học và lời động viên.'
    ];
    function wish(spec) {
        const { choice, tone, theme, person } = spec;
        const child = ['kids','child','baby','babies','grandkids'].includes(person);
        const topic = theme ?? (child ? 8 : [0,1,1,7,5,2,6][choice]);
        const formal = tone === 2 && [0,5].includes(choice);
        const address = profile(spec)?.[2] || (formal ? 'Kính ' + wishStarts[choice].toLowerCase() : wishStarts[choice]);
        const line = address + ' ' + pick(wishes[topic]) + '. ';
        if (topic === 4) return thanks[choice] + ' ' + line.trim();
        const tails = tone === 0 && choice === 5
            ? ['Mong mọi dự định đều đơm hoa kết trái!', 'Mong mỗi ngày đi làm đều là một ngày vui!', 'Mong chặng đường phía trước luôn rộng mở!']
            : endings[tone];
        const suitable = tails.filter(s => s.length + line.length <= 136 &&
            !(line.includes('thành hiện thực') && s.includes('thành hiện thực')) &&
            !(line.includes('hanh thông') && s.includes('hanh thông')) &&
            !(line.includes('Kính chúc') && s.includes('Kính chúc')));
        return suitable.length ? line + pick(suitable) : line.trim();
    }
    // Each matched pair has a two-syllable subject and a three-syllable
    // predicate. The optional middle clauses extend both verses together.
    const pairs = [
        [
            ['Bếp ấm','đêm đông','thơm hương nếp', 'Nhà vui','sớm Tết','rộn tiếng cười'],
            ['Mứt ngọt','đầu xuân','mời khách quý', 'Trà thơm','sáng Tết','đón người thân'],
            ['Con cháu','gần xa','về đón Tết', 'Ông bà','sớm tối','hưởng mùa xuân'],
            ['Ngõ nhỏ','chiều đông','chờ bước trẻ', 'Hiên nhà','sáng Tết','đón người xa']
        ],
        [
            ['Nắng mới','đầu xuân','hong ngõ nhỏ', 'Gió lành','sáng Tết','mát sân nhà'],
            ['Đào thắm','bên thềm','khoe sắc đỏ', 'Mai vàng','trước ngõ','báo tin vui'],
            ['Bếp lửa','đêm đông','xua giá rét', 'Trà xuân','sáng sớm','ấm lòng người'],
            ['Én nhỏ','lưng trời','chao cánh biếc', 'Mây hồng','đỉnh núi','đón bình minh']
        ],
        [
            ['Lộc biếc','đầu cành','đua nảy nở', 'Mai vàng','trước ngõ','rộ đơm hoa'],
            ['Tết đến','muôn nhà','vui đón lộc', 'Xuân về','trăm họ','rộn mừng công'],
            ['Phúc lớn','đầu năm','đầy ngõ nhỏ', 'Lộc vàng','sáng Tết','ngập sân nhà'],
            ['Khách quý','gần xa','mang phúc tới', 'Bạn hiền','đây đó','đón xuân sang']
        ]
    ];
    function couplet(choice,tone) {
        const parts = pick(pairs[tone]);
        return [0,3].map(i => choice ? parts.slice(i,i+3).join(' ') : parts[i] + ' ' + parts[i+2]).join('\n');
    }
    function challenge({choice,tone,officeGame}) {
        const group = officeGame ? 'đồng nghiệp' : choice ? 'hội bạn' : 'cả nhà';
        const subject = pick(['gói bánh chưng','đi chợ hoa','dọn nhà đón Tết','canh nồi bánh','chúc Tết ông bà','chọn quất cảnh']);
        const extra = pick(['Bạn chọn người chơi tiếp theo nhé!', 'Kết thúc bằng một lời chúc thật ngắn nhé!', 'Cả nhóm cùng vỗ tay khi hết giờ nhé!']);
        return [
            'Kể cho ' + group + ' nghe một kỷ niệm khi ' + subject + '. ',
            'Hãy dùng ba từ để ' + group + ' đoán cảnh “' + subject + '”. Đừng nói từ có trong đáp án! ',
            'Dùng điệu bộ để diễn cảnh ' + subject + ' cho ' + group + ' đoán, không nói thành lời. '
        ][tone] + extra;
    }
    function invite({choice,tone}) {
        const group = ['cả nhà mình','hội bạn thân','các anh chị em đồng nghiệp'][choice];
        const lead = pick([['Hoa đã nở, trà đã thơm.', 'Tết rồi, hẹn nhau một chút nhé!'],['Tạm gác bánh chưng, cất mứt gừng!', 'Loa loa, ai còn thức sau giao thừa?'],['Nhân dịp đầu xuân,', 'Trong không khí đón năm mới,']][tone]);
        return lead + (tone === 2 ? ' trân trọng mời ' : ' Mời ') + group + ' ghé phòng lì xì, ' +
            pick(['trao lời chúc và đón xuân cùng nhau!', 'cùng gặp mặt đầu năm cho rộn ràng!', 'gửi nhau chút niềm vui ngày Tết!']);
    }
    function generate(input, current) {
        const spec = infer(input.slice(0,160),current);
        let text;
        for (let i=0;i<8;i++) {
            text = spec.kind === 'couplet' ? couplet(spec.choice,spec.tone) : ({wish,challenge,invite})[spec.kind](spec);
            if (text !== current.text) break;
        }
        return { ...spec,text,ai:true };
    }
    return { generate, infer, fold, terms, train, recipient: draft => profile(draft)?.[1] };
})();
