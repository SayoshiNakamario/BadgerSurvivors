import Phaser from 'phaser';
import UpgradeableEntity from './UpgradeableEntity';
import { WeaponUpgradeTypes, getUpgradeTypeDisplayName } from './WeaponUpgradeTypes';
import statEffectsService from '../services/StatEffectsService';

export default class Weapon extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, weaponType = 'basic') {
    // Use placeholder texture
    super(scene, x, y, 'weapon');
    
    // Add to scene and enable physics
    scene.add.existing(this);
    scene.physics.add.existing(this);
    
    // Weapon properties
    this.weaponType = weaponType;
    
    // PRD3: Weapon Leveling System (1-10)
    this.level = 1;
    this.maxLevel = 10;
    
    // PRD3: Upgrade paths tracked with Map<UpgradeType, number>
    // Each upgrade type can be leveled up to 10 times (unless max specified)
    this.upgrades = new Map();
    
    // PRD3: Evolution system
    this.isEvolved = false;
    
    // Store base values (before power-up modifications)
    this.baseDamage = this.getDamage();
    this.baseCooldown = this.getCooldown();
    this.baseRange = this.getRange();
    this.baseSpeed = this.getSpeed();
    
    // Current values (with power-up effects applied)
    this.damage = this.baseDamage;
    this.cooldown = this.baseCooldown;
    this.range = this.baseRange;
    this.speed = this.baseSpeed;
    
    // Initialize upgrade system (keep for backward compatibility)
    this.upgradeable = new UpgradeableEntity({
      upgradeableProperties: ['damage', 'cooldown', 'range', 'speed']
    });
    // Store reference to weapon for upgrade methods
    const weaponRef = this;
    // Override applyUpgradeEffects to use weapon's method
    this.upgradeable.applyUpgradeEffects = function() {
      weaponRef.applyUpgradeEffects();
    };
    this.upgradeable.getUpgradeDescription = function(property) {
      return weaponRef.getUpgradeDescription(property);
    };
    
    // Initialize upgrade paths for this weapon type
    this.defineUpgradePaths();
    
    this.lastAttackTime = 0;
    this.isActive = false;
    this.owner = null; // Reference to player
    
    // Set up physics
    this.body.setSize(16, 16);
    this.setDepth(8); // Render above monsters but below player
    
