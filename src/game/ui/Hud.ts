
import {
  Scene,
  Mesh,
  Vector3,
  StandardMaterial,
  DynamicTexture,
  MeshBuilder,
  AbstractMesh
} from '@babylonjs/core';
import { AdvancedDynamicTexture, Rectangle, TextBlock, Control } from '@babylonjs/gui';
import { DeathClock } from '../systems/DeathClock';
import { TIMER_TEXT_HEIGHT, HITMARKER_DURATION } from '../utils/constants';

/**
 * HUD System - handles UI elements
 */
export class Hud {
  private scene: Scene;
  private advancedTexture!: AdvancedDynamicTexture;
  private crosshair!: Rectangle;
  private hitmarker!: Rectangle;
  private hitmarkerVisible: boolean = false;
  private hitmarkerTime: number = 0;
  private killsText!: TextBlock;
  private timeText!: TextBlock;
  private timerTexts: Map<AbstractMesh, { mesh: Mesh; text: DynamicTexture }> = new Map();

  constructor(scene: Scene) {
    this.scene = scene;
    this.advancedTexture = AdvancedDynamicTexture.CreateFullscreenUI('UI');

    this.createCrosshair();
    this.createHitmarker();
    this.createStatsText();
  }

  /**
   * Create crosshair in center of screen
   */
  private createCrosshair(): void {
    this.crosshair = new Rectangle('crosshair');
    this.crosshair.width = '20px';
    this.crosshair.height = '20px';
    this.crosshair.color = 'white';
    this.crosshair.thickness = 2;
    this.crosshair.cornerRadius = 0;
    this.advancedTexture.addControl(this.crosshair);

    // Create plus shape
    const hLine = new Rectangle('crosshairH');
    hLine.width = '12px';
    hLine.height = '2px';
    hLine.color = 'white';
    this.crosshair.addControl(hLine);

    const vLine = new Rectangle('crosshairV');
    vLine.width = '2px';
    vLine.height = '12px';
    vLine.color = 'white';
    this.crosshair.addControl(vLine);
  }

  /**
   * Create hitmarker indicator
   */
  private createHitmarker(): void {
    this.hitmarker = new Rectangle('hitmarker');
    this.hitmarker.width = '40px';
    this.hitmarker.height = '40px';
    this.hitmarker.color = 'red';
    this.hitmarker.thickness = 3;
    this.hitmarker.isVisible = false;
    this.hitmarker.alpha = 0.8;
    this.advancedTexture.addControl(this.hitmarker);

    // Create X shape
    const line1 = new Rectangle('hitmarker1');
    line1.width = '20px';
    line1.height = '2px';
    line1.rotation = Math.PI / 4;
    line1.color = 'red';
    this.hitmarker.addControl(line1);

    const line2 = new Rectangle('hitmarker2');
    line2.width = '20px';
    line2.height = '2px';
    line2.rotation = -Math.PI / 4;
    line2.color = 'red';
    this.hitmarker.addControl(line2);
  }

  /**
   * Create stats text (kills, time)
   */
  private createStatsText(): void {
    // Kills text (top left)
    this.killsText = new TextBlock('killsText');
    this.killsText.text = 'Kills: 0';
    this.killsText.fontSize = 24;
    this.killsText.color = 'white';
    this.killsText.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
    this.killsText.textVerticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
    this.killsText.left = 20;
    this.killsText.top = 20;
    this.advancedTexture.addControl(this.killsText);

    // Time text (top right)
    this.timeText = new TextBlock('timeText');
    this.timeText.text = 'Time: 10.0s';
    this.timeText.fontSize = 24;
    this.timeText.color = 'white';
    this.timeText.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_RIGHT;
    this.timeText.textVerticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
    this.timeText.left = -20;
    this.timeText.top = 20;
    this.advancedTexture.addControl(this.timeText);
  }

