import ManualTargetWeapon from './ManualTargetWeapon';
import Projectile from '../Projectile';
import { WeaponUpgradeTypes } from '../WeaponUpgradeTypes';

/**
 * Stick Javelin - Throws javelins in mouse direction with high pierce
 * Replaces Badger Beam
 */
export default class StickJavelin extends ManualTargetWeapon {
  constructor(scene, x, y) {
    super(scene, x, y, 'stick-javelin', {
      range: 800, // Long range
      upgradeableProperties: ['damage', 'cooldown', 'range']
    });
    
    // PRD3: Initialize weapon leveling system
    this.level = 1;
    this.maxLevel = 10;
    this.upgrades = new Map();
    this.isEvolved = false;
    
    // Stick Javelin specific properties
    this.baseDamage = 25; // Base damage
    this.baseCooldown = 1000; // 1 second between throws
    this.baseRange = 800; // Long range
    
    this.damage = this.baseDamage;
    this.cooldown = this.baseCooldown;
    this.range = this.baseRange;
    
    // Projectile properties
    this.projectileCount = 1; // Base number of projectiles
    this.pierceCount = 4; // Default pierce
    this.projectileSpeed = 600; // High-speed projectile
    this.spreadAngle = 5; // Small spread angle in degrees for multiple projectiles
    
    // Track active projectiles
    this.projectiles = [];
    this.lastFireTime = 0;
    
    // Evolution properties
    this.enablePerpendicularProjectiles = false; // Sharpened Timber evolution
    
    // PRD3: Define upgrade paths
    this.defineUpgradePaths();
    
    // Visual appearance
    this.setVisible(false); // Weapon sprite is invisible
  }
  
  /**
   * PRD3: Define upgrade paths for Stick Javelin
   */
  defineUpgradePaths() {
    return [
      WeaponUpgradeTypes.PROJECTILE_COUNT,
      WeaponUpgradeTypes.JAVELIN_PIERCE,
      WeaponUpgradeTypes.JAVELIN_COOLDOWN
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
      case WeaponUpgradeTypes.PROJECTILE_COUNT:
        // More projectiles: base 1 + level
        this.projectileCount = 1 + level;
        break;
        
      case WeaponUpgradeTypes.JAVELIN_PIERCE:
        // Higher pierce: base 4 + (level * 3)
        this.pierceCount = 4 + (level * 3);
        break;
        
      case WeaponUpgradeTypes.JAVELIN_COOLDOWN:
        // Faster cooldown: reduce by 50ms per level (minimum 300ms)
        this.cooldown = Math.max(300, 1000 - (level * 50));
        break;
    }
  }
  
  /**
   * Fire javelin(s) in direction
   */
  fireInDirection(playerX, playerY, direction) {
    if (!this.scene) return;
    
    const currentTime = this.scene.time.now;
    
    // Check cooldown
    if (currentTime - this.lastFireTime < this.cooldown) {
      return;
    }
    
    this.lastFireTime = currentTime;
    
    // Calculate base angle from direction
    const baseAngle = Math.atan2(direction.y, direction.x);
    
    // Fire multiple projectiles if upgraded
    for (let i = 0; i < this.projectileCount; i++) {
      let projectileAngle = baseAngle;
      
      // Apply spread if multiple projectiles
      if (this.projectileCount > 1) {
        const spreadOffset = Phaser.Math.DegToRad(this.spreadAngle * (i - (this.projectileCount - 1) / 2));
        projectileAngle = baseAngle + spreadOffset;
      }
      
      // Create direction vector for this projectile
      const projectileDirection = {
        x: Math.cos(projectileAngle),
        y: Math.sin(projectileAngle)
      };
      
      try {
        const javelin = new Projectile(this.scene, playerX, playerY, projectileDirection, {
          speed: this.projectileSpeed,
          damage: this.damage,
          pierce: this.pierceCount,
          lifespan: this.range / this.projectileSpeed * 1000,
          scale: 1.2,
          tint: 0x8B4513 // Brown color for stick
        });
        
        javelin.isJavelin = true; // Custom flag for identification
        javelin.baseDirection = projectileDirection; // Store direction for perpendicular projectiles
        
        // PRD3: Set up perpendicular projectile creation on hit (Sharpened Timber evolution)
        if (this.isEvolved && this.enablePerpendicularProjectiles) {
          javelin.on('hit', (hitData) => {
            // Only create perpendicular projectiles once per javelin
            if (!javelin.hasCreatedPerpendicular) {
              javelin.hasCreatedPerpendicular = true;
              this.createPerpendicularProjectiles(hitData.x, hitData.y, projectileDirection);
            }
          });
        }
        
        this.projectiles.push(javelin);
      } catch (error) {
        console.warn('Error creating Stick Javelin projectile:', error);
      }
    }
  }
  
