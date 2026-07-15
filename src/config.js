// src/config.js — board geometry. No game content here, just the grid.
export const N = 8;              // 8x8 board
export const TILE = 90;          // logical px per tile -> 720px canvas
export const CANVAS = N * TILE;
export const THRONE = { x: 4, y: 7.5 }; // the point you defend (tile coords)
export const PLACE_ROWS = 4;     // your half: rows 4..7