  /**
   * Update HUD elements
   */
  update(deltaTime: number, playerClock: DeathClock, playerKills: number): void {
    // Update hitmarker
    if (this.hitmarkerVisible) {
      this.hitmarkerTime -= deltaTime;
      if (this.hitmarkerTime <= 0) {
        this.hitmarker.isVisible = false;
        this.hitmarkerVisible = false;
      } else {
        // Fade out
        this.hitmarker.alpha = (this.hitmarkerTime / HITMARKER_DURATION) * 0.8;
      }
    }

    // Update stats
    this.killsText.text = `Kills: ${playerKills}`;
    
    // Time text color based on remaining time
    const timeColor = playerClock.timeRemaining < 3 ? 'red' : 
                     playerClock.timeRemaining < 6 ? 'yellow' : 'white';
    this.timeText.text = `Time: ${playerClock.getTimeString()}`;
    this.timeText.color = timeColor;

    // Flash red if taking damage
    if (playerClock.isFlashing()) {
      this.timeText.color = 'red';
    }
  }

  /**
   * Show hitmarker when player hits target
   */
  showHitmarker(): void {
    this.hitmarkerVisible = true;
    this.hitmarkerTime = HITMARKER_DURATION;
    this.hitmarker.isVisible = true;
    this.hitmarker.alpha = 0.8;
  }

  /**
   * Create floating timer text above entity
   */
  createTimerText(mesh: AbstractMesh, clock: DeathClock): void {
    // Create plane for text
    const textPlane = MeshBuilder.CreatePlane('timerText', { size: 1 }, this.scene);
    textPlane.billboardMode = Mesh.BILLBOARDMODE_ALL;
    textPlane.position = new Vector3(0, TIMER_TEXT_HEIGHT, 0);
    textPlane.parent = mesh;
    textPlane.renderingGroupId = 1;

    // Create dynamic texture for text
    const texture = new DynamicTexture('timerTexture', { width: 256, height: 128 }, this.scene);
    const material = new StandardMaterial('timerMat', this.scene);
    material.diffuseTexture = texture;
    material.emissiveTexture = texture;
    material.disableLighting = true;
    material.alphaMode = 2; // Blend
    textPlane.material = material;

    this.timerTexts.set(mesh, { mesh: textPlane, text: texture });
    this.updateTimerText(mesh, clock);
  }

  /**
   * Update timer text for an entity
   */
  updateTimerText(mesh: AbstractMesh, clock: DeathClock): void {
    const timerData = this.timerTexts.get(mesh);
    if (!timerData) return;

    try {
      const texture = timerData.text;
      const ctx = texture.getContext() as CanvasRenderingContext2D;
      const size = texture.getSize();

      // Clear
      ctx.fillStyle = 'rgba(0, 0, 0, 0)';
      ctx.clearRect(0, 0, size.width, size.height);

      // Draw background
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fillRect(0, 0, size.width, size.height);

      // Draw text
      ctx.font = 'bold 48px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      // Color based on time and state
      let color = 'white';
      if (clock.isInvulnerable()) {
        color = 'cyan';
      } else if (clock.timeRemaining < 3) {
        color = 'red';
      } else if (clock.timeRemaining < 6) {
        color = 'yellow';
      } else if (clock.isFlashing()) {
        color = 'red';
      }

      ctx.fillStyle = color;
      ctx.fillText(clock.getTimeString(), size.width / 2, size.height / 2);

      texture.update();
    } catch (e) {
      console.warn('Error updating timer text:', e);
    }
  }

  /**
   * Remove timer text for an entity
   */
  removeTimerText(mesh: AbstractMesh): void {
    const timerData = this.timerTexts.get(mesh);
    if (timerData) {
      timerData.mesh.dispose();
      timerData.text.dispose();
      this.timerTexts.delete(mesh);
    }
  }

  /**
   * Dispose HUD resources
   */
  dispose(): void {
    this.advancedTexture.dispose();
    this.timerTexts.forEach((data) => {
      data.mesh.dispose();
      data.text.dispose();
    });
    this.timerTexts.clear();
  }
}
