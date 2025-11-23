import Phaser from 'phaser';
import { 
  getMonsterSpeed, 
  getMonsterHealth, 
  getMonsterDamage,
  getMonsterTypeConfig,
  getMonsterSpriteKey,
  getMonsterBehaviors
} from './MonsterConfig';
import MonsterSpriteFactory from './MonsterSpriteFactory';

export default class Monster extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, type = 'basic') {
    // Get monster type configuration
    const typeConfig = getMonsterTypeConfig(type);
    
    // Use sprite key from config, fallback to 'monster' placeholder
    const spriteKey = getMonsterSpriteKey(type);
    
    // Try to use the sprite key, but fallback to 'monster' if not loaded
    // This allows for sprite integration with fallback to placeholder
    let textureKey = spriteKey;
    if (!scene.textures.exists(spriteKey)) {
      console.warn(`[Monster] Sprite "${spriteKey}" not found for type "${type}", falling back to 'monster' placeholder`);
      textureKey = 'monster';
    } else if (type === 'boss') {
      console.log(`[Monster] Boss sprite loaded: ${spriteKey}`);
    }
    super(scene, x, y, textureKey);
    
    // Add to scene and enable physics
    scene.add.existing(this);
    scene.physics.add.existing(this);
    
    // Monster properties
    this.type = type;
    this.typeConfig = typeConfig;
    this.maxHealth = getMonsterHealth(type);
    this.health = this.maxHealth;
    this.speed = getMonsterSpeed(type, true); // Use variation for more natural movement
    this.damage = getMonsterDamage(type);
    this.isDead = false;
    this.target = null; // Player reference
    
    // Behaviors system
    this.behaviors = getMonsterBehaviors(type);
    this.spriteKey = spriteKey; // Store for future sprite loading
    
    // Behavior-specific state
    this.behaviorState = {
      zigzagAngle: 0,
      zigzagSpeed: 0.1,
      chargeCooldown: 0,
      chargeActive: false,
      summonCooldown: 0,
      aoeCooldown: 0,
      lastBehaviorUpdate: 0
    };
    
    // Damage cooldown system - monsters can only damage player once every 0.5 seconds
    this.lastAttackTime = 0;
    this.attackCooldown = 500; // 0.5 seconds in milliseconds
    
    // ============================================================================
    // MONSTER SIZE CONFIGURATION - TWEAK THESE SETTINGS TO ADJUST MONSTER SIZES
    // ============================================================================
    // Each monster type has two settings:
    //   - spriteScale: Multiplier for sprite visual size (1.0 = original size)
    //   - hitboxSize: Width and height of collision hitbox in pixels
    // 
    // Example: If spriteScale is 2.0, the sprite appears 2x larger visually
    //          If hitboxSize is {width: 30, height: 30}, collision box is 30x30 pixels
    // ============================================================================
    const monsterSizeConfig = {
      'basic': {
        spriteScale: 2,        // skeleton_spritesheet (16x16) scaled to ~50px display size
        hitboxSize: { width: 12, height: 12 }  // Collision hitbox size
      },
      'fast': {
        spriteScale: 2,        // monster_fast_spritesheet (16x16) scaled to ~50px display size
        hitboxSize: { width: 12, height: 12 }  // Smaller hitbox for fast monsters
      },
      'tank': {
        spriteScale: 2,         // tank_spritesheet (40x40) scaled to ~50px display size
        hitboxSize: { width: 25, height: 20 }  // Larger hitbox for tank monsters
      },
      'boss': {
        spriteScale: 1.171875,    // monster_boss_spritesheet (64x64) scaled to ~75px display size
        hitboxSize: { width: 40, height: 40 }  // Large hitbox for boss monsters
      }
    };
    
    // Get size configuration for this monster type (default to basic if not found)
    const sizeConfig = monsterSizeConfig[type] || monsterSizeConfig['basic'];
    
