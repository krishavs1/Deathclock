import {
  Engine,
  Scene,
  FreeCamera,
  ArcRotateCamera,
  Vector3,
  HemisphericLight,
  DirectionalLight,
  Mesh,
  StandardMaterial,
  Color3,
  Color4,
  MeshBuilder,
  ParticleSystem,
  Texture,
  Sound
} from '@babylonjs/core';
import { Player } from './entities/Player';
import { Bot } from './entities/Bot';
import { Hud } from './ui/Hud';
import { ARENA_SIZE, WALL_HEIGHT, FLOOR_Y, DEATH_EXPLOSION_DURATION, BOT_RESPAWN_SHOOT_DELAY } from './utils/constants';

/**
 * Main Game class - manages scene, entities, and game loop
 */
export class Game {
  private engine: Engine;
  private scene: Scene;
  private player: Player;
  private bot: Bot;
  private hud: Hud;
  private inputState: { forward: number; right: number; jump: boolean; shoot: boolean } = {
    forward: 0,
    right: 0,
    jump: false,
    shoot: false
  };
  private lastTime: number = 0;
  private currentTime: number = 0;
  private deathParticleSystem: ParticleSystem | null = null;
  private playerLastRespawnTime: number = 0; // Track when player last respawned

  constructor(canvas: HTMLCanvasElement) {
    console.log('Creating Babylon.js engine...');
    
    // Create engine
    this.engine = new Engine(canvas, true, {
      preserveDrawingBuffer: true,
      stencil: true
    });

    console.log('Creating scene...');
    // Create scene
    this.scene = new Scene(this.engine);
    // Set clear color using Color4 for proper alpha
    this.scene.clearColor = new Color4(0.1, 0.1, 0.15, 1.0);
    this.scene.gravity = new Vector3(0, -20, 0);
    this.scene.collisionsEnabled = true;

    console.log('Setting up scene...');
    // Setup scene
    this.setupLighting();
    this.createArena();

    console.log('Creating entities...');
    // Create entities
    try {
      this.player = new Player(this.scene);
      console.log('Player created');
    } catch (e) {
      console.error('Error creating player:', e);
      throw e;
    }
    
    try {
      this.bot = new Bot(this.scene, new Vector3(5, 1, 5));
      console.log('Bot created');
    } catch (e) {
      console.error('Error creating bot:', e);
      throw e;
    }
    
    try {
      this.hud = new Hud(this.scene);
      console.log('HUD created');
    } catch (e) {
      console.error('Error creating HUD:', e);
      throw e;
    }

    // Setup player input
    this.player.setupInput();
    this.setupInput();

    console.log('Creating timer texts...');
    // Create timer texts
    try {
      this.hud.createTimerText(this.player.mesh, this.player.clock);
      this.hud.createTimerText(this.bot.mesh, this.bot.clock);
      console.log('Timer texts created');
    } catch (e) {
      console.error('Error creating timer texts:', e);
      // Continue without timer texts if there's an error
    }

    // Setup death particle system
    this.createDeathParticles();

    // Initialize time
    this.lastTime = performance.now() / 1000;

    // Ensure camera is looking at something
    if (this.player.camera) {
      console.log('Camera type:', this.player.camera.constructor.name);
      if (this.player.camera instanceof ArcRotateCamera) {
        console.log('ArcRotateCamera - alpha:', this.player.camera.alpha, 'beta:', this.player.camera.beta, 'radius:', this.player.camera.radius);
        console.log('Camera target:', this.player.camera.getTarget());
      } else {
        console.log('Camera position:', this.player.camera.position);
        console.log('Camera target:', (this.player.camera as any).getTarget?.());
      }
      console.log('Scene active camera:', this.scene.activeCamera?.name);
    }

    // Force first render
    this.scene.render();
    console.log('First render complete');

    // Start render loop
    this.engine.runRenderLoop(() => {
      this.currentTime = performance.now() / 1000;
      const deltaTime = this.currentTime - this.lastTime;
      this.lastTime = this.currentTime;

      this.update(deltaTime);
      this.scene.render();
    });

    console.log('Render loop started');

    // Handle window resize
    window.addEventListener('resize', () => {
      this.engine.resize();
    });
  }

  /**
   * Setup scene lighting
   */
  private setupLighting(): void {
    // Ambient light
    const ambientLight = new HemisphericLight('ambient', new Vector3(0, 1, 0), this.scene);
    ambientLight.intensity = 1.0; // Increased for better visibility

    // Directional light (sun)
    const sun = new DirectionalLight('sun', new Vector3(-1, -2, -1), this.scene);
    sun.intensity = 1.0; // Increased for better visibility
    sun.position = new Vector3(10, 10, 10);
    
    console.log('Lighting setup complete');
  }

  /**
   * Create arena (floor + walls)
   */
  private createArena(): void {
    // Floor
    const floor = MeshBuilder.CreateGround('floor', {
      width: ARENA_SIZE * 2,
      height: ARENA_SIZE * 2
    }, this.scene);
    floor.position.y = FLOOR_Y;

    const floorMat = new StandardMaterial('floorMat', this.scene);
    floorMat.diffuseColor = new Color3(0.5, 0.5, 0.5); // Lighter for visibility
    floorMat.specularColor = new Color3(0.2, 0.2, 0.2);
    floor.material = floorMat;
    
    console.log('Arena created - floor and walls');

    // Walls (4 walls around arena)
    const wallThickness = 0.5;
    const wallPositions = [
      { x: 0, z: ARENA_SIZE, width: ARENA_SIZE * 2 + wallThickness, height: wallThickness }, // North
      { x: 0, z: -ARENA_SIZE, width: ARENA_SIZE * 2 + wallThickness, height: wallThickness }, // South
      { x: ARENA_SIZE, z: 0, width: wallThickness, height: ARENA_SIZE * 2 + wallThickness }, // East
      { x: -ARENA_SIZE, z: 0, width: wallThickness, height: ARENA_SIZE * 2 + wallThickness }  // West
    ];

    wallPositions.forEach((pos, i) => {
      const wall = MeshBuilder.CreateBox(`wall${i}`, {
        width: pos.width,
        height: WALL_HEIGHT,
        depth: pos.height
      }, this.scene);
      wall.position = new Vector3(pos.x, WALL_HEIGHT / 2, pos.z);

      const wallMat = new StandardMaterial(`wallMat${i}`, this.scene);
      wallMat.diffuseColor = new Color3(0.5, 0.5, 0.5);
      wall.material = wallMat;
    });
  }

