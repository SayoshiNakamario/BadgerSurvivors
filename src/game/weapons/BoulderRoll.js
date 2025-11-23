import Weapon from '../Weapon';
import Projectile from '../Projectile';
import { WeaponUpgradeTypes } from '../WeaponUpgradeTypes';

/**
 * Boulder Roll - Launches boulders that ricochet off screen edges with pierce
 */
export default class BoulderRoll extends Weapon {
  constructor(scene, x, y) {
    super(scene, x, y, 'boulder-roll');
    
    // PRD3: Initialize weapon leveling system
    this.level = 1;
    this.maxLevel = 10;
    this.upgrades = new Map();
    this.isEvolved = false;
    
    // Boulder Roll specific properties
    this.baseDamage = 30;
    this.baseCooldown = 3000; // 3 seconds between launches
    this.baseRange = 0; // Not applicable for boulders
    
    this.damage = this.baseDamage;
    this.cooldown = this.baseCooldown;
    
    // Boulder properties
    this.maxActiveBoulders = 2; // Base number of active boulders
    this.boulderSpeed = 200; // Base boulder speed
    this.pierceCount = 4; // Default pierce effect
    this.boulderRadius = 20; // Visual radius
    
    // Track active boulders
    this.boulders = [];
    this.lastLaunchTime = 0;
    
    // Evolution properties
    this.enableEarthquakeEffect = false;
    
    // PRD3: Define upgrade paths
    this.defineUpgradePaths();
    
    // Visual appearance
    this.setVisible(false); // Weapon sprite is invisible
  }
  
  /**
   * PRD3: Define upgrade paths for Boulder Roll
   */
  defineUpgradePaths() {
    return [
      WeaponUpgradeTypes.BOULDERS_ACTIVE,
      WeaponUpgradeTypes.BOULDER_SPEED,
      WeaponUpgradeTypes.PIERCE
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
      case WeaponUpgradeTypes.BOULDERS_ACTIVE:
        // More boulders active: base 2 + level
        this.maxActiveBoulders = 2 + level;
        break;
        
      case WeaponUpgradeTypes.BOULDER_SPEED:
        // Increased boulder speed: base 200 + (level * 30)
        this.boulderSpeed = 200 + (level * 30);
        break;
        
      case WeaponUpgradeTypes.PIERCE:
        // Increased pierce: base 4 + (level * 2)
        this.pierceCount = 4 + (level * 2);
        break;
    }
  }
  
  /**
   * Update boulder roll weapon
   */
  update(time, delta) {
    if (!this.scene || !this.scene.player || this.scene.player.isDead) {
      return;
    }
    
    // Update active boulders
    this.boulders = this.boulders.filter(boulder => {
      if (!boulder || !boulder.active) return false;
      this.updateBoulder(boulder, time, delta);
      return boulder.active;
    });
    
    // Check if we can launch a new boulder
    if (this.boulders.length < this.maxActiveBoulders) {
      if (time - this.lastLaunchTime >= this.cooldown) {
        this.lastLaunchTime = time;
        this.launchBoulder();
      }
    }
  }
  
  /**
   * Launch a new boulder
   */
  launchBoulder() {
    if (!this.scene || !this.scene.player) return;
    
    const playerX = this.scene.player.x;
    const playerY = this.scene.player.y;
    
    // Random direction
    const angle = Math.random() * Math.PI * 2;
    const direction = {
      x: Math.cos(angle),
      y: Math.sin(angle)
    };
    
    // Create boulder sprite
    const boulder = this.scene.add.circle(playerX, playerY, this.boulderRadius, 0x8B4513, 1); // Brown color
    boulder.setDepth(7);
    
    // Add physics
    this.scene.physics.add.existing(boulder);
    boulder.body.setCircle(this.boulderRadius);
    boulder.body.setSize(this.boulderRadius * 2, this.boulderRadius * 2);
    
    // Set velocity
    boulder.body.setVelocity(
      direction.x * this.boulderSpeed,
      direction.y * this.boulderSpeed
    );
    
    // Store boulder state
    boulder.damage = this.damage;
    boulder.pierce = this.pierceCount;
    boulder.hitMonsters = new Set();
    boulder.ricochetCount = 0;
    boulder.maxRicochets = 10; // Max ricochets before despawning
    boulder.speed = this.boulderSpeed;
    boulder.direction = direction;
    boulder.isEvolved = this.isEvolved;
    
    this.boulders.push(boulder);
  }
  
