// Portrait layers share a 1080 × 1350 design space. The caller owns the photo and lettering.
const PortraitArt = (() => {
    const ink = '#2a1410', tau = Math.PI * 2;
    const palettes = {
        son: { sky: '#e8331f', ray: '#d4201c', sun: '#ffc629', sunRay: '#ffb800', ground: '#9c1016', bat: '#ffc629', bloom: '#ffc629', heart: '#d4201c' },
        jade: { sky: '#ffc629', ray: '#ffb800', sun: '#fffaf0', sunRay: '#ffedbd', ground: '#12704a', bat: '#d4201c', bloom: '#ffdf5c', heart: '#d4201c' },
        peach: { sky: '#ffb0c6', ray: '#ff9db8', sun: '#fffaf0', sunRay: '#ffe1ea', ground: '#ffd3df', bat: '#ff6f98', bloom: '#ff86a8', heart: '#ffc629' }
    };
    const goat = new Image();
    goat.src = 'art/de-dau.svg';
    const paletteOf = theme => palettes[theme] || palettes.son;
    function shape(c, path, fill, width = 8) {
        const p = typeof path === 'string' ? new Path2D(path) : path;
        if (fill) { c.fillStyle = fill; c.fill(p); }
        if (width) { c.lineWidth = width; c.strokeStyle = ink; c.stroke(p); }
    }
    function circle(c, x, y, r, fill, width) {
        const p = new Path2D(); p.arc(x, y, r, 0, tau); shape(c, p, fill, width);
    }
    function rays(c, x, y, r, count, color) {
        c.fillStyle = color;
        for (let i = 0; i < count; i++) {
            c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, i * tau / count, (i + .5) * tau / count); c.fill();
        }
    }
    function flower(c, x, y, r, tilt, p) {
        c.save(); c.translate(x, y); c.rotate(tilt); c.scale(r / 50, r / 50);
        for (let i = 0; i < 5; i++) {
            const petal = new Path2D(); petal.ellipse(0, -27, 21, 26, 0, 0, tau);
            shape(c, petal, p.bloom, 350 / r); c.rotate(tau / 5);
        }
        circle(c, 0, 0, 13, p.heart, 300 / r);
        c.restore();
    }
    function start(c) { c.save(); c.lineJoin = c.lineCap = 'round'; }
    return {
        back(c, theme) {
            const p = paletteOf(theme);
            start(c);
            c.fillStyle = p.sky; c.fillRect(0, 0, 1080, 1350);
            rays(c, 540, 700, 1100, 22, p.ray);
            circle(c, 540, 700, 440, p.sun, 10);
            rays(c, 540, 700, 434, 22, p.sunRay);
            c.restore();
        },
        front(c, theme) {
            const p = paletteOf(theme);
            start(c);
            // Nền chữ phía dưới
            shape(c, 'M-20 1114Q70 1072 160 1108T340 1108T540 1108T740 1108T920 1108T1100 1108V1380H-20Z', p.ground, 10);
            // Mái bạt
            for (let i = 0; i < 12; i++) shape(c, 'M' + i * 90 + '-10h90v52a45 34 0 0 1-90 0z', i % 2 ? '#fffaf0' : p.bat, 7);
            // Cành hoa hai góc
            for (const right of [false, true]) {
                c.save();
                if (right) { c.translate(1080, 0); c.scale(-1, 1); }
                const twig = 'M-20 1190C40 1120 60 1050 74 930M44 1080C100 1060 150 1050 214 1066';
                shape(c, twig, null, 26);
                c.lineWidth = 11; c.strokeStyle = '#7a4326'; c.stroke(new Path2D(twig));
                shape(c, 'M72 1010Q110 960 158 962 146 1014 72 1010Z', '#8fd0b8', 7);
                for (const [x, y, r, a] of [[74, 922, 42, .2], [36, 1030, 50, -.3], [128, 1066, 56, .4], [226, 1072, 38, 0], [40, 1140, 58, .5]]) flower(c, x, y, r, a, p);
                c.restore();
            }
            if (goat.complete && goat.naturalWidth) c.drawImage(goat, 868, 236, 176, 166);
            c.lineWidth = 16; c.strokeStyle = ink; c.strokeRect(8, 8, 1064, 1334);
            c.restore();
        }
    };
})();
