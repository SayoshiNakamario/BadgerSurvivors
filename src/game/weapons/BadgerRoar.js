import AOEWeapon from './AOEWeapon';
import { WeaponUpgradeTypes } from '../WeaponUpgradeTypes';

/**
 * Badger Roar - Pulses damage around player with slow effect
 * Replaces Pulse Circle
 */
export default class BadgerRoar extends AOEWeapon {
  constructor(scene, x, y) {
    super(scene, x, y, 'badger-roar', {
      radius: 100, // Base effect radius
      effectType: 'damage',
      upgradeableProperties: ['damage', 'cooldown', 'radius']
    });
    
    // PRD3: Initialize weapon leveling system
    this.level = 1;
    this.maxLevel = 10;
    this.upgrades = new Map();
    this.isEvolved = false;
    
    // Badger Roar specific properties
    this.baseDamage = 10; // Base damage per pulse
    this.baseCooldown = 3000; // 3 seconds between roars
    this.baseRange = 100; // Base effect radius
    
    this.damage = this.baseDamage;
    this.cooldown = this.baseCooldown;
    this.range = this.baseRange;
    
    // Roar properties
    this.effectRadius = 100; // Base effect radius
    this.pulsesPerSecond = 2; // Base pulse frequency (2 pulses per second)
    this.pulseInterval = 1000 / this.pulsesPerSecond; // 500ms between pulses
    this.slowEffect = 0; // Base slow effect (percentage)
    this.roarDuration = 2000; // Roar lasts 2 seconds
    
    // State tracking
    this.isRoaring = false;
    this.roarStartTime = 0;
    this.lastPulseTime = 0;
    this.lastActivationTime = 0;
    
    // Evolution properties
    this.enableKnockback = false; // Elder Roar evolution
    
    // PRD3: Define upgrade paths
    this.defineUpgradePaths();
    
    // Visual appearance
    this.setVisible(false); // Weapon sprite is invisible
  }
  
  /**
   * PRD3: Define upgrade paths for Badger Roar
   */
  defineUpgradePaths() {
    return [
      WeaponUpgradeTypes.EFFECT_AREA,
      WeaponUpgradeTypes.PULSE_FREQUENCY,
      WeaponUpgradeTypes.SLOW_EFFECT
    ];
  }
  
  /**
   * PRD3: Get maximum upgrade level for a specific upgrade type
   */
  getMaxUpgradeLevel(upgradeType) {
    // Slow effect has max 5 upgrades (50%), others can go to 10
    if (upgradeType === WeaponUpgradeTypes.SLOW_EFFECT) {
      return 5;
    }
    return 10;
  }
  
  /**
   * PRD3: Apply weapon-specific upgrade effects
   */
  applyWeaponSpecificUpgrade(upgradeType) {
    const level = this.getUpgradeLevel(upgradeType);
    
    switch(upgradeType) {
      case WeaponUpgradeTypes.EFFECT_AREA:
        // Bigger effect area: base 100 + (level * 20)
        this.effectRadius = 100 + (level * 20);
        this.range = this.effectRadius;
        break;
        
      case WeaponUpgradeTypes.PULSE_FREQUENCY:
        // Increased pulse frequency: base 2 + (level * 0.5) pulses per second
        this.pulsesPerSecond = 2 + (level * 0.5);
        this.pulseInterval = 1000 / this.pulsesPerSecond;
        break;
        
      case WeaponUpgradeTypes.SLOW_EFFECT:
        // Slow effect: 10% per level, max 50% (5 upgrades)
        if (level <= 5) {
          this.slowEffect = level * 10;
        }
        break;
    }
  }
  
