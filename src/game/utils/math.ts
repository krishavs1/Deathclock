import { Vector3 } from '@babylonjs/core';

/**
 * Utility math functions
 */

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * t;
}

export function randomFloat(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

export function randomInt(min: number, max: number): number {
  return Math.floor(randomFloat(min, max + 1));
}

/**
 * Calculate distance between two Vector3 points
 */
export function distance(a: Vector3, b: Vector3): number {
  return Vector3.Distance(a, b);
}

/**
 * Check if a point is within the arena bounds
 */
export function isInBounds(position: Vector3, arenaSize: number): boolean {
  return Math.abs(position.x) < arenaSize && Math.abs(position.z) < arenaSize;
}

/**
 * Clamp a position to arena bounds
 */
export function clampToArena(position: Vector3, arenaSize: number): Vector3 {
  return new Vector3(
    clamp(position.x, -arenaSize, arenaSize),
    position.y,
    clamp(position.z, -arenaSize, arenaSize)
  );
}