    // Weapon-specific properties
    this.angle = 0;
    this.distance = 0;
    this.attackDuration = 300; // How long attack is active (ms)
    this.attackStartTime = 0;
  }

  getDamage() {
    const damageByType = {
      basic: 20
    };
    return damageByType[this.weaponType] || 20;
  }

  getCooldown() {
    const cooldownByType = {
      basic: 1000 // 1 second
    };
    return cooldownByType[this.weaponType] || 1000;
  }

  getRange() {
    const rangeByType = {
      basic: 150
    };
    return rangeByType[this.weaponType] || 150;
  }

  getSpeed() {
    const speedByType = {
      basic: 200
    };
    return speedByType[this.weaponType] || 200;
  }

  setOwner(player) {
    this.owner = player;
  }

  canAttack(currentTime) {
    return (currentTime - this.lastAttackTime) >= this.cooldown;
  }

  attack(currentTime, playerX, playerY) {
    if (!this.canAttack(currentTime) || this.isActive) {
      return false;
    }

    this.lastAttackTime = currentTime;
    this.isActive = true;
    this.attackStartTime = currentTime;
    
    // Position weapon at player
    this.setPosition(playerX, playerY);
    this.setVisible(true);
    this.setActive(true);
    
    // Start attack animation/pattern based on weapon type
    this.startAttackPattern(playerX, playerY);
    
    return true;
  }

  startAttackPattern(playerX, playerY) {
    switch (this.weaponType) {
      case 'basic':
        this.basicAttack(playerX, playerY);
        break;
      default:
        this.basicAttack(playerX, playerY);
    }
  }

  basicAttack(playerX, playerY) {
    // Basic melee attack - swings around player
    this.setPosition(playerX, playerY);
    this.angle = 0;
    this.distance = this.range;
    
    // Rotate around player
    const tween = this.scene.tweens.add({
      targets: this,
      angle: 360,
      duration: this.attackDuration,
      onUpdate: () => {
        const rad = Phaser.Math.DegToRad(this.angle);
        this.x = playerX + Math.cos(rad) * this.distance;
        this.y = playerY + Math.sin(rad) * this.distance;
      },
      onComplete: () => {
        this.endAttack();
      }
    });
  }


  endAttack() {
    this.isActive = false;
    this.setVisible(false);
    this.setActive(false);
    this.setPosition(-1000, -1000); // Move off screen
  }

  update(time, delta) {
    if (!this.isActive) return;
    
    // Check if attack duration has passed
    if (time - this.attackStartTime >= this.attackDuration) {
      this.endAttack();
    }
  }

  // Check collision with monsters and deal damage
  checkMonsterCollisions(monsters) {
    if (!this.isActive || !this.visible) return;
    
    // Prevent damage while level up screen is active
    if (this.scene && this.scene.isLevelUpScreenActive) {
      return;
    }
    
    monsters.children.entries.forEach(monster => {
      if (monster && !monster.isDead && this.scene.physics.overlap(this, monster)) {
        // Calculate final damage using StatEffectsService (strength multiplier + flat attack bonus)
        const finalDamage = statEffectsService.calculateDamageDealt(this.damage);
        
        monster.takeDamage(finalDamage);
        
        // Emit hit event
        this.scene.events.emit('weaponHit', {
          weapon: this,
          monster: monster,
          damage: finalDamage
        });
      }
    });
  }

  // Upgrade system methods (delegate to upgradeable)
  canUpgrade() {
    return this.upgradeable.canUpgrade();
  }

  upgrade(property) {
    // Map old property names to new upgrade types for PRD3 system
    const propertyToUpgradeType = {
      'damage': WeaponUpgradeTypes.DAMAGE,
      'cooldown': WeaponUpgradeTypes.COOLDOWN,
      'range': WeaponUpgradeTypes.RANGE,
      'speed': WeaponUpgradeTypes.SPEED
    };
    
    const upgradeType = propertyToUpgradeType[property];
    
    // Use new PRD3 upgrade system if mapping exists
    if (upgradeType) {
      const result = this.applyUpgrade(upgradeType);
      if (result) {
        // Also update the old upgradeable system for backward compatibility
        if (this.upgradeable) {
          this.upgradeable.upgrade(property);
        }
        this.applyUpgradeEffects();
        console.log(`Weapon ${this.weaponType} upgraded via old system (${property}) -> new system (${upgradeType}), level now: ${this.getWeaponLevel()}`);
      }
      return result;
    }
    
    // Fallback to old system for properties that don't map
    const result = this.upgradeable.upgrade(property);
    if (result) {
      this.applyUpgradeEffects();
    }
    return result;
  }

  /**
   * PRD3: Get weapon level (1-10)
   * Weapon level is calculated as the sum of all upgrade levels
   * @returns {number} Current weapon level
   */
  getWeaponLevel() {
    // Calculate level based on total upgrades applied
    let totalUpgrades = 0;
    this.upgrades.forEach((level) => {
      totalUpgrades += level;
    });
    
    // Weapon level starts at 1, each upgrade adds 1 level
    // Cap at maxLevel (10)
    const calculatedLevel = Math.min(this.maxLevel, 1 + totalUpgrades);
    
    // Update this.level to match calculated level for backward compatibility
    this.level = calculatedLevel;
    
    return calculatedLevel;
  }
  
  /**
   * PRD3: Level up the weapon (1-10)
   * Each level grants one upgrade choice
   * @returns {boolean} True if level up successful
   */
  levelUp() {
    if (this.level < this.maxLevel) {
      this.level++;
      this.updateDamage();
      // Emit event to trigger upgrade selection UI
      if (this.scene) {
        this.scene.events.emit('weaponLevelUp', {
          weapon: this,
          level: this.level
        });
      }
      return true;
    }
    return false;
  }
  
  /**
   * PRD3: Update damage based on weapon level
   * Each level increases base damage
   */
  updateDamage() {
    // Calculate level-based damage increase
    // Each level increases base damage by 20%
    const levelMultiplier = 1 + ((this.level - 1) * 0.2);
    this.baseDamage = this.getDamage() * levelMultiplier;
    
    // Reapply all upgrade effects
    this.applyUpgradeEffects();
  }
  
  /**
   * PRD3: Define upgrade paths for this weapon type
   * Override in subclasses to define weapon-specific upgrade paths
   * @returns {Array<string>} Array of upgrade type strings available for this weapon
   */
  defineUpgradePaths() {
    // Default upgrade paths (can be overridden by subclasses)
    // Return array of upgrade types available for this weapon
    return [
      WeaponUpgradeTypes.DAMAGE,
      WeaponUpgradeTypes.COOLDOWN,
      WeaponUpgradeTypes.RANGE,
      WeaponUpgradeTypes.SPEED
    ];
  }
  
  /**
   * PRD3: Get available upgrade paths for this weapon
   * @returns {Array<Object>} Array of upgrade options with type, current level, and max level
   */
  getAvailableUpgradePaths() {
    const upgradePaths = this.defineUpgradePaths();
    return upgradePaths.map(upgradeType => ({
      type: upgradeType,
      displayName: getUpgradeTypeDisplayName(upgradeType),
      currentLevel: this.getUpgradeLevel(upgradeType),
      maxLevel: this.getMaxUpgradeLevel(upgradeType),
      canUpgrade: this.getUpgradeLevel(upgradeType) < this.getMaxUpgradeLevel(upgradeType)
    }));
  }
  
  /**
   * PRD3: Apply an upgrade to a specific upgrade type
   * @param {string} upgradeType - The upgrade type to apply
   * @returns {boolean} True if upgrade successful
   */
  applyUpgrade(upgradeType) {
    const currentLevel = this.upgrades.get(upgradeType) || 0;
    const maxUpgradeLevel = this.getMaxUpgradeLevel(upgradeType);
    
    if (currentLevel < maxUpgradeLevel) {
      this.upgrades.set(upgradeType, currentLevel + 1);
      
      // Sync old upgradeable system for backward compatibility (only for generic upgrades)
      const upgradeTypeToProperty = {
        [WeaponUpgradeTypes.DAMAGE]: 'damage',
        [WeaponUpgradeTypes.COOLDOWN]: 'cooldown',
        [WeaponUpgradeTypes.RANGE]: 'range',
        [WeaponUpgradeTypes.SPEED]: 'speed'
      };
      const property = upgradeTypeToProperty[upgradeType];
      if (property && this.upgradeable) {
        // Sync old system by applying upgrade there too
        const oldLevel = this.upgradeable.getUpgradeLevel(property);
        const newUpgradeLevel = currentLevel + 1; // The level we just set
        if (oldLevel < newUpgradeLevel) {
          // Sync old system to match new system
          while (this.upgradeable.getUpgradeLevel(property) < newUpgradeLevel) {
            this.upgradeable.upgrade(property);
          }
        }
      }
      
      // Update weapon level based on total upgrades
      // Call getWeaponLevel() to recalculate and update this.level BEFORE applying effects
      const newLevel = this.getWeaponLevel();
      
      // Apply upgrade effects (this will read from upgrades Map)
      this.applyUpgradeEffects(upgradeType);
      
      console.log(`Weapon ${this.weaponType} upgrade applied: ${upgradeType} -> level ${currentLevel + 1}, total weapon level: ${newLevel}`);
      console.log(`Weapon ${this.weaponType} upgrades Map:`, Array.from(this.upgrades.entries()));
      
      return true;
    }
    console.warn(`Cannot apply upgrade ${upgradeType} to weapon ${this.weaponType}: already at max level (${currentLevel}/${maxUpgradeLevel})`);
    return false;
  }
  
  /**
   * PRD3: Get maximum upgrade level for a specific upgrade type
   * @param {string} upgradeType - The upgrade type
   * @returns {number} Maximum upgrade level (default 10)
   */
  getMaxUpgradeLevel(upgradeType) {
    // Default max level is 10, can be overridden by subclasses
    return 10;
  }
  
  /**
   * PRD3: Get current upgrade level for a specific upgrade type
   * @param {string} upgradeType - The upgrade type
   * @returns {number} Current upgrade level
   */
  getUpgradeLevel(upgradeType) {
    return this.upgrades.get(upgradeType) || 0;
  }
  
  /**
   * PRD3: Check if weapon can evolve
   * Override in subclasses to define weapon-specific evolution criteria
   * @returns {boolean} True if weapon can evolve
   */
  canEvolve() {
    // Default: Can evolve at max level (level 10)
    return !this.isEvolved && this.level >= this.maxLevel;
  }
  
  /**
   * PRD3: Evolve the weapon into its evolved form
   * @returns {boolean} True if evolution successful
   */
  evolve() {
    if (!this.canEvolve()) {
      return false;
    }
    
    if (!this.isEvolved) {
      this.isEvolved = true;
      this.applyEvolutionEffects();
      
      // Emit event for visual effects
      if (this.scene) {
        this.scene.events.emit('weaponEvolved', {
          weapon: this,
          weaponType: this.weaponType
        });
      }
      return true;
    }
    return false;
  }
  
  /**
   * PRD3: Apply evolution effects - override in subclasses
   * This method is called when the weapon evolves
   */
  applyEvolutionEffects() {
    // Override in subclasses to implement evolution-specific effects
    // Default: no effects
    // Example effects:
    // - Change weapon name
    // - Modify base stats
    // - Add new abilities
    // - Change visual appearance
  }
  
  /**
   * PRD3: Get evolution name for this weapon
   * Override in subclasses to return the evolved weapon name
   * @returns {string} Evolved weapon name
   */
  getEvolutionName() {
    // Override in subclasses
    return `${this.weaponType} (Evolved)`;
  }
  
  // Legacy method for backward compatibility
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
   * Apply upgrade effects to weapon stats
   * Supports both PRD3 upgrade system and legacy upgrade system
   * @param {string} upgradeType - Optional upgrade type that was just applied
   */
  applyUpgradeEffects(upgradeType = null) {
    // PRD3: Calculate level-based damage increase
    // Each level increases base damage by 20%
    // Always use PRD3 level system (getWeaponLevel() ensures this.level is up to date)
    const levelMultiplier = 1 + ((this.level - 1) * 0.2);
    const baseDamageFromLevel = this.getDamage() * levelMultiplier;
    this.baseDamage = baseDamageFromLevel;

    // PRD3: Read from upgrades Map instead of old upgradeable system
    // Map PRD3 upgrade types to legacy property names for backward compatibility
    const damageUpgrades = this.getUpgradeLevel(WeaponUpgradeTypes.DAMAGE) || 
                          (this.upgradeable ? this.upgradeable.getUpgradeLevel('damage') : 0);
    const cooldownUpgrades = this.getUpgradeLevel(WeaponUpgradeTypes.COOLDOWN) || 
                            (this.upgradeable ? this.upgradeable.getUpgradeLevel('cooldown') : 0);
    const rangeUpgrades = this.getUpgradeLevel(WeaponUpgradeTypes.RANGE) || 
                         (this.upgradeable ? this.upgradeable.getUpgradeLevel('range') : 0);
    const speedUpgrades = this.getUpgradeLevel(WeaponUpgradeTypes.SPEED) || 
                        (this.upgradeable ? this.upgradeable.getUpgradeLevel('speed') : 0);

    // Damage: +15% per upgrade
    const damageMultiplier = 1 + (damageUpgrades * 0.15);
    this.damage = this.baseDamage * damageMultiplier;

    // Cooldown: -10% per upgrade (multiplicative)
    const cooldownReduction = Math.pow(0.9, cooldownUpgrades);
    this.cooldown = this.baseCooldown * cooldownReduction;

    // Range: +10% per upgrade
    const rangeMultiplier = 1 + (rangeUpgrades * 0.10);
    this.range = this.baseRange * rangeMultiplier;

    // Speed: +10% per upgrade
    const speedMultiplier = 1 + (speedUpgrades * 0.10);
    this.speed = this.baseSpeed * speedMultiplier;
    
    // PRD3: Apply weapon-specific upgrade effects if upgradeType provided
    // This will be overridden by subclasses to handle weapon-specific upgrades
    if (upgradeType) {
      this.applyWeaponSpecificUpgrade(upgradeType);
    }
  }
  
  /**
   * PRD3: Apply weapon-specific upgrade effects
   * Override in subclasses to implement weapon-specific upgrade logic
   * @param {string} upgradeType - The upgrade type that was applied
   */
  applyWeaponSpecificUpgrade(upgradeType) {
    // Override in subclasses
  }

  // Get upgrade description for a property
  getUpgradeDescription(property) {
    const currentLevel = this.upgradeable.getUpgradeLevel(property);
    
    switch(property) {
      case 'damage':
        return `Increase damage by 15% (Level ${currentLevel + 1})`;
      case 'cooldown':
        return `Reduce cooldown by 10% (Level ${currentLevel + 1})`;
      case 'range':
        return `Increase range by 10% (Level ${currentLevel + 1})`;
      case 'speed':
        return `Increase speed by 10% (Level ${currentLevel + 1})`;
      default:
        return `Upgrade ${property} (Level ${currentLevel + 1})`;
    }
  }
}

