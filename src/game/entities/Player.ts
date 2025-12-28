import {
  Scene,
  Mesh,
  Vector3,
  StandardMaterial,
  Color3,
  UniversalCamera,
  FreeCamera,
  ArcRotateCamera,
  TransformNode,
  Texture
} from '@babylonjs/core';
import { DeathClock } from '../systems/DeathClock';
import { Gun } from '../systems/Gun';
import { ARENA_SIZE } from '../utils/constants';
import { clampToArena, isInBounds } from '../utils/math';

/**
 * Player Entity - first-person controller
 */
export class Player {
  public mesh: Mesh;
  public clock: DeathClock;
  public gun: Gun;
  public camera: ArcRotateCamera | FreeCamera;
  public velocity: Vector3 = new Vector3(0, 0, 0);
  public kills: number = 0;

  private scene: Scene;
  private moveSpeed: number = 5.0;
  private jumpForce: number = 8.0;
  private gravity: number = -20.0;
  private isGrounded: boolean = true;
  private verticalVelocity: number = 0;

  constructor(scene: Scene) {
    this.scene = scene;
    this.clock = new DeathClock();
    this.gun = new Gun(scene);

    // Create player capsule (simple cylinder for now)
    this.mesh = Mesh.CreateCylinder('player', 1.8, 0.5, 0.5, 8, scene);
    this.mesh.position = new Vector3(0, 1, 0);
    this.mesh.metadata = { isPlayer: true };

    // Player material (blue) - brighter for visibility
    const material = new StandardMaterial('playerMat', scene);
    material.diffuseColor = new Color3(0.3, 0.5, 1.0);
    material.emissiveColor = new Color3(0.2, 0.3, 0.6);
    material.specularColor = new Color3(0.5, 0.5, 0.5);
    this.mesh.material = material;

    // Setup camera (top-down view - ground parallel to screen)
    // Use ArcRotateCamera positioned high above, looking straight down
    const cameraHeight = 25; // Height above arena
    try {
      this.camera = new ArcRotateCamera(
        'playerCamera',
        0, // Alpha (horizontal rotation - can rotate around)
        Math.PI / 2,  // Beta (vertical rotation - straight down)
        cameraHeight, // Radius (distance from target)
        Vector3.Zero(), // Initial target (will follow player)
        scene
      );
      this.camera.setTarget(Vector3.Zero());
      // Lock camera to look straight down
      this.camera.upperBetaLimit = Math.PI / 2;
      this.camera.lowerBetaLimit = Math.PI / 2;
      scene.activeCamera = this.camera;
      
      console.log('Top-down camera created at height:', cameraHeight);
      console.log('Camera initialized successfully');
    } catch (e) {
      console.error('Error creating camera:', e);
      // Fallback to simple camera
      this.camera = new FreeCamera('playerCamera', new Vector3(0, cameraHeight, 0), scene);
      this.camera.setTarget(Vector3.Zero());
      scene.activeCamera = this.camera;
      console.log('Using fallback camera');
    }

    // Set up death callback
    this.clock.deathCallback = () => this.handleDeath();
  }

  /**
   * Setup input handlers (top-down view - simpler mouse controls)
   */
  setupInput(): void {
    const canvas = this.scene.getEngine().getRenderingCanvas();
    if (!canvas) return;

    // Mouse movement to rotate player (top-down view)
    // Player faces the mouse cursor
    canvas.addEventListener('mousemove', (e) => {
      // Get mouse position relative to canvas center
      const rect = canvas.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      
      // Calculate angle from center to mouse
      const dx = e.clientX - centerX;
      const dy = e.clientY - centerY;
      const angle = Math.atan2(dy, dx);
      
      // Rotate player to face mouse direction
      // Offset by -90 degrees so player faces mouse properly
      this.mesh.rotation.y = angle - Math.PI / 2;
    });
  }

  /**
   * Update player movement and physics
   */
  update(deltaTime: number, inputs: { forward: number; right: number; jump: boolean; shoot: boolean }): void {
    if (this.clock.isDead) return;

    // Apply gravity
    if (!this.isGrounded) {
      this.verticalVelocity += this.gravity * deltaTime;
    } else {
      this.verticalVelocity = 0;
      if (inputs.jump) {
        this.verticalVelocity = this.jumpForce;
        this.isGrounded = false;
      }
    }

    // Movement in local space
    const forward = new Vector3(
      Math.sin(this.mesh.rotation.y),
      0,
      Math.cos(this.mesh.rotation.y)
    );
    const right = new Vector3(
      Math.cos(this.mesh.rotation.y),
      0,
      -Math.sin(this.mesh.rotation.y)
    );

    // Apply movement
    const moveDir = forward.scale(inputs.forward).add(right.scale(inputs.right));
    moveDir.normalize();
    
    this.velocity.x = moveDir.x * this.moveSpeed;
    this.velocity.z = moveDir.z * this.moveSpeed;

    // Apply velocity with friction
    const friction = 0.9;
    this.velocity.x *= friction;
    this.velocity.z *= friction;

    // Update position
    const newPosition = this.mesh.position.clone();
    newPosition.x += this.velocity.x * deltaTime;
    newPosition.z += this.velocity.z * deltaTime;
    newPosition.y += this.verticalVelocity * deltaTime;

    // Ground collision
    if (newPosition.y <= 1.0) {
      newPosition.y = 1.0;
      this.isGrounded = true;
      this.verticalVelocity = 0;
    }

    // Clamp to arena bounds
    if (isInBounds(newPosition, ARENA_SIZE)) {
      this.mesh.position = newPosition;
    } else {
      this.mesh.position = clampToArena(newPosition, ARENA_SIZE);
      this.velocity.x *= 0.5;
      this.velocity.z *= 0.5;
    }

    // Update camera target to follow player (top-down view)
    // Camera stays high above and looks down at player
    if (this.camera instanceof ArcRotateCamera) {
      this.camera.setTarget(this.mesh.position);
    }
  }

  /**
   * Get forward direction for shooting (top-down view)
   */
  getForwardDirection(): Vector3 {
    // In top-down view, shooting direction is from camera through mouse position
    // For now, shoot in the direction the player is facing (horizontal)
    const forward = new Vector3(
      Math.sin(this.mesh.rotation.y),
      0,
      Math.cos(this.mesh.rotation.y)
    );
    return forward.normalize();
  }

  /**
   * Handle death event
   */
  private handleDeath(): void {
    // Respawn logic will be handled by Game
  }

  /**
   * Respawn player
   */
  respawn(): void {
    // Random spawn position
    const x = (Math.random() - 0.5) * (ARENA_SIZE - 2);
    const z = (Math.random() - 0.5) * (ARENA_SIZE - 2);
    this.mesh.position = new Vector3(x, 1.0, z);
    this.velocity.set(0, 0, 0);
    this.verticalVelocity = 0;
    this.clock.respawn();
  }
}
