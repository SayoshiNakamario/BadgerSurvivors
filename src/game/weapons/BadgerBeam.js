import ManualTargetWeapon from './ManualTargetWeapon';
import UpgradeableEntity from '../UpgradeableEntity';

/**
 * Badger Beam - Long-range beam weapon with stun and split projectiles
 */
export default class BadgerBeam extends ManualTargetWeapon {
  constructor(scene, x, y) {
    super(scene, x, y, 'badger-beam', {
      range: 500, // Long range
      upgradeableProperties: ['damage', 'cooldown', 'range', 'splitProjectiles']
    });
    
    // Override upgradeable to include beam-specific properties
    this.upgradeable = new UpgradeableEntity({
      upgradeableProperties: ['damage', 'cooldown', 'range', 'splitProjectiles']
    });
    
    const weaponRef = this;
    this.upgradeable.applyUpgradeEffects = function() {
      weaponRef.applyUpgradeEffects();
    };
    this.upgradeable.getUpgradeDescription = function(property) {
      return weaponRef.getUpgradeDescription(property);
    };
    
    // Badger Beam specific properties
    this.baseDamage = 10;
    this.baseCooldown = 500; // 0.5 seconds
    this.damage = this.baseDamage;
    this.cooldown = this.baseCooldown;
    this.stunChance = 5; // Base 5% stun chance
    this.splitCount = 1; // Number of beams
    this.splitAngle = 5; // Degrees between split beams
  }

  /**
   * Fire beam in direction
   */
  fireInDirection(playerX, playerY, direction) {
    // Calculate base damage per beam (splits reduce damage)
    const beamDamage = this.damage / this.splitCount;
    
    // Fire main beam and splits
    for (let i = 0; i < this.splitCount; i++) {
      // Calculate angle offset
      let angleOffset = 0;
      if (this.splitCount > 1) {
        // Center the beams around the main direction
        angleOffset = (i - (this.splitCount - 1) / 2) * this.splitAngle;
      }
      
      // Apply angle offset to direction
      const beamDirection = this.rotateDirection(direction, angleOffset);
      
      // Find monsters hit by beam
      const monstersHit = this.findMonstersHitByBeam(playerX, playerY, beamDirection, this.range);
      
      // Apply damage and effects
      monstersHit.forEach(monster => {
        monster.takeDamage(beamDamage);
        
        // Apply stun if chance succeeds
        if (Math.random() * 100 < this.stunChance) {
          this.applyStunEffect(monster);
        }
      });
      
      // Create visual beam effect
      this.createBeamEffect(playerX, playerY, beamDirection);
    }
  }

  /**
   * Rotate direction vector by angle
   */
  rotateDirection(direction, angleDegrees) {
    const angleRadians = angleDegrees * Math.PI / 180;
    return {
      x: direction.x * Math.cos(angleRadians) - direction.y * Math.sin(angleRadians),
      y: direction.x * Math.sin(angleRadians) + direction.y * Math.cos(angleRadians)
    };
  }

  /**
   * Find monsters hit by beam
   */
  findMonstersHitByBeam(startX, startY, direction, range) {
    const monsterSpawner = this.scene.monsterSpawner;
    if (!monsterSpawner) return [];
    
    const monsters = monsterSpawner.getMonsters();
    const monstersHit = [];
    const beamWidth = 20; // Beam hit width
    
    monsters.children.entries.forEach(monster => {
      if (monster && !monster.isDead) {
        // Calculate distance from monster to beam line
        const dx = monster.x - startX;
        const dy = monster.y - startY;
        
        // Project monster position onto beam direction
        const projectionLength = dx * direction.x + dy * direction.y;
        
        // Check if projection is within beam range
        if (projectionLength >= 0 && projectionLength <= range) {
          // Calculate perpendicular distance from monster to beam line
          const projX = startX + direction.x * projectionLength;
          const projY = startY + direction.y * projectionLength;
          const perpDx = monster.x - projX;
          const perpDy = monster.y - projY;
          const perpDistance = Math.sqrt(perpDx * perpDx + perpDy * perpDy);
          
          // Check if within beam width
          if (perpDistance <= beamWidth) {
            monstersHit.push(monster);
          }
        }
      }
    });
    
    return monstersHit;
  }

  /**
   * Apply stun effect to monster
   */
  applyStunEffect(monster) {
    if (!monster || monster.isDead) return;
    
    // Stop monster movement temporarily
    monster.setVelocity(0, 0);
    
    // Visual feedback
    monster.setTint(0xffff00); // Yellow tint
    
    // Restore after 2 seconds
    this.scene.time.delayedCall(2000, () => {
      if (monster && !monster.isDead) {
        monster.clearTint();
      }
    });
  }

  /**
   * Create visual beam effect
   */
  createBeamEffect(startX, startY, direction) {
    const graphics = this.scene.add.graphics();
    graphics.lineStyle(6, 0x00ffff, 0.8); // Cyan color
    
    const endX = startX + direction.x * this.range;
    const endY = startY + direction.y * this.range;
    
    graphics.lineBetween(startX, startY, endX, endY);
    graphics.setDepth(7);
    
    // Fade out quickly
    this.scene.tweens.add({
      targets: graphics,
      alpha: 0,
      duration: 150,
      onComplete: () => {
        graphics.destroy();
      }
    });
  }

  /**
   * Apply upgrade effects
   */
  applyUpgradeEffects() {
    super.applyUpgradeEffects();
    
    // Handle range upgrades
    const rangeUpgrades = this.upgradeable.getUpgradeLevel('range');
    if (rangeUpgrades > 0) {
      this.range = 500 * (1 + rangeUpgrades * 0.15); // +15% per upgrade
    }
    
    // Handle split projectiles upgrades
    const splitUpgrades = this.upgradeable.getUpgradeLevel('splitProjectiles');
    if (splitUpgrades > 0) {
      this.splitCount = 1 + splitUpgrades;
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
      case 'splitProjectiles':
        return `Add split beam (Level ${currentLevel + 1})`;
      default:
        return `Upgrade ${property} (Level ${currentLevel + 1})`;
    }
  }
}