  /**
   * Create death explosion particle system
   */
  private createDeathParticles(): void {
    this.deathParticleSystem = new ParticleSystem('deathParticles', 200, this.scene);
    // Particle system will be created when needed
  }

  /**
   * Trigger death explosion at position
   */
  private triggerDeathExplosion(position: Vector3): void {
    // Simple burst effect
    const particleSystem = new ParticleSystem('explosion', 100, this.scene);
    particleSystem.emitter = position.clone();
    particleSystem.minEmitBox = new Vector3(-0.5, -0.5, -0.5);
    particleSystem.maxEmitBox = new Vector3(0.5, 0.5, 0.5);

    particleSystem.color1 = new Color3(1, 0.5, 0);
    particleSystem.color2 = new Color3(1, 0, 0);
    particleSystem.colorDead = new Color3(0.5, 0, 0, 0);

    particleSystem.minSize = 0.1;
    particleSystem.maxSize = 0.3;
    particleSystem.minLifeTime = 0.3;
    particleSystem.maxLifeTime = 0.6;
    particleSystem.emitRate = 0;
    particleSystem.blendMode = ParticleSystem.BLENDMODE_ADD;
    particleSystem.gravity = new Vector3(0, -5, 0);
    particleSystem.direction1 = new Vector3(-2, 5, -2);
    particleSystem.direction2 = new Vector3(2, 10, 2);
    particleSystem.minAngularSpeed = 0;
    particleSystem.maxAngularSpeed = Math.PI;

    particleSystem.targetStopDuration = DEATH_EXPLOSION_DURATION;
    particleSystem.manualEmitCount = 100;

    particleSystem.start();
    particleSystem.onDispose = () => {
      particleSystem.dispose();
    };
  }

  /**
   * Setup input handlers
   */
  private setupInput(): void {
    // Keyboard input
    const keys: { [key: string]: boolean } = {};

    window.addEventListener('keydown', (e) => {
      keys[e.key.toLowerCase()] = true;
    });

    window.addEventListener('keyup', (e) => {
      keys[e.key.toLowerCase()] = false;
    });

    // Mouse input
    let mouseDown = false;
    window.addEventListener('mousedown', (e) => {
      if (e.button === 0) {
        mouseDown = true;
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) {
        mouseDown = false;
      }
    });

    // Update input state in render loop (handled in update method)
    this.scene.registerBeforeRender(() => {
      this.inputState.forward = 0;
      this.inputState.right = 0;

      if (keys['w']) this.inputState.forward += 1;
      if (keys['s']) this.inputState.forward -= 1;
      if (keys['a']) this.inputState.right -= 1;
      if (keys['d']) this.inputState.right += 1;
      if (keys[' ']) this.inputState.jump = true;
      else this.inputState.jump = false;

      this.inputState.shoot = mouseDown;
    });
  }

  /**
   * Main update loop
   */
  private update(deltaTime: number): void {
    // Clamp deltaTime to prevent large jumps
    const clampedDelta = Math.min(deltaTime, 0.1);

    // Update player
    this.player.update(clampedDelta, this.inputState);

    // Update bot
    this.bot.update(
      clampedDelta,
      this.player.mesh.position,
      this.player.mesh,
      this.player.clock,
      this.player.velocity,
      this.currentTime,
      this.playerLastRespawnTime
    );

    // Update death clocks
    this.player.clock.update(clampedDelta);
    this.bot.clock.update(clampedDelta);

    // Handle player shooting
    if (this.inputState.shoot) {
      // Shoot from player position, not camera (top-down view)
      const shootOrigin = this.player.mesh.position.clone();
      shootOrigin.y += 1.0; // Shoot from player's height
      const shootResult = this.player.gun.shoot(
        shootOrigin,
        this.player.getForwardDirection(),
        this.player.clock,
        [{ mesh: this.bot.mesh, clock: this.bot.clock, velocity: this.bot.velocity }],
        this.currentTime,
        this.player.mesh // Exclude player's own mesh
      );

      if (shootResult.hit) {
        this.hud.showHitmarker();
      }
    }

    // Handle deaths
    if (this.player.clock.isDead) {
      this.triggerDeathExplosion(this.player.mesh.position);
      this.bot.kills++;
      this.player.respawn();
    }

    if (this.bot.clock.isDead) {
      this.triggerDeathExplosion(this.bot.mesh.position);
      this.player.kills++;
      this.bot.respawn();
    }

    // Update HUD
    this.hud.update(clampedDelta, this.player.clock, this.player.kills);

    // Update timer texts
    this.hud.updateTimerText(this.player.mesh, this.player.clock);
    this.hud.updateTimerText(this.bot.mesh, this.bot.clock);
  }

  /**
   * Dispose game resources
   */
  public dispose(): void {
    this.hud.dispose();
    this.scene.dispose();
    this.engine.dispose();
  }
}
