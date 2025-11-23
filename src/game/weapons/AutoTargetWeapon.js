import Weapon from '../Weapon';
import UpgradeableEntity from '../UpgradeableEntity';

/**
 * Base class for Auto-Target weapons that automatically target the closest enemy
 */
export default class AutoTargetWeapon extends Weapon {
  constructor(scene, x, y, weaponType, config = {}) {
    super(scene, x, y, weaponType);
    
    // Auto-target specific properties
    this.range = config.range || 300;
    this.baseRange = this.range;
    this.projectileSpeed = config.projectileSpeed || 200;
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
    
    // Hide the sprite (projectiles will be separate sprites)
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
   * Find closest monster within range
   */
  findClosestMonsterInRange(centerX, centerY, range) {
    const monsterSpawner = this.scene.monsterSpawner;
    if (!monsterSpawner) return null;
    
    const monsters = monsterSpawner.getMonsters();
    let closestMonster = null;
    let closestDistance = range;
    
    monsters.children.entries.forEach(monster => {
      if (monster && !monster.isDead) {
        const dx = monster.x - centerX;
        const dy = monster.y - centerY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance <= range && distance < closestDistance) {
          closestDistance = distance;
          closestMonster = monster;
        }
      }
    });
    
    return closestMonster;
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
      // Find closest enemy within range
      const target = this.findClosestMonsterInRange(playerX, playerY, this.range);
      
      if (target) {
        this.lastActivationTime = time;
        this.fireAtTarget(playerX, playerY, target);
      }
    }
  }

  /**
   * Fire at target - to be implemented by subclasses
   */
  fireAtTarget(playerX, playerY, target) {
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

