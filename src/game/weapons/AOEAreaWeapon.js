import Weapon from '../Weapon';
import UpgradeableEntity from '../UpgradeableEntity';

/**
 * Base class for AOE Area weapons that spawn damage zones on the map
 */
export default class AOEAreaWeapon extends Weapon {
  constructor(scene, x, y, weaponType, config = {}) {
    super(scene, x, y, weaponType);
    
    // AOE Area specific properties
    this.spawnCooldown = config.spawnCooldown || 10000; // 10 seconds
    this.baseSpawnCooldown = this.spawnCooldown;
    this.lastSpawnTime = 0;
    this.maxActiveAreas = config.maxActiveAreas || 1;
    this.baseMaxActiveAreas = this.maxActiveAreas;
    this.activeAreas = [];
    this.lastUpdateTime = 0;
    
    // Override upgradeable properties
    this.upgradeable = new UpgradeableEntity({
      upgradeableProperties: config.upgradeableProperties || ['damage', 'spawnCooldown', 'areaCount']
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
   * Update method
   */
  update(time, delta) {
    this.lastUpdateTime = time || 0;
    
    if (!this.scene || !this.scene.player || this.scene.player.isDead) return;
    
    const playerX = this.scene.player.x;
    const playerY = this.scene.player.y;
    
    // Update existing areas
    this.updateActiveAreas(time);
    
    // Check if we should spawn a new area
    if (time - this.lastSpawnTime >= this.spawnCooldown && 
        this.activeAreas.length < this.maxActiveAreas) {
      this.spawnNewArea(time, playerX, playerY);
      this.lastSpawnTime = time;
    }
  }

  /**
   * Update active areas - remove expired ones and update each area
   */
  updateActiveAreas(gameTime) {
    // Remove expired areas
    this.activeAreas = this.activeAreas.filter(area => {
      const isExpired = gameTime - area.spawnTime >= area.duration;
      if (isExpired && area.graphics) {
        // Clean up visual
        if (area.graphics.destroy) {
          area.graphics.destroy();
        }
      }
      return !isExpired;
    });
    
    // Update each active area
    this.activeAreas.forEach(area => this.updateArea(area, gameTime));
  }

  /**
   * Spawn new area - to be implemented by subclasses
   */
  spawnNewArea(gameTime, playerX, playerY) {
    // To be implemented by subclasses
  }

  /**
   * Update area - to be implemented by subclasses
   */
  updateArea(area, gameTime) {
    // To be implemented by subclasses
  }

  /**
   * Find monsters in radius (helper method)
   */
  findMonstersInRadius(centerX, centerY, radius) {
    const monsterSpawner = this.scene.monsterSpawner;
    if (!monsterSpawner) return [];
    
    const monsters = monsterSpawner.getMonsters();
    const monstersInRadius = [];
    
    monsters.children.entries.forEach(monster => {
      if (monster && !monster.isDead) {
        const dx = monster.x - centerX;
        const dy = monster.y - centerY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance <= radius) {
          monstersInRadius.push(monster);
        }
      }
    });
    
    return monstersInRadius;
  }

  /**
   * Apply upgrade effects
   */
  applyUpgradeEffects() {
    const damageUpgrades = this.upgradeable.getUpgradeLevel('damage');
    const spawnCooldownUpgrades = this.upgradeable.getUpgradeLevel('spawnCooldown');
    const areaCountUpgrades = this.upgradeable.getUpgradeLevel('areaCount');
    
    // Damage: +15% per upgrade
    const damageMultiplier = 1 + (damageUpgrades * 0.15);
    this.damage = this.baseDamage * damageMultiplier;
    
    // Spawn cooldown: -10% per upgrade (multiplicative)
    if (spawnCooldownUpgrades > 0) {
      const cooldownReduction = Math.pow(0.9, spawnCooldownUpgrades);
      this.spawnCooldown = this.baseSpawnCooldown * cooldownReduction;
    }
    
    // Area count: +1 per upgrade
    if (areaCountUpgrades > 0) {
      this.maxActiveAreas = this.baseMaxActiveAreas + areaCountUpgrades;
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
      case 'spawnCooldown':
        return `Reduce spawn cooldown by 10% (Level ${currentLevel + 1})`;
      case 'areaCount':
        return `Add active area (Level ${currentLevel + 1})`;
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

  /**
   * Cleanup when destroyed
   */
  destroy() {
    // Clean up all active areas
    this.activeAreas.forEach(area => {
      if (area.graphics && area.graphics.destroy) {
        area.graphics.destroy();
      }
    });
    this.activeAreas = [];
    
    super.destroy();
  }
}