  /**
   * Update badger roar weapon
   */
  update(time, delta) {
    // Don't call super.update() - handle everything ourselves
    this.lastUpdateTime = time || 0;
    
    if (!this.scene || !this.scene.player || this.scene.player.isDead) {
      return;
    }
    
    // Don't update if weapon manager is paused (e.g., during upgrade screen)
    if (this.scene.weaponManager && this.scene.weaponManager.paused) {
      return;
    }
    
    const playerX = this.scene.player.x;
    const playerY = this.scene.player.y;
    
    // CRITICAL: Lock weapon sprite to player position EVERY FRAME
    this.x = playerX;
    this.y = playerY;
    if (this.body) {
      this.body.x = playerX;
      this.body.y = playerY;
      this.body.setVelocity(0, 0);
      this.body.moves = false;
    }
    
    // Ensure isActive stays false so base Weapon.update() never runs
    this.isActive = false;
    
    // Check if we can activate roar
    if (!this.isRoaring && time - this.lastActivationTime >= this.cooldown) {
      this.activateRoar(time, playerX, playerY);
    }
    
    // Update active roar
    if (this.isRoaring) {
      this.updateRoar(time, playerX, playerY);
    }
  }
  
  /**
   * Activate roar
   */
  activateRoar(time, playerX, playerY) {
    this.isRoaring = true;
    this.roarStartTime = time;
    this.lastPulseTime = time;
    this.lastActivationTime = time;
    
    // Create initial roar visual
    this.createRoarVisual(playerX, playerY);
    
    // Apply first pulse immediately
    this.applyRoarPulse(playerX, playerY);
  }
  
  /**
   * Update roar (apply pulses)
   */
  updateRoar(time, playerX, playerY) {
    // Check if roar duration expired
    if (time - this.roarStartTime >= this.roarDuration) {
      this.isRoaring = false;
      return;
    }
    
    // Apply pulses at frequency
    if (time - this.lastPulseTime >= this.pulseInterval) {
      this.lastPulseTime = time;
      this.applyRoarPulse(playerX, playerY);
    }
  }
  
  /**
   * Apply roar pulse damage and effects
   */
  applyRoarPulse(playerX, playerY) {
    if (!this.scene) return;
    
    // Find monsters in radius
    const monstersInRadius = this.findMonstersInRadius(playerX, playerY, this.effectRadius);
    
    // Apply damage and effects
    monstersInRadius.forEach(monster => {
      if (monster && !monster.isDead) {
        monster.takeDamage(this.damage);
        
        // Apply slow effect if upgraded
        if (this.slowEffect > 0) {
          this.applySlowEffect(monster);
        }
        
        // PRD3: Apply knockback if evolved (Elder Roar)
        if (this.isEvolved && this.enableKnockback) {
          this.applyKnockback(monster, playerX, playerY);
        }
      }
    });
    
    // Create pulse visual
    this.createPulseVisual(playerX, playerY);
  }
  
  /**
   * Apply slow effect to monster
   */
  applySlowEffect(monster) {
    if (!monster || monster.isDead) return;
    
    // Store original speed if not already stored
    if (!monster.originalSpeed) {
      monster.originalSpeed = monster.speed;
    }
    
    // Apply slow
    const slowMultiplier = 1 - (this.slowEffect / 100);
    monster.speed = monster.originalSpeed * slowMultiplier;
    
    // Visual indicator: tint monster blue
    monster.setTint(0x4169E1);
    
    // Restore speed after 2 seconds
    this.scene.time.delayedCall(2000, () => {
      if (monster && !monster.isDead && monster.originalSpeed !== undefined) {
        monster.speed = monster.originalSpeed;
        monster.clearTint();
        monster.originalSpeed = undefined;
      }
    });
  }
  
  /**
   * PRD3: Apply knockback (Elder Roar evolution)
   */
  applyKnockback(monster, playerX, playerY) {
    if (!monster || monster.isDead || !this.scene || !this.scene.physics) return;
    
    const dx = monster.x - playerX;
    const dy = monster.y - playerY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance === 0) return;
    
    const knockbackForce = 150;
    const knockbackX = (dx / distance) * knockbackForce;
    const knockbackY = (dy / distance) * knockbackForce;
    
