import Phaser from 'phaser';
import PowerUpService from './PowerUpService';
import { getHeroById } from './HeroData';
import statEffectsService from '../services/StatEffectsService';

export default class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, selectedHero = 'badger', heroData = null) {
    // Use player1_spritesheet if available, otherwise fall back to placeholder
    const spriteKey = scene.textures.exists('player1_spritesheet') ? 'player1_spritesheet' : 'badger';
    super(scene, x, y, spriteKey);
    
    // Add to scene and enable physics
    scene.add.existing(this);
    scene.physics.add.existing(this);
    
    // Set up physics body
    this.body.setCollideWorldBounds(true);
    // Adjust hitbox size - player sprite is 100x100, but we'll use a smaller hitbox for gameplay
    this.body.setSize(50, 50); // Adjust hitbox size as needed
    
    // Scale sprite down to 50x50 (from 100x100)
    this.setScale(0.5);
    
    // Get hero data and apply stats
    // If heroData is provided (Badger NFT hero), use it directly
    // Otherwise, look up regular hero data
    if (heroData && heroData.type === 'badger') {
      // Badger NFT hero - use stats from heroData
      console.log('[Player] Using Badger NFT hero data:', heroData.id);
      this.speed = heroData.stats.speed;
      this.maxHealth = heroData.stats.health;
      this.damageMultiplier = heroData.stats.damage;
      this.selectedHero = selectedHero;
      this.heroData = heroData;
      this.isBadgerHero = true;
      this.badgerCoinAmount = heroData.tokenAmount || BigInt(0);
      this.commitmentStats = heroData.stats; // Store commitment stats
    } else {
      // Regular hero - look up from HeroData
      const regularHeroData = getHeroById(selectedHero);
      if (regularHeroData) {
        this.speed = regularHeroData.stats.speed;
        this.maxHealth = regularHeroData.stats.health;
        this.damageMultiplier = regularHeroData.stats.damage;
        this.selectedHero = selectedHero;
        this.heroData = regularHeroData;
        this.isBadgerHero = false;
        this.badgerCoinAmount = BigInt(0);
        this.commitmentStats = null;
      } else {
        // Default stats if hero not found
        this.speed = 150;
        this.maxHealth = 100;
        this.damageMultiplier = 1.0;
        this.selectedHero = selectedHero;
        this.heroData = null;
        this.isBadgerHero = false;
        this.badgerCoinAmount = BigInt(0);
        this.commitmentStats = null;
      }
    }
    
    // Player properties
    this.health = this.maxHealth;
    this.isDead = false;
    this.coinCollectorLevel = 0; // Coin Collector upgrade level (0-5)
    
    // Initialize stat effect properties
    this.flatDamageBonus = 0;
    this.experienceMultiplier = 1.0;
    this.defenceStat = 0;
    
    // Apply Badger NFT hero stat effects
    statEffectsService.applyStatsToPlayer(this);
    
    // Ensure health doesn't exceed maxHealth after stat application
    this.health = Math.min(this.health, this.maxHealth);
    
    // Set up animations
    this.createAnimations();
    
