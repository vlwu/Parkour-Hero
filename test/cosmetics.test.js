import test from 'node:test';
import assert from 'node:assert/strict';
import { cosmeticEffects } from '../src/systems/cosmetic-effects.js';
import { PARTICLE_CONFIGS } from '../src/utils/constants.js';

function sample(effect, t, direction = 1) {
    const pixels = [];
    effect((...pixel) => pixels.push(pixel), t, 0.42, direction);
    return pixels;
}

test('procedural cosmetics keep stable geometry and valid colors throughout their lifetime', () => {
    for (const [name, effect] of Object.entries(cosmeticEffects)) {
        assert.ok(PARTICLE_CONFIGS[name].life > 0);
        assert.deepEqual(sample(effect, 0.4), sample(effect, 0.4));
        for (let frame = 0; frame < 60; frame++) {
            const pixels = sample(effect, frame / 60);
            assert.ok(pixels.length > 0, name);
            for (const [x, y, size, color, alpha] of pixels) {
                assert.ok(Number.isFinite(x) && Number.isFinite(y) && size >= 0, name);
                assert.ok(Number.isInteger(color) && color >= 0 && color <= 0xffffff, name);
                assert.ok(alpha >= 0 && alpha <= 1, name);
            }
        }
    }
});

test('implosion closes before the shockwave and ascension rises', () => {
    const radius = t => Math.max(...sample(cosmeticEffects.implosion_death, t).map(([x,y]) => Math.hypot(x,y)));
    assert.ok(radius(0.1) > 50);
    assert.ok(radius(0.69) < 4);
    assert.ok(radius(0.9) > 30);
    const top = t => Math.min(...sample(cosmeticEffects.ascension_death, t).map(([,y]) => y));
    assert.ok(top(0.9) < top(0.2) - 25);
});

test('custom dash trails mirror when the player turns', () => {
    for (const name of ['rainbow_dash', 'starfall_dash', 'fiery_comet_dash']) {
        const draw = cosmeticEffects[name];
        // Symmetric sparkles can emit their two tips in either order.
        const mirrored = sample(draw, 0.3, 1).map(([x, ...rest]) => [(-x || 0), ...rest]);
        assert.deepEqual(sample(draw, 0.3, -1).sort(), mirrored.sort(), name);
    }
});
