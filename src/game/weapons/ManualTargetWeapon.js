import Weapon from '../Weapon';
import UpgradeableEntity from '../UpgradeableEntity';

/**
 * Base class for Manual Target weapons that fire in the direction of the mouse cursor
 */
export default class ManualTargetWeapon extends Weapon {
  constructor(scene, x, y, weaponType, config = {}) {
    super(scene, x, y, weaponType);
    
    // Manual-target specific properties
    this.range = config.range || 200;
    this.baseRange = this.range;
    this.lastActivationTime = 0;
    this.lastUpdateTime = 0;
    
    // Override upgradeable properties
    this.upgradeable = new UpgradeableEntity({
      upgradeableProperties: config.upgradeableProperties || ['damage', 'cooldown', 'range']
    });
    
    const weaponRef = this;
    this.upgradeable.applyUpgradeEffects = function() {
      weaponRef.applyUpgradeEffects();
    };
    this.upgradeable.getUpgradeDescription = function(property) {
      return weaponRef.getUpgradeDescription(property);
    };
    
    // Hide the sprite
    this.setVisible(false);
    this.setActive(true);
  }

  /**
   * Check if weapon can activate
   */
  canActivate(currentTime) {
    return (currentTime - this.lastActivationTime) >= this.cooldown;
  }

  /**
   * Get mouse direction vector
   */
  getMouseDirection(playerX, playerY) {
    const pointer = this.scene.input.activePointer;
    if (!pointer || !this.scene.cameras) {
      // Default direction if no pointer
      return { x: 1, y: 0 };
    }
    
    // Get world coordinates - use camera to convert screen to world coordinates
    let worldX, worldY;
    if (this.scene.cameras.main) {
      const worldPoint = this.scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
      worldX = worldPoint.x;
      worldY = worldPoint.y;
    } else {
      // Fallback to worldX/Y if available
      worldX = pointer.worldX || pointer.x;
      worldY = pointer.worldY || pointer.y;
    }
    
    // Calculate direction vector
    const dx = worldX - playerX;
    const dy = worldY - playerY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance === 0) {
      return { x: 1, y: 0 }; // Default direction
    }
    
    // Normalize
    return {
      x: dx / distance,
      y: dy / distance
    };
  }

  /**
   * Update method - to be overridden by subclasses
   */
  update(time, delta) {
    this.lastUpdateTime = time || 0;
    
    if (!this.scene || !this.scene.player || this.scene.player.isDead) return;
    
    const playerX = this.scene.player.x;
    const playerY = this.scene.player.y;
    
    // Check cooldown
    if (this.canActivate(time)) {
      this.lastActivationTime = time;
      const direction = this.getMouseDirection(playerX, playerY);
      this.fireInDirection(playerX, playerY, direction);
    }
  }

  /**
   * Fire in direction - to be implemented by subclasses
   */
  fireInDirection(playerX, playerY, direction) {
    // To be implemented by subclasses
  }

  /**
   * Apply upgrade effects
   */
  applyUpgradeEffects() {
    const damageUpgrades = this.upgradeable.getUpgradeLevel('damage');
    const cooldownUpgrades = this.upgradeable.getUpgradeLevel('cooldown');
    const rangeUpgrades = this.upgradeable.getUpgradeLevel('range');
    
    // Damage: +15% per upgrade
    const damageMultiplier = 1 + (damageUpgrades * 0.15);
    this.damage = this.baseDamage * damageMultiplier;
    
    // Cooldown: -10% per upgrade (multiplicative)
    const cooldownReduction = Math.pow(0.9, cooldownUpgrades);
    this.cooldown = this.baseCooldown * cooldownReduction;
    
    // Range: +15% per upgrade
    const rangeMultiplier = 1 + (rangeUpgrades * 0.15);
    this.range = this.baseRange * rangeMultiplier;
  }

  /**
   * Get upgrade description
   */
  getUpgradeDescription(property) {
    const currentLevel = this.upgradeable.getUpgradeLevel(property);
    
    switch(property) {
      case 'damage':
        return `Increase damage by 15% (Level ${currentLevel + 1})`;
      case 'cooldown':
        return `Reduce cooldown by 10% (Level ${currentLevel + 1})`;
      case 'range':
        return `Increase range by 15% (Level ${currentLevel + 1})`;
      default:
        return `Upgrade ${property} (Level ${currentLevel + 1})`;
    }
  }

  // Delegate upgrade methods
  canUpgrade() {
    return this.upgradeable.canUpgrade();
  }

  upgrade(property) {
    const result = this.upgradeable.upgrade(property);
    if (result) {
      this.applyUpgradeEffects();
    }
    return result;
  }

  getLevel() {
    return this.upgradeable.getLevel();
  }

  getTotalUpgrades() {
    return this.upgradeable.getTotalUpgrades();
  }

  getUpgradeLevel(property) {
    return this.upgradeable.getUpgradeLevel(property);
  }

  getAvailableUpgrades() {
    return this.upgradeable.getAvailableUpgrades();
  }
}