    // Input keys - WASD controls
    this.keys = scene.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D
    });
    
    // Also support arrow keys
    this.cursors = scene.input.keyboard.createCursorKeys();
    
    // Set initial state
    this.setDepth(10); // Ensure player renders above other objects
    
    // Apply power-ups after initialization
    this.applyPowerUps();
  }

  createAnimations() {
    // Check if player1_spritesheet exists, otherwise use placeholder
    const spriteKey = this.scene.textures.exists('player1_spritesheet') ? 'player1_spritesheet' : 'badger';
    const useSpritesheet = this.scene.textures.exists('player1_spritesheet');
    
    // Create animation for idle state (use frame 0 for idle, or frames 0-4 if no separate idle)
    if (!this.scene.anims.exists('badger-idle')) {
      if (useSpritesheet) {
        // Use frame 0 for idle (or we could use frames 0-4 if they're meant to be idle too)
        this.scene.anims.create({
          key: 'badger-idle',
          frames: this.scene.anims.generateFrameNumbers(spriteKey, { start: 0, end: 0 }),
          frameRate: 8,
          repeat: -1
        });
      } else {
        // Placeholder animation using single frame
        this.scene.anims.create({
          key: 'badger-idle',
          frames: [{ key: spriteKey, frame: 0 }],
          frameRate: 8,
          repeat: -1
        });
      }
    }

    // Create animation for walk (frames 0-4 according to player.md)
    if (!this.scene.anims.exists('badger-walk-right')) {
      if (useSpritesheet) {
        this.scene.anims.create({
          key: 'badger-walk-right',
          frames: this.scene.anims.generateFrameNumbers(spriteKey, { start: 0, end: 4 }),
          frameRate: 10,
          repeat: -1
        });
      } else {
        // Placeholder animation using single frame
        this.scene.anims.create({
          key: 'badger-walk-right',
          frames: [{ key: spriteKey, frame: 0 }],
          frameRate: 10,
          repeat: -1
        });
      }
    }

    // Create animation for walk left (using same frames as walk right, but flipped)
    if (!this.scene.anims.exists('badger-walk-left')) {
      if (useSpritesheet) {
        this.scene.anims.create({
          key: 'badger-walk-left',
          frames: this.scene.anims.generateFrameNumbers(spriteKey, { start: 0, end: 4 }),
          frameRate: 10,
          repeat: -1
        });
      } else {
        // Placeholder animation using single frame
        this.scene.anims.create({
          key: 'badger-walk-left',
          frames: [{ key: spriteKey, frame: 0 }],
          frameRate: 10,
          repeat: -1
        });
      }
    }
    
    // Start with idle animation
    this.play('badger-idle');
  }

  applyPowerUps() {
    // Store base values from hero stats (before power-ups)
    if (!this.baseSpeed) {
      this.baseSpeed = this.speed;
    }
    if (!this.baseMaxHealth) {
      this.baseMaxHealth = this.maxHealth;
    }
    
    // Get active power-up effects
    const effects = PowerUpService.getActiveEffects();
    
    // Apply effects to player stats
    this.speed = this.baseSpeed * effects.speedMultiplier;
    this.maxHealth = this.baseMaxHealth * effects.healthMultiplier;
    
    // Maintain current health percentage when max health changes
    const healthPercentage = this.health / (this.baseMaxHealth || this.maxHealth);
    this.health = this.maxHealth * healthPercentage;
  }

  update() {
    if (this.isDead) return;

    // Handle movement
    let moving = false;
    let velocityX = 0;
    let velocityY = 0;

    // Check WASD keys
    if (this.keys.up.isDown || this.cursors.up.isDown) {
      velocityY = -this.speed;
      moving = true;
    } else if (this.keys.down.isDown || this.cursors.down.isDown) {
      velocityY = this.speed;
      moving = true;
    }

    if (this.keys.left.isDown || this.cursors.left.isDown) {
      velocityX = -this.speed;
      moving = true;
      this.setFlipX(true);
    } else if (this.keys.right.isDown || this.cursors.right.isDown) {
      velocityX = this.speed;
      moving = true;
      this.setFlipX(false);
    }

    // Normalize diagonal movement (so diagonal isn't faster than cardinal)
    if (velocityX !== 0 && velocityY !== 0) {
      const factor = 1 / Math.sqrt(2);
      velocityX *= factor;
      velocityY *= factor;
    }

    // Apply item speed multiplier if available
    const speedMultiplier = this.itemSpeedMultiplier || 1;
    velocityX *= speedMultiplier;
    velocityY *= speedMultiplier;

    // CRITICAL: Always set velocity, even if zero
    // This ensures movement stops immediately when keys are released
    // Prevents "sticky" movement where player continues moving in last direction
    this.setVelocity(velocityX, velocityY);

    // Play appropriate animation based on movement direction
    if (moving) {
      // Determine which direction the player is moving
      if (velocityX < 0) {
        // Moving left
        if (!this.anims.isPlaying || this.anims.currentAnim.key !== 'badger-walk-left') {
          this.play('badger-walk-left', true);
        }
        this.setFlipX(true); // Flip sprite horizontally for left movement
      } else if (velocityX > 0) {
        // Moving right
        if (!this.anims.isPlaying || this.anims.currentAnim.key !== 'badger-walk-right') {
          this.play('badger-walk-right', true);
        }
        this.setFlipX(false); // Normal orientation for right movement
      } else {
        // Moving vertically only (up/down)
        // Use walk-right animation as default for vertical movement
        if (!this.anims.isPlaying || this.anims.currentAnim.key !== 'badger-walk-right') {
          this.play('badger-walk-right', true);
        }
        // Keep current flip state (don't change it)
      }
    } else {
      // Not moving - play idle animation
      if (!this.anims.isPlaying || this.anims.currentAnim.key !== 'badger-idle') {
        this.play('badger-idle', true);
      }
      // Reset flip when idle (optional - can be removed if you want to maintain last direction)
      // this.setFlipX(false);
    }
  }

  takeDamage(amount) {
    if (this.isDead) return;
    
    // Prevent damage while level up screen is active
    if (this.scene && this.scene.isLevelUpScreenActive) {
      return;
    }
    
    // Apply defence stat reduction using StatEffectsService
    const finalDamage = statEffectsService.calculateDamageTaken(amount);
    
    this.health -= finalDamage;

    // Check if player is dead
    if (this.health <= 0) {
      this.health = 0;
      this.die();
    }

    // Emit event for UI updates
    this.scene.events.emit('playerHealthChanged', this.health, this.maxHealth);
    
    // Flash effect when taking damage
    this.setTint(0xff0000);
    this.scene.time.delayedCall(100, () => {
      this.clearTint();
    });
  }

  heal(amount) {
    if (this.isDead) return;
    
    this.health = Math.min(this.health + amount, this.maxHealth);
    this.scene.events.emit('playerHealthChanged', this.health, this.maxHealth);
  }

  die() {
    this.isDead = true;
    this.setVelocity(0, 0);
    this.play('badger-idle');
    this.setTint(0x666666);
    
    // Emit game over event
    this.scene.events.emit('gameOver');
  }

  getPosition() {
    return {
      x: this.x,
      y: this.y
    };
  }

  getHealthPercentage() {
    return this.health / this.maxHealth;
  }
}

