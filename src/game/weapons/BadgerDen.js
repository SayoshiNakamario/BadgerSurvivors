import AOEAreaWeapon from './AOEAreaWeapon';
import { WeaponUpgradeTypes } from '../WeaponUpgradeTypes';

/**
 * Badger Den - Damage Zone weapon that spawns zones dealing continuous damage
 */
export default class BadgerDen extends AOEAreaWeapon {
  constructor(scene, x, y) {
    super(scene, x, y, 'badger-den', {
      spawnCooldown: 10000, // 10 seconds
      maxActiveAreas: 1,
      upgradeableProperties: ['damage', 'areaCount', 'radius', 'spawnCooldown', 'damageFrequency']
    });
    
    // PRD3: Initialize weapon leveling system
    this.level = 1;
    this.maxLevel = 10;
    this.upgrades = new Map();
    this.isEvolved = false;
    
    // Badger Den specific properties
    this.baseDamage = 10;
    this.damage = this.baseDamage;
    this.radius = 100;
    this.baseRadius = 100;
    this.areaDuration = 5000; // 5 seconds
    this.damageFrequency = 750; // 0.75 seconds between damage ticks
    this.baseDamageFrequency = 750;
    
    // PRD3: Define upgrade paths
    this.defineUpgradePaths();
  }
  
  /**
   * PRD3: Define upgrade paths for Badger Den
   */
  defineUpgradePaths() {
    return [
      WeaponUpgradeTypes.DAMAGE,
      WeaponUpgradeTypes.AREA_COUNT,
      WeaponUpgradeTypes.RANGE,
      WeaponUpgradeTypes.COOLDOWN
    ];
  }
  
  /**
   * PRD3: Get maximum upgrade level for a specific upgrade type
   */
  getMaxUpgradeLevel(upgradeType) {
    // All upgrades can go up to level 10
    return 10;
  }
  
  /**
   * PRD3: Apply weapon-specific upgrade effects
   */
  applyWeaponSpecificUpgrade(upgradeType) {
    const level = this.getUpgradeLevel(upgradeType);
    
    switch(upgradeType) {
      case WeaponUpgradeTypes.AREA_COUNT:
        // Fix: Properly increase area count: base 1 + level
        this.maxActiveAreas = 1 + level;
        this.baseMaxActiveAreas = 1; // Keep base for reference
        
        // If we have fewer active areas than max, spawn additional ones immediately
        if (this.scene && this.scene.player && !this.scene.player.isDead) {
          const playerX = this.scene.player.x;
          const playerY = this.scene.player.y;
          const currentTime = this.scene.time.now;
          
          // Spawn additional areas to reach maxActiveAreas
          while (this.activeAreas.length < this.maxActiveAreas) {
            this.spawnNewArea(currentTime, playerX, playerY);
          }
        }
        break;
        
      case WeaponUpgradeTypes.RANGE:
        // Increase radius: base 100 + (level * 10)
        this.radius = 100 + (level * 10);
        this.baseRadius = 100;
        
        // Update existing areas' radius
        this.activeAreas.forEach(area => {
          area.radius = this.radius;
          // Update visual if graphics exist
          if (area.graphics) {
            const oldGraphics = area.graphics;
            const remainingDuration = area.duration - (this.scene.time.now - area.spawnTime);
            area.graphics = this.createAreaEffect(area.position.x, area.position.y, this.radius, remainingDuration);
            if (oldGraphics && oldGraphics.destroy) {
              oldGraphics.destroy();
            }
          }
        });
        break;
        
      case WeaponUpgradeTypes.COOLDOWN:
        // Reduce spawn cooldown: reduce by 500ms per level, minimum 2 seconds
        this.spawnCooldown = Math.max(2000, this.baseSpawnCooldown - (level * 500));
        break;
    }
  }

