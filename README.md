# Deathclock.io - Browser 3D Shooter Prototype

A minimal playable prototype of a browser-based 3D .io shooter where **time is your only life resource**.

## Core Mechanic

- Every player has a visible countdown timer above their head
- Timer counts down continuously
- Shooting an enemy **steals time**: +1.25s to shooter, -1.25s to target
- When timer hits 0, you explode and instantly respawn with 10s
- **No HP bar** - time is your only resource

## Quick Start

### Prerequisites

- Node.js 18+ and npm

### Installation & Run

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

The game will automatically open in your browser at `http://localhost:3000`.

### Controls

- **WASD** - Move
- **Mouse** - Look around (click to lock pointer)
- **Left Click** - Shoot
- **Space** - Jump (optional)

## Game Balance Constants

All tuning constants are in `src/game/utils/constants.ts`. Key values:

### Time System
- `BASE_TIME = 10.0` - Starting time in seconds
- `MAX_TIME = 15.0` - Maximum time cap (after stealing)
- `STEAL_PER_HIT = 1.25` - Time stolen per successful hit

### Weapon
- `FIRE_RATE = 7` - Shots per second
- `HITSCAN_RANGE = 100` - Maximum raycast distance

### Bot AI (Difficulty Tuning)
- `BOT_ACCURACY = 0.65` - Hit chance (0-1, lower = less accurate)
- `BOT_FIRE_RATE = 5` - Bot shots per second
- `BOT_MOVE_SPEED = 3.0` - Bot movement speed
- `BOT_STRAFE_SPEED = 2.0` - Sideways strafe speed

### Respawn
- `RESPAWN_INVULN = 0.5` - Invulnerability window after respawn (seconds)

## Adjusting Difficulty

To make the bot easier/harder, adjust these in `constants.ts`:

1. **Bot Accuracy** (`BOT_ACCURACY`):
   - Lower (0.3-0.5) = easier, more misses
   - Higher (0.7-0.9) = harder, more hits

2. **Bot Fire Rate** (`BOT_FIRE_RATE`):
   - Lower (3-4) = easier, slower shooting
   - Higher (6-8) = harder, faster shooting

3. **Time Steal** (`STEAL_PER_HIT`):
   - Lower (0.5-1.0) = slower time drain
   - Higher (1.5-2.0) = faster time drain, more tense

4. **Base Time** (`BASE_TIME`):
   - Lower (7-8) = faster-paced, higher stakes
   - Higher (12-15) = more forgiving, longer matches

## Project Structure

```
src/
├── main.ts                 # Entry point
├── game/
│   ├── Game.ts            # Main game engine
│   ├── entities/
│   │   ├── Player.ts      # Player controller
│   │   └── Bot.ts         # Bot AI
│   ├── systems/
│   │   ├── DeathClock.ts  # Time/life system
│   │   └── Gun.ts         # Weapon system
│   ├── ui/
│   │   └── Hud.ts         # UI elements
│   └── utils/
│       ├── constants.ts   # Game balance constants
│       └── math.ts        # Math utilities
```

## Features

✅ First-person shooter controls  
✅ Raycast hitscan weapon system  
✅ Death clock timer system (time as health)  
✅ Bot AI with simple steering and shooting  
✅ Visual feedback (crosshair, hitmarker, timer displays)  
✅ Death explosion particles  
✅ Respawn with invulnerability window  
✅ Kills counter  

## Future Enhancements

- Multiplayer networking
- More complex bot AI (navmesh, cover system)
- Different weapon types
- Power-ups
- Match system with scoreboard
- Sound effects and music

## Performance

Optimized for 60fps on average laptops:
- Simple primitives (cylinders, planes, boxes)
- Efficient raycast hitscan (no projectile simulation)
- Minimal particle effects
- No complex shaders

## License

MIT

---

**Enjoy the prototype!** Shoot the bot, steal time, and stay alive!
