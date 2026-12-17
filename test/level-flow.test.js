import test from 'node:test';
import assert from 'node:assert/strict';
import { eventBus } from '../src/utils/event-bus.js';
import { SoundManager, MUSIC_TRACKS } from '../src/managers/sound-manager.js';
import { TransitionSystem } from '../src/systems/transition-system.js';

test('level and menu events preserve the selected track, position and play/pause state', async (t) => {
    const pageUrl = 'https://game.example/index.html';
    let sourceChanges = 0;
    let plays = 0;
    t.mock.method(console, 'warn', () => {});
    t.mock.method(console, 'error', () => {});
    globalThis.window = {location: {href: pageUrl}};
    t.after(() => { delete globalThis.window; delete globalThis.Audio; });
    globalThis.Audio = class {
        paused = true;
        currentTime = 0;
        get src() { return this.url; }
        set src(value) {
            this.url = new URL(value, pageUrl).href;
            this.currentTime = 0;
            sourceChanges++;
        }
        addEventListener() {}
        async play() { this.paused = false; plays++; }
        pause() { this.paused = true; }
    };
    const sound = new SoundManager();
    t.after(() => sound.destroy());
    t.mock.method(sound, 'saveSettings', async () => {});
    const flush = () => new Promise(resolve => setImmediate(resolve));

    eventBus.publish('levelLoaded');
    await flush();
    assert.equal(sound.musicAudio.src, new URL(MUSIC_TRACKS[0].path, pageUrl).href);
    sound.musicAudio.currentTime = 35;
    for (const event of ['levelComplete', 'gamePaused', 'exitToMenu', 'levelLoaded', 'gameResumed']) {
        eventBus.publish(event);
    }
    await flush();
    assert.equal(sound.musicAudio.currentTime, 35);
    assert.equal(sourceChanges, 1);
    assert.equal(plays, 1);

    eventBus.publish('togglePlayPauseMusic');
    eventBus.publish('levelLoaded');
    eventBus.publish('gameResumed');
    await flush();
    assert.equal(sound.musicAudio.paused, true);
    assert.equal(sound.musicAudio.currentTime, 35);
    eventBus.publish('togglePlayPauseMusic');
    await flush();
    assert.equal(sound.musicAudio.currentTime, 35);
    assert.equal(plays, 2);

    sound.skipMusic(1);
    await flush();
    assert.equal(sound.musicAudio.src, new URL(MUSIC_TRACKS[1].path, pageUrl).href);
    assert.equal(sound.musicAudio.currentTime, 0);
    assert.equal(sourceChanges, 2);
});

test('the diamond wipe covers and reveals from top left to bottom right, holding during load', async () => {
    const canvas = { width: 1920, height: 1080 };
    const transition = new TransitionSystem(canvas, { transition: {} });
    const diamonds = [];
    const ctx = {
        save() {}, restore() {}, setTransform() {},
        drawImage(_image, x, y, size) {
            diamonds.push({ x: x + size / 2, y: y + size / 2, radius: size / 2 });
        }
    };
    let finishLoad;
    let completed = false;
    transition.start(() => new Promise(resolve => { finishLoad = resolve; }), () => { completed = true; });
    transition.render(ctx);
    assert.equal(diamonds.length, 0);
    const covered = (x, y) => diamonds.some(d => Math.abs(x - d.x) + Math.abs(y - d.y) < d.radius);
    transition.update(0.25);
    transition.render(ctx);
    assert.ok(covered(0, 0));
    assert.ok(!covered(canvas.width, canvas.height));
    diamonds.length = 0;
    transition.update(0.25);
    await Promise.resolve();
    transition.update(1);
    assert.equal(transition.state, 'covered');
    transition.render(ctx);
    for (let y = 0; y <= canvas.height; y += 8) {
        for (let x = 0; x <= canvas.width; x += 8) {
            assert.ok(covered(x, y));
        }
    }
    finishLoad();
    await new Promise(resolve => setImmediate(resolve));
    diamonds.length = 0;
    transition.update(0.275);
    transition.render(ctx);
    assert.ok(!covered(0, 0));
    assert.ok(covered(canvas.width, canvas.height));
    transition.update(0.275);
    assert.equal(completed, true);
    assert.equal(transition.state, 'idle');
});
