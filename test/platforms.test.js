import test from 'node:test';
import assert from 'node:assert/strict';
import { EntityManager } from '../src/core/entity-manager.js';
import { PositionComponent } from '../src/components/PositionComponent.js';
import { VelocityComponent } from '../src/components/VelocityComponent.js';
import { CollisionComponent } from '../src/components/CollisionComponent.js';
import { PlayerControlledComponent } from '../src/components/PlayerControlledComponent.js';
import { createPlayer } from '../src/entities/entity-factory.js';
import { Level } from '../src/entities/level.js';
import { TrapComponent } from '../src/components/TrapComponent.js';
import { TrapSystem } from '../src/systems/trap-system.js';
import { MovementSystem } from '../src/systems/movement-system.js';
import { CollisionSystem } from '../src/systems/collision-system.js';

for (const type of ['brown_platform', 'grey_platform', 'falling_platform']) {
    test(`${type} keeps the rider on the visible deck until release`, () => {
        const entityManager = new EntityManager();
        const level = new Level({
            gridWidth: 32, gridHeight: 32, tileData: '', startPosition: [0, 0],
            entities: [[type, 12.5, 12.5, null, 100, 83]]
        }, entityManager);
        const [trapId] = entityManager.query([TrapComponent]);
        const platform = entityManager.getComponent(trapId, TrapComponent).trap;
        const falling = type === 'falling_platform';

        const playerEntityId = createPlayer(entityManager, 203.4, platform.hitbox.y - 15, 'PinkMan');
        const pos = entityManager.getComponent(playerEntityId, PositionComponent);
        const col = entityManager.getComponent(playerEntityId, CollisionComponent);
        const vel = entityManager.getComponent(playerEntityId, VelocityComponent);
        entityManager.getComponent(playerEntityId, PlayerControlledComponent).isSpawning = false;
        vel.vy = 140;

        const collisions = new CollisionSystem();
        const systems = [new TrapSystem(), new MovementSystem(), collisions];
        const tick = () => systems.forEach(s => s.update(1 / 60, { entityManager, playerEntityId, level }));
        if (falling) {
            platform.bobbingAmplitude = 6;
            platform.bobbingTimer = Math.PI - 0.15;
        }
        for (let i = 0; i < (falling ? 35 : 240); i++) {
            tick();
            if (!platform.solid) {
                assert.ok(falling);
                assert.equal(col.isGrounded, false);
                return;
            }
            assert.equal(col.groundEntity, platform);
            const box = collisions.spatialGrid.query(platform.hitbox).find(obj => obj.instance === platform);
            assert.ok(level.isSolidAt(platform.hitbox.x + 16, platform.hitbox.y + 1));
            assert.equal(box.x, platform.hitbox.x);
            assert.equal(box.y, platform.hitbox.y);
            assert.equal(Math.round(pos.x + 13), Math.round(platform.hitbox.x + 16) + 3);
            const deckY = falling ? platform.y - 5 : platform.platformY - 2;
            assert.equal(Math.round(pos.y + col.height), Math.round(deckY));
        }
        assert.ok(!falling);
        if (type === 'grey_platform') assert.equal(platform.platformY, platform.topY);
        if (type === 'brown_platform') assert.notEqual(platform.platformX, platform.anchorX);
        vel.vy = -400;
        tick();
        assert.equal(col.isGrounded, false);
        assert.ok(pos.y + col.height < platform.hitbox.y);

        // A jump that peaks inside a one-way platform must not hook its underside.
        pos.y = platform.hitbox.y - col.height + 3;
        vel.vy = 0;
        tick();
        assert.equal(col.isGrounded, false);
    });
}