  /**
   * PRD3: Create perpendicular projectiles (Sharpened Timber evolution)
   */
  createPerpendicularProjectiles(hitX, hitY, javelinDirection) {
    if (!this.scene) return;
    
    // Calculate perpendicular directions (90 degrees on each side)
    const perpendicularAngle1 = Math.atan2(javelinDirection.y, javelinDirection.x) + Math.PI / 2;
    const perpendicularAngle2 = Math.atan2(javelinDirection.y, javelinDirection.x) - Math.PI / 2;
    
    const perpDirection1 = {
      x: Math.cos(perpendicularAngle1),
      y: Math.sin(perpendicularAngle1)
    };
    
    const perpDirection2 = {
      x: Math.cos(perpendicularAngle2),
      y: Math.sin(perpendicularAngle2)
    };
    
    // Create two perpendicular projectiles with medium damage and pierce of 1
    const perpendicularDamage = this.damage * 0.5; // 50% of main javelin damage
    const perpendicularPierce = 1;
    const perpendicularRange = 300; // Shorter range for perpendicular projectiles
    
    try {
      const perp1 = new Projectile(this.scene, hitX, hitY, perpDirection1, {
        speed: this.projectileSpeed * 0.8, // Slightly slower
        damage: perpendicularDamage,
        pierce: perpendicularPierce,
        lifespan: perpendicularRange / (this.projectileSpeed * 0.8) * 1000,
        scale: 0.8,
        tint: 0x654321 // Darker brown for perpendicular projectiles
      });
      
      const perp2 = new Projectile(this.scene, hitX, hitY, perpDirection2, {
        speed: this.projectileSpeed * 0.8,
        damage: perpendicularDamage,
        pierce: perpendicularPierce,
        lifespan: perpendicularRange / (this.projectileSpeed * 0.8) * 1000,
        scale: 0.8,
        tint: 0x654321
      });
      
      // Ensure projectiles are active and added to scene's update list
      // Projectile constructor already adds them to scene, but ensure they're active
      if (perp1 && perp1.setActive) {
        perp1.setActive(true);
      }
      if (perp2 && perp2.setActive) {
        perp2.setActive(true);
      }
      
      // Add to projectiles array for tracking and updating
      this.projectiles.push(perp1, perp2);
    } catch (error) {
      console.warn('Error creating perpendicular projectiles:', error);
    }
  }
  
  /**
   * Update javelin weapon
   */
  update(time, delta) {
    super.update(time, delta);
    
    // Update and filter out destroyed projectiles
    this.projectiles = this.projectiles.filter(projectile => {
      if (!projectile || !projectile.active) return false;
      try {
        projectile.update(time, delta);
        return true;
      } catch (error) {
        console.warn('Error updating Stick Javelin projectile:', error);
        if (projectile && projectile.destroy) {
          projectile.destroy();
        }
        return false;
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
   * PRD3: Apply evolution effects - transform into Sharpened Timber
   */
  applyEvolutionEffects() {
    // Transform into Sharpened Timber
    this.enablePerpendicularProjectiles = true; // Enable perpendicular projectiles on hit
  }
  
  /**
   * PRD3: Get evolution name
   */
  getEvolutionName() {
    return 'Sharpened Timber';
  }
  
  /**
   * Get upgrade description for weapon-specific upgrades
   */
  getUpgradeDescription(upgradeType) {
    const currentLevel = this.getUpgradeLevel(upgradeType);
    
    switch(upgradeType) {
      case WeaponUpgradeTypes.PROJECTILE_COUNT:
        return `More projectiles (+1 per upgrade) (Level ${currentLevel + 1})`;
      case WeaponUpgradeTypes.JAVELIN_PIERCE:
        return `Higher pierce (+3 per upgrade) (Level ${currentLevel + 1})`;
      case WeaponUpgradeTypes.JAVELIN_COOLDOWN:
        return `Faster cooldown (-50ms per upgrade) (Level ${currentLevel + 1})`;
      default:
        return super.getUpgradeDescription ? super.getUpgradeDescription(upgradeType) : `Upgrade ${upgradeType}`;
    }
  }
  
  /**
   * Cleanup when weapon is destroyed
   */
  destroy() {
    this.projectiles.forEach(projectile => {
      if (projectile && projectile.destroy) {
        projectile.destroy();
      }
    });
    this.projectiles = [];
    super.destroy();
  }
}

