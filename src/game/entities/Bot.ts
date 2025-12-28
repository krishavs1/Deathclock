import {
  Scene,
  Mesh,
  Vector3,
  StandardMaterial,
  Color3,
  AbstractMesh
} from '@babylonjs/core';
import { DeathClock } from '../systems/DeathClock';
import { Gun } from '../systems/Gun';
import {
  ARENA_SIZE,
  BOT_MOVE_SPEED,
  BOT_ACCURACY,
  BOT_FIRE_RATE,
  BOT_STRAFE_SPEED,
  BOT_AVOID_DISTANCE,
  BOT_RESPAWN_SHOOT_DELAY
} from '../utils/constants';
import { clampToArena, isInBounds, distance } from '../utils/math';

/**
 * Bot Entity - simple AI enemy
 */
export class Bot {
  public mesh: Mesh;
  public clock: DeathClock;
  public gun: Gun;
  public velocity: Vector3 = new Vector3(0, 0, 0);
  public kills: number = 0;

  private scene: Scene;
  private target: Vector3 | null = null; // Player position to chase
  private strafeDirection: number = 1;
  private lastStrafeChange: number = 0;

  constructor(scene: Scene, position: Vector3) {
    this.scene = scene;
    this.clock = new DeathClock();
    this.gun = new Gun(scene, BOT_FIRE_RATE);

    // Create bot capsule (red)
    this.mesh = Mesh.CreateCylinder('bot', 1.8, 0.5, 0.5, 8, scene);
    this.mesh.position = position.clone();
    this.mesh.metadata = { isBot: true };

    // Bot material (red) - brighter for visibility
    const material = new StandardMaterial('botMat', scene);
    material.diffuseColor = new Color3(1.0, 0.3, 0.3);
    material.emissiveColor = new Color3(0.6, 0.2, 0.2);
    material.specularColor = new Color3(0.5, 0.5, 0.5);
    this.mesh.material = material;

    // Set up death callback
    this.clock.deathCallback = () => this.handleDeath();
  }

  /**
   * Update bot AI and movement
   */
  update(
    deltaTime: number,
    playerPosition: Vector3,
    playerMesh: AbstractMesh,
    playerClock: DeathClock,
    playerVelocity: Vector3,
    currentTime: number,
    playerLastRespawnTime: number = 0
  ): void {
    if (this.clock.isDead) return;

    this.target = playerPosition;

    // Simple wall avoidance
    const avoidDir = this.calculateWallAvoidance();
    
    // Move toward player
    const toPlayer = this.target.subtract(this.mesh.position);
    toPlayer.y = 0;
    const distanceToPlayer = toPlayer.length();
    
    // Combine movement: approach player + strafe + avoid walls
    let moveDir = new Vector3(0, 0, 0);
    
    if (distanceToPlayer > 3) {
      // Move toward player
      moveDir = toPlayer.normalize();
    } else {
      // Strafe around player
      this.lastStrafeChange += deltaTime;
      if (this.lastStrafeChange > 2) {
        this.strafeDirection *= -1;
        this.lastStrafeChange = 0;
      }
      
      const right = new Vector3(-toPlayer.z, 0, toPlayer.x).normalize();
      moveDir = right.scale(this.strafeDirection);
      moveDir.scaleInPlace(BOT_STRAFE_SPEED / BOT_MOVE_SPEED);
    }

    // Add wall avoidance
    moveDir = moveDir.add(avoidDir);

    // Normalize and apply speed
    if (moveDir.length() > 0.1) {
      moveDir.normalize();
      this.velocity.x = moveDir.x * BOT_MOVE_SPEED;
      this.velocity.z = moveDir.z * BOT_MOVE_SPEED;
    } else {
      this.velocity.x *= 0.9;
      this.velocity.z *= 0.9;
    }

    // Apply velocity
    const newPosition = this.mesh.position.clone();
    newPosition.x += this.velocity.x * deltaTime;
    newPosition.z += this.velocity.z * deltaTime;

    // Clamp to arena
    if (isInBounds(newPosition, ARENA_SIZE)) {
      this.mesh.position = newPosition;
    } else {
      this.mesh.position = clampToArena(newPosition, ARENA_SIZE);
      this.velocity.x *= 0.5;
      this.velocity.z *= 0.5;
    }

    // Face player
    if (distanceToPlayer > 0.1) {
      const angle = Math.atan2(toPlayer.x, toPlayer.z);
      this.mesh.rotation.y = angle;
    }

    // Try to shoot at player (with accuracy spread)
    // Don't shoot if player just respawned (grace period)
    const timeSincePlayerRespawn = currentTime - playerLastRespawnTime;
    const canShoot = timeSincePlayerRespawn >= BOT_RESPAWN_SHOOT_DELAY;
    
    if (distanceToPlayer < 15 && canShoot) {
      const shootDir = this.getShootDirection(playerMesh.position);
      this.gun.shoot(
        this.getShootOrigin(),
        shootDir,
        this.clock,
        [{ mesh: playerMesh, clock: playerClock, velocity: playerVelocity }],
        currentTime,
        this.mesh // Exclude bot's own mesh
      );
    }
  }

  /**
   * Calculate wall avoidance direction
   */
  private calculateWallAvoidance(): Vector3 {
    const pos = this.mesh.position;
    const avoid = new Vector3(0, 0, 0);
    const avoidDist = BOT_AVOID_DISTANCE;

    // Check each wall (arena bounds are -ARENA_SIZE to +ARENA_SIZE)
    // Positive X wall (east)
    if (ARENA_SIZE - pos.x < avoidDist) {
      avoid.x -= (avoidDist - (ARENA_SIZE - pos.x));
    }
    // Negative X wall (west)
    if (pos.x + ARENA_SIZE < avoidDist) {
      avoid.x += (avoidDist - (pos.x + ARENA_SIZE));
    }
    // Positive Z wall (north)
    if (ARENA_SIZE - pos.z < avoidDist) {
      avoid.z -= (avoidDist - (ARENA_SIZE - pos.z));
    }
    // Negative Z wall (south)
    if (pos.z + ARENA_SIZE < avoidDist) {
      avoid.z += (avoidDist - (pos.z + ARENA_SIZE));
    }

    // Return normalized direction (or zero vector if no avoidance needed)
    if (avoid.length() > 0.01) {
      return avoid.normalize();
    }
    return avoid;
  }

  /**
   * Get shooting origin (center of bot)
   */
  private getShootOrigin(): Vector3 {
    return this.mesh.position.clone().add(new Vector3(0, 1.0, 0));
  }

  /**
   * Get shooting direction toward target (with accuracy spread)
   */
  private getShootDirection(target: Vector3): Vector3 {
    const origin = this.getShootOrigin();
    let direction = target.subtract(origin).normalize();

    // Apply accuracy spread
    const spread = (1.0 - BOT_ACCURACY) * 0.15;
    direction.x += (Math.random() - 0.5) * spread;
    direction.y += (Math.random() - 0.5) * spread;
    direction.z += (Math.random() - 0.5) * spread;

    return direction.normalize();
  }

  /**
   * Handle death event
   */
  private handleDeath(): void {
    // Respawn handled by Game
  }

  /**
   * Respawn bot
   */
  respawn(): void {
    const x = (Math.random() - 0.5) * (ARENA_SIZE - 2);
    const z = (Math.random() - 0.5) * (ARENA_SIZE - 2);
    this.mesh.position = new Vector3(x, 1.0, z);
    this.velocity.set(0, 0, 0);
    this.clock.respawn();
  }
}
