// Each effect draws from normalized age, with one stable phase per emission.
// Coordinates are local to its origin. Pixels use the particle shader's solid quad.
const TAU = Math.PI * 2;
const white = 0xfffbe9, gold = 0xffc34c, cyan = 0x75faff;
const spectrum = [0xff568a, 0xff9145, 0xffe56a, 0x53f3aa, 0x51caff, 0xb786ff];
const crystal = [0x61efff, 0x9285ff, 0xff80c7, 0x65baff];

function star(dot, x, y, radius, color, alpha = 1) {
    dot(x, y, radius * 2, color, alpha * 0.14);
    for (let i = 2; i <= radius; i += 2) {
        dot(x - i, y, 2, color, alpha);
        dot(x + i, y, 2, color, alpha);
        dot(x, y - i, 2, color, alpha);
        dot(x, y + i, 2, color, alpha);
    }
    dot(x, y, 3, white, alpha);
}

function ring(dot, radius, color, alpha, y = 0, aspect = 1) {
    const count = Math.ceil(TAU * radius / 2);
    for (let i = 0; i < count; i++) {
        const a = TAU * i / count;
        dot(Math.cos(a) * radius, y + Math.sin(a) * radius * aspect, 2, color, alpha);
    }
}

function shatter(dot, t, phase) {
    if (t < 0.24) {
        ring(dot, 5 + 180 * t, cyan, 1 - t / 0.24);
        star(dot, 0, 0, 18 - 74 * t, white, 1 - t / 0.24);
    }
    const alpha = Math.min(1, (1 - t) * 3);
    for (let i = 0; i < 18; i++) {
        const a = phase + TAU * i / 18;
        const r = (34 + (i * 17 % 35)) * (1 - (1 - t) ** 4);
        const x = Math.cos(a) * r, y = Math.sin(a) * r + 62 * t * t - 19 * t;
        const color = crystal[i % 4];
        const spin = a + (i % 2 ? 8 : -6) * t;
        const dx = Math.cos(spin), dy = Math.sin(spin);
        // Tapered shards with a bright bevel and a dark opposite face.
        const length = (5 + i % 5) * (1 - 0.5 * t);
        for (let j = -length; j < length; j += 1.5) {
            const w = 1 - Math.abs(j) / length;
            dot(x + dx*j, y + dy*j, 2 + 4*w, 0x493794, alpha);
            dot(x + dx*j - dy, y + dy*j + dx, 1 + 3*w, color, alpha);
        }
        dot(x - dy*2, y + dx*2, 2, white, alpha);
        if (i % 3 === 0) star(dot, x * 0.7, y * 0.7, 4, color, alpha);
    }
}

function implosion(dot, t, phase) {
    if (t < 0.7) {
        const u = t / 0.7;
        const radius = 59 * (1 - u*u);
        for (let i = 0; i < 6; i++) {
            for (let j = 0; j < 19; j++) {
                const a = phase + i * TAU / 6 + 6 * u*u - j * 0.081;
                const r = radius * (0.28 + j * 0.041);
                const x = Math.cos(a) * r, y = Math.sin(a) * r;
                dot(x, y, 5 - j * 0.16, j < 8 ? 0xb459ff : 0x7137d5, 1 - j / 22);
                if (j % 6 === 0) dot(x, y, 2, i % 2 ? cyan : 0xffbaff, 1);
            }
        }
        const core = 2 + 10 * Math.sin(Math.PI * u);
        for (let r = core; r > 0; r -= 1.5) ring(dot, r, 0x150b37, 1);
        ring(dot, core, 0xffa9ff, 1);
    } else {
        const u = (t - 0.7) / 0.3;
        star(dot, 0, 0, 16 * (1-u), 0xf5aaff, 1-u);
        ring(dot, 4 + 44 * u, 0xbb87ff, 1-u, 0, 0.32);
        ring(dot, 3 + 29 * u, cyan, (1-u) * 0.8);
    }
}

