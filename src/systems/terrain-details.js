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
    mud: 10,
};

const EMBED = 2;
const FACES = [
    { dx: 0, dy: -1, rotation: 0 },
    { dx: 1, dy: 0, rotation: -Math.PI / 2 },
    { dx: 0, dy: 1, rotation: Math.PI },
    { dx: -1, dy: 0, rotation: Math.PI / 2 },
];

export function getTerrainDetails(tiles) {
    const details = [];
    const size = TILESET_CONFIG.tileWidth;
    const occupiedAir = new Set();
    const width = tiles[0]?.length ?? 0;

    for (const [face, { dx, dy, rotation }] of FACES.entries()) {
        // Keep two clear tiles between patches along each horizontal or vertical edge.
        const nextDetail = new Map();
        for (let y = 0; y < tiles.length; y++) {
            for (let x = 0; x < tiles[y].length; x++) {
                if (!tiles[y][x] || tiles[y + dy]?.[x + dx] !== 0) continue;
                const tile = getTileProperties(tiles[y][x]);
                const row = DETAIL_ROWS[tile.type];
                if (row === undefined || !tile.solid || tile.oneWay) continue;
                const grassy = row < 3;
                if (grassy && face !== 0) continue;

                const line = dx ? x : y;
                const along = dx ? y : x;
                if (along < (nextDetail.get(line) ?? 0)) continue;
                const air = (y + dy) * width + x + dx;
                if (occupiedAir.has(air)) continue;

                // Preserve existing top placements and vary the other faces independently.
                const seed = Math.imul(x + 1, 0x45d9f3b) ^ Math.imul(y + 1, 0x119de1f3) ^ Math.imul(face, 0x9e3779b9);
                const variation = (seed ^ (seed >>> 16)) >>> 0;
                if (variation % 7 > 2) continue;
                nextDetail.set(line, along + 3);
                occupiedAir.add(air);
                details.push({
                    x: x * size + dx * (size - EMBED),
                    y: y * size + dy * (size - EMBED),
                    rotation,
                    row,
                    column: grassy && variation % 5 < 3 ? 0 : 4 + ((variation >>> 8) % 4),
                    phase: (variation >>> 12) % 4,
                    flip: (variation >>> 15) & 1,
                });
            }
        }
    }
    return details;
}
