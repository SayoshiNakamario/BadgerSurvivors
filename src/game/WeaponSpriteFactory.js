import Phaser from 'phaser';

/**
 * WeaponSpriteFactory - Handles weapon sprite creation and animation setup
 * Supports spritesheets with fallback to placeholder graphics
 */
export default class WeaponSpriteFactory {
  constructor(scene) {
    this.scene = scene;
    this.setupAnimations();
  }

  /**
   * Setup animations for all weapon types
   * Checks for spritesheets and falls back to placeholder animations if not found
   */
  setupAnimations() {
    // Projectile animations
    const projectileKey = 'projectile';
    const useProjectileSpritesheet = this.scene.textures.exists(`${projectileKey}-spritesheet`);
    
    if (!this.scene.anims.exists('projectile-fly')) {
      if (useProjectileSpritesheet) {
        this.scene.anims.create({
          key: 'projectile-fly',
          frames: this.scene.anims.generateFrameNumbers(`${projectileKey}-spritesheet`, { start: 0, end: 3 }),
          frameRate: 10,
          repeat: -1
        });
      } else {
        // Placeholder animation using single frame
        this.scene.anims.create({
          key: 'projectile-fly',
          frames: [{ key: projectileKey, frame: 0 }],
          frameRate: 10,
          repeat: -1
        });
      }
    }

    // Orbital projectile animations
    const orbitalKey = 'orbital-projectile';
    const useOrbitalSpritesheet = this.scene.textures.exists(`${orbitalKey}-spritesheet`);
    
    if (!this.scene.anims.exists('orbital-projectile')) {
      if (useOrbitalSpritesheet) {
        this.scene.anims.create({
          key: 'orbital-projectile',
          frames: this.scene.anims.generateFrameNumbers(`${orbitalKey}-spritesheet`, { start: 0, end: 3 }),
          frameRate: 10,
          repeat: -1
        });
      } else {
        // Placeholder animation using single frame
        this.scene.anims.create({
          key: 'orbital-projectile',
          frames: [{ key: orbitalKey, frame: 0 }],
          frameRate: 10,
          repeat: -1
        });
      }
    }

    // Pulse effect animations
    const pulseKey = 'pulse-effect';
    const usePulseSpritesheet = this.scene.textures.exists(`${pulseKey}-spritesheet`);
    
    if (!this.scene.anims.exists('pulse-effect')) {
      if (usePulseSpritesheet) {
        this.scene.anims.create({
          key: 'pulse-effect',
          frames: this.scene.anims.generateFrameNumbers(`${pulseKey}-spritesheet`, { start: 0, end: 5 }),
          frameRate: 12,
          repeat: 0
        });
      } else {
        // Placeholder animation using single frame
        this.scene.anims.create({
          key: 'pulse-effect',
          frames: [{ key: pulseKey, frame: 0 }],
          frameRate: 12,
          repeat: 0
        });
      }
    }

    // Beam effect animations
    const beamKey = 'beam-effect';
    const useBeamSpritesheet = this.scene.textures.exists(`${beamKey}-spritesheet`);
    
    if (!this.scene.anims.exists('beam-effect')) {
      if (useBeamSpritesheet) {
        this.scene.anims.create({
          key: 'beam-effect',
          frames: this.scene.anims.generateFrameNumbers(`${beamKey}-spritesheet`, { start: 0, end: 3 }),
          frameRate: 15,
          repeat: 0
        });
      } else {
        // Placeholder animation using single frame
        this.scene.anims.create({
          key: 'beam-effect',
          frames: [{ key: beamKey, frame: 0 }],
          frameRate: 15,
          repeat: 0
        });
      }
    }

    // Claw/Arc effect animations
    const clawKey = 'claw-effect';
    const useClawSpritesheet = this.scene.textures.exists(`${clawKey}-spritesheet`);
    
    if (!this.scene.anims.exists('claw-effect')) {
      if (useClawSpritesheet) {
        this.scene.anims.create({
          key: 'claw-effect',
          frames: this.scene.anims.generateFrameNumbers(`${clawKey}-spritesheet`, { start: 0, end: 4 }),
          frameRate: 12,
          repeat: 0
        });
      } else {
        // Placeholder animation using single frame
        this.scene.anims.create({
          key: 'claw-effect',
          frames: [{ key: clawKey, frame: 0 }],
          frameRate: 12,
          repeat: 0
        });
      }
    }
  }

