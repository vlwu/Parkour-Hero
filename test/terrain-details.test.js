import test from 'node:test';
import assert from 'node:assert/strict';
import { getTerrainDetails } from '../src/systems/terrain-details.js';

test('scenery matches the exposed terrain and leaves level data intact', () => {
    const ids = [7, 95, 183, 1, 13, 177, 194, 106, 1001, 1009, 18, 1005];
    const tilesPerType = 24;
    const width = ids.length * tilesPerType;
    const tiles = [Array(width).fill(0), ids.flatMap(id => Array(tilesPerType).fill(id)), Array(width).fill(183)];
    const original = structuredClone(tiles);
    const details = getTerrainDetails(tiles);

    assert.deepEqual(tiles, original);
    assert.deepEqual(getTerrainDetails(tiles), details);
    assert.deepEqual([...new Set(details.map(detail => detail.row))], [...Array(10).keys()]);
    assert.ok(details.length < width / 3);
    for (let i = 1; i < details.length; i++) {
        assert.ok(details[i].x - details[i - 1].x >= 3 * 16);
    }
    for (const detail of details) {
        assert.equal(detail.y, 0);
        assert.equal(detail.row, Math.floor(detail.x / 16 / tilesPerType));
        assert.ok(detail.row < 3 || detail.column >= 4);
    }
});