function ascension(dot, t, phase) {
    const y = 13 - 54 * t*t;
    const alpha = Math.min(1, 4 * (1-t));
    const spread = Math.min(1, 0.1 + 4*t) * (1 - 0.5*t*t);
    for (const side of [-1, 1]) {
        for (let i = 0; i < 6; i++) {
            const length = (36 - i * 4) * spread;
            const slope = i / 8 + 0.12 * Math.sin(t * 11);
            // Draw the whole shadow first so adjacent pixels never overwrite the highlight.
            for (const shadow of [true, false]) {
                for (let j = 0; j < length; j++) {
                    const x = side * (5 + j);
                    const h = y + i * 2 - 6 - j * j / 52 + j * slope;
                    if (shadow) dot(x, h + 2, 4, 0x54bbeb, alpha);
                    else dot(x, h, 3, i % 2 ? 0x96ffff : white, alpha);
                }
            }
        }
    }
    ring(dot, 10, gold, alpha, y-17, 0.32);
    for (let i = -7; i <= 7; i++) {
        const w = 1 - Math.abs(i) / 7;
        dot(0, y+i, 2+8*w, gold, alpha);
    }
    star(dot, 0, y, 4, white, alpha);
    for (let i = 0; i < 18; i++) {
        const u = (t + i / 18) % 1;
        const x = Math.sin(phase + 2.4*i + t*3) * (9 + i);
        dot(x, y + 44 - u*58, i%3 + 1, i%2 ? cyan : gold, Math.sin(Math.PI*u)*alpha);
    }
}

function rainbow(dot, t, phase, dir) {
    for (let j = 0; j < 9; j++) {
        const x = j * 4;
        for (let i = 0; i < spectrum.length; i++) {
            dot(-dir*x, (i-2.5)*3 + 2*Math.sin(x/12 + t*4), 4, spectrum[i], (1-t)*0.85);
        }
    }
    star(dot, -dir*20, Math.sin(phase)*12, 4, white, 1-t);
}

function comet(dot, t, phase, dir) {
    for (let i = 0; i < 12; i++) {
        const u = (i + 1) / 12;
        const x = -dir * (u*29 + 24*t);
        const y = Math.sin(i*2.4+phase)*(4+9*t) - 23*t*t;
        const size = 4 + 12 * (1-u) * (1-t);
        dot(x, y, size, 0xe33637, (1-t)*0.8);
        dot(x, y-2, size*0.65, t < 0.35 ? gold : 0xff7728, 1-t);
        if (i%3 === 0) dot(x, y-16*t, 2, white, 1-t);
    }
}

function starfall(dot, t, phase, dir) {
    for (let i = 0; i < 3; i++) {
        const x = -dir*(i*12 + t*19);
        const y = Math.sin(phase+i*2)*12 + 26*t*t;
        for (let j = 1; j <= 4; j++) dot(x+dir*j*2, y-j*2, 2, 0x967aff, (1-t)*(1-j/5));
        star(dot, x, y, 3+3*Math.sin(Math.PI*t), i === 1 ? gold : cyan, 1-t);
    }
}

function bubble(dot) {
    ring(dot, 21, 0x55caff, 0.58);
    for (let i = 0; i < 9; i++) {
        const a = 3.55 + i*0.105;
        dot(18*Math.cos(a), 18*Math.sin(a), 2, white, 0.88);
        dot(-20*Math.cos(a), -20*Math.sin(a), 2, 0xb69bff, 0.86);
    }
}

export const cosmeticEffects = {
    shatter_death: shatter,
    implosion_death: implosion,
    ascension_death: ascension,
    rainbow_dash: rainbow,
    fiery_comet_dash: comet,
    starfall_dash: starfall,
    bubble_shield_base: bubble,
    bubble_trail(dot, t, phase) {
        const x = 19*Math.cos(phase), y = 15*Math.sin(phase)-26*t;
        for (let i = 0; i < 8; i++) dot(x+3*Math.cos(i*TAU/8), y+3*Math.sin(i*TAU/8), 2, i === 5 ? white : cyan, 1-t);
    },
    orbit_node(dot, t) {
        dot(0, 0, 8*(1-t), 0x446aff, 0.7*(1-t));
        star(dot, 0, 0, 5*(1-t), cyan, 1-t);
    },
    supercharge_aura(dot, t, phase) {
        const x = Math.cos(phase)*16, y = -t*38;
        for (let i = 0; i < 6; i++) {
            const offset = i < 3 ? -i : 6-i;
            dot(x+offset, y+i*2, 3, i < 3 ? gold : 0xff812f, 1-t);
        }
        dot(x, y, 2, white, 1-t);
    },
    radiant_ray(dot, t, phase) {
        const r = 16 + t*16;
        star(dot, Math.cos(phase)*r, Math.sin(phase)*r, 6, 0xffe68a, Math.sin(Math.PI*t));
    }
};