    monster.setVelocity(
      monster.body.velocity.x + knockbackX,
      monster.body.velocity.y + knockbackY
    );
    
    // Create knockback visual effect
    const knockbackEffect = this.scene.add.circle(monster.x, monster.y, 10, 0xff6600, 0.8);
    knockbackEffect.setDepth(8);
    this.scene.tweens.add({
      targets: knockbackEffect,
      scale: 2,
      alpha: 0,
      duration: 300,
      ease: 'Power2',
      onComplete: () => {
        knockbackEffect.destroy();
      }
    });
  }
  
  /**
   * Create roar visual effect
   */
  createRoarVisual(playerX, playerY) {
    if (!this.scene) return;
    
    // Create expanding circle effect
    const roarCircle = this.scene.add.circle(playerX, playerY, 0, 0xff6600, 0.3);
    roarCircle.setDepth(6);
    roarCircle.setStrokeStyle(3, 0xff8800);
    
    // Animate roar expanding
    this.scene.tweens.add({
      targets: roarCircle,
      radius: this.effectRadius,
      alpha: 0,
      duration: this.roarDuration,
      ease: 'Power2',
      onComplete: () => {
        roarCircle.destroy();
      }
    });
  }
  
  /**
   * Create pulse visual effect
   */
  createPulseVisual(playerX, playerY) {
    if (!this.scene) return;
    
    // Create pulse circle
    const pulseCircle = this.scene.add.circle(playerX, playerY, this.effectRadius, 0xff6600, 0.2);
    pulseCircle.setDepth(6);
    pulseCircle.setStrokeStyle(2, 0xff8800);
    
    // Animate pulse
    this.scene.tweens.add({
      targets: pulseCircle,
      scaleX: 1.2,
      scaleY: 1.2,
      alpha: 0,
      duration: this.pulseInterval,
      ease: 'Power2',
      onComplete: () => {
        pulseCircle.destroy();
      }
    });
  }
  
  /**
   * PRD3: Apply upgrade effects (includes PRD3 level-based damage)
   */
  applyUpgradeEffects(upgradeType = null) {
    // Call parent to apply level-based damage
    super.applyUpgradeEffects(upgradeType);
    
    // Apply weapon-specific upgrades
    if (upgradeType) {
      this.applyWeaponSpecificUpgrade(upgradeType);
    } else {
      // Apply all upgrades
      this.defineUpgradePaths().forEach(path => {
        if (this.getUpgradeLevel(path) > 0) {
          this.applyWeaponSpecificUpgrade(path);
        }
      });
    }
  }
  
  /**
   * PRD3: Apply evolution effects - transform into Elder Roar
   */
  applyEvolutionEffects() {
    // Transform into Elder Roar
    this.enableKnockback = true; // Enable knockback on pulse
  }
  
  /**
   * PRD3: Get evolution name
   */
  getEvolutionName() {
    return 'Elder Roar';
  }
  
  /**
   * Get upgrade description for weapon-specific upgrades
   */
  getUpgradeDescription(upgradeType) {
    const currentLevel = this.getUpgradeLevel(upgradeType);
    
    switch(upgradeType) {
      case WeaponUpgradeTypes.EFFECT_AREA:
        return `Bigger effect area (+20 radius per upgrade) (Level ${currentLevel + 1})`;
      case WeaponUpgradeTypes.PULSE_FREQUENCY:
        return `Increased pulse frequency (+0.5 pulses/sec per upgrade) (Level ${currentLevel + 1})`;
      case WeaponUpgradeTypes.SLOW_EFFECT:
        return `Slow effect (+10% per upgrade, max 50%) (Level ${currentLevel + 1})`;
      default:
        return super.getUpgradeDescription ? super.getUpgradeDescription(upgradeType) : `Upgrade ${upgradeType}`;
    }
  }
  
  /**
   * Cleanup when weapon is destroyed
   */
  destroy() {
    super.destroy();
  }
}

