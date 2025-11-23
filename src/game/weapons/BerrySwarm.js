import AOEWeapon from './AOEWeapon';
import { WeaponUpgradeTypes } from '../WeaponUpgradeTypes';

/**
 * Berry Swarm - Small floating berries that spawn and orbit the player
 * Replaces Badger Orbit/Orbital Objects
 */
export default class BerrySwarm extends AOEWeapon {
  constructor(scene, x, y) {
    super(scene, x, y, 'berry-swarm', {
      radius: 100, // Base orbit radius
      effectType: 'damage',
      upgradeableProperties: ['damage', 'cooldown', 'range']
    });
    
    // PRD3: Initialize weapon leveling system
    this.level = 1;
    this.maxLevel = 10;
    this.upgrades = new Map();
    this.isEvolved = false;
    
    // Berry Swarm specific properties
    this.baseDamage = 15;
    this.baseCooldown = 0; // No cooldown for continuous rotation
    this.damage = this.baseDamage;
    this.cooldown = this.baseCooldown;
    
    // Spawning properties
    this.spawnCooldown = 15000; // 15 seconds between spawns
    this.lastSpawnTime = 0;
    
    // Berry properties
    this.berryCount = 3; // Base number of berries per spawn
    this.orbitSpeed = 120; // Degrees per second
    this.orbitRadius = 100; // Base orbit radius
    this.duration = 8000; // 8 seconds duration
    this.maxDuration = 8000; // Can be increased with upgrades
    this.isPermanent = false; // Can become permanent with upgrades
    
    // Track active berry groups
    this.berryGroups = []; // Array of berry group objects
    this.permanentBerryGroup = null; // Track permanent berry group (one instance stays active)
    
    // PRD3: Define upgrade paths
    this.defineUpgradePaths();
    
    // Visual appearance
    this.setVisible(false); // Weapon sprite is invisible
  }
  
  /**
   * PRD3: Define upgrade paths for Berry Swarm
   */
  defineUpgradePaths() {
    return [
      WeaponUpgradeTypes.BERRIES_PER_SPAWN,
      WeaponUpgradeTypes.ORBIT_SPEED,
      WeaponUpgradeTypes.ORBIT_RADIUS,
      WeaponUpgradeTypes.DURATION
    ];
  }
  
  /**
   * PRD3: Get maximum upgrade level for a specific upgrade type
   */
  getMaxUpgradeLevel(upgradeType) {
    // Duration has max 3 upgrades, others can go to 10
    if (upgradeType === WeaponUpgradeTypes.DURATION) {
      return 3;
    }
    return 10;
  }
  
  /**
   * PRD3: Apply weapon-specific upgrade effects
   */
  applyWeaponSpecificUpgrade(upgradeType) {
    const level = this.getUpgradeLevel(upgradeType);
    
    switch(upgradeType) {
      case WeaponUpgradeTypes.BERRIES_PER_SPAWN:
        // More berries per spawn: base 5 + level
        this.berryCount = 5 + level;
        break;
        
      case WeaponUpgradeTypes.ORBIT_SPEED:
        // Faster orbit speed: base 120° + (level * 20°)
        this.orbitSpeed = 120 + (level * 20);
        break;
        
      case WeaponUpgradeTypes.ORBIT_RADIUS:
        // Larger orbit radius: base 100 + (level * 15)
        this.orbitRadius = 100 + (level * 15);
        break;
        
      case WeaponUpgradeTypes.DURATION:
        // Duration upgrades work specially:
        // Level 1: +2 seconds (10s total)
        // Level 2: +2 seconds (12s total)
        // Level 3: Permanent (one instance stays active)
        if (level === 1) {
          this.maxDuration = 10000; // +2 seconds
        } else if (level === 2) {
          this.maxDuration = 12000; // +4 seconds total
        } else if (level === 3) {
          this.isPermanent = true; // Removes duration limit
          // Create permanent berry instance if not already created
          if (this.permanentBerries.length === 0) {
            this.createPermanentBerries();
          }
        }
        break;
    }
  }
  
