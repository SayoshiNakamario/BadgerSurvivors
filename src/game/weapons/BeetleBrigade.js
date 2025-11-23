import Weapon from '../Weapon';
import BeetleSummon from '../BeetleSummon';
import { WeaponUpgradeTypes } from '../WeaponUpgradeTypes';

/**
 * Beetle Brigade - Summons beetles that attack nearby monsters
 */
export default class BeetleBrigade extends Weapon {
  constructor(scene, x, y) {
    super(scene, x, y, 'beetle-brigade');
    
    // PRD3: Initialize weapon leveling system
    this.level = 1;
    this.maxLevel = 10;
    this.upgrades = new Map();
    this.isEvolved = false;
    
    // Beetle Brigade specific properties
    this.baseDamage = 15; // Base damage (beetles use this)
    this.baseCooldown = 10000; // 10 seconds between spawns
    this.baseRange = 200; // Spawn range from player
    
    this.damage = this.baseDamage;
    this.cooldown = this.baseCooldown;
    this.range = this.baseRange;
    
    // Spawning properties
    this.beetleCount = 2; // Base number of beetles per spawn
    this.beetleHealth = 80; // Base beetle health (8x basic monster)
    this.beetleDamage = 15; // Base beetle damage
    this.spawnCooldown = 10000; // 10 seconds between spawns
    this.lastSpawnTime = 0;
    
    // Summon management
    this.summonManager = null; // Will be set by scene
    this.beetles = []; // Track active beetles
    
    // PRD3: Define upgrade paths
    this.defineUpgradePaths();
    
    // Visual appearance
    this.setVisible(false); // Weapon sprite is invisible
  }
  
  /**
   * PRD3: Define upgrade paths for Beetle Brigade
   */
  defineUpgradePaths() {
    return [
      WeaponUpgradeTypes.BEETLE_COUNT,
      WeaponUpgradeTypes.BEETLE_HEALTH,
      WeaponUpgradeTypes.SPAWN_TIME
    ];
  }
  
  /**
   * PRD3: Get maximum upgrade level for a specific upgrade type
   */
  getMaxUpgradeLevel(upgradeType) {
    // Spawn time has max 5 upgrades (minimum 5 seconds), others can go to 10
    if (upgradeType === WeaponUpgradeTypes.SPAWN_TIME) {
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
      case WeaponUpgradeTypes.BEETLE_COUNT:
        // More beetles: base 2 + (level * 2)
        this.beetleCount = 2 + (level * 2);
        break;
        
      case WeaponUpgradeTypes.BEETLE_HEALTH:
        // More health: base 80 + (level * 10%)
        this.beetleHealth = Math.floor(80 * (1 + level * 0.1));
        break;
        
      case WeaponUpgradeTypes.SPAWN_TIME:
        // Quicker spawn time: reduce by 1 second per level, max 5 upgrades = minimum 5 seconds
        this.spawnCooldown = Math.max(5000, this.baseCooldown - (level * 1000));
        this.cooldown = this.spawnCooldown;
        break;
    }
  }
  
  /**
   * Set summon manager reference
   */
  setSummonManager(summonManager) {
    this.summonManager = summonManager;
  }
  
  /**
   * Update beetle brigade weapon
   */
  update(time, delta) {
    if (!this.scene || !this.scene.player || this.scene.player.isDead) {
      return;
    }
    
    // Check if it's time to spawn beetles
    if (time - this.lastSpawnTime >= this.spawnCooldown) {
      this.lastSpawnTime = time;
      this.spawnBeetles();
    }
    
    // Clean up destroyed beetles
    this.beetles = this.beetles.filter(beetle => {
      if (!beetle || !beetle.active || beetle.isDead) {
        // Remove from summon manager if it exists
        if (this.summonManager && beetle) {
          this.summonManager.removeSummon(beetle);
        }
        return false;
      }
      return true;
    });
  }
  
  /**
   * Spawn beetles near player
   */
  spawnBeetles() {
    if (!this.scene || !this.scene.player) return;
    
    const playerX = this.scene.player.x;
    const playerY = this.scene.player.y;
    
    // Spawn beetles in a circle around player
    for (let i = 0; i < this.beetleCount; i++) {
      const angle = (i / this.beetleCount) * Math.PI * 2;
      const spawnDistance = 50 + Math.random() * 30; // Spawn 50-80 pixels from player
      const spawnX = playerX + Math.cos(angle) * spawnDistance;
      const spawnY = playerY + Math.sin(angle) * spawnDistance;
      
      // Create beetle summon
      const beetle = new BeetleSummon(this.scene, spawnX, spawnY, {
        health: this.beetleHealth,
        damage: this.beetleDamage,
        duration: 8000, // 8 seconds default
        isPermanent: false
      });
      
      this.beetles.push(beetle);
      
      // Add to summon manager if available
      if (this.summonManager) {
        this.summonManager.addSummon(beetle);
      }
    }
  }
  
  /**
   * PRD3: Apply upgrade effects (includes PRD3 level-based damage)
   */
  applyUpgradeEffects(upgradeType = null) {
    // Call parent to apply level-based damage
    super.applyUpgradeEffects(upgradeType);
    
    // Update beetle damage based on weapon damage
    this.beetleDamage = this.damage;
    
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
   * PRD3: Apply evolution effects - transform into Titan Beetles
   */
  applyEvolutionEffects() {
    // Transform into Titan Beetles
    this.beetleHealth *= 3; // Triple the base health
    this.beetleDamage *= 2; // Double the damage
  }
  
  /**
   * PRD3: Get evolution name
   */
  getEvolutionName() {
    return 'Titan Beetles';
  }
  
  /**
   * Get upgrade description for weapon-specific upgrades
   */
  getUpgradeDescription(upgradeType) {
    const currentLevel = this.getUpgradeLevel(upgradeType);
    
    switch(upgradeType) {
      case WeaponUpgradeTypes.BEETLE_COUNT:
        return `More beetles (+2 per upgrade) (Level ${currentLevel + 1})`;
      case WeaponUpgradeTypes.BEETLE_HEALTH:
        return `More beetle health (+10% per upgrade) (Level ${currentLevel + 1})`;
      case WeaponUpgradeTypes.SPAWN_TIME:
        return `Quicker spawn time (-1s per upgrade, max 5s) (Level ${currentLevel + 1})`;
      default:
        return super.getUpgradeDescription ? super.getUpgradeDescription(upgradeType) : `Upgrade ${upgradeType}`;
    }
  }
  
  /**
   * Cleanup when weapon is destroyed
   */
  destroy() {
    // Clean up beetles
    this.beetles.forEach(beetle => {
      if (beetle && beetle.destroy) {
        beetle.destroy();
      }
    });
    this.beetles = [];
    
    super.destroy();
  }
}

