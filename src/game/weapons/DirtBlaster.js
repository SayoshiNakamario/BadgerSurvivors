import ManualTargetWeapon from './ManualTargetWeapon';
import Projectile from '../Projectile';
import { WeaponUpgradeTypes } from '../WeaponUpgradeTypes';

/**
 * Dirt Blaster - Rapid-fire cone of dirt pellets spraying in mouse pointer's direction
 * Replaces Badger Blaster/Badger Bolt
 */
export default class DirtBlaster extends ManualTargetWeapon {
  constructor(scene, x, y) {
    super(scene, x, y, 'dirt-blaster', {
      range: 300, // Short range
      upgradeableProperties: ['damage', 'cooldown', 'range']
    });
    
    // PRD3: Initialize weapon leveling system
    this.level = 1;
    this.maxLevel = 10;
    this.upgrades = new Map();
    this.isEvolved = false;
    
    // Dirt Blaster specific properties
    this.baseDamage = 10;
    this.baseCooldown = 1000; // 1 second cooldown
    this.baseRange = 300;
    
    this.damage = this.baseDamage;
    this.cooldown = this.baseCooldown;
    this.range = this.baseRange;
    
    // Cone firing properties
    this.projectilesPerShot = 5; // Base number of projectiles
    this.coneAngle = 30; // Base cone angle in degrees
    this.knockbackForce = 50; // Small knockback
    this.projectileSpeed = 250;
    
    // Track active projectiles
    this.projectiles = [];
    
    // PRD3: Define upgrade paths
    this.defineUpgradePaths();
    
    // Visual appearance
    this.setVisible(false); // Weapon sprite is invisible
  }
  
  /**
   * PRD3: Define upgrade paths for Dirt Blaster
   */
  defineUpgradePaths() {
    return [
      WeaponUpgradeTypes.PROJECTILES_PER_SHOT,
      WeaponUpgradeTypes.CONE_ANGLE,
      WeaponUpgradeTypes.FIRING_RATE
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
      case WeaponUpgradeTypes.PROJECTILES_PER_SHOT:
        // More projectiles per shot: base 5 + level
        this.projectilesPerShot = 5 + level;
        break;
        
      case WeaponUpgradeTypes.CONE_ANGLE:
        // Wider cone angle: base 30° + (level * 5°)
        this.coneAngle = 30 + (level * 5);
        break;
        
      case WeaponUpgradeTypes.FIRING_RATE:
        // Higher firing rate: reduce cooldown by 50ms per level
        this.cooldown = Math.max(200, this.baseCooldown - (level * 50));
        break;
    }
  }
  
  /**
   * Fire projectiles in a cone pattern
   */
  fireInDirection(playerX, playerY, direction) {
    if (!this.scene) return;
    
    // Calculate base angle from direction vector
    const baseAngle = Math.atan2(direction.y, direction.x);
    
    // Calculate angle spread for cone
    const halfConeRad = Phaser.Math.DegToRad(this.coneAngle / 2);
    
    // Create projectiles in cone pattern
    for (let i = 0; i < this.projectilesPerShot; i++) {
      // Calculate angle offset for this projectile
      // Distribute evenly across cone
      const angleOffset = (i / (this.projectilesPerShot - 1) - 0.5) * this.coneAngle;
      const projectileAngle = baseAngle + Phaser.Math.DegToRad(angleOffset);
      
      // Create direction vector for this projectile
      const projectileDirection = {
        x: Math.cos(projectileAngle),
        y: Math.sin(projectileAngle)
      };
      
      // Create projectile
      try {
        const projectile = new Projectile(this.scene, playerX, playerY, projectileDirection, {
          speed: this.projectileSpeed,
          damage: this.damage,
          pierce: 0, // No pierce for dirt pellets
          lifespan: (this.range / this.projectileSpeed) * 1000, // Lifespan based on range
          scale: 0.4 // Smaller projectiles for dirt pellets
        });
        
        // Tint projectile brown for dirt
        projectile.setTint(0x8B4513); // Brown color
        
        // Add knockback effect (stored in projectile for collision handling)
        projectile.knockbackForce = this.knockbackForce;
        
        if (projectile && projectile.active) {
          this.projectiles.push(projectile);
        }
      } catch (error) {
        console.warn('Error creating Dirt Blaster projectile:', error);
      }
    }
  }
  