  /**
   * Create permanent berries (one instance that stays active)
   */
  createPermanentBerries() {
    if (!this.scene || !this.scene.player) return;
    
    const playerX = this.scene.player.x;
    const playerY = this.scene.player.y;
    
    // Create permanent berry group
    this.permanentBerryGroup = this.createBerryGroup(playerX, playerY, true);
    this.permanentBerryGroup.berries.forEach(berry => {
      berry.isPermanent = true;
    });
  }
  
  /**
   * Create a group of berries
   */
  createBerryGroup(playerX, playerY, isPermanent = false) {
    const berries = [];
    const berrySprites = [];
    
    // Use berry sprite if available, otherwise use graphics
    const useSprites = this.scene.textures.exists('berry');
    
    for (let i = 0; i < this.berryCount; i++) {
      const angle = (i / this.berryCount) * Math.PI * 2;
      const berry = {
        angle: angle,
        spawnTime: this.scene.time.now,
        lastHitTime: 0,
        hitCooldown: 500, // 0.5 seconds between hits
        isPermanent: isPermanent
      };
      berries.push(berry);
      
      // Create visual representation
      if (useSprites) {
        const sprite = this.scene.add.sprite(playerX, playerY, 'berry');
        sprite.setDepth(7);
        sprite.setScale(0.8);
        if (this.scene.anims.exists('berry')) {
          sprite.play('berry');
        }
        berrySprites.push(sprite);
      } else {
        // Fallback: create graphics circle (red berry color)
        const graphics = this.scene.add.graphics();
        graphics.fillStyle(0xff0000, 1); // Red color for berries
        graphics.fillCircle(0, 0, 8); // 8 pixel radius
        graphics.setDepth(7);
        graphics.x = playerX;
        graphics.y = playerY;
        berrySprites.push(graphics);
      }
    }
    
    return {
      berries: berries,
      sprites: berrySprites,
      isPermanent: isPermanent
    };
  }
  
  /**
   * Spawn new berries
   */
  spawnBerries(playerX, playerY) {
    if (!this.scene) return;
    
    const berryGroup = this.createBerryGroup(playerX, playerY, false);
    this.berryGroups.push(berryGroup);
    
    // Schedule despawn unless permanent
    if (!this.isPermanent) {
      this.scene.time.delayedCall(this.maxDuration, () => {
        this.despawnBerryGroup(berryGroup);
      });
    }
  }
  
  /**
   * Despawn a berry group
   */
  despawnBerryGroup(berryGroup) {
    // Remove from active groups
    const index = this.berryGroups.indexOf(berryGroup);
    if (index > -1) {
      this.berryGroups.splice(index, 1);
    }
    
    // Destroy visual sprites
    berryGroup.sprites.forEach(sprite => {
      if (sprite && sprite.destroy) {
        sprite.destroy();
      }
    });
  }
  
