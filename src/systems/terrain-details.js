import { TILESET_CONFIG, getTileProperties } from '../entities/tile-definitions.js';

const DETAIL_ROWS = {
    dirt: 0,
    orange_dirt: 1,
    pink_dirt: 2,
    stone: 3,
    wood: 4,
    green_block: 5,
    gold: 6,
    red_brick: 7,
    sand: 8,
    ice: 9,
};

export function getTerrainDetails(tiles) {
    const details = [];
    const size = TILESET_CONFIG.tileWidth;
    for (let y = 1; y < tiles.length; y++) {
        let nextDetailX = 0;
        for (let x = 0; x < tiles[y].length; x++) {
            if (x < nextDetailX || tiles[y - 1][x]) continue;
            const tile = getTileProperties(tiles[y][x]);
            const row = DETAIL_ROWS[tile.type];
            if (row === undefined || !tile.solid || tile.oneWay) continue;

            // Keep patches stable across restarts and vary them across adjacent tiles.
            const seed = Math.imul(x + 1, 0x45d9f3b) ^ Math.imul(y + 1, 0x119de1f3);
            const variation = (seed ^ (seed >>> 16)) >>> 0;
            if (variation % 7 > 2) continue;
            nextDetailX = x + 3;

            details.push({
                x: x * size,
                y: (y - 1) * size,
                row,
                column: row < 3 && variation % 5 < 3 ? 0 : 4 + ((variation >>> 8) % 4),
                phase: (variation >>> 12) % 4,
                flip: (variation >>> 15) & 1,
            });
        }
    }
    return details;
}
