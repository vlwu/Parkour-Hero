import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EntityManager } from '../src/core/entity-manager.js';
import { createPlayer } from '../src/entities/entity-factory.js';
import { PlayerStateSystem } from '../src/systems/player-state-system.js';
import { MovementSystem } from '../src/systems/movement-system.js';
import { GameFlowSystem } from '../src/systems/game-flow-system.js';
import { GameState } from '../src/managers/game-state.js';
import { InputComponent } from '../src/components/InputComponent.js';
import { PlayerControlledComponent } from '../src/components/PlayerControlledComponent.js';
import { VelocityComponent } from '../src/components/VelocityComponent.js';
import { CollisionComponent } from '../src/components/CollisionComponent.js';
import { RenderableComponent } from '../src/components/RenderableComponent.js';
import { COSMETICS, PLAYER_CONSTANTS } from '../src/utils/constants.js';
import { eventBus } from '../src/utils/event-bus.js';

function player(name) {
    const entityManager = new EntityManager();
    const playerEntityId = createPlayer(entityManager, 0, 0, name);
    const context = { entityManager, playerEntityId, gameState: new GameState() };
    const get = component => entityManager.getComponent(playerEntityId, component);
    const ctrl = get(PlayerControlledComponent);
    const input = get(InputComponent);
    const col = get(CollisionComponent);
    const vel = get(VelocityComponent);
    const sprite = get(RenderableComponent);
    const states = new PlayerStateSystem();
    const movement = new MovementSystem();
    function tick() {
        states.update(1 / 60, context);
        movement.update(1 / 60, context);
        input.jumpPressedThisFrame = false;
    }
    col.isGrounded = true;
    for (let i = 0; i < 45; i++) tick();
    assert.equal(sprite.animationState, 'idle');
    return { ctrl, input, col, vel, sprite, tick, context };
}

test('each dash plays its own sound once, with the original whoosh as fallback', t => {
    const { gameplaySounds } = JSON.parse(readFileSync('public/asset-manifest.json'));
    const heard = [];
    const listen = ({ key }) => heard.push(key);
    eventBus.subscribe('playSound', listen);
    t.after(() => eventBus.unsubscribe('playSound', listen));
    const paths = new Set();
    for (const { id } of [...COSMETICS.dash, { id: 'unknown' }]) {
        const { context, input, tick } = player('PinkMan');
        context.gameState.equippedCosmetics.dash = id;
        heard.length = 0;
        input.dashPressedThisFrame = true;
        tick();
        input.dashPressedThisFrame = false;
        for (let i = 0; i < 15; i++) tick();
        const fallback = id === 'default_dash' || id === 'unknown';
        assert.deepEqual(heard, [fallback ? 'dash' : id]);
        const path = gameplaySounds[heard[0]];
        if (fallback) assert.equal(path, '/assets/Sounds/Whoosh.mp3');
        else assert.equal(readFileSync('public' + path).toString('ascii', 0, 4), 'RIFF');
        paths.add(path);
    }
    assert.equal(paths.size, COSMETICS.dash.length);
});

test('Dusk cannot double jump but can glide, release and land without auto-jumping', () => {
    const { ctrl, input, col, vel, sprite, tick } = player('Dusk');
    assert.equal(ctrl.dashDuration, PLAYER_CONSTANTS.DASH_DURATION * 0.85);
    input.jump = input.jumpPressedThisFrame = true;
    tick();
    col.isGrounded = false;
    input.jumpPressedThisFrame = true;
    tick();
    assert.equal(ctrl.jumpCount, 1);
    assert.equal(sprite.animationState, 'jump');
    assert.equal(vel.vy, -ctrl.jumpForce + PLAYER_CONSTANTS.GRAVITY / 60);
    for (let i = 0; i < 40; i++) tick();
    assert.equal(vel.vy, 100);
    assert.equal(sprite.animationState, 'glide');
    input.jump = false;
    tick();
    assert.equal(sprite.animationState, 'fall');
    assert.ok(vel.vy > 100);
    input.jump = true;
    tick();
    col.isGrounded = true;
    vel.vy = 0;
    tick();
    tick();
    assert.equal(sprite.animationState, 'idle');
    assert.equal(vel.vy, 0);
});

