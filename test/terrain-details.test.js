import test from 'node:test';
import assert from 'node:assert/strict';
import { getTerrainDetails } from '../src/systems/terrain-details.js';

test('scenery matches the exposed terrain and leaves level data intact', () => {
    const ids = [7, 95, 183, 1, 13, 177, 194, 106, 1001, 1009, 1005, 18];
    const tilesPerType = 24;
    const width = ids.length * tilesPerType;
    const tiles = [Array(width).fill(0), ids.flatMap(id => Array(tilesPerType).fill(id)), Array(width).fill(183)];
    const original = structuredClone(tiles);
    const details = getTerrainDetails(tiles);

    assert.deepEqual(tiles, original);
    assert.deepEqual(getTerrainDetails(tiles), details);
    assert.deepEqual([...new Set(details.map(detail => detail.row))], [...Array(11).keys()]);
    assert.ok(details.length < width / 3);
    for (let i = 1; i < details.length; i++) {
        assert.ok(details[i].x - details[i - 1].x >= 3 * 16);
    }
    for (const detail of details) {
        assert.equal(detail.y, 2);
        assert.equal(detail.rotation, 0);
        assert.equal(detail.row, Math.floor(detail.x / 16 / tilesPerType));
        assert.ok(detail.row < 3 || detail.column >= 4);
    }
});

test('non-grassy details face open air and sit two pixels inside every edge', () => {
    for (const id of [1, 13, 177, 194, 106, 1001, 1005, 1009]) {
        const tiles = Array.from({ length: 34 }, (_, y) =>
            Array.from({ length: 34 }, (_, x) => x && y && x < 33 && y < 33 ? id : 0));
        const details = getTerrainDetails(tiles);
        assert.deepEqual(new Set(details.map(d => d.rotation)), new Set([0, -Math.PI/2, Math.PI, Math.PI/2]));
        for (const d of details) {
            const dx = -Math.round(Math.sin(d.rotation));
            const dy = -Math.round(Math.cos(d.rotation));
            const x = (d.x - dx * 14) / 16;
            const y = (d.y - dy * 14) / 16;
            assert.equal(tiles[y][x], id);
            assert.equal(tiles[y + dy][x + dx], 0);
        }
    }
});

test('grass stays upright and details never share an air cell in a narrow gap', () => {
    const tiles = Array.from({ length: 48 }, () => [0, 7, 0, 194, 0, 1009, 0, 1005, 0, 183, 0]);
    const details = getTerrainDetails(tiles);
    assert.ok(details.length > 0);
    const cells = new Set();
    for (const d of details) {
        assert.ok(d.row >= 3);
        const cell = Math.round(d.x / 16) + ',' + Math.round(d.y / 16);
        assert.ok(!cells.has(cell));
        cells.add(cell);
    }
    assert.deepEqual(getTerrainDetails(Array.from({ length: 12 }, () => [194, 18, 1005, 1009])), []);
});
