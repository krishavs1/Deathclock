/**
 * Game balance constants - tune these to adjust difficulty and feel
 */

// Time system
export const BASE_TIME = 10.0; // Starting time in seconds
export const MAX_TIME = 15.0; // Maximum time cap after stealing
export const STEAL_PER_HIT = 1.25; // Time stolen per hit (seconds)

// Weapon system
export const FIRE_RATE = 7; // Shots per second
export const HITSCAN_RANGE = 100; // Maximum raycast distance
export const KNOCKBACK_FORCE = 0.3; // Impulse force on hit

// Respawn system
export const RESPAWN_INVULN = 2.0; // Invulnerability duration after respawn (seconds) - increased to prevent spawn camping
export const DEATH_EXPLOSION_DURATION = 0.3; // Particle effect duration
export const BOT_RESPAWN_SHOOT_DELAY = 1.5; // Bot won't shoot player for this long after player respawns (seconds)

// Bot AI (tune these for difficulty)
export const BOT_MOVE_SPEED = 3.0; // Bot movement speed
export const BOT_ACCURACY = 0.65; // Bot hit chance (0-1, lower = less accurate)
export const BOT_FIRE_RATE = 5; // Bot shots per second (slightly slower than player)
export const BOT_STRAFE_SPEED = 2.0; // Sideways movement speed
export const BOT_AVOID_DISTANCE = 2.5; // Distance to maintain from walls

// Arena
export const ARENA_SIZE = 20; // Arena radius (half-extent)
export const WALL_HEIGHT = 4; // Wall height
export const FLOOR_Y = 0; // Ground level

// Visual
export const TIMER_TEXT_HEIGHT = 2.5; // Height above head for timer display
export const HITMARKER_DURATION = 0.15; // Hitmarker flash duration (seconds)
export const DAMAGE_FLASH_DURATION = 0.2; // Red flash when hit (seconds)