test('Bolt cancels on release, boosts only the first jump and keeps a normal double jump', t => {
    const sounds = [];
    const listen = ({ key }) => sounds.push(key);
    eventBus.subscribe('playSound', listen);
    t.after(() => eventBus.unsubscribe('playSound', listen));
    const effects = [];
    const shakes = [];
    const shake = value => shakes.push(value);
    eventBus.subscribe('cameraShakeRequested', shake);
    t.after(() => eventBus.unsubscribe('cameraShakeRequested', shake));
    const record = ({ type }) => effects.push(type);
    eventBus.subscribe('createParticles', record);
    t.after(() => eventBus.unsubscribe('createParticles', record));
    const { ctrl, input, col, vel, sprite, tick } = player('Bolt');
    assert.equal(ctrl.speed, PLAYER_CONSTANTS.MOVE_SPEED * 0.9);
    input.charge = true;
    for (let i = 0; i < 18; i++) tick();
    assert.ok(Math.abs(ctrl.charge - 0.5) < 0.001);
    input.charge = false;
    tick();
    assert.equal(ctrl.charge, 0);
    assert.deepEqual(effects, []);
    input.charge = true;
    for (let i = 0; i < 40; i++) tick();
    assert.equal(sprite.animationState, 'charge');
    assert.equal(sprite.animationFrame, 5);
    for (let i = 0; i < 30; i++) tick();
    assert.ok(effects.filter(type => type === 'bolt_charge').length >= 6);
    assert.equal(shakes.length, 0);
    sounds.length = 0;
    input.jump = input.jumpPressedThisFrame = true;
    tick();
    assert.equal(vel.vy, -ctrl.jumpForce * Math.SQRT2);
    assert.deepEqual(sounds, ['bolt_jump']);
    assert.ok(!effects.includes('lightning_burst_violet'));
    assert.equal(effects.filter(type => type === 'bolt_launch').length, 1);
    assert.equal(shakes.length, 1);
    assert.ok(effects.includes('bolt_trail'));
    assert.equal(ctrl.charge, 0);
    col.isGrounded = false;
    input.jumpPressedThisFrame = true;
    tick();
    assert.equal(vel.vy, -ctrl.jumpForce + PLAYER_CONSTANTS.GRAVITY / 60);
    assert.deepEqual(sounds, ['bolt_jump', 'double_jump']);
    assert.equal(ctrl.launchTrailTime, 0);
    assert.equal(shakes.length, 1);
});

test('a replay can unlock both heroes, counts each level once and survives save cloning', t => {
    const { context, ctrl } = player('PinkMan');
    let state = context.gameState;
    for (let i = 0; i < 5; i++) {
        state.currentLevelIndex = i;
        state = state.onLevelComplete({ deaths: i < 2 ? 0 : 1, time: i < 4 ? 29 : 30 });
    }
    assert.equal(state.characterProgress('Dusk'), 2);
    assert.equal(state.characterProgress('Bolt'), 4);
    state.showingLevelComplete = false;
    let result;
    const listener = stats => { result = stats; };
    eventBus.subscribe('levelComplete', listener);
    t.after(() => eventBus.unsubscribe('levelComplete', listener));
    ctrl.despawnAnimationFinished = true;
    new GameFlowSystem().update(1, {
        ...context, gameState: state, isRunning: true, level: {},
        levelManager: { hasNextLevel: () => true, hasPreviousLevel: () => true }
    });
    assert.deepEqual(result.unlockedHeroes, ['Dusk', 'Bolt']);
    state = state.onLevelComplete({ deaths: 0, time: 28 }).onLevelComplete({ deaths: 0, time: 27 });
    const restored = new GameState(JSON.parse(JSON.stringify(state)));
    assert.equal(restored.characterProgress('Bolt'), 5);
    assert.equal(restored.characterProgress('Dusk'), 3);
    assert.ok(restored.isCharacterUnlocked('Bolt') && restored.isCharacterUnlocked('Dusk'));
    assert.equal(restored.isCharacterUnlocked('NinjaFrog'), false);
});

test('each new sprite sheet fits the shared animation grid', () => {
    const manifest = JSON.parse(readFileSync('public/asset-manifest.json'));
    for (const id of ['Dusk', 'Bolt']) {
        const { path, extra } = manifest.characters[id];
        for (const state of ['idle', 'run', 'jump', 'double_jump', 'fall', 'cling', 'dash', 'hit', ...(id === 'Bolt' ? ['charge', 'land'] : ['glide'])]) {
            const file = { cling: 'wall_jump.png', land: extra.playerLand, charge: extra.playerCharge, glide: extra.playerGlide }[state] ?? state + '.png';
            const png = readFileSync('public' + path + file);
            assert.equal(png.readUInt32BE(16), 32 * PLAYER_CONSTANTS.ANIMATIONS[state].frameCount);
            assert.equal(png.readUInt32BE(20), 32);
        }
    }
});
