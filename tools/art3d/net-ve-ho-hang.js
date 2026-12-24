// Nét vẽ gốc của bốn người họ hàng, tach-lop.cjs đắp nổi thành art/3d/n-*.webp.
    const nguoi = {
        co: { ten: 'Cô Ba', goi: 'cô', ao: '#ff86a8', toc: '<path d="M46 98C34 30 166 30 154 98 160 58 128 60 100 60 72 60 40 58 46 98Z" fill="#2a1410"/><circle cx="100" cy="28" r="19" fill="#2a1410"/><path d="M116 20l14-10" stroke="#ffc629" stroke-width="7"/>', them: '<g fill="#ffc629"><circle cx="45" cy="118" r="7"/><circle cx="155" cy="118" r="7"/></g>', moi: '#d4201c' },
        chu: { ten: 'Chú Năm', goi: 'chú', ao: '#12704a', toc: '<path d="M46 92C40 34 160 30 154 92 140 70 118 74 100 64 84 76 58 70 46 92Z" fill="#2a1410"/>', them: '<path d="M54 60H146" stroke-width="6"/><path d="M60 56h32q0 22-17 22-15 0-15-22zM108 56h32q0 22-15 22-17 0-17-22z" fill="#1d4f91"/>', moi: '#8c0f14' },
        bac: { ten: 'Bác Cả', goi: 'bác', ao: '#1d4f91', toc: '<path d="M38 74C44 22 150 14 162 66 166 82 42 88 38 74Z" fill="#6b4a3a"/><path d="M98 26v-10"/>', them: '<path d="M100 128C88 120 72 124 64 136 78 142 92 140 100 134 108 140 122 142 136 136 128 124 112 120 100 128Z" fill="#fffaf0"/>', moi: '#8c0f14' },
        ba: { ten: 'Bà Tám', goi: 'bà', ao: '#8c4a9c', toc: '<path d="M44 98C36 36 164 36 156 98 146 66 122 62 100 62 78 62 54 66 44 98Z" fill="#fffaf0"/><path d="M48 66C70 30 130 30 152 66 124 46 76 46 48 66Z" fill="#d4201c"/>', them: '<g stroke-width="5"><circle cx="76" cy="104" r="18"/><circle cx="124" cy="104" r="18"/><path d="M94 102q6-5 12 0"/></g>', moi: '#d4201c' }
    };
    function drawPerson(key, mood) {
        const p = nguoi[key];
        const eye = { hoi: '<circle cx="78" cy="104" r="5" fill="#2a1410"/><circle cx="126" cy="104" r="5" fill="#2a1410"/><path d="M66 88q10-8 22-3M114 82q12-6 22 5"/>', ung: '<path d="M68 107q9-13 18 0M114 107q9-13 18 0"/>', gat: '<circle cx="78" cy="106" r="5" fill="#2a1410"/><circle cx="124" cy="106" r="5" fill="#2a1410"/><path d="M64 86l24 9M138 86l-24 9"/>' }[mood];
        const mouth = { hoi: '<path d="M84 143q18 10 32-5" stroke-width="7"/>', ung: '<path d="M78 138q22 10 44 0-4 23-22 23t-22-23z" fill="' + p.moi + '"/>', gat: '<path d="M84 152q16-12 32 0" stroke-width="7"/>' }[mood];
        return '<svg viewBox="0 0 200 220" aria-hidden="true" fill="none" stroke="#2a1410" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">' +
            '<path d="M12 222C14 184 60 170 100 170S186 184 188 222Z" fill="' + p.ao + '"/><path d="M80 160v16q20 20 40 0v-16" fill="#ffd3b0"/>' +
            '<path d="M48 96C48 58 152 58 152 96 154 140 130 168 100 168S46 140 48 96Z" fill="#ffd3b0"/><g fill="#ff86a8" stroke="none"><circle cx="64" cy="128" r="9"/><circle cx="136" cy="128" r="9"/></g>' +
            p.toc + eye + '<path d="M100 108q-9 14 2 14"/>' + mouth + p.them + '</svg>';
    }