  /**
   * Update method - clean up destroyed projectiles
   */
  update(time, delta) {
    super.update(time, delta);
    
    // Clean up destroyed projectiles
    this.projectiles = this.projectiles.filter(proj => {
      if (proj && proj.active) {
        return true;
      }
      return false;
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
   * PRD3: Apply evolution effects - transform into Mudstorm Blaster
   */
  applyEvolutionEffects() {
    // Transform into Mudstorm Blaster
    this.projectilesPerShot = 1; // Single projectile
    this.coneAngle = 180; // 180-degree curved wall
    this.cooldown = this.baseCooldown * 2; // Much slower cooldown
    this.baseDamage *= 3; // Much higher damage
    this.damage = this.baseDamage;
    this.applySlowEffect = true; // Slows enemies on hit
  }
  
  /**
   * PRD3: Get evolution name
   */
  getEvolutionName() {
    return 'Mudstorm Blaster';
  }
  
  /**
   * Override fireInDirection for evolved form (Mudstorm Blaster)
   */
  fireInDirection(playerX, playerY, direction) {
    if (!this.scene) return;
    
    if (this.isEvolved) {
      // Mudstorm Blaster: Single 180-degree curved wall
      this.fireMudstormWall(playerX, playerY, direction);
    } else {
      // Dirt Blaster: Cone of pellets
      super.fireInDirection(playerX, playerY, direction);
    }
  }
  
  /**
   * Fire mudstorm wall (evolved form)
   */
  fireMudstormWall(playerX, playerY, direction) {
    // Calculate base angle from direction vector
    const baseAngle = Math.atan2(direction.y, direction.x);
    
    // Create curved wall with multiple projectiles in 180-degree arc
    const wallProjectiles = 12; // Number of projectiles in the wall
    const wallAngle = Math.PI; // 180 degrees
    
    for (let i = 0; i < wallProjectiles; i++) {
      // Calculate angle for this projectile in the wall
      const angleOffset = (i / (wallProjectiles - 1) - 0.5) * wallAngle;
      const projectileAngle = baseAngle + angleOffset;
      
      // Create direction vector for this projectile
      const projectileDirection = {
        x: Math.cos(projectileAngle),
        y: Math.sin(projectileAngle)
      };
      
      // Create projectile
      try {
        const projectile = new Projectile(this.scene, playerX, playerY, projectileDirection, {
          speed: this.projectileSpeed * 0.8, // Slightly slower for mud
          damage: this.damage,
          pierce: 0,
          lifespan: (this.range / this.projectileSpeed) * 1000,
          scale: 0.6 // Larger projectiles for mud
        });
        
        // Tint projectile dark brown/mud color
        projectile.setTint(0x654321); // Dark brown/mud color
        
        // Add slow effect flag
        projectile.slowEffect = true;
        projectile.slowAmount = 0.5; // 50% slow
        
        if (projectile && projectile.active) {
          this.projectiles.push(projectile);
        }
      } catch (error) {
        console.warn('Error creating Mudstorm Blaster projectile:', error);
      }
    }
  }
  
  /**
   * Get upgrade description for weapon-specific upgrades
   */
  getUpgradeDescription(upgradeType) {
    const currentLevel = this.getUpgradeLevel(upgradeType);
    
    switch(upgradeType) {
      case WeaponUpgradeTypes.PROJECTILES_PER_SHOT:
        return `More projectiles per shot (Level ${currentLevel + 1})`;
      case WeaponUpgradeTypes.CONE_ANGLE:
        return `Wider cone angle (Level ${currentLevel + 1})`;
      case WeaponUpgradeTypes.FIRING_RATE:
        return `Higher firing rate (Level ${currentLevel + 1})`;
      default:
        return super.getUpgradeDescription ? super.getUpgradeDescription(upgradeType) : `Upgrade ${upgradeType}`;
    }
  }
}

