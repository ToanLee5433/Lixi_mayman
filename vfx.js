/* ============================================
   HIỆU ỨNG HẠT
   Hạt vẽ bằng WebGL: mỗi hạt chỉ ghi xuống card đồ hoạ một lần lúc sinh ra, đường bay do card tự tính,
   nên bắn cả nghìn hạt mà điện thoại vẫn nhẹ. Máy không có WebGL2 thì vẽ ít hạt hơn bằng canvas thường.
   Vfx là bộ gọi dùng chung cho mọi màn. Cách dùng ở README, mục "Chuyển động, hiệu ứng và âm thanh".
   ============================================ */

// Cỡ khung nhìn của khách: khi một màn trò đang quay ngang (xoay.js) thì rộng và cao đổi chỗ.
const khungRong = () => window.Xoay ? Xoay.rong() : innerWidth, khungCao = () => window.Xoay ? Xoay.cao() : innerHeight;

// Bảng hình hạt 8 × 4 ô, vẽ một lần bằng mã. Hình trắng thì tô được màu bất kỳ.
const HatHinh = (() => {
    const CELL = 128, COLS = 8, ROWS = 4;
    const names = ['xu', 'mai', 'dao', 'canhMai', 'canhDao', 'nhu', 'sao', 'dom', 'tia', 'khoi', 'lixi', 'giay', 'ruy', 'la', 'giot', 'xac', 'xu2', 'nen', 'manh', 'tim', 'not', 'lua', 'bui', 'tron', 'hat', 'soi'];
    let sheet = null;
    const flower = (petal, heart, dots) => x => {
        for (let i = 0; i < 5; i++) {
            x.save(); x.rotate(i * Math.PI * 2 / 5);
            const g = x.createRadialGradient(0, -6, 2, 0, -34, 40); g.addColorStop(0, petal[2]); g.addColorStop(.45, petal[0]); g.addColorStop(1, petal[1]);
            x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-34, -16, -30, -58, -5, -56); x.quadraticCurveTo(0, -50, 5, -56); x.bezierCurveTo(30, -58, 34, -16, 0, 0); x.fill();
            x.strokeStyle = '#ffffff70'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(0, -14); x.lineTo(0, -40); x.stroke(); x.restore();
        }
        x.strokeStyle = heart; x.fillStyle = dots; x.lineWidth = 1.8;
        for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r = i % 2 ? 17 : 23; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); x.stroke(); x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r, 2.8, 0, 7); x.fill(); }
        x.fillStyle = heart; x.beginPath(); x.arc(0, 0, 6, 0, 7); x.fill();
    };
    const petal = (light, mid, dark) => x => {
        const g = x.createLinearGradient(-20, -50, 24, 50); g.addColorStop(0, light); g.addColorStop(.55, mid); g.addColorStop(1, dark);
        x.fillStyle = g; x.beginPath(); x.moveTo(0, 54); x.bezierCurveTo(52, 20, 44, -46, 8, -52); x.quadraticCurveTo(0, -40, -8, -52); x.bezierCurveTo(-44, -46, -52, 20, 0, 54); x.fill();
        x.strokeStyle = '#ffffff66'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 44); x.quadraticCurveTo(8, 0, 2, -36); x.stroke();
    };
    const soft = (stops, r = 62) => x => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); stops.forEach(([at, a]) => g.addColorStop(at, `rgba(255,255,255,${a})`)); x.fillStyle = g; x.fillRect(-64, -64, 128, 128); };
    const coin = back => x => {
        x.fillStyle = '#7a3d05'; x.beginPath(); x.arc(0, 2, 58, 0, 7); x.fill();
        const rim = x.createLinearGradient(-50, -50, 50, 50); [[0, '#fffbe0'], [.25, '#ffd768'], [.55, '#d98a16'], [.8, '#ffe08a'], [1, '#b46a0c']].forEach(s => rim.addColorStop(...s));
        x.fillStyle = rim; x.beginPath(); x.arc(0, 0, 57, 0, 7); x.fill();
        const face = x.createRadialGradient(-16, -20, 4, 0, 0, 50); face.addColorStop(0, '#fff3b0'); face.addColorStop(.5, '#ffcb45'); face.addColorStop(1, '#dd8e18');
        x.fillStyle = '#9a570a'; x.beginPath(); x.arc(0, 0, 47, 0, 7); x.fill(); x.fillStyle = face; x.beginPath(); x.arc(0, 1, 45, 0, 7); x.fill();
        x.fillStyle = '#6b3604'; x.fillRect(-13, -13, 26, 26); x.strokeStyle = '#ffeeb0'; x.lineWidth = 3; x.strokeRect(-15.500, -15.500, 31, 31);
        x.strokeStyle = '#a4600c'; x.lineWidth = 4; x.lineCap = 'round';
        if (back) for (let i = 0; i < 4; i++) { x.save(); x.rotate(i * Math.PI / 2 + Math.PI / 4); x.beginPath(); x.arc(0, -31, 6, .4, 5.8); x.stroke(); x.restore(); }
        else for (let i = 0; i < 4; i++) { x.save(); x.rotate(i * Math.PI / 2); x.beginPath(); x.moveTo(-8, -35); x.lineTo(8, -35); x.moveTo(0, -38); x.lineTo(0, -25); x.moveTo(-6, -26); x.lineTo(6, -26); x.stroke(); x.restore(); }
    };
    const paint = {
        xu: coin(false), xu2: coin(true),
        mai: flower(['#ffd21f', '#f7a60a', '#fff3a8'], '#e07a10', '#b8420a'), dao: flower(['#ff9dbd', '#f25b8d', '#ffe3ec'], '#d42a62', '#ffd15a'),
        canhMai: petal('#fff2a0', '#ffd02a', '#f0a010'), canhDao: petal('#fff0f5', '#ffa9c4', '#f0709a'),
        nhu: x => { const g = x.createLinearGradient(-40, -30, 40, 30); g.addColorStop(0, '#fff6c8'); g.addColorStop(.5, '#f2b632'); g.addColorStop(1, '#ffe48a'); x.fillStyle = g; x.beginPath(); x.moveTo(-44, -18); x.lineTo(-6, -34); x.lineTo(42, -14); x.lineTo(34, 22); x.lineTo(-10, 32); x.lineTo(-38, 14); x.fill(); },
        sao: x => { soft([[0, .9], [.16, .5], [.5, .08], [1, 0]], 60)(x); x.fillStyle = '#fff'; for (const [w, h] of [[5, 62], [62, 5], [3, 30], [30, 3]]) { x.save(); if (w === 3 || h === 3) x.rotate(Math.PI / 4); x.beginPath(); x.ellipse(0, 0, w, h, 0, 0, 7); x.globalAlpha = w === 3 || h === 3 ? .5 : .95; x.fill(); x.restore(); } },
        dom: soft([[0, 1], [.14, .95], [.32, .4], [.65, .09], [1, 0]]),
        tia: x => { const g = x.createLinearGradient(-62, 0, 62, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.72, 'rgba(255,255,255,.75)'); g.addColorStop(.93, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(-62, 0); x.quadraticCurveTo(40, -26, 60, 0); x.quadraticCurveTo(40, 26, -62, 0); x.fill(); },
        khoi: x => { for (const [a, b, r, o] of [[0, 0, 44, .5], [-20, 10, 34, .4], [20, 8, 34, .4], [4, -20, 32, .38], [-10, -12, 28, .3]]) { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, `rgba(255,255,255,${o})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } },
        lixi: x => { const g = x.createLinearGradient(-30, -56, 30, 56); g.addColorStop(0, '#ff4a3c'); g.addColorStop(1, '#b00812'); x.fillStyle = g; x.beginPath(); x.roundRect(-36, -56, 72, 112, 8); x.fill(); x.strokeStyle = '#ffd670'; x.lineWidth = 4; x.stroke(); x.fillStyle = '#ffffff22'; x.beginPath(); x.moveTo(-36, -52); x.lineTo(0, -14); x.lineTo(36, -52); x.fill(); x.lineWidth = 3; x.beginPath(); x.moveTo(-34, -52); x.lineTo(0, -14); x.lineTo(34, -52); x.stroke(); x.fillStyle = '#ffcf4d'; x.beginPath(); x.arc(0, 2, 17, 0, 7); x.fill(); x.fillStyle = '#b00812'; x.fillRect(-5, -3, 10, 10); },
        giay: x => { x.fillStyle = '#fff'; x.fillRect(-46, -28, 92, 56); x.fillStyle = 'rgba(0,0,0,.13)'; x.fillRect(-46, 8, 92, 20); },
        ruy: x => { x.lineWidth = 17; x.lineCap = 'round'; x.strokeStyle = '#fff'; x.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40, px = -52 + 104 * u, py = 24 * Math.sin(u * Math.PI * 3); i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,.14)'; x.stroke(); },
        la: x => { const g = x.createLinearGradient(-30, -50, 30, 50); g.addColorStop(0, '#c6ef6a'); g.addColorStop(1, '#2f8a34'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 58); x.bezierCurveTo(44, 20, 34, -36, 0, -58); x.bezierCurveTo(-34, -36, -44, 20, 0, 58); x.fill(); x.strokeStyle = '#eaffc0'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 50); x.lineTo(0, -46); x.stroke(); },
        giot: x => { const g = x.createRadialGradient(-10, 0, 4, 0, 14, 44); g.addColorStop(0, '#fff'); g.addColorStop(.35, 'rgba(235,235,235,.97)'); g.addColorStop(1, 'rgba(205,205,205,.97)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, -56); x.bezierCurveTo(12, -20, 40, -2, 40, 20); x.arc(0, 20, 40, 0, Math.PI); x.bezierCurveTo(-40, -2, -12, -20, 0, -56); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(-15, 12, 7, 13, .5, 0, 7); x.fill(); },
        xac: x => { x.fillStyle = '#d8121c'; x.beginPath(); x.moveTo(-40, -20); x.lineTo(-8, -30); x.lineTo(6, -18); x.lineTo(38, -28); x.lineTo(30, 24); x.lineTo(4, 16); x.lineTo(-12, 30); x.lineTo(-34, 18); x.fill(); x.fillStyle = '#ff6a50'; x.fillRect(-26, -12, 40, 7); },
        nen: soft([[0, .75], [.3, .34], [.6, .12], [1, 0]]),
        hat: x => { const g = x.createRadialGradient(-14, 6, 4, 0, 14, 60); g.addColorStop(0, '#ff6a5a'); g.addColorStop(.45, '#d3121b'); g.addColorStop(1, '#6d040b'); x.fillStyle = g; x.beginPath(); x.moveTo(0, -58); x.bezierCurveTo(22, -28, 44, 0, 40, 24); x.bezierCurveTo(34, 66, -34, 66, -40, 24); x.bezierCurveTo(-44, 0, -22, -28, 0, -58); x.fill(); x.fillStyle = '#ffffffb0'; x.beginPath(); x.ellipse(-16, 2, 6, 17, .35, 0, 7); x.fill(); },
        soi: x => { const g = x.createRadialGradient(-16, -20, 4, 0, 0, 56); g.addColorStop(0, '#fffdf4'); g.addColorStop(.5, '#f3dcae'); g.addColorStop(1, '#a56c2c'); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, 54, 48, .2, 0, 7); x.fill(); x.fillStyle = '#ffffffc0'; x.beginPath(); x.ellipse(-18, -20, 12, 7, -.6, 0, 7); x.fill(); },
        manh: x => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-34, 26); x.lineTo(2, -42); x.lineTo(36, 18); x.fill(); x.fillStyle = 'rgba(0,0,0,.16)'; x.beginPath(); x.moveTo(-34, 26); x.lineTo(2, 0); x.lineTo(36, 18); x.fill(); },
        tim: x => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, 46); x.bezierCurveTo(-70, -2, -44, -54, 0, -22); x.bezierCurveTo(44, -54, 70, -2, 0, 46); x.fill(); },
        not: x => { x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 8; x.beginPath(); x.ellipse(-20, 34, 17, 12, -.4, 0, 7); x.ellipse(28, 24, 17, 12, -.4, 0, 7); x.fill(); x.beginPath(); x.moveTo(-6, 32); x.lineTo(-6, -40); x.lineTo(42, -50); x.lineTo(42, 22); x.stroke(); },
        lua: x => { const g = x.createRadialGradient(0, 0, 0, 0, 0, 60); g.addColorStop(0, '#fffbe6'); g.addColorStop(.22, '#ffdf7a'); g.addColorStop(.5, 'rgba(255,130,30,.55)'); g.addColorStop(1, 'rgba(220,30,0,0)'); x.fillStyle = g; x.fillRect(-64, -64, 128, 128); },
        bui: soft([[0, .5], [.5, .3], [1, 0]], 54),
        tron: x => { x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, 50, 0, 7); x.fill(); }
    };
    return {
        CELL, COLS, ROWS, at: Object.fromEntries(names.map((name, i) => [name, i])),
        get sheet() {
            if (sheet) return sheet;
            sheet = document.createElement('canvas'); sheet.width = CELL * COLS; sheet.height = CELL * ROWS;
            const x = sheet.getContext('2d');
            names.forEach((name, i) => { x.save(); x.beginPath(); x.rect(i % COLS * CELL, Math.floor(i / COLS) * CELL, CELL, CELL); x.clip(); x.translate((i % COLS + .5) * CELL, (Math.floor(i / COLS) + .5) * CELL); x.scale(.95, .95); paint[name](x); x.restore(); });
            return sheet;
        }
    };
})();

// Một khung vẽ hạt. Vfx.san là khung phủ cả trang; bầu trời trang chủ, TV, giao thừa có khung riêng.
class KhungHat {
    constructor(canvas, { max = 5000, sharp = 2, cover = false, dots = 2.2e6 } = {}) { // dots: trần số điểm ảnh của khung vẽ
        Object.assign(this, { canvas, max, sharp, cover, dots, head: 0, used: 0, ends: 0, frame: 0, epoch: performance.now(), slow: window.May?.yeu ? 1 : 0, late: 0, list: [] });
        this.data = new Float32Array(max * 24);
        this.loop = now => this.draw(now);
        this.resize = () => { if (this.frame) this.size(); };
        addEventListener('resize', this.resize); addEventListener('xoay:doi', this.resize);
        canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); this.gl = null; this.clear(); });
        canvas.addEventListener('webglcontextrestored', () => { this.setup(); });
        this.made = false;
    }
    static shader = [`#version 300 es
        uniform vec2 view; uniform float now; uniform vec4 giu1, giu2;
        float trong(vec4 b, vec2 p) { vec2 d = max(b.xy - p, p - b.zw); return 1. - smoothstep(0., 24., max(d.x, d.y)); }
        layout(location=0) in vec2 q; layout(location=1) in vec4 go; layout(location=2) in vec4 t; layout(location=3) in vec4 s;
        layout(location=4) in vec4 r; layout(location=5) in vec4 tint; layout(location=6) in vec4 m;
        out vec2 uv; out vec4 c; flat out vec2 kind;
        void main() {
            float a = now - t.x, u = a / t.y;
            if (a < 0. || u >= 1.) { gl_Position = vec4(2., 2., 0., 1.); return; }
            vec2 p, v;
            if (m.z < .5) {
                float k = max(t.w, .01), e = exp(-k * a), f = (1. - e) / k;
                p = go.xy + go.zw * f + vec2(m.x * sin(m.y * a + r.z) * min(1., a * 2.), t.z / k * (a - f));
                v = go.zw * e + vec2(0., t.z / k * (1. - e));
            } else {
                float w = u * u * (3. - 2. * u); vec2 bend = go.xy + t.zw;
                p = mix(mix(go.xy, bend, w), mix(bend, go.zw, w), w); v = mix(bend - go.xy, go.zw - bend, w) * 2. / t.y;
            }
            float size = mix(s.x, s.y, u), turn = cos(r.z + r.w * a), light = 1.;
            vec2 at;
            if (m.w > 0.) { float speed = length(v); vec2 d = speed > 1. ? v / speed : vec2(1., 0.); at = d * (q.x * (size + speed * m.w) - speed * m.w * .4) + vec2(-d.y, d.x) * q.y * size; }
            else {
                vec2 g = q * size; if (r.w != 0. && s.w < .5) { g.x *= mix(.16, 1., abs(turn)); light = .74 + .34 * abs(turn) + 1.1 * pow(max(0., cos(r.z + r.w * a - .5)), 26.); }
                float o = r.x + r.y * a, x = cos(o), y = sin(o); at = vec2(g.x * x - g.y * y, g.x * y + g.y * x);
            }
            float fade = min(1., a * 26.) * smoothstep(0., .4, 1. - u);
            if (s.w > .5 && r.w != 0.) fade *= .35 + .65 * abs(turn);
            fade *= 1. - max(trong(giu1, p), trong(giu2, p)) * (s.z < 90. ? .94 : .6);
            p += at; gl_Position = vec4(p.x / view.x * 2. - 1., 1. - p.y / view.y * 2., 0., 1.);
            kind = vec2(s.z, s.w); c = vec4(tint.rgb * light, tint.a * fade);
            uv = s.z < 90. ? (vec2(mod(s.z, 8.), floor(s.z / 8.)) + q + .5) / vec2(8., 4.) : q;
        }`, `#version 300 es
        precision mediump float; uniform sampler2D sheet; in vec2 uv; in vec4 c; flat in vec2 kind; out vec4 o;
        void main() {
            vec4 x;
            if (kind.x < 90.) x = texture(sheet, uv);
            else { float d = length(uv) * 2., k = kind.x < 100.5 ? smoothstep(.8, .965, d) * smoothstep(1., .975, d) + .045 * smoothstep(.4, .96, d) * smoothstep(1., .95, d) : smoothstep(1., .1, d) * (.45 + .55 * smoothstep(-.25, .55, sin(atan(uv.y, uv.x) * 14.) + .5 * sin(atan(uv.y, uv.x) * 6. + 1.))); x = vec4(k); }
            o = vec4(x.rgb * c.rgb * c.a, x.a * c.a * (1. - min(1., kind.y)));
        }`];
    setup() {
        this.made = true;
        const gl = this.canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'default' });
        if (!gl) { this.pen = this.canvas.getContext('2d'); return; }
        const program = gl.createProgram();
        KhungHat.shader.forEach((source, i) => { const sh = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(sh, source); gl.compileShader(sh); gl.attachShader(program, sh); });
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { if (!gl.isContextLost()) console.warn('Hạt không dựng được:', gl.getProgramInfoLog(program)); return; }
        gl.useProgram(program); this.view = gl.getUniformLocation(program, 'view'); this.now = gl.getUniformLocation(program, 'now');
        this.o1 = gl.getUniformLocation(program, 'giu1'); this.o2 = gl.getUniformLocation(program, 'giu2');
        const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5, -.5, .5, -.5, -.5, .5, .5, .5]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        this.store = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.store); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
        for (let i = 0; i < 6; i++) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, 96, i * 16); gl.vertexAttribDivisor(i + 1, 1); }
        const texture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texture); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, HatHinh.sheet); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
        this.gl = gl;
    }
    size() {
        const w = this.cover ? khungRong() : this.canvas.clientWidth, h = this.cover ? khungCao() : this.canvas.clientHeight; if (!w || !h) return;
        // Chừng 2,2 triệu điểm ảnh là đủ nét cho hạt đang bay; máy đuối thì hạ tiếp
        const k = Math.min(devicePixelRatio || 1, this.sharp, Math.sqrt(this.dots / (w * h))) * (this.slow ? .62 : 1);
        this.w = w; this.h = h; this.k = k; this.canvas.width = Math.round(w * k); this.canvas.height = Math.round(h * k);
        if (this.gl) { this.gl.viewport(0, 0, this.canvas.width, this.canvas.height); this.gl.uniform2f(this.view, w, h); }
    }
    // Vùng cần đọc cho rõ (số tiền, tên giải): hạt bay ngang thì lặn ra sau, đỡ che mất lúc mừng
    chua(...els) { this.giu = els.filter(Boolean); if (this.frame) this.dodo(); }
    dodo() {
        this.vung = [0, 1].map(i => { const e = this.giu?.[i], r = e?.isConnected && (window.Xoay ? Xoay.hop(e) : e.getBoundingClientRect()); return r && r.width ? [r.left - 6, r.top - 6, r.left + r.width + 6, r.top + r.height + 6] : [-999, -999, -999, -999]; });
        if (this.gl) { this.gl.uniform4fv(this.o1, this.vung[0]); this.gl.uniform4fv(this.o2, this.vung[1]); }
    }
    // Hạt: { hinh, x, y, vx, vy, size, to, life, wait, g, drag, rot, spin, flip, mau: [r,g,b], mo, sway, swing, sang, keo } hoặc bay tới đích: { toi: {x, y}, cong: {x, y} }
    add(list) {
        if (!this.made) this.setup();
        const start = performance.now();
        if (!this.frame) { this.epoch = start; this.head = this.used = this.ends = 0; this.list = []; }
        const t = (start - this.epoch) / 1000, first = this.head; let wrapped = false;
        for (const p of list) {
            const i = this.head * 24, d = this.data, life = p.life || 1, wait = p.wait || 0, [r, g, b] = p.mau || [1, 1, 1], fly = p.toi;
            d[i] = p.x; d[i + 1] = p.y; d[i + 2] = fly ? fly.x : p.vx || 0; d[i + 3] = fly ? fly.y : p.vy || 0;
            d[i + 4] = t + wait; d[i + 5] = life; d[i + 6] = fly ? p.cong?.x || 0 : p.g || 0; d[i + 7] = fly ? p.cong?.y || 0 : p.drag ?? 1;
            d[i + 8] = p.size; d[i + 9] = p.to ?? p.size; d[i + 10] = typeof p.hinh === 'number' ? p.hinh : HatHinh.at[p.hinh]; d[i + 11] = p.sang || 0;
            d[i + 12] = p.rot || 0; d[i + 13] = p.spin || 0; d[i + 14] = p.phase ?? Math.random() * 6.28; d[i + 15] = p.flip || 0;
            d[i + 16] = r; d[i + 17] = g; d[i + 18] = b; d[i + 19] = p.mo ?? 1; d[i + 20] = p.sway || 0; d[i + 21] = p.swing || 3; d[i + 22] = fly ? 1 : 0; d[i + 23] = p.keo || 0;
            this.ends = Math.max(this.ends, t + wait + life);
            if (++this.head === this.max) { this.head = 0; wrapped = true; } this.used = Math.min(this.max, this.used + 1);
        }
        if (this.gl) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.store); if (wrapped) gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data); else gl.bufferSubData(gl.ARRAY_BUFFER, first * 96, this.data, first * 24, (this.head - first) * 24); }
        if (!this.frame) this.wake();
    }
    wake() {
        const c = this.canvas; c.hidden = false;
        // Hộp thoại đang mở nằm trên mọi lớp, nên lớp hạt phải nhảy lên trên cùng một lần nữa
        if (this.cover && c.showPopover) { c.popover = 'manual'; try { if (c.matches(':popover-open')) c.hidePopover(); c.showPopover(); } catch { /* Trình duyệt cũ: nằm dưới hộp thoại. */ } }
        this.size(); this.dodo(); this.nhip = 0; this.last = performance.now(); this.frame = requestAnimationFrame(this.loop);
    }
    clear() {
        cancelAnimationFrame(this.frame); this.frame = 0; this.used = this.head = this.ends = 0; this.giu = null;
        if (this.gl) this.gl.clear(this.gl.COLOR_BUFFER_BIT); else this.pen?.clearRect(0, 0, this.canvas.width, this.canvas.height);
        if (this.cover) { try { this.canvas.hidePopover?.(); } catch { /* Chưa từng mở. */ } this.canvas.hidden = true; }
        this.onRest?.();
    }
    // Trả lại card đồ hoạ khi bỏ khung vẽ riêng, vì trình duyệt chỉ cho mở chừng chục khung cùng lúc
    close() { this.clear(); removeEventListener('resize', this.resize); removeEventListener('xoay:doi', this.resize); const gl = this.gl; this.gl = null; gl?.getExtension('WEBGL_lose_context')?.loseContext(); }
    draw(stamp) {
        const now = (stamp - this.epoch) / 1000;
        if (now > this.ends + .05 || document.hidden) return this.clear();
        this.frame = requestAnimationFrame(this.loop);
        if (stamp - this.last > 27) this.late++; else this.late = Math.max(0, this.late - .25);
        this.last = stamp;
        // Thiệp còn đang trồi lên và khách có thể cuộn, nên vài khung hình đo lại một lần
        if (this.giu && !(++this.nhip % 3)) this.dodo();
        if (!this.slow && this.late > 16) { this.slow = 1; this.size(); window.May?.ha(); }
        if (this.gl) { const gl = this.gl; gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(this.now, now); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.used); }
        else if (this.pen) this.flat(now);
    }
    // Đường vẽ dự phòng cho máy không có WebGL2: cùng công thức, tối đa 200 hạt
    flat(now) {
        const x = this.pen, d = this.data, C = HatHinh.CELL; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, this.canvas.width, this.canvas.height);
        for (let n = 0, shown = 0; n < this.used && shown < 200; n++) {
            const i = n * 24, a = now - d[i + 4], u = a / d[i + 5]; if (a < 0 || u >= 1 || d[i + 10] > 90) continue;
            let px, py; if (d[i + 22]) { const w = u * u * (3 - 2 * u), v = 1 - w; px = v * v * d[i] + 2 * v * w * (d[i] + d[i + 6]) + w * w * d[i + 2]; py = v * v * d[i + 1] + 2 * v * w * (d[i + 1] + d[i + 7]) + w * w * d[i + 3]; }
            else { const k = Math.max(.01, d[i + 7]), f = (1 - Math.exp(-k * a)) / k; px = d[i] + d[i + 2] * f + d[i + 20] * Math.sin(d[i + 21] * a + d[i + 14]) * Math.min(1, a * 2); py = d[i + 1] + d[i + 3] * f + d[i + 6] / k * (a - f); }
            if (this.vung.some(b => px > b[0] && px < b[2] && py > b[1] && py < b[3])) continue; shown++;
            const size = (d[i + 8] + (d[i + 9] - d[i + 8]) * u) * this.k, o = d[i + 12] + d[i + 13] * a, squash = d[i + 15] ? .16 + .84 * Math.abs(Math.cos(d[i + 14] + d[i + 15] * a)) : 1, cell = d[i + 10];
            x.setTransform(Math.cos(o) * squash, Math.sin(o) * squash, -Math.sin(o), Math.cos(o), px * this.k, py * this.k); x.globalAlpha = Math.min(1, (1 - u) * 2.5) * d[i + 19]; x.globalCompositeOperation = d[i + 11] > .5 ? 'lighter' : 'source-over';
            if (d[i + 16] + d[i + 17] + d[i + 18] < 2.95) { x.fillStyle = `rgb(${d[i + 16] * 255} ${d[i + 17] * 255} ${d[i + 18] * 255})`; x.beginPath(); x.arc(0, 0, size * (d[i + 11] > .5 ? .2 : .34), 0, 7); x.fill(); }
            else x.drawImage(HatHinh.sheet, cell % 8 * C, Math.floor(cell / 8) * C, C, C, -size / 2, -size / 2, size, size);
        }
        x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    }
}

const Vfx = (() => {
    const R = Math.random, RING = 100, RAYS = 101, TAU = Math.PI * 2;
    const quiet = () => document.documentElement.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const small = matchMedia('(max-width: 700px)');
    const hex = colour => { if (Array.isArray(colour)) return colour; const n = parseInt(colour.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
    const gold = hex('#ffd263'), cream = hex('#fff3cf');
    const paints = ['#ffd263', '#ff5a4d', '#ff9fbd', '#6fe0b0', '#8fc0ff', '#fff6dc'].map(hex);
    const pick = list => list[Math.floor(R() * list.length)];
    let san = null, flashed = 0;
    const stage = () => (san ||= new KhungHat(document.getElementById('confetti-canvas'), { cover: true }));
    // Dựng sẵn hình hạt và khung vẽ lúc rảnh sau cú chạm đầu tiên, để hiệu ứng đầu tiên không làm khựng trang
    const idle = fn => (window.requestIdleCallback || (f => setTimeout(f, 200)))(fn, { timeout: 2000 });
    const warm = () => { if (!quiet() && !san?.made) idle(() => { HatHinh.sheet; idle(() => { if (!stage().made) stage().setup(); }); }); };
    addEventListener('pointerdown', warm, { once: true, passive: true });
    // Điểm: { x, y } theo cửa sổ, hoặc một phần tử (lấy giữa phần tử)
    const point = at => { if (at?.trong) return at; if (!at) return { x: khungRong() / 2, y: khungCao() / 2, trong: true }; if (!at.getBoundingClientRect) { const [x, y] = window.Xoay ? Xoay.diem(at.x, at.y) : [at.x, at.y]; return { ...at, x, y, trong: true }; } const b = window.Xoay ? Xoay.hop(at) : at.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height, trong: true }; };
    const spray = (n, make) => Array.from({ length: Math.max(1, Math.round(n)) }, (_, i) => make(i));
    const fan = (angle, spread) => angle + (R() - .5) * spread;

    // Kiểu hạt. o: n (số hạt), power (sức bung), spread, angle, colour, scale
    const kinds = {
        xu: (x, y, o) => spray(o.n ?? 26, () => { const a = fan(o.angle ?? -Math.PI / 2, o.spread ?? 1.5), v = (o.power ?? 760) * (.45 + R() * .7); return { hinh: R() < .5 ? 'xu' : 'xu2', x: x + (R() - .5) * 40, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 1500, drag: .7, size: (20 + R() * 20) * o.scale, life: 1.5 + R() * .7, wait: R() * .12, spin: (R() - .5) * 5, rot: R() * 6, flip: 7 + R() * 9 }; }),
        hoa: (x, y, o) => spray(o.n ?? 30, i => { const a = fan(o.angle ?? -Math.PI / 2, o.spread ?? 2.3), v = (o.power ?? 560) * (.35 + R() * .75), leaf = i % 3; return { hinh: leaf ? pick(['canhMai', 'canhDao', 'canhDao']) : pick(['mai', 'dao']), x: x + (R() - .5) * 60, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 190, drag: 1.7, size: (leaf ? 14 + R() * 12 : 20 + R() * 16) * o.scale, life: 2.6 + R() * 1.8, sway: 16 + R() * 26, swing: 2 + R() * 2, rot: R() * 6, spin: (R() - .5) * 4, flip: 2 + R() * 4 }; }),
        sao: (x, y, o) => spray(o.n ?? 18, () => { const a = R() * TAU, v = (o.power ?? 260) * (.3 + R()); return { hinh: 'sao', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 3.2, g: 40, size: (12 + R() * 26) * o.scale, to: 2, life: .5 + R() * .7, mau: hex(o.colour || pick([gold, cream, cream])), sang: 1, flip: 8 + R() * 9, spin: (R() - .5) * 3 }; }),
        tia: (x, y, o) => spray(o.n ?? 22, () => { const a = o.angle === undefined ? R() * TAU : fan(o.angle, o.spread ?? 1.2), v = (o.power ?? 700) * (.4 + R() * .8); return { hinh: 'tia', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 4, g: 260, size: (5 + R() * 5) * o.scale, to: 1.5, life: .4 + R() * .45, mau: hex(o.colour || pick([gold, cream])), sang: 1, keo: .055 }; }),
        lua: (x, y, o) => [...spray(o.n ?? 30, () => { const a = o.angle === undefined ? R() * TAU : fan(o.angle, o.spread ?? 1.6), v = (o.power ?? 620) * (.3 + R()); return { hinh: 'tia', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 2.6, g: 700, size: (4 + R() * 5) * o.scale, to: 1, life: .4 + R() * .6, mau: hex(pick(['#fff2c0', '#ffb23a', '#ff6a1e'])), sang: 1, keo: .04 }; }), ...spray((o.n ?? 30) / 5, () => ({ hinh: 'lua', x: x + (R() - .5) * 30, y: y + (R() - .5) * 20, vx: (R() - .5) * 160, vy: -60 - R() * 160, drag: 2, size: 50 * o.scale, to: 120 * o.scale, life: .3 + R() * .25, sang: 1, mo: .8 }))],
        khoi: (x, y, o) => spray(o.n ?? 9, () => { const a = R() * TAU, v = (o.power ?? 130) * (.3 + R()); return { hinh: 'khoi', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, drag: 2.6, size: (30 + R() * 30) * o.scale, to: (90 + R() * 60) * o.scale, life: .7 + R() * .7, mau: hex(o.colour || '#fff3dc'), mo: .32, spin: (R() - .5) * 1.4, rot: R() * 6 }; }),
        bui: (x, y, o) => spray(o.n ?? 16, () => { const a = R() * TAU, v = (o.power ?? 230) * (.4 + R() * .7); return { hinh: 'bui', x: x + Math.cos(a) * 26, y: y + Math.sin(a) * 14, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .5 - 16, drag: 4.4, size: (14 + R() * 16) * o.scale, to: (34 + R() * 26) * o.scale, life: .45 + R() * .4, mau: hex(o.colour || '#f2dcae'), mo: .5 }; }),
        giay: (x, y, o) => spray(o.n ?? 40, i => { const a = fan(o.angle ?? -Math.PI / 2, o.spread ?? 2), v = (o.power ?? 820) * (.35 + R() * .8); return { hinh: i % 4 ? 'giay' : 'ruy', x: x + (R() - .5) * 40, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 340, drag: 1.9, size: (12 + R() * 12) * (i % 4 ? 1 : 1.9) * o.scale, life: 2.4 + R() * 1.6, mau: o.colour ? hex(o.colour) : pick(paints), sway: 14 + R() * 22, swing: 3 + R() * 3, rot: R() * 6, spin: (R() - .5) * 8, flip: 5 + R() * 9 }; }),
        lixi: (x, y, o) => spray(o.n ?? 12, () => { const a = fan(o.angle ?? -Math.PI / 2, o.spread ?? 1.8), v = (o.power ?? 700) * (.5 + R() * .6); return { hinh: 'lixi', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 700, drag: 1, size: (34 + R() * 20) * o.scale, life: 1.9 + R() * .8, rot: R() * 6, spin: (R() - .5) * 6, flip: 3 + R() * 5 }; }),
        nhu: (x, y, o) => spray(o.n ?? 14, () => { const a = R() * TAU, v = (o.power ?? 240) * (.3 + R()); return { hinh: 'nhu', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, g: 620, drag: 1.4, size: (5 + R() * 8) * o.scale, life: .7 + R() * .7, rot: R() * 6, spin: (R() - .5) * 14, flip: 9 + R() * 12, mau: o.colour ? hex(o.colour) : [1, 1, 1] }; }),
        nuoc: (x, y, o) => spray(o.n ?? 14, () => { const a = R() * TAU, v = (o.power ?? 300) * (.35 + R() * .8); return { hinh: R() < .5 ? 'giot' : 'tron', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, g: 1100, drag: 1.2, size: (6 + R() * 11) * o.scale, to: 2, life: .5 + R() * .4, mau: hex(o.colour || '#ff9a2e'), rot: R() * 6, spin: (R() - .5) * 8 }; }),
        manh: (x, y, o) => spray(o.n ?? 12, () => { const a = R() * TAU, v = (o.power ?? 340) * (.4 + R() * .8); return { hinh: 'manh', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, g: 1200, drag: .8, size: (9 + R() * 13) * o.scale, life: .7 + R() * .5, mau: hex(o.colour || '#e8b23a'), rot: R() * 6, spin: (R() - .5) * 18, flip: 6 + R() * 10 }; }),
        la: (x, y, o) => kinds.hoa(x, y, o).map(p => ({ ...p, hinh: 'la' })),
        xac: (x, y, o) => kinds.giay(x, y, { n: 46, power: 620, spread: 5, ...o }).map(p => ({ ...p, hinh: 'xac', mau: [1, 1, 1], size: p.size * .9 })),
        tim: (x, y, o) => spray(o.n ?? 10, () => ({ hinh: 'tim', x: x + (R() - .5) * 70, y, vx: (R() - .5) * 90, vy: -120 - R() * 180, drag: .9, size: (14 + R() * 16) * o.scale, life: 1.2 + R() * .8, mau: hex(o.colour || pick(['#ff5f7e', '#ff9fbd'])), sway: 14, swing: 4 })),
        not: (x, y, o) => kinds.tim(x, y, o).map(p => ({ ...p, hinh: 'not', mau: hex(o.colour || '#ffe08a') }))
    };
    const old = { xu: 'xu', mai: 'hoa', dao: 'hoa', canhMai: 'hoa', canhDao: 'hoa', nhu: 'nhu' };

    // Pháo hoa: mọi nấc (bay lên, nở, tàn, nổ lép bép) tính sẵn từ lúc châm ngòi nên máy không phải làm gì thêm giữa chừng.
    function shell(x, y, { from = null, size = 1, colour = pick(paints), type = pick(['cuc', 'cuc', 'doi', 'lieu', 'vong', 'no']), wait = 0, floor = khungCao(), rich = 1 } = {}) {
        const main = hex(colour), second = pick(paints), out = [], rise = from === false ? 0 : .62 + R() * .25, start = from || { x: x + (R() - .5) * 90, y: floor };
        if (rise) {
            out.push({ hinh: 'dom', x: start.x, y: start.y, toi: { x, y }, cong: { x: (x - start.x) * .5, y: (y - start.y) * .82 }, life: rise + .04, size: 13 * size, to: 7 * size, mau: cream, sang: 1, wait });
            for (let i = 0; i < 9 * rich; i++) { const u = i / 9 / rich, w = u * u * (3 - 2 * u), b = { x: start.x + (x - start.x) * .5, y: start.y + (y - start.y) * .82 }, at = k => (1 - w) * (1 - w) * start[k] + 2 * (1 - w) * w * b[k] + w * w * (k === 'x' ? x : y); out.push({ hinh: 'dom', x: at('x'), y: at('y'), vx: (R() - .5) * 26, vy: 20 + R() * 50, drag: 1, size: (5 + R() * 4) * size, to: 1, life: .35 + R() * .4, mau: gold, sang: 1, wait: wait + u * rise, flip: 12 }); }
        }
        const pop = wait + rise, power = 300 * size * (.85 + R() * .3), n = Math.round(({ lieu: 90, vong: 70, tim: 104, doi: 110 }[type] || 124) * rich);
        out.push({ hinh: 'dom', x, y, size: 210 * size, to: 60 * size, life: .24, mau: cream, sang: 1, wait: pop, mo: .9 }, { hinh: 'nen', x, y, size: 380 * size, to: 520 * size, life: .7, mau: main, sang: 1, wait: pop, mo: .35 });
        for (let i = 0; i < n; i++) {
            const a = (type === 'cuc' || type === 'no' || type === 'lieu' ? i * 2.39996 : i / n * TAU) + R() * .05, /* góc vàng nên tia toả đều khắp hướng */ depth = .22 + .78 * Math.sqrt(R()); // tia dài ngắn khác nhau cho giống quả cầu đặc
            let v = power * (type === 'vong' ? 1 : type === 'doi' ? (i % 2 ? 1 : .55) : depth * (.9 + R() * .15)), vx = Math.cos(a) * v, vy = Math.sin(a) * v * (type === 'vong' ? .42 : 1);
            if (type === 'tim') { const s = 16 * Math.pow(Math.sin(a), 3), c = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a); vx = s / 17 * power; vy = -c / 17 * power; v = power; }
            const willow = type === 'lieu', tint = willow ? gold : type === 'doi' ? (i % 2 ? main : second) : i % 6 ? main : cream, drag = willow ? 1.5 : 2.1, g = willow ? 150 : 90, life = (willow ? 2.3 : 1.45) + R() * .55;
            out.push({ hinh: 'tia', x, y, vx: vx * 1.35, vy: vy * 1.35, drag, g, size: (9 + R() * 4) * size, to: 4.500, life, mau: tint, sang: 1, keo: willow ? .34 : .2, wait: pop });
            if (rich >= 1 && i % 2) out.push({ hinh: 'tia', x, y, vx: vx * 1.2, vy: vy * 1.2, drag, g, size: 7 * size, to: 3, life: life * 1.15, mau: tint, sang: 1, keo: .3, mo: .6, wait: pop + .03 });
            if (i % (rich >= 1 ? 4 : 6) === 0) out.push({ hinh: 'sao', x, y, vx: vx * 1.35, vy: vy * 1.35, drag, g, size: 22 * size, to: 7, life: life * 1.12, mau: tint, sang: 1, flip: 15 + R() * 12, wait: pop + .1 });
            if (type === 'no' && i % 4 === 0) { const t = .62 + R() * .35, e = (1 - Math.exp(-drag * t)) / drag, cx = x + vx * 1.35 * e, cy = y + vy * 1.35 * e + g / drag * (t - e); for (let j = 0; j < 5; j++) { const b = R() * TAU, s = 50 + R() * 90; out.push({ hinh: 'dom', x: cx, y: cy, vx: Math.cos(b) * s, vy: Math.sin(b) * s, drag: 3, size: 8 * size, to: 1, life: .28 + R() * .3, mau: cream, sang: 1, flip: 24, wait: pop + t }); } }
        }
        return { parts: out, pop };
    }

    const V = {
        kinds: Object.keys(kinds), quiet, shell, get san() { return stage(); },
        add(list) { if (!quiet() && !document.hidden) stage().add(list); },
        chua(...els) { if (!quiet()) stage().chua(...els); },
        // Vfx.burst(x, y, 'xu', { n, power, angle, spread, colour, scale }) hoặc Vfx.burst(phần tử, 'xu', {...})
        burst(x, y, kind, o) {
            if (typeof x === 'object') { [kind, o] = [y, kind]; ({ x, y } = point(x)); } else ({ x, y } = point({ x, y }));
            const make = kinds[kind]; if (!make || quiet() || document.hidden) return;
            o = { scale: 1, ...o }; o.n = (o.n ?? undefined); const list = make(x, y, o); stage().add(small.matches && list.length > 60 ? list.filter((_, i) => i % 4) : list);
        },
        ring(at, { size = 260, colour = '#ffe2a0', life = .55, wait = 0, mo = .9 } = {}) { const p = point(at); this.add([{ hinh: RING, x: p.x, y: p.y, size: size * .15, to: size * 1.25, life, mau: hex(colour), sang: 1, wait, mo }]); },
        glow(at, { size = 300, colour = '#ffcf6a', life = .7, mo = .7, wait = 0 } = {}) { const p = point(at); this.add([{ hinh: 'nen', x: p.x, y: p.y, size, to: size * 1.5, life, mau: hex(colour), sang: 1, mo, wait }]); },
        rays(at, { size = 620, colour = '#ffd98a', life = 2.2, mo = .5, wait = 0 } = {}) { const p = point(at); this.add([1, -1].map(way => ({ hinh: RAYS, x: p.x, y: p.y, size: size * .7, to: size * 1.1, life, mau: hex(colour), sang: 1, spin: way * .28, rot: R() * 6, mo: mo * (way > 0 ? 1 : .6), wait }))); },
        rain(kind = 'hoa', n = 60, seconds = 1.6) { if (quiet()) return; this.add(spray(small.matches ? n * .7 : n, i => { const coin = kind === 'xu', leaf = i % 3; return { hinh: coin ? pick(['xu', 'xu2']) : kind === 'hoa' ? (leaf ? pick(['canhMai', 'canhDao']) : pick(['mai', 'dao'])) : kind, x: R() * khungRong(), y: -40, vx: (R() - .5) * 60, vy: coin ? 120 + R() * 160 : 50 + R() * 60, g: coin ? 900 : 110, drag: coin ? .5 : 1.2, size: coin ? 20 + R() * 18 : 14 + R() * 18, life: coin ? 2.2 : 6, wait: R() * seconds, sway: coin ? 0 : 24, swing: 1.4 + R() * 2, rot: R() * 6, spin: (R() - .5) * 4, flip: coin ? 8 + R() * 8 : 2 + R() * 3 }; })); },
        // Bay từng hạt từ chỗ này tới chỗ kia, tới nơi thì gọi `each`. Trả về Promise khi hạt cuối tới.
        fly(from, to, { n = 8, kind = 'xu', size = 26, time = .75, gap = .05, each } = {}) {
            const a = point(from), b = point(to); if (quiet() || document.hidden) { for (let i = 0; i < n; i++) each?.(i); return Promise.resolve(); }
            this.add(spray(n, i => ({ hinh: kind === 'xu' && i % 2 ? 'xu2' : kind, x: a.x + (R() - .5) * Math.min(80, a.w || 30), y: a.y + (R() - .5) * 24, toi: b, cong: { x: (b.x - a.x) * .2 + (R() - .5) * 180, y: (b.y - a.y) * .2 - 60 - R() * 130 }, size, to: size * .8, life: time, wait: i * gap, flip: 8 + R() * 6, spin: (R() - .5) * 6 })));
            return new Promise(done => { for (let i = 0; i < n; i++) setTimeout(() => { each?.(i); if (i === n - 1) done(); }, (time * .94 + i * gap) * 1000); });
        },
        // Pháo hoa phủ trang: Vfx.fireworks(5, { over: 2 })
        fireworks(n = 3, { over = n * .35, sound = true, area = [.12, .88, .12, .5], size = 1 } = {}) {
            if (quiet()) return;
            for (let i = 0; i < n; i++) { const x = area[0] + R() * (area[1] - area[0]), wait = i / Math.max(1, n) * over, { parts, pop } = shell(x * khungRong(), (area[2] + R() * (area[3] - area[2])) * khungCao(), { wait, size: size * (small.matches ? .74 : 1), rich: small.matches ? .7 : 1 }); this.add(parts); if (sound && i < 7) Sound.play('no', { delay: pop, pan: x * 1.6 - .8, vol: .5 + R() * .4, pitch: .85 + R() * .35 }); }
        },
        // Pháo hoa trong một khung trời riêng của màn: Vfx.volley(khung, 5, { over: 2, loud: .6 }). Tiếng nổ canh đúng lúc quả nở.
        volley(sky, n = 1, { over = n * .3, wait = 0, area = [.1, .9, .12, .46], size = 1, type, colours, loud = 0, rich, rise = true } = {}) {
            const w = sky.canvas.clientWidth, h = sky.canvas.clientHeight; if (!w || document.hidden) return;
            const fit = size * Math.max(.5, Math.min(1.9, Math.min(w * 1.25, h) / 560));
            for (let i = 0; i < n; i++) {
                const x = area[0] + R() * (area[1] - area[0]), { parts, pop } = shell(x * w, (area[2] + R() * (area[3] - area[2])) * h, { wait: wait + i / n * over, floor: h, from: rise ? null : false, type, colour: colours && pick(colours), size: fit * (.82 + R() * .36), rich: rich ?? (small.matches ? .7 : 1) });
                sky.add(parts); if (!loud) continue; const pan = x * 1.5 - .75;
                if (rise && i % 2 === 0) Sound.play('rit', { delay: wait + i / n * over + .001, pan, vol: loud * .5, pitch: .9 + R() * .25 });
                Sound.play('no', { delay: pop + .001, pan, vol: loud * (.6 + R() * .4), pitch: .82 + R() * .32 });
            }
        },
        // Viết chữ bằng pháo hoa: quả nổ tung ra, từng đốm chạy về đúng chỗ của mình thành nét chữ, đứng lấp lánh rồi rơi dần
        write(sky, text, { top = .12, tall = .5, stay = 3.1, colours = ['#ffc629', '#ff5a4d', '#ff86a8', '#5fd39a', '#7fb2ff', '#fffaf0'], still = quiet() } = {}) {
            const w = sky.canvas.clientWidth, h = sky.canvas.clientHeight; if (!w) return 0; if (!sky.made) sky.setup();
            const mask = document.createElement('canvas'), k = mask.getContext('2d', { willReadFrequently: true }), width = Math.floor(w * .9);
            mask.width = width; mask.height = Math.floor(h * tall); let size = Math.min(mask.height * .62, 190);
            k.font = `900 ${size}px "Phudu", sans-serif`; size = Math.min(size, size * width * .96 / k.measureText(text).width);
            k.font = `900 ${size}px "Phudu", sans-serif`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(text, width / 2, mask.height / 2);
            const pixels = k.getImageData(0, 0, width, mask.height).data, points = [], gap = Math.max(3, size / 17), limit = sky.gl ? 1500 : 180;
            for (let y = 0; y < mask.height; y += gap) for (let x = 0; x < width; x += gap) if (pixels[(Math.floor(y) * width + Math.floor(x)) * 4 + 3] > 130) points.push([x + w * .05, y + h * top]);
            const keep = Math.min(1, limit / points.length), first = pick(colours), pair = [first, pick(colours.filter(c => c !== first))].map(hex), cx = w / 2, cy = h * (top + tall / 2);
            const { parts: out, pop } = shell(cx, cy, { type: 'vong', floor: h, from: still ? false : null, size: .7, rich: still ? .3 : .6 });
            for (const [x, y] of points) {
                if (R() > keep) continue; const mau = x < cx ? pair[0] : pair[1], late = R() * .12;
                if (!still) out.push({ hinh: 'dom', x: cx, y: cy, toi: { x, y }, cong: { x: (x - cx) * 1.1 + (R() - .5) * 60, y: (y - cy) * .4 - 40 * R() }, life: .85, size: gap * 1.5, to: gap * 2.6, mau, sang: 1, wait: pop + late });
                out.push({ hinh: 'dom', x, y, vx: (R() - .5) * 3, vy: 0, g: 9 + R() * 7, drag: .5, life: stay + R() * .7, size: gap * 2.7, to: gap * 1.7, mau, sang: 1, flip: 3 + R() * 5, wait: pop + (still ? 0 : .58) + late });
            }
            sky.add(out); return pop;
        },
        flash(colour = '#fff3cf', strength = .55, ms = 420) { // Một lần chớp, cách nhau ít nhất 1,2 giây cho đỡ mỏi mắt
            if (quiet() || performance.now() - flashed < 1200) return; flashed = performance.now();
            const p = document.createElement('div'); p.className = 'vfx-chop'; p.style.background = colour; document.body.append(p); p.animate([{ opacity: strength }, { opacity: 0 }], { duration: ms, easing: 'ease-out' }).onfinish = () => p.remove();
        },
        shake(node, power = 8, ms = 420) {
            if (quiet() || !node?.animate) return; const n = Math.max(4, Math.round(ms / 45));
            node.animate(spray(n + 1, i => { const k = power * Math.pow(1 - i / n, 1.6); return { translate: i === n ? '0 0' : `${((i % 2 ? 1 : -1) * k * (.7 + R() * .3)).toFixed(1)}px ${((R() - .5) * k * 1.3).toFixed(1)}px` }; }), { duration: ms, easing: 'linear' });
        },
        pop(node, scale = 1.25, ms = 420) { if (!quiet()) node?.animate?.([{ scale: 1 }, { scale, offset: .28 }, { scale: 1 - (scale - 1) * .22, offset: .62 }, { scale: 1 }], { duration: ms, easing: 'ease-out' }); },
        // Số chạy từ a tới b; tick gọi vài lần để lên tiếng
        count(node, a, b, { ms = 900, show = n => Math.round(n).toLocaleString('vi-VN'), tick } = {}) {
            const run = node.chay = (node.chay || 0) + 1; if (quiet() || a === b) { node.textContent = show(b); return Promise.resolve(); }
            return new Promise(done => { const start = performance.now(); let beat = -1; const step = now => { if (node.chay !== run) return done(); const u = Math.min(1, Math.max(0, (now - start) / ms)), e = 1 - Math.pow(1 - u, 3); node.textContent = show(a + (b - a) * e); const t = Math.floor(u * 12); if (t !== beat && u < 1) { beat = t; tick?.(t); } if (u < 1) requestAnimationFrame(step); else done(); }; requestAnimationFrame(step); });
        },
        warm, // vào màn chơi thì gọi, dựng sẵn lúc rảnh
        // Ăn mừng theo bậc: 1 vui, 2 trúng, 3 trúng lớn, 4 nổ hũ. at: chỗ nổ (phần tử hoặc {x, y})
        celebrate(level = 2, at, { sound = true } = {}) {
            const p = point(at); if (sound) Sound.play(['ankhach', 'dung', 'win', 'bigwin', 'nohu'][level] || 'win');
            if (quiet()) return; const wide = Math.min(khungRong(), 900);
            this.glow(p, { size: 180 + level * 60, mo: .42 }); if (level >= 2) this.ring(p, { size: wide * (.4 + level * .12), mo: .7 });
            this.burst(p, 'hoa', { n: 12 + level * 14 }); this.burst(p, 'sao', { n: 8 + level * 7, power: 220 + level * 90 });
            if (level >= 2) this.burst(p, 'xu', { n: 8 + level * 9, power: 560 + level * 110 });
            if (level >= 3) { this.flash('#ffe9ae', .32); this.rays(p, { size: wide * 1.25, mo: .34 }); this.burst(p, 'tia', { n: 40, power: 1100 }); this.rain('xu', 34, 1.4); for (const side of [0, 1]) this.burst({ x: side * khungRong(), y: khungCao() * .92, trong: true }, 'giay', { angle: side ? -2.1 : -1.04, spread: .7, power: 1500, n: 34 }); this.fireworks(level === 4 ? 9 : 4, { over: level === 4 ? 4 : 1.8, area: [.1, .9, .1, .42] }); }
            if (level >= 4) { setTimeout(() => { this.ring(p, { size: wide * 1.5, life: .8, mo: .55 }); this.rain('xu', 90, 2.6); this.burst(p, 'lixi', { n: 16 }); }, 700); this.rain('hoa', 60, 3); }
        }
    };
    return V;
})();

// Tên cũ, giữ cho các màn đang gọi: hoa, cánh hoa và xu
const Petals = {
    init() { },
    clear() { if (Vfx.san.frame) Vfx.san.clear(); },
    burst(x, y, count, list) {
        const coins = list.filter(k => k === 'xu').length / list.length, foil = list.includes('nhu');
        if (coins) Vfx.burst(x, y, 'xu', { n: Math.max(4, count * coins * 1.3) });
        if (coins < 1) Vfx.burst(x, y, 'hoa', { n: count * (1 - coins) });
        if (foil) Vfx.burst(x, y, 'nhu', { n: 16 }); if (count >= 16) Vfx.burst(x, y, 'sao', { n: count / 3 });
    },
    rain(count, list) { if (list.includes('xu')) Vfx.rain('xu', count * .5); Vfx.rain('hoa', count * .6, 3); },
    flecks(x, y) { Vfx.burst(x, y, 'nhu', { n: 4 }); }
};

// Chạm nút nào cũng có tiếng và độ nảy, trừ khi nút đó đã tự kêu
document.addEventListener('click', event => {
    const node = event.target.closest?.('button,.btn,[role=button],[role=tab],summary,a[href]'); if (!node || node.disabled) return;
    if (performance.now() - Sound.heardAt > 70) Sound.play('cham', { vol: .8 });
    if (node.matches('.btn,.sap,.tro,.mode-card,.pn-muc') && !Vfx.quiet()) { node.classList.remove('nay'); void node.offsetWidth; node.classList.add('nay'); setTimeout(() => node.classList.remove('nay'), 360); }
});
document.addEventListener('pointerdown', event => {
    const node = event.target.closest?.('.btn-gold,.sap,.tro'); if (!node || node.disabled || event.pointerType === 'mouse' && event.button) return;
    Vfx.burst(event.clientX, event.clientY, 'nhu', { n: 5, power: 170 }); Vfx.burst(event.clientX, event.clientY, 'sao', { n: 3, power: 130, scale: .7 });
}, { passive: true });