  /**
   * Update boulder movement and collisions
   */
  updateBoulder(boulder, time, delta) {
    if (!boulder || !boulder.active || !this.scene) return;
    
    // Check screen edge collisions for ricochet
    // Use camera view bounds for ricochet (screen edges) - get fresh bounds every frame
    const camera = this.scene.cameras.main;
    
    // Get camera world view bounds (updated every frame)
    const leftBound = camera.worldView.x;
    const rightBound = camera.worldView.x + camera.worldView.width;
    const topBound = camera.worldView.y;
    const bottomBound = camera.worldView.y + camera.worldView.height;
    
    const boulderX = boulder.x;
    const boulderY = boulder.y;
    const boulderRadius = this.boulderRadius;
    
    // Check for ricochet off edges
    let ricocheted = false;
    
    // Check horizontal bounds - ricochet if boulder center crosses the edge
    if (boulderX - boulderRadius <= leftBound) {
      // Hit left edge - move boulder back and reverse X velocity
      boulder.x = leftBound + boulderRadius;
      boulder.body.setVelocityX(Math.abs(boulder.body.velocity.x));
      ricocheted = true;
    } else if (boulderX + boulderRadius >= rightBound) {
      // Hit right edge - move boulder back and reverse X velocity
      boulder.x = rightBound - boulderRadius;
      boulder.body.setVelocityX(-Math.abs(boulder.body.velocity.x));
      ricocheted = true;
    }
    
    // Check vertical bounds
    if (boulderY - boulderRadius <= topBound) {
      // Hit top edge - move boulder back and reverse Y velocity
      boulder.y = topBound + boulderRadius;
      boulder.body.setVelocityY(Math.abs(boulder.body.velocity.y));
      ricocheted = true;
    } else if (boulderY + boulderRadius >= bottomBound) {
      // Hit bottom edge - move boulder back and reverse Y velocity
      boulder.y = bottomBound - boulderRadius;
      boulder.body.setVelocityY(-Math.abs(boulder.body.velocity.y));
      ricocheted = true;
    }
    
    // Update direction after ricochet
    if (ricocheted) {
      const velocity = boulder.body.velocity;
      const speed = Math.sqrt(velocity.x * velocity.x + velocity.y * velocity.y);
      if (speed > 0) {
        boulder.direction = {
          x: velocity.x / speed,
          y: velocity.y / speed
        };
      }
      
      boulder.ricochetCount++;
      
      // Create earthquake effect if evolved
      if (this.isEvolved && this.enableEarthquakeEffect) {
        this.createEarthquake(boulder.x, boulder.y);
      }
      
      // Despawn if max ricochets reached
      if (boulder.ricochetCount >= boulder.maxRicochets) {
        boulder.destroy();
        return;
      }
    }
    
    // Check collisions with monsters
    this.checkBoulderCollisions(boulder);
  }
  