  /**
   * Update berry swarm weapon
   */
  update(time, delta) {
    super.update(time, delta);
    
    if (!this.scene || !this.scene.player || this.scene.player.isDead) {
      return;
    }
    
    const playerX = this.scene.player.x;
    const playerY = this.scene.player.y;
    
    // Check if it's time to spawn new berries
    if (time - this.lastSpawnTime >= this.spawnCooldown) {
      this.lastSpawnTime = time;
      this.spawnBerries(playerX, playerY);
    }
    
    // Calculate angle change based on orbit speed
    const deltaSeconds = (delta || 16) / 1000;
    const angleChangeRad = Phaser.Math.DegToRad(this.orbitSpeed * deltaSeconds);
    
    // Update all berry groups (including permanent ones)
    const allGroups = [...this.berryGroups];
    if (this.permanentBerryGroup) {
      allGroups.push(this.permanentBerryGroup);
    }
    
    allGroups.forEach(berryGroup => {
      berryGroup.berries.forEach((berry, index) => {
        // Update angle continuously
        berry.angle += angleChangeRad;
        const normalizedAngle = ((berry.angle % (Math.PI * 2)) + (Math.PI * 2)) % (Math.PI * 2);
        
        // Calculate orbital position
        const berryX = playerX + Math.cos(normalizedAngle) * this.orbitRadius;
        const berryY = playerY + Math.sin(normalizedAngle) * this.orbitRadius;
        
        // Update visual representation
        const sprite = berryGroup.sprites[index];
        if (sprite) {
          if (sprite.setPosition) {
            sprite.setPosition(berryX, berryY);
          } else {
            sprite.x = berryX;
            sprite.y = berryY;
            // Redraw graphics if needed
            if (sprite.clear && sprite.fillCircle) {
              sprite.clear();
              const color = this.isEvolved ? 0x8B0000 : 0xff0000; // Dark red for evolved
              sprite.fillStyle(color, 1);
              sprite.fillCircle(0, 0, this.isEvolved ? 10 : 8); // Larger when evolved
            }
          }
        }
        
        // Check for monster collisions
        const hitRadius = 15; // Hit detection radius
        const hitMonsters = this.findMonstersInRadius(berryX, berryY, hitRadius);
        
        hitMonsters.forEach(monster => {
          // Check cooldown
          if (time - berry.lastHitTime > berry.hitCooldown) {
            monster.takeDamage(this.damage);
            berry.lastHitTime = time;
          }
        });
      });
      
      // Check if temporary berry group has expired
      if (!berryGroup.isPermanent) {
        const firstBerry = berryGroup.berries[0];
        if (firstBerry && time - firstBerry.spawnTime > this.maxDuration) {
          this.despawnBerryGroup(berryGroup);
        }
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
    
    // Update permanent berries if they exist
    if (this.permanentBerryGroup && this.berryCount !== this.permanentBerryGroup.berries.length) {
      // Recreate permanent berries with new count
      this.permanentBerryGroup.sprites.forEach(sprite => {
        if (sprite && sprite.destroy) {
          sprite.destroy();
        }
      });
      this.permanentBerryGroup = null;
      if (this.isPermanent) {
        this.createPermanentBerries();
      }
    }
  }
  
  /**
   * PRD3: Apply evolution effects - transform into Bloodberry Storm
   */
  applyEvolutionEffects() {
    // Transform into Bloodberry Storm
    this.orbitRadius *= 1.5; // Increased radius
    this.baseDamage *= 2; // Increased damage
    this.damage = this.baseDamage;
    this.orbitSpeed *= 1.5; // Increased orbit speed
  }
  
  /**
   * PRD3: Get evolution name
   */
  getEvolutionName() {
    return 'Bloodberry Storm';
  }
  
  /**
   * Get upgrade description for weapon-specific upgrades
   */
  getUpgradeDescription(upgradeType) {
    const currentLevel = this.getUpgradeLevel(upgradeType);
    
    switch(upgradeType) {
      case WeaponUpgradeTypes.BERRIES_PER_SPAWN:
        return `More berries per spawn (Level ${currentLevel + 1})`;
      case WeaponUpgradeTypes.ORBIT_SPEED:
        return `Faster orbit speed (Level ${currentLevel + 1})`;
      case WeaponUpgradeTypes.ORBIT_RADIUS:
        return `Larger orbit radius (Level ${currentLevel + 1})`;
      case WeaponUpgradeTypes.DURATION:
        if (currentLevel === 0) {
          return `+2 seconds duration (Level 1)`;
        } else if (currentLevel === 1) {
          return `+2 seconds duration (Level 2)`;
        } else if (currentLevel === 2) {
          return `Permanent berries (Level 3)`;
        }
        return `Duration upgrade (Level ${currentLevel + 1})`;
      default:
        return super.getUpgradeDescription ? super.getUpgradeDescription(upgradeType) : `Upgrade ${upgradeType}`;
    }
  }
  
  /**
   * Cleanup when weapon is destroyed
   */
  destroy() {
    // Clean up all berry groups
    this.berryGroups.forEach(group => {
      this.despawnBerryGroup(group);
    });
    this.berryGroups = [];
    
    // Clean up permanent berries
    if (this.permanentBerryGroup) {
      this.permanentBerryGroup.sprites.forEach(sprite => {
        if (sprite && sprite.destroy) {
          sprite.destroy();
        }
      });
      this.permanentBerryGroup = null;
    }
    
    super.destroy();
  }
}

