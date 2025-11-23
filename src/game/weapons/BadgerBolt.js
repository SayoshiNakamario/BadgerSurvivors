import AutoTargetWeapon from './AutoTargetWeapon';
import UpgradeableEntity from '../UpgradeableEntity';
import Projectile from '../Projectile';

/**
 * Badger Bolt - Auto-target projectile weapon with burst fire and pierce
 */
export default class BadgerBolt extends AutoTargetWeapon {
  constructor(scene, x, y) {
    super(scene, x, y, 'badger-bolt', {
      range: 300,
      projectileSpeed: 250,
      upgradeableProperties: ['damage', 'cooldown', 'range', 'burstFire', 'pierce']
    });
    
    // Override upgradeable to include burst and pierce
    this.upgradeable = new UpgradeableEntity({
      upgradeableProperties: ['damage', 'cooldown', 'range', 'burstFire', 'pierce']
    });
    
    const weaponRef = this;
    this.upgradeable.applyUpgradeEffects = function() {
      weaponRef.applyUpgradeEffects();
    };
    this.upgradeable.getUpgradeDescription = function(property) {
      return weaponRef.getUpgradeDescription(property);
    };
    
    // Badger Bolt specific properties
    this.baseDamage = 15;
    this.baseCooldown = 1000; // 1 second
    this.damage = this.baseDamage;
    this.cooldown = this.baseCooldown;
    this.burstCount = 1;
    this.pierce = 0;
    this.burstDelay = 100; // ms between burst shots
    this.burstIndex = 0;
    this.lastBurstTime = 0;
    this.projectiles = []; // Track active projectiles
  }

  /**
   * Update with burst fire logic
   */
  update(time, delta) {
    this.lastUpdateTime = time || 0;
    
    if (!this.scene || !this.scene.player || this.scene.player.isDead) return;
    
    const playerX = this.scene.player.x;
    const playerY = this.scene.player.y;
    
    // Handle burst fire logic
    if (this.burstIndex > 0 && time - this.lastBurstTime >= this.burstDelay) {
      // Continue burst
      const target = this.findClosestMonsterInRange(playerX, playerY, this.range);
      if (target) {
        this.fireAtTarget(playerX, playerY, target);
        this.lastBurstTime = time;
        this.burstIndex--;
      } else {
        // No target, end burst
        this.burstIndex = 0;
      }
      return;
    }
    
    // Normal firing logic
    if (this.canActivate(time) && this.burstIndex === 0) {
      const target = this.findClosestMonsterInRange(playerX, playerY, this.range);
      if (target) {
        this.lastActivationTime = time;
        this.fireAtTarget(playerX, playerY, target);
        
        // Start burst if upgraded
        if (this.burstCount > 1) {
          this.burstIndex = this.burstCount - 1;
          this.lastBurstTime = time;
        }
      }
    }
    
    // Update projectiles - filter out destroyed ones
    this.projectiles = this.projectiles.filter(proj => {
      if (proj && proj.active && proj.scene) {
        try {
          proj.update(time, delta);
          return true;
        } catch (error) {
          console.warn('Error updating projectile:', error);
          if (proj && proj.destroy) {
            proj.destroy();
          }
          return false;
        }
      }
      return false;
    });
  }

  /**
   * Fire projectile at target
   */
  fireAtTarget(playerX, playerY, target) {
    // Safety check - ensure scene and target are valid
    if (!this.scene || !target || !target.active) return;
    
    // Calculate direction to target
    const dx = target.x - playerX;
    const dy = target.y - playerY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance === 0) return;
    
    // Normalize direction
    const direction = {
      x: dx / distance,
      y: dy / distance
    };
    
    // Create projectile - wrap in try-catch to prevent errors from blocking input
    try {
      const projectile = new Projectile(this.scene, playerX, playerY, direction, {
        speed: this.projectileSpeed,
        damage: this.damage,
        pierce: this.pierce,
        lifespan: 2000 // 2 seconds
      });
      
      // Only add if projectile was created successfully
      if (projectile && projectile.active) {
        this.projectiles.push(projectile);
      }
    } catch (error) {
      console.warn('Error creating Badger Bolt projectile:', error);
      // Don't throw - allow game to continue even if projectile creation fails
    }
  }

  /**
   * Apply upgrade effects
   */
  applyUpgradeEffects() {
    super.applyUpgradeEffects();
    
    // Handle burst fire upgrades
    const burstUpgrades = this.upgradeable.getUpgradeLevel('burstFire');
    if (burstUpgrades > 0) {
      this.burstCount = 1 + burstUpgrades;
    }
    
    // Handle pierce upgrades
    const pierceUpgrades = this.upgradeable.getUpgradeLevel('pierce');
    if (pierceUpgrades > 0) {
      this.pierce = pierceUpgrades;
    }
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
      case 'burstFire':
        return `Add projectile to burst (Level ${currentLevel + 1})`;
      case 'pierce':
        return `Add +1 pierce (Level ${currentLevel + 1})`;
      default:
        return `Upgrade ${property} (Level ${currentLevel + 1})`;
    }
  }

  /**
   * Cleanup when destroyed
   */
  destroy() {
    // Clean up projectiles
    this.projectiles.forEach(proj => {
      if (proj && proj.active) {
        proj.destroy();
      }
    });
    this.projectiles = [];
    
    super.destroy();
  }
}