    // Apply sprite scaling
    this.setScale(sizeConfig.spriteScale);
    
    // Set up physics body with configured hitbox size
    this.body.setSize(sizeConfig.hitboxSize.width, sizeConfig.hitboxSize.height);
    this.setDepth(5); // Render below player
    
    // Set up animations
    this.createAnimations();
    this.play('monster-idle');
  }

  // Removed getMaxHealth, getSpeed, and getDamage methods
  // Now using MonsterConfig.js for centralized configuration

  createAnimations() {
    // Use MonsterSpriteFactory to get animation keys
    // The factory will be initialized in GameScene, but we can still use the animation keys
    // If factory doesn't exist yet, fall back to generic animations
    
    const idleKey = `${this.type}-idle`;
    const moveKey = `${this.type}-move`;
    
    // Check if animations exist (created by MonsterSpriteFactory)
    // If not, create fallback animations
    if (!this.scene.anims.exists(idleKey)) {
      // Fallback: use generic monster-idle if type-specific doesn't exist
      if (this.scene.anims.exists('monster-idle')) {
        // Use generic animation as fallback
        this.play('monster-idle');
      } else {
        // Create generic placeholder animation
        this.scene.anims.create({
          key: 'monster-idle',
          frames: [{ key: this.texture.key, frame: 0 }],
          frameRate: 8,
          repeat: -1
        });
        this.play('monster-idle');
      }
    } else {
      // Use type-specific animation
      this.play(idleKey);
    }
    
    // Store animation keys for use in update()
    this.idleAnimationKey = idleKey;
    this.moveAnimationKey = moveKey;
  }

  setTarget(target) {
    this.target = target;
  }

  update(time, delta) {
    if (this.isDead || !this.target) return;

    // If boss has combat system, let it handle movement (it will override applyBehaviors)
    if (this.type === 'boss' && this.scene && this.scene.bossCombatSystem && this.scene.bossCombatSystem.boss === this) {
      // Combat system handles movement, but we still update behavior state for cooldowns
      if (this.behaviorState.summonCooldown > 0) {
        this.behaviorState.summonCooldown -= delta || 16;
      }
      if (this.behaviorState.aoeCooldown > 0) {
        this.behaviorState.aoeCooldown -= delta || 16;
      }
      // Don't call applyBehaviors - combat system handles it
      return;
    }

    // Update behavior state timing
    this.behaviorState.lastBehaviorUpdate = time || 0;
    if (this.behaviorState.chargeCooldown > 0) {
      this.behaviorState.chargeCooldown -= delta || 16;
    }
    if (this.behaviorState.summonCooldown > 0) {
      this.behaviorState.summonCooldown -= delta || 16;
    }
    if (this.behaviorState.aoeCooldown > 0) {
      this.behaviorState.aoeCooldown -= delta || 16;
    }

    // Apply behaviors
    this.applyBehaviors(time, delta);
  }

  /**
   * Apply behaviors based on monster type
   */
  applyBehaviors(time, delta) {
    if (!this.target) return;

    const dx = this.target.x - this.x;
    const dy = this.target.y - this.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance <= 0) {
      this.setVelocity(0, 0);
      // Use type-specific idle animation if available, otherwise fallback
      const idleKey = this.idleAnimationKey || `${this.type}-idle`;
      if (this.scene.anims.exists(idleKey)) {
        this.play(idleKey, true);
      } else {
        this.play('monster-idle', true);
      }
      return;
    }

    // Base chase behavior (always applied)
    let velocityX = (dx / distance) * this.speed;
    let velocityY = (dy / distance) * this.speed;

    // Apply additional behaviors
    this.behaviors.forEach(behavior => {
      switch (behavior) {
        case 'chase':
          // Already handled above
          break;
          
        case 'zigzag':
          velocityX = this.applyZigzagBehavior(velocityX, velocityY, time).x;
          velocityY = this.applyZigzagBehavior(velocityX, velocityY, time).y;
          break;
          
        case 'charge':
          const chargeResult = this.applyChargeBehavior(velocityX, velocityY, distance, time, delta);
          velocityX = chargeResult.x;
          velocityY = chargeResult.y;
          break;
          
        case 'summon':
          this.applySummonBehavior(time, delta);
          break;
          
        case 'aoe_attack':
          this.applyAoeAttackBehavior(time, delta, distance);
          break;
      }
    });

    // Apply final velocity
    this.setVelocity(velocityX, velocityY);
    
    // Flip sprite based on direction
    if (velocityX < 0) {
      this.setFlipX(true);
    } else {
      this.setFlipX(false);
    }
    
    // Play movement animation - use type-specific animation if available
    const moveKey = this.moveAnimationKey || `${this.type}-move`;
    if (this.scene.anims.exists(moveKey)) {
      if (!this.anims.isPlaying || this.anims.currentAnim.key !== moveKey) {
        this.play(moveKey, true);
      }
    } else {
      // Fallback to generic monster-move
      if (!this.anims.isPlaying || this.anims.currentAnim.key !== 'monster-move') {
        this.play('monster-move', true);
      }
    }
  }

  /**
   * Apply zigzag movement behavior
   */
  applyZigzagBehavior(baseVelX, baseVelY, time) {
    // Update zigzag angle
    this.behaviorState.zigzagAngle += this.behaviorState.zigzagSpeed;
    
    // Calculate perpendicular direction for zigzag
    const perpX = -baseVelY;
    const perpY = baseVelX;
    const perpLength = Math.sqrt(perpX * perpX + perpY * perpY);
    
    if (perpLength > 0) {
      const zigzagMagnitude = 30; // Zigzag amplitude
      const zigzagX = (perpX / perpLength) * Math.sin(this.behaviorState.zigzagAngle) * zigzagMagnitude;
      const zigzagY = (perpY / perpLength) * Math.sin(this.behaviorState.zigzagAngle) * zigzagMagnitude;
      
      return {
        x: baseVelX + zigzagX,
        y: baseVelY + zigzagY
      };
    }
    
    return { x: baseVelX, y: baseVelY };
  }

  /**
   * Apply charge attack behavior
   */
  applyChargeBehavior(baseVelX, baseVelY, distance, time, delta) {
    // Charge when close enough and cooldown is ready
    if (distance < 200 && this.behaviorState.chargeCooldown <= 0 && !this.behaviorState.chargeActive) {
      this.behaviorState.chargeActive = true;
      this.behaviorState.chargeCooldown = 3000; // 3 second cooldown
      
      // Charge lasts for 0.5 seconds
      this.scene.time.delayedCall(500, () => {
        this.behaviorState.chargeActive = false;
      });
    }

    // During charge, move faster
    if (this.behaviorState.chargeActive) {
      return {
        x: baseVelX * 2.5, // 2.5x speed during charge
        y: baseVelY * 2.5
      };
    }

    return { x: baseVelX, y: baseVelY };
  }

  /**
   * Apply summon behavior (boss only)
   */
  applySummonBehavior(time, delta) {
    if (this.behaviorState.summonCooldown <= 0 && this.type === 'boss') {
      // Summon smaller monsters around boss
      const summonCount = 2;
      const summonRadius = 100;
      
      for (let i = 0; i < summonCount; i++) {
        const angle = (Math.PI * 2 / summonCount) * i;
        const spawnX = this.x + Math.cos(angle) * summonRadius;
        const spawnY = this.y + Math.sin(angle) * summonRadius;
        
        // Emit event for monster spawner to handle
        this.scene.events.emit('summonMonster', {
          x: spawnX,
          y: spawnY,
          type: 'basic' // Summon basic monsters
        });
      }
      
      this.behaviorState.summonCooldown = 10000; // 10 second cooldown
    }
  }

  /**
   * Apply AOE attack behavior (boss only)
   */
  applyAoeAttackBehavior(time, delta, distance) {
    if (this.behaviorState.aoeCooldown <= 0 && this.type === 'boss' && distance < 150) {
      // Create AOE damage effect
      this.scene.events.emit('monsterAoeAttack', {
        x: this.x,
        y: this.y,
        radius: 100,
        damage: this.damage * 0.5 // AOE does 50% of normal damage
      });
      
      // Visual effect (can be enhanced later)
      const aoeCircle = this.scene.add.circle(this.x, this.y, 100, 0xff0000, 0.3);
      this.scene.tweens.add({
        targets: aoeCircle,
        alpha: 0,
        scale: 1.5,
        duration: 500,
        onComplete: () => {
          aoeCircle.destroy();
        }
      });
      
      this.behaviorState.aoeCooldown = 5000; // 5 second cooldown
    }
  }

  takeDamage(amount, isCritical = false) {
    if (this.isDead) return;
    
    // Prevent damage while level up screen is active
    if (this.scene && this.scene.isLevelUpScreenActive) {
      return;
    }
    
    // PRD3: Apply shock damage multiplier if monster is shocked
    const finalAmount = this.isShocked && this.shockDamageMultiplier ? 
      amount * this.shockDamageMultiplier : amount;
    
    this.health -= finalAmount;
    
    // Emit monster hit event for sound effects
    if (this.scene) {
      this.scene.events.emit('monsterHit', {
        monster: this,
        damage: finalAmount
      });
    }
    
    // Create damage number
    if (this.scene && this.scene.createDamageNumber) {
      this.scene.createDamageNumber(this.x, this.y, Math.floor(finalAmount), isCritical || this.isShocked);
    }

    // Visual feedback
    this.setTint(0xff0000);
    this.scene.time.delayedCall(100, () => {
      // Keep shock tint if shocked, otherwise clear
      if (!this.isShocked) {
        this.clearTint();
      }
    });

    // Check if monster is dead
    if (this.health <= 0) {
      this.health = 0;
      this.die();
    }
  }

  die() {
    if (this.isDead) return;
    
    this.isDead = true;
    this.setVelocity(0, 0);
    this.setTint(0x666666);
    
    // Emit death event for coin drops, etc.
    this.scene.events.emit('monsterDied', {
      x: this.x,
      y: this.y,
      type: this.type
    });
    
    // Remove monster after a short delay (for death animation)
    this.scene.time.delayedCall(200, () => {
      this.destroy();
    });
  }

  // Check collision with player and deal damage (with cooldown)
  checkPlayerCollision(player, time) {
    if (this.isDead || player.isDead) return false;
    
    // Prevent collision damage while level up screen is active
    if (this.scene && this.scene.isLevelUpScreenActive) {
      return false;
    }
    
    if (this.scene.physics.overlap(this, player)) {
      // Check if cooldown has elapsed (0.5 second cooldown)
      const currentTime = time || this.scene.time.now;
      const timeSinceLastAttack = currentTime - this.lastAttackTime;
      
      if (timeSinceLastAttack >= this.attackCooldown) {
        // Deal damage to player
        player.takeDamage(this.damage);
        
        // Update last attack time
        this.lastAttackTime = currentTime;
        
        // Small knockback effect
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance > 0) {
          const knockbackForce = 50;
          const knockbackX = (dx / distance) * knockbackForce;
          const knockbackY = (dy / distance) * knockbackForce;
          
          // Apply temporary knockback (will be overridden by player movement)
          player.setVelocity(knockbackX, knockbackY);
          
          // Reset after short delay
          this.scene.time.delayedCall(100, () => {
            if (player && !player.isDead) {
              player.setVelocity(0, 0);
            }
          });
        }
        
        return true;
      }
      // Cooldown not elapsed - don't deal damage but still return true to indicate collision
      return true;
    }
    
    return false;
  }
}

