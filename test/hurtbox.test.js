import test from 'node:test';
import assert from 'node:assert/strict';
import { EntityManager } from '../src/core/entity-manager.js';
import { createPlayer } from '../src/entities/entity-factory.js';
import { createEnemy } from '../src/entities/enemy-factory.js';
import { Level } from '../src/entities/level.js';
import { VelocityComponent } from '../src/components/VelocityComponent.js';
import { PlayerControlledComponent } from '../src/components/PlayerControlledComponent.js';
import { CollisionSystem } from '../src/systems/collision-system.js';
import { CombatSystem } from '../src/systems/combat-system.js';
import { BulletSystem } from '../src/systems/bullet-system.js';
import { FireTrap } from '../src/traps/FireTrap.js';
import { eventBus } from '../src/utils/event-bus.js';
import { overlapsPlayer } from '../src/utils/player-hitbox.js';

const body = { x: 100, y: 100, width: 26, height: 26 };

function setup(t) {
    const entityManager = new EntityManager();
    const level = new Level({
        gridWidth: 32, gridHeight: 32, tileData: '', startPosition: [0, 0], entities: []
    }, entityManager);
    const playerEntityId = createPlayer(entityManager, 113, 113, 'PinkMan');
    entityManager.getComponent(playerEntityId, PlayerControlledComponent).isSpawning = false;
    const damage = [];
    const record = hit => damage.push(hit.source);
    eventBus.subscribe('playerTookDamage', record);
    t.after(() => eventBus.unsubscribe('playerTookDamage', record));
    return { entityManager, level, playerEntityId, damage };
}

test('two pixels of grace on each side, including diagonal grazes', () => {
    const hit = (x, y) => overlapsPlayer(body, body, { x, y, width: 8, height: 8 });
    for (const [outside, inside] of [[94, 95], [124, 123]]) {
        assert.ok(!hit(outside, 110) && !hit(110, outside));
        assert.ok(hit(inside, 110) && hit(110, inside));
        assert.ok(!hit(outside, inside) && hit(inside, inside));
    }
});

test('enemy grazes are safe in both collision sweeps, deeper contact still hits', t => {
    const ctx = setup(t);
    createEnemy(ctx.entityManager, 'mushroom', 140, 113);
    const collisions = new CollisionSystem();
    collisions.update(1 / 60, ctx);
    assert.deepEqual(ctx.damage, []);
    ctx.entityManager.getComponent(ctx.playerEntityId, VelocityComponent).vx = 60;
    collisions.update(1 / 60, ctx);
    assert.deepEqual(ctx.damage, ['enemy_contact']);
});

test('a one-pixel edge landing still stomps the enemy', t => {
    const ctx = setup(t);
    createEnemy(ctx.entityManager, 'mushroom', 141, 142);
    ctx.entityManager.getComponent(ctx.playerEntityId, VelocityComponent).vy = 120;
    let stomps = 0;
    const record = () => stomps++;
    eventBus.subscribe('enemyStomped', record);
    t.after(() => eventBus.unsubscribe('enemyStomped', record));
    new CollisionSystem().update(1 / 60, ctx);
    assert.equal(stomps, 1);
    assert.deepEqual(ctx.damage, []);
});

test('harmful traps use the inset while movement aids retain edge contact', () => {
    const combat = new CombatSystem();
    const hitbox = { x: 125, y: 110, width: 16, height: 16 };
    for (const type of ['trampoline', 'fan', 'arrow_bubble', 'spike', 'saw', 'spiked_ball']) {
        assert.equal(combat._isCollidingWith(body, body, { type, hitbox }),
            ['trampoline', 'fan', 'arrow_bubble'].includes(type));
    }
});

test('active flames and bullets ignore a graze but damage on a direct hit', t => {
    const ctx = setup(t);
    const fire = new FireTrap(133, 134, {});
    fire.state = 'on';
    fire.update(1 / 60, body, eventBus);
    const collisions = new CollisionSystem();
    collisions.update(1 / 60, ctx);
    const bullets = new BulletSystem(collisions);
    const shoot = x => {
        bullets.bulletQueue.push({ x, y: 108, config: { width: 8, height: 8, damage: 10 } });
        bullets.update(1 / 60, ctx);
    };
    shoot(129);
    assert.deepEqual(ctx.damage, []);
    fire.x -= 2;
    fire.update(1 / 60, body, eventBus);
    shoot(127);
    assert.deepEqual(ctx.damage, ['fire', 'bullet']);
});
