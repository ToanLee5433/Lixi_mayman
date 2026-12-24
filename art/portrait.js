// Portrait layers share a 1080 × 1350 design space. The caller owns the photo and lettering.
const PortraitArt = (() => {
    const palettes = {
        son: {
            sky: ['#ff9043', '#eb3a27', '#b30926', '#800d27'], moon: ['#fff3bc', '#ffc966', '#ec6427'],
            edge: '#ffbf59', glint: '#fff3b0', foot: '#920e26', twig: '#5b1729',
            leaves: ['#fb9a27', '#b32b1f'], bloom: ['#fff8dc', '#ffbeb2', '#f5525c']
        },
        jade: {
            sky: ['#77c489', '#218373', '#075446', '#052e35'], moon: ['#fff7ce', '#ffda79', '#e59538'],
            edge: '#f4c571', glint: '#fff6bf', foot: '#063d39', twig: '#312633',
            leaves: ['#a6da8b', '#176f51'], bloom: ['#fff8b5', '#ffda36', '#f68a1e']
        },
        peach: {
            sky: ['#fff4da', '#ffd3c9', '#ffb4b6', '#ea8193'], moon: ['#fffbee', '#ffead0', '#ffc19b'],
            edge: '#bb6e37', glint: '#fff8d7', foot: '#ffe0d7', twig: '#762844',
            leaves: ['#d77182', '#892944'], bloom: ['#ffedec', '#fa86a6', '#be224b']
        }
    };
    const tau = Math.PI * 2;
    function paint(c, theme, foreground) {
        const p = palettes[theme] || palettes.son;
        c.save();
        c.lineJoin = c.lineCap = 'round';
        function at(x, y, scale, rotation, draw, mirror = false) {
            c.save();
            c.translate(x, y);
            c.rotate(rotation);
            c.scale(mirror ? -scale : scale, scale);
            draw();
            c.restore();
        }
        function gradient(g, stops) {
            stops.forEach((color, i) => g.addColorStop(i / (stops.length - 1), color));
            return g;
        }
        const linear = (x, y, a, b, ...colors) => gradient(c.createLinearGradient(x, y, a, b), colors);
        const radial = (x, y, r, ...colors) => gradient(c.createRadialGradient(x, y, 0, x, y, r), colors);
        function draw(shape, fill, stroke, width = 2) {
            const path = typeof shape === 'string' ? new Path2D(shape) : shape;
            if (fill) { c.fillStyle = fill; c.fill(path); }
            if (stroke) { c.lineWidth = width; c.strokeStyle = stroke; c.stroke(path); }
        }
        function oval(x, y, rx, ry, ...style) {
            const path = new Path2D();
            path.ellipse(x, y, rx, ry, 0, 0, tau);
            draw(path, ...style);
        }
        const dot = (x, y, r, ...style) => oval(x, y, r, r, ...style);
        const sparkle = (x, y, r) => at(x, y, r / 20, 0, () => {
            draw('M0-20Q2-2 15 0Q2 2 0 20Q-2 2-15 0Q-2-2 0-20Z', p.glint);
        });
        function cloud(x, y, s, flip) {
            at(x, y, s, 0, () => {
                draw('M-20 0H119C149 0 149-39 125-39C106-39 106-16 120-16C128-16 130-26 124-26M98-14H16M79-25H17C-11-25-11-58 10-58C25-58 25-40 14-40M32-43C35-63 58-69 72-55C72-98 136-94 127-49M87-37C104-37 105-60 90-60C80-60 79-48 87-48M150-11H235M157-20H193M58 10H-48', null, p.edge + 'd0', 2.3);
            }, flip);
        }
        function burst(x, y, scale) {
            at(x, y, scale, 0, () => {
                for (let i = 0; i < 24; i++) {
                    const h = i % 2 ? 70 : 102;
                    const g = linear(0, -13, 0, -h, p.glint + '00', p.glint);
                    draw('M0-13V-' + h, null, g, i % 2 ? 1.6 : 3);
                    dot(0, -h - 12, i % 2 ? 2.5 : 4, p.glint);
                    c.rotate(tau / 24);
                }
                sparkle(0, 0, 12);
            });
        }
        function sky() {
            c.fillStyle = radial(540, 630, 860, ...p.sky);
            c.fillRect(0, 0, 1080, 1350);
            const scallops = new Path2D();
            for (let row = 0; row < 37; row++) {
                for (let x = (row % 2) * 42; x <= 1130; x += 84) {
                    for (let r = 14; r <= 42; r += 14) {
                        scallops.moveTo(x - r, row * 42);
                        scallops.arc(x, row * 42, r, Math.PI, tau);
                    }
                }
            }
            draw(scallops, null, p.edge + '20', 1.4);
            const moonY = 700;
            dot(540, moonY, 560, radial(540, moonY, 560, p.glint + '00', p.glint + '1b', p.glint + '50', p.glint + '00'));
            dot(540, moonY, 449, null, p.glint + 'a8', 1.8);
            dot(540, moonY, 430, linear(540, 270, 540, 1110, ...p.moon), p.glint, 3);
            dot(540, moonY, 396, null, p.glint + 'aa', 1.5);
            at(540, moonY, 1, 0, () => {
                for (let i = 0; i < 160; i++) {
                    draw(i % 4 === 0 ? 'M0-420V-402' : 'M0-420V-411', null, '#fffbe4ba', 2.6);
                    c.rotate(tau / 160);
                }
            });
            burst(175, 403, 1.1);
            burst(908, 365, .86);
            burst(1000, 684, .64);
            cloud(13, 629, 1.21, false);
            cloud(1032, 519, 1.07, true);
            cloud(1098, 830, 1.25, true);
            cloud(129, 860, .74, false);
            draw('M0 934Q46 884 102 916C133 823 242 879 270 946Q300 923 365 991H665Q740 907 801 946Q865 848 915 912Q968 847 1080 891V1350H0Z', p.sky[2] + 'b0', p.edge, 2);
            draw('M0 995Q67 968 98 1001Q180 957 226 1015Q327 977 413 1060H682Q748 989 842 1012Q921 941 951 960Q996 901 1080 937V1350H0Z', p.foot + 'c9', p.edge, 2);
            // A fixed pattern keeps sparkles still between preview and export.
            for (let i = 0; i < 105; i++) {
                const x = ((i * 137) % 260) + (i % 2 ? 830 : 0);
                const y = 280 + (i * 271) % 790;
                if (i % 8 === 0) sparkle(x, y, 10 + i % 11);
                else dot(x, y, 1 + i % 3, p.glint + 'cd');
            }
        }
        function lantern(x, y, scale) {
            at(x, y, scale, 0, () => {
                const gold = linear(-25, 0, 23, 0, '#da8523', '#fff3a4', '#f0a329');
                draw('M0-420V105', null, '#ffcf68', 3);
                dot(0, 0, 145, radial(0, 0, 145, '#ffdd84b5', '#ffba511f', '#ffba5100'));
                draw('M-10 102L-14 162L-6 156L0 166L6 156L14 162L10 102Z', gold);
                draw('M-5 107L-7 150M0 107V159M5 107L7 150', null, '#b93522a8', 2);
                dot(0, 89, 9, gold, '#fff1ae');
                draw('M-11 100H11V109H-11Z', gold, '#feba4c');
                oval(0, 0, 65, 68, radial(-12, -16, 86, '#ffb347', '#ff5428', '#cf1026', '#8d0824'), '#ffce69', 3);
                for (const r of [21, 46]) oval(0, 0, r, 68, null, '#ffe088bf', 2.5);
                draw('M-52-38Q0-20 52-38M-52 38Q0 20 52 38', null, '#ffe98a', 2);
                for (const h of [-68, 68]) {
                    c.fillStyle = gold;
                    c.fillRect(-24, h - 7, 48, 14);
                    c.fillStyle = '#fff3bb';
                    c.fillRect(-24, h - 4, 48, 2);
                }
                sparkle(0, 0, 22);
            });
        }
        function blossom(x, y, r, tilt) {
            at(x, y, r / 50, tilt, () => {
                dot(0, 4, 55, radial(0, 4, 55, '#64191b66', '#64191b44', '#64191b00'));
                for (let i = 0; i < 5; i++) {
                    const petal = linear(0, -50, 0, -3, ...p.bloom);
                    draw('M0 3C-16-3-35-34-17-47Q-8-53 0-45Q11-54 18-46C34-32 16-4 0 3Z', petal, p.bloom[0], 1.4);
                    draw('M0 0L-12-32L-3-18L0-39L3-18L12-32Z', '#fff9d867');
                    c.rotate(tau / 5);
                }
                dot(0, 0, 12, '#e56223');
                dot(0, 0, 7, '#ffc235');
                for (let i = 0; i < 12; i++) {
                    const end = i % 2 ? 17 : 22;
                    draw('M0-6V-' + end, null, '#fff5a1', 1.7);
                    dot(0, -end, 2.5, '#ffed79', '#fff5c4', 1);
                    c.rotate(tau / 12);
                }
            });
        }
        function leaf(x, y, angle, scale) {
            at(x, y, scale, angle, () => {
                draw('M0 0Q-36-34 2-75Q37-39 0 0Z', linear(-15, -16, 11, -48, ...p.leaves), p.edge, 1.4);
                draw('M0 0Q4-32 2-74', null, p.glint + 'ac', 1.6);
            });
        }
        function bouquet(right) {
            draw('M-24 1261L83 1128L97 1050L119 1010L114 1049L124 1102L187 1062L256 1068L191 1081L112 1143L74 1210L32 1317L-24 1328Z', p.twig, p.edge, 2);
            draw('M-25 1175Q65 1100 43 988L61 1023L58 1072L111 1028L149 971L135 1022L47 1119L9 1198Z', p.twig);
            leaf(117, 1108, .48, 1.23);
            leaf(42, 1052, -.46, 1.1);
            leaf(203, 1067, 1.08, .9);
            leaf(92, 1115, 1.75, 1.1);
            leaf(76, 1210, .69, .97);
            leaf(37, 1240, 2.34, 1.3);
            leaf(32, 983, .5, .8);
            leaf(104, 1043, -.16, .7);
            for (const [x, y, r, a] of [
                [28, 982, 28, .3], [74, 1039, 43, -.4], [141, 1000, 19, .2],
                [255, 1068, 21, .45], [207, 1069, 38, -.07], [27, 1102, 42, .5],
                [144, 1088, 55, -.5], [87, 1147, 46, .21], [31, 1217, 55, -.4],
                [81, 1274, 26, .82], [17, 1300, 29, .3]
            ]) blossom(x, y, r, right ? a + .55 : a);
            sparkle(241, 1118, 16);
            sparkle(96, 1216, 13);
            sparkle(69, 942, 20);
        }
        function frame() {
            const fade = c.createLinearGradient(0, 990, 0, 1145);
            for (const [stop, alpha] of [[0,'00'], [.25,'25'], [.7,'da'], [1,'ff']]) fade.addColorStop(stop, p.foot + alpha);
            c.fillStyle = fade;
            c.fillRect(0, 990, 1080, 360);
            const gilt = linear(0, 0, 1080, 1350, p.edge, p.glint, p.edge, p.glint, p.edge);
            c.strokeStyle = gilt;
            c.lineWidth = 3;
            c.strokeRect(17, 17, 1046, 1316);
            draw('M33 94Q94 94 94 33H986Q986 94 1047 94V1256Q986 1256 986 1317H94Q94 1256 33 1256Z', null, gilt, 1.6);
            for (const y of [33, 1317]) at(540, y, 1, 0, () => {
                draw('M-100 0H-43L-34-5L-25 0L-34 5L-43 0M100 0H43L34-5L25 0L34 5L43 0', null, p.edge, 2);
                draw('M0-12L20 0L0 12L-20 0Z', p.foot, p.edge, 2);
                dot(0, 0, 4, p.glint);
            });
            lantern(54, 233, .49);
            lantern(122, 141, .92);
            lantern(1024, 129, .52);
            lantern(958, 193, .9);
            for (const right of [false, true]) {
                at(right ? 1080 : 0, 0, 1, 0, () => {
                    draw('M-5-2L98 35L176 45L102 49L52 40L23 100L31 39L-5 27Z', p.twig);
                    leaf(80, 35, 1.3, .75);
                    leaf(35, 49, 2.9, .8);
                    blossom(22, 29, 43, .3);
                    blossom(70, 41, 29, -.4);
                    blossom(157, 43, 18, .31);
                    blossom(31, 93, 16, .65);
                    sparkle(174, 252, 15);
                    at(0, right ? -16 : 0, 1, 0, () => bouquet(right));
                }, right);
            }
        }
        if (foreground) frame();
        else sky();
        c.restore();
    }
    return {
        back(ctx, theme) { paint(ctx, theme, false); },
        front(ctx, theme) { paint(ctx, theme, true); }
    };
})();
