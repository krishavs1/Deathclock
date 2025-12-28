import { Scene, Vector3, Ray, Mesh, AbstractMesh, PickingInfo } from '@babylonjs/core';
import { FIRE_RATE, HITSCAN_RANGE, STEAL_PER_HIT, KNOCKBACK_FORCE } from '../utils/constants';
import { DeathClock } from './DeathClock';

/**
 * Weapon System - handles shooting with raycast hitscan
 */
export class Gun {
  private scene: Scene;
  private lastShotTime: number = 0;
  private fireRate: number;
  private range: number;

  constructor(scene: Scene, fireRate: number = FIRE_RATE, range: number = HITSCAN_RANGE) {
    this.scene = scene;
    this.fireRate = fireRate;
    this.range = range;
  }

  /**
   * Check if gun can fire (respects fire rate)
   */
  canFire(currentTime: number): boolean {
    const minInterval = 1.0 / this.fireRate;
    return currentTime - this.lastShotTime >= minInterval;
  }

  /**
   * Fire a raycast shot from origin in direction
   * Returns hit target if successful, null otherwise
   */
  shoot(
    origin: Vector3,
    direction: Vector3,
    attackerClock: DeathClock,
    potentialTargets: Array<{ mesh: AbstractMesh; clock: DeathClock; velocity?: Vector3 }>,
    currentTime: number,
    excludeMesh?: AbstractMesh
  ): { hit: boolean; target: any | null; hitPosition: Vector3 | null } {
    if (!this.canFire(currentTime)) {
      return { hit: false, target: null, hitPosition: null };
    }

    this.lastShotTime = currentTime;

    // Create ray
    const ray = new Ray(origin, direction.normalize(), this.range);
    
    // Perform raycast - pick entities (player/bot), skip walls
    const hit = this.scene.pickWithRay(ray, (mesh) => {
      // Skip attacker's own mesh
      if (excludeMesh && mesh === excludeMesh) {
        return false;
      }
      // Return true to consider this mesh for picking
      return !!(mesh.metadata?.isPlayer || mesh.metadata?.isBot);
    });

    if (hit && hit.hit && hit.pickedMesh) {
      // Find which entity this mesh belongs to
      const target = potentialTargets.find(t => t.mesh === hit.pickedMesh);
      
      if (target && target.clock && !target.clock.isInvulnerable()) {
        // Apply time steal
        if (target.clock.stealTime(STEAL_PER_HIT)) {
          attackerClock.addTime(STEAL_PER_HIT);
          
          // Apply knockback if target has velocity
          if (target.velocity) {
            const knockbackDir = direction.normalize();
            target.velocity.x += knockbackDir.x * KNOCKBACK_FORCE;
            target.velocity.z += knockbackDir.z * KNOCKBACK_FORCE;
          }

          return { 
            hit: true, 
            target: target, 
            hitPosition: hit.pickedPoint || origin 
          };
        }
      }
    }

    return { hit: false, target: null, hitPosition: null };
  }
}