  /**
   * Create a projectile sprite
   * @param {string} type - Projectile type ('bolt', 'orbital', etc.)
   * @param {number} x - X position
   * @param {number} y - Y position
   * @param {object} config - Configuration (speed, damage, direction, etc.)
   * @returns {Phaser.Physics.Arcade.Sprite} Projectile sprite
   */
  createProjectile(type, x, y, config = {}) {
    let spriteKey = 'projectile';
    let animKey = 'projectile-fly';
    let tint = 0x00ffff; // Cyan default
    
    switch(type) {
      case 'bolt':
      case 'badger-bolt':
        spriteKey = 'projectile';
        animKey = 'projectile-fly';
        tint = 0x00ffff; // Cyan
        break;
      default:
        spriteKey = 'projectile';
        animKey = 'projectile-fly';
        tint = 0x00ffff; // Cyan
    }
    
    // Fallback to 'weapon' texture if specific sprite doesn't exist
    const textureKey = this.scene.textures.exists(spriteKey) ? spriteKey : 'weapon';
    
    const projectile = this.scene.physics.add.sprite(x, y, textureKey);
    projectile.setTint(tint);
    projectile.setScale(config.scale || 0.5);
    projectile.setDepth(7);
    
    // Play animation if it exists
    if (this.scene.anims.exists(animKey)) {
      projectile.play(animKey);
    }
    
    return projectile;
  }

  /**
   * Create a visual effect sprite
   * @param {string} type - Effect type ('pulse', 'beam', 'claw', 'area')
   * @param {number} x - X position
   * @param {number} y - Y position
   * @param {object} config - Configuration (radius, duration, etc.)
   * @returns {Phaser.GameObjects.Sprite} Effect sprite
   */
  createEffect(type, x, y, config = {}) {
    let spriteKey = 'pulse-effect';
    let animKey = 'pulse-effect';
    
    switch(type) {
      case 'pulse':
        spriteKey = 'pulse-effect';
        animKey = 'pulse-effect';
        break;
      case 'beam':
      case 'badger-beam':
        spriteKey = 'beam-effect';
        animKey = 'beam-effect';
        break;
      case 'claw':
      case 'badger-claw':
        spriteKey = 'claw-effect';
        animKey = 'claw-effect';
        break;
      default:
        spriteKey = 'pulse-effect';
        animKey = 'pulse-effect';
    }
    
    // Fallback to 'weapon' texture if specific sprite doesn't exist
    const textureKey = this.scene.textures.exists(spriteKey) ? spriteKey : 'weapon';
    
    const effect = this.scene.add.sprite(x, y, textureKey);
    effect.setDepth(7);
    effect.setScale(config.scale || 1);
    
    // Play animation if it exists
    if (this.scene.anims.exists(animKey)) {
      effect.play(animKey);
    }
    
    return effect;
  }

  /**
   * Get sprite key for a weapon type
   * @param {string} weaponType - Weapon type
   * @returns {string} Sprite key to use
   */
  getSpriteKey(weaponType) {
    const spriteMap = {
      'badger-bolt': 'projectile',
      'badger-beam': 'beam-effect',
      'badger-claw': 'claw-effect',
      'badger-den': 'pulse-effect'
    };
    
    const spriteKey = spriteMap[weaponType] || 'weapon';
    
    // Check if spritesheet exists, otherwise use base sprite key
    if (this.scene.textures.exists(`${spriteKey}-spritesheet`)) {
      return `${spriteKey}-spritesheet`;
    }
    return spriteKey;
  }

  /**
   * Get animation key for a weapon type and state
   * @param {string} weaponType - Weapon type
   * @param {string} state - Animation state ('fly', 'effect', etc.)
   * @returns {string} Animation key
   */
  getAnimationKey(weaponType, state = 'fly') {
    const animMap = {
      'badger-bolt': 'projectile-fly',
      'badger-beam': 'beam-effect',
      'badger-claw': 'claw-effect'
    };
    
    return animMap[weaponType] || 'projectile-fly';
  }
}

