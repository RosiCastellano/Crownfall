// src/core/grid.js — board coordinate logic.
import { N, PLACE_ROWS } from "../config.js";

export const inPlacementZone = (tx, ty) =>
  ty >= N - PLACE_ROWS && ty < N && tx >= 0 && tx < N;

export const tileCenter = (tx, ty) => ({ x: tx + 0.5, y: ty + 0.5 });

export const occupied = (world, tx, ty) =>
  world.units.some((u) => Math.floor(u.x) === tx && Math.floor(u.y) === ty && !u.dead);