  /**
   * Check boulder collisions with monsters
   */
  checkBoulderCollisions(boulder) {
    if (!boulder || !boulder.active || !this.scene || !this.scene.monsterSpawner) return;
    
    const monsters = this.scene.monsterSpawner.getMonsters();
    if (!monsters || !monsters.children) return;
    
    monsters.children.entries.forEach(monster => {
      if (monster && !monster.isDead && !boulder.hitMonsters.has(monster)) {
        if (this.scene.physics.overlap(boulder, monster)) {
          monster.takeDamage(boulder.damage);
          boulder.hitMonsters.add(monster);
          
          // Check if pierce is exhausted
          // If pierce is 4, boulder can hit 4 monsters (size 0-3), destroy on 5th hit (size 4)
          if (boulder.hitMonsters.size >= boulder.pierce) {
            // Boulder has hit max monsters, despawn
            boulder.destroy();
            return;
          }
        }
      }
    });
  }
  
  /**
   * PRD3: Create earthquake effect (Quake Boulder evolution)
   */
  createEarthquake(x, y) {
    if (!this.scene) return;
    
    const earthquakeRadius = 80;
    const earthquakeDamage = this.damage * 0.5; // 50% of boulder damage
    
    // Find monsters in earthquake area
    const monsterSpawner = this.scene.monsterSpawner;
    if (!monsterSpawner) return;
    
    const monsters = monsterSpawner.getMonsters();
    if (!monsters || !monsters.children) return;
    
    monsters.children.entries.forEach(monster => {
      if (monster && !monster.isDead) {
        const dx = monster.x - x;
        const dy = monster.y - y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance <= earthquakeRadius) {
          monster.takeDamage(earthquakeDamage);
        }
      }
    });
    
    // Create visual earthquake effect
    const earthquakeCircle = this.scene.add.circle(x, y, earthquakeRadius, 0x654321, 0.3);
    earthquakeCircle.setDepth(6);
    earthquakeCircle.setStrokeStyle(2, 0x8B4513);
    
    // Animate earthquake
    this.scene.tweens.add({
      targets: earthquakeCircle,
      scaleX: 1.5,
      scaleY: 1.5,
      alpha: 0,
      duration: 500,
      ease: 'Power2',
      onComplete: () => {
        earthquakeCircle.destroy();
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
    
    // Update active boulders with new stats
    this.boulders.forEach(boulder => {
      if (boulder && boulder.active) {
        boulder.damage = this.damage;
        boulder.pierce = this.pierceCount;
        boulder.speed = this.boulderSpeed;
        // Update velocity to maintain speed
        if (boulder.direction) {
          boulder.body.setVelocity(
            boulder.direction.x * this.boulderSpeed,
            boulder.direction.y * this.boulderSpeed
          );
        }
      }
    });
  }
  
  /**
   * PRD3: Apply evolution effects - transform into Quake Boulder
   */
  applyEvolutionEffects() {
    // Transform into Quake Boulder
    this.enableEarthquakeEffect = true; // Enable earthquake on bounce
  }
  
  /**
   * PRD3: Get evolution name
   */
  getEvolutionName() {
    return 'Quake Boulder';
  }
  
  /**
   * Get upgrade description for weapon-specific upgrades
   */
  getUpgradeDescription(upgradeType) {
    const currentLevel = this.getUpgradeLevel(upgradeType);
    
    switch(upgradeType) {
      case WeaponUpgradeTypes.BOULDERS_ACTIVE:
        return `More boulders active (+1 per upgrade) (Level ${currentLevel + 1})`;
      case WeaponUpgradeTypes.BOULDER_SPEED:
        return `Increased boulder speed (+30 per upgrade) (Level ${currentLevel + 1})`;
      case WeaponUpgradeTypes.PIERCE:
        return `Increased pierce (+2 per upgrade) (Level ${currentLevel + 1})`;
      default:
        return super.getUpgradeDescription ? super.getUpgradeDescription(upgradeType) : `Upgrade ${upgradeType}`;
    }
  }
  
  /**
   * Cleanup when weapon is destroyed
   */
  destroy() {
    // Clean up boulders
    this.boulders.forEach(boulder => {
      if (boulder && boulder.destroy) {
        boulder.destroy();
      }
    });
    this.boulders = [];
    
    super.destroy();
  }
}