  /**
   * Spawn new damage zone
   */
  spawnNewArea(gameTime, playerX, playerY) {
    // Determine spawn position (random offset from player)
    // Ensure area spawns at a reasonable distance from player
    const angle = Math.random() * Math.PI * 2; // Random angle
    const distance = 100 + Math.random() * 150; // 100-250 pixels from player
    
    const spawnPosition = {
      x: playerX + Math.cos(angle) * distance,
      y: playerY + Math.sin(angle) * distance
    };
    
    // Ensure spawn position is within world bounds (if world bounds exist)
    if (this.scene.physics && this.scene.physics.world) {
      const bounds = this.scene.physics.world.bounds;
      if (bounds) {
        spawnPosition.x = Phaser.Math.Clamp(spawnPosition.x, bounds.x + this.radius, bounds.width - this.radius);
        spawnPosition.y = Phaser.Math.Clamp(spawnPosition.y, bounds.y + this.radius, bounds.height - this.radius);
      }
    }
    
    // Create visual effect
    const graphics = this.createAreaEffect(spawnPosition.x, spawnPosition.y, this.radius, this.areaDuration);
    
    // Create new area
    this.activeAreas.push({
      position: spawnPosition,
      radius: this.radius,
      spawnTime: gameTime,
      duration: this.areaDuration,
      lastDamageTime: 0,
      graphics: graphics
    });
  }

  /**
   * Update area - deal damage to monsters in zone
   */
  updateArea(area, gameTime) {
    // Check if it's time to deal damage
    if (gameTime - area.lastDamageTime >= this.damageFrequency) {
      // Find monsters in area
      const monstersInArea = this.findMonstersInRadius(area.position.x, area.position.y, area.radius);
      
      // Apply damage
      monstersInArea.forEach(monster => {
        monster.takeDamage(this.damage);
      });
      
      area.lastDamageTime = gameTime;
    }
    
    // Update visual effect (show remaining time)
    if (area.graphics) {
      const elapsed = gameTime - area.spawnTime;
      const remaining = area.duration - elapsed;
      const alpha = Math.max(0, remaining / area.duration);
      
      if (area.graphics.setAlpha) {
        area.graphics.setAlpha(alpha * 0.5); // Fade out as time expires
      }
    }
  }

  /**
   * Create visual area effect
   */
  createAreaEffect(x, y, radius, duration) {
    const graphics = this.scene.add.graphics();
    
    // Draw circle
    graphics.fillStyle(0xff6600, 0.3); // Orange color with transparency
    graphics.fillCircle(x, y, radius);
    
    // Draw border
    graphics.lineStyle(3, 0xff6600, 0.8);
    graphics.strokeCircle(x, y, radius);
    
    graphics.setDepth(6);
    
    // Animate pulsing effect
    this.scene.tweens.add({
      targets: graphics,
      alpha: { from: 0.5, to: 0.2 },
      duration: 500,
      yoyo: true,
      repeat: Math.floor(duration / 500)
    });
    
    return graphics;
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
    
    // Legacy: Handle damage frequency upgrades (if still using old system)
    const damageFrequencyUpgrades = this.upgradeable ? this.upgradeable.getUpgradeLevel('damageFrequency') : 0;
    if (damageFrequencyUpgrades > 0) {
      // Reduce frequency by 10% per upgrade (damage occurs more often)
      const frequencyReduction = Math.pow(0.9, damageFrequencyUpgrades);
      this.damageFrequency = this.baseDamageFrequency * frequencyReduction;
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
      case 'areaCount':
        return `Add active area (Level ${currentLevel + 1})`;
      case 'radius':
        return `Increase radius by 15% (Level ${currentLevel + 1})`;
      case 'spawnCooldown':
        return `Reduce spawn cooldown by 10% (Level ${currentLevel + 1})`;
      case 'damageFrequency':
        return `Increase damage frequency by 10% (Level ${currentLevel + 1})`;
      default:
        return `Upgrade ${property} (Level ${currentLevel + 1})`;
    }
  }
}

