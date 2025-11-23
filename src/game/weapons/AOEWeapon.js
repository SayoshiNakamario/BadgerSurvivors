import Phaser from 'phaser';
import Weapon from '../Weapon';
import UpgradeableEntity from '../UpgradeableEntity';

/**
 * Base class for Area of Effect (AOE) weapons centered around the player
 */
export default class AOEWeapon extends Weapon {
  constructor(scene, x, y, weaponType, config = {}) {
    super(scene, x, y, weaponType);
    
    // AOE-specific properties
    this.radius = config.radius || 100;
    this.baseRadius = this.radius;
    this.effectType = config.effectType || 'damage';
    this.lastActivationTime = 0;
    this.lastUpdateTime = 0;
    
    // Override upgradeable properties for AOE weapons
    this.upgradeable = new UpgradeableEntity({
      upgradeableProperties: config.upgradeableProperties || ['damage', 'cooldown', 'radius']
    });
    
    const weaponRef = this;
    this.upgradeable.applyUpgradeEffects = function() {
      weaponRef.applyUpgradeEffects();
    };
    this.upgradeable.getUpgradeDescription = function(property) {
      return weaponRef.getUpgradeDescription(property);
    };
    
    // Hide the sprite (AOE weapons don't need visible sprites)
    this.setVisible(false);
    this.setActive(true);
    
    // CRITICAL FIX: Remove weapon sprite from physics world entirely
    // AOE weapons don't need physics - they're just logical objects
    // Disable physics body completely to prevent any physics from affecting it
    if (this.body) {
      this.body.setEnable(false);
      this.body.setImmovable(true);
      this.body.setAllowGravity(false);
      this.body.setVelocity(0, 0);
      this.body.setCollideWorldBounds(false);
      // Prevent body from being updated by physics
      this.body.moves = false;
    }
  }
  
  /**
   * Override attack method - AOE weapons don't use the base attack pattern
   */
  attack() {
    // AOE weapons handle their own attack logic in update(), don't use base attack
    // Never set isActive to true for AOE weapons
    return false;
  }
  
  /**
   * Override startAttackPattern - AOE weapons don't use attack patterns
   */
  startAttackPattern() {
    // AOE weapons don't use attack patterns
    return;
  }
  
  /**
   * Override endAttack - AOE weapons should never be moved off screen
   */
  endAttack() {
    // AOE weapons don't use endAttack - they stay centered on player
    // Don't call super.endAttack() which would move weapon to (-1000, -1000)
    return;
  }

  /**
   * Check if weapon can activate
   */
  canActivate(currentTime) {
    return (currentTime - this.lastActivationTime) >= this.cooldown;
  }

  /**
   * Find monsters within radius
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
   * Update method - to be overridden by subclasses
   * Override base Weapon.update() to prevent it from moving the weapon
   */
  update(time, delta) {
    this.lastUpdateTime = time || 0;
    
    // Ensure AOE weapons never use base Weapon attack patterns
    // Keep isActive false so base Weapon.update() doesn't interfere
    this.isActive = false;
    
    // CRITICAL: Ensure weapon sprite never moves
    // Lock position and velocity every frame to prevent any movement
    if (this.scene && this.scene.player && !this.scene.player.isDead) {
      const playerX = this.scene.player.x;
      const playerY = this.scene.player.y;
      // Use setPosition which updates both sprite and physics body
      this.setPosition(playerX, playerY);
      // Force velocity to zero every frame
      if (this.body && this.body.enable) {
        this.body.setVelocity(0, 0);
      }
    }
    
    // Subclasses will implement their own update logic
  }

  /**
   * Apply upgrade effects - to be overridden by subclasses
   */
  applyUpgradeEffects() {
    // Apply base upgrades
    const damageUpgrades = this.upgradeable.getUpgradeLevel('damage');
    const cooldownUpgrades = this.upgradeable.getUpgradeLevel('cooldown');
    const radiusUpgrades = this.upgradeable.getUpgradeLevel('radius');
    
    // Damage: +15% per upgrade
    const damageMultiplier = 1 + (damageUpgrades * 0.15);
    this.damage = this.baseDamage * damageMultiplier;
    
    // Cooldown: -10% per upgrade (multiplicative)
    const cooldownReduction = Math.pow(0.9, cooldownUpgrades);
    this.cooldown = this.baseCooldown * cooldownReduction;
    
    // Radius: +20% per upgrade
    const radiusMultiplier = 1 + (radiusUpgrades * 0.20);
    this.radius = this.baseRadius * radiusMultiplier;
  }

  /**
   * Get upgrade description - to be overridden by subclasses
   */
  getUpgradeDescription(property) {
    const currentLevel = this.upgradeable.getUpgradeLevel(property);
    
    switch(property) {
      case 'damage':
        return `Increase damage by 15% (Level ${currentLevel + 1})`;
      case 'cooldown':
        return `Reduce cooldown by 10% (Level ${currentLevel + 1})`;
      case 'radius':
        return `Increase radius by 20% (Level ${currentLevel + 1})`;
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

