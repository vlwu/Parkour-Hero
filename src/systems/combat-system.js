import { overlapsPlayer } from '../utils/player-hitbox.js';
import { PositionComponent } from '../components/PositionComponent.js';
import { VelocityComponent } from '../components/VelocityComponent.js';
import { CollisionComponent } from '../components/CollisionComponent.js';
import { PlayerControlledComponent } from '../components/PlayerControlledComponent.js';
import { TrapComponent } from '../components/TrapComponent.js';
import { eventBus } from '../utils/event-bus.js';

export class CombatSystem {
    update(dt, { entityManager }) {
        const players = entityManager.query([PositionComponent, VelocityComponent, CollisionComponent, PlayerControlledComponent]);
        const traps = entityManager.query([TrapComponent]);

        for (const entityId of players) {
            const pos = entityManager.getComponent(entityId, PositionComponent);
            const vel = entityManager.getComponent(entityId, VelocityComponent);
            const col = entityManager.getComponent(entityId, CollisionComponent);
            const playerCtrl = entityManager.getComponent(entityId, PlayerControlledComponent);

            if (playerCtrl.isSpawning || playerCtrl.isDespawning || playerCtrl.needsRespawn) {
                continue;
            }

            const player = { pos, vel, col, entityId, entityManager, dt };

            // Check Trap Hazards
            for (const trapId of traps) {
                const trap = entityManager.getComponent(trapId, TrapComponent).trap;
                if (!trap.solid && this._isCollidingWith(pos, col, trap)) {
                    trap.onCollision(player, eventBus);
                }
            }
        }
    }

    _isCollidingWith(pos, col, other) {
        const size = other.width ?? other.size;
        const height = other.height ?? other.size;
        const box = other.damageHitbox ?? other.hitbox ?? {
            x: other.x - size / 2, y: other.y - height / 2, width: size, height
        };
        if (other.type === 'fan' || other.type === 'arrow_bubble' || other.type === 'trampoline') {
            return overlapsPlayer(pos, col, box, box, 0);
        }
        return overlapsPlayer(pos, col, box);
    }
}
