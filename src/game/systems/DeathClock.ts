import { BASE_TIME, MAX_TIME, STEAL_PER_HIT, RESPAWN_INVULN } from '../utils/constants';
import { clamp } from '../utils/math';

/**
 * Death Clock System - manages time as the primary life resource
 */
export class DeathClock {
  public timeRemaining: number;
  public maxTime: number;
  public invulnerableUntil: number = 0;
  public isDead: boolean = false;
  public deathCallback?: () => void;
  public damageFlashUntil: number = 0;

  constructor(initialTime: number = BASE_TIME) {
    this.timeRemaining = initialTime;
    this.maxTime = MAX_TIME;
  }

  /**
   * Update timer - call every frame with deltaTime
   */
  update(deltaTime: number): void {
    if (this.isDead) return;

    // Count down timer
    this.timeRemaining = clamp(this.timeRemaining - deltaTime, 0, this.maxTime);

    // Check for death
    if (this.timeRemaining <= 0 && !this.isDead) {
      this.isDead = true;
      if (this.deathCallback) {
        this.deathCallback();
      }
    }

    // Update invulnerability timer
    if (this.invulnerableUntil > 0) {
      this.invulnerableUntil -= deltaTime;
      if (this.invulnerableUntil <= 0) {
        this.invulnerableUntil = 0;
      }
    }

    // Update damage flash timer
    if (this.damageFlashUntil > 0) {
      this.damageFlashUntil -= deltaTime;
      if (this.damageFlashUntil <= 0) {
        this.damageFlashUntil = 0;
      }
    }
  }

  /**
   * Steal time from this clock (when hit)
   */
  stealTime(amount: number): boolean {
    if (this.isInvulnerable()) return false;
    
    this.timeRemaining = clamp(this.timeRemaining - amount, 0, this.maxTime);
    this.damageFlashUntil = 0.2; // Flash red for 0.2 seconds
    return true;
  }

  /**
   * Add time to this clock (when hitting someone)
   */
  addTime(amount: number): void {
    this.timeRemaining = clamp(this.timeRemaining + amount, 0, this.maxTime);
  }

  /**
   * Check if currently invulnerable
   */
  isInvulnerable(): boolean {
    return this.invulnerableUntil > 0 || this.isDead;
  }

  /**
   * Check if currently showing damage flash
   */
  isFlashing(): boolean {
    return this.damageFlashUntil > 0;
  }

  /**
   * Reset clock for respawn
   */
  respawn(): void {
    this.timeRemaining = BASE_TIME;
    this.invulnerableUntil = RESPAWN_INVULN;
    this.isDead = false;
    this.damageFlashUntil = 0;
  }

  /**
   * Get formatted time string for display
   */
  getTimeString(): string {
    return this.timeRemaining.toFixed(1) + 's';
  }
}
