import { PLAYER_CONSTANTS } from './constants.js';

// Only incoming damage uses the inset. Movement and helpful contacts keep the full body.
export function overlapsPlayer(pos, col, target, size = target, inset = PLAYER_CONSTANTS.HURTBOX_INSET) {
    return pos.x + inset < target.x + size.width &&
        pos.x + col.width - inset > target.x &&
        pos.y + inset < target.y + size.height &&
        pos.y + col.height - inset > target.y;
}
