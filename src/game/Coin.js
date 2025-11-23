import Phaser from 'phaser';

/**
 * Experience Coin - Collectible coins that give XP
 * Supports overflow handling with red coins
 */
export default class Coin extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, value = 10, isRed = false) {
    // Use different texture for red coins if available, otherwise use coin texture
    const textureKey = isRed && scene.textures.exists('red_exp_coin') ? 'red_exp_coin' : 'coin';
    super(scene, x, y, textureKey);
    
    // Add to scene and enable physics
    scene.add.existing(this);
    scene.physics.add.existing(this);
    
    // Coin properties
    this.xpValue = value; // XP gained when collected
    this.collected = false;
    this.isRed = isRed;
    this.creationTime = scene.time.now; // Track creation time for overflow handling
    
    // Magnetic collection properties
    this.collectionRadius = 80; // Base collection radius (configurable)
    this.collectionRadiusMultiplier = 1.0; // Multiplier from Coin Collector item
    this.isAttracted = false; // Whether coin is currently being attracted to player
    this.attractionSpeed = 0; // Current attraction speed (accelerates over time)
    this.maxAttractionSpeed = 300; // Maximum attraction speed
    this.accelerationRate = 15; // Speed increase per frame when attracted
    this.floatTween = null; // Reference to floating animation tween
    
    // Store data for easy access
    this.setData('value', value);
    this.setData('isRed', isRed);
    this.setData('creationTime', this.creationTime);
    
    // Set up physics
    this.body.setSize(16, 16);
    this.setDepth(7); // Render above monsters but below player
    
    // Visual distinction for red coins
    if (isRed) {
      this.setTint(0xff0000); // Red tint for overflow coins
      this.setScale(1.2); // Slightly larger
    }
    
    // Add floating animation
    this.startFloatAnimation();
    
    // NOTE: Coins no longer timeout - they persist until collected or removed by overflow
  }

  startFloatAnimation() {
    // Gentle floating animation
    // Store reference so we can stop it when attracted
    this.floatTween = this.scene.tweens.add({
      targets: this,
      y: this.y - 5,
      duration: 1000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
  }
  
  stopFloatAnimation() {
    // Stop floating animation when coin is attracted
    if (this.floatTween) {
      this.floatTween.stop();
      this.floatTween = null;
    }
  }

  /**
   * Update coin attraction behavior
   */
  update(time, delta, player) {
    if (!player || this.collected || !this.active) return;
    
    // Get the center of the player's hitbox (physics body center)
    const playerCenterX = player.body ? player.body.center.x : player.x;
    const playerCenterY = player.body ? player.body.center.y : player.y;
    
    // Check if player is within collection radius
    const dx = playerCenterX - this.x;
    const dy = playerCenterY - this.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const effectiveRadius = this.collectionRadius * this.collectionRadiusMultiplier;
    
    if (distance <= effectiveRadius) {
      // Player is within collection radius - start/continue attraction
      if (!this.isAttracted) {
        // First time entering attraction zone - stop floating animation
        this.stopFloatAnimation();
        this.isAttracted = true;
      }
      
      // Accelerate attraction speed (capped at max)
      this.attractionSpeed = Math.min(this.attractionSpeed + this.accelerationRate, this.maxAttractionSpeed);
      
      // Move coin towards player's hitbox center
      if (distance > 2) {
        // Normal movement when far enough away
        const moveSpeed = this.attractionSpeed * (delta / 1000); // Convert to pixels per frame
        const moveX = (dx / distance) * moveSpeed;
        const moveY = (dy / distance) * moveSpeed;
        
        // Calculate new position
        const newX = this.x + moveX;
        const newY = this.y + moveY;
        
        // Apply movement using setPosition (updates both sprite and body automatically)
        this.setPosition(newX, newY);
      } else {
        // When very close, snap directly to player's hitbox center to ensure collection
        this.setPosition(playerCenterX, playerCenterY);
      }
    } else {
      // Player is outside collection radius - reset attraction
      if (this.isAttracted) {
        // Restart floating animation when no longer attracted
        this.startFloatAnimation();
      }
      this.isAttracted = false;
      this.attractionSpeed = 0;
    }
  }
  
  /**
   * Set collection radius multiplier (from Coin Collector item)
   */
  setCollectionRadiusMultiplier(multiplier) {
    this.collectionRadiusMultiplier = multiplier || 1.0;
  }

  /**
   * Get XP value of this coin
   */
  getValue() {
    return this.xpValue;
  }

  /**
   * Set XP value of this coin
   */
  setValue(value) {
    this.xpValue = value;
    this.setData('value', value);
  }

  /**
   * Check if this is a red (overflow) coin
   */
  isRedCoin() {
    return this.isRed;
  }

  /**
   * Get creation time for overflow handling
   */
  getCreationTime() {
    return this.creationTime;
  }

  collect() {
    if (this.collected) return false;
    
    this.collected = true;
    
    // Emit collection event
    this.scene.events.emit('coinCollected', {
      xp: this.xpValue,
      x: this.x,
      y: this.y
    });
    
    // Play collection animation
    this.scene.tweens.add({
      targets: this,
      scaleX: 0,
      scaleY: 0,
      alpha: 0,
      duration: 200,
      onComplete: () => {
        this.destroy();
      }
    });
    
    return true;
  }

  /**
   * Check collision with player and handle magnetic attraction
   */
  checkPlayerCollision(player, time, delta) {
    if (this.collected || !this.active) return false;
    
    // Update magnetic attraction behavior first
    if (player && time !== undefined && delta !== undefined) {
      this.update(time, delta, player);
    }
    
    // Get the center of the player's hitbox (physics body center)
    const playerCenterX = player.body ? player.body.center.x : player.x;
    const playerCenterY = player.body ? player.body.center.y : player.y;
    
    // Check if coin has reached player's hitbox center using both overlap and distance check
    const dx = playerCenterX - this.x;
    const dy = playerCenterY - this.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const collectionDistance = 15; // Collection distance threshold (coin should be at hitbox center)
    
    // Collect if coin is close enough to hitbox center OR if physics overlap detects collision
    if (distance <= collectionDistance || this.scene.physics.overlap(this, player)) {
      this.collect();
      return true;
    }
    
    return false;
  }
}

