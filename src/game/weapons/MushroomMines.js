import Weapon from '../Weapon';
import { WeaponUpgradeTypes } from '../WeaponUpgradeTypes';

/**
 * Mushroom Mines - Drops mushrooms that activate after delay and create poison clouds
 */
export default class MushroomMines extends Weapon {
  constructor(scene, x, y) {
    super(scene, x, y, 'mushroom-mines');
    
    // PRD3: Initialize weapon leveling system
    this.level = 1;
    this.maxLevel = 10;
    this.upgrades = new Map();
    this.isEvolved = false;
    
    // Mushroom Mines specific properties
    this.baseDamage = 5; // Base DoT damage per tick
    this.baseCooldown = 2000; // 2 seconds between drops
    this.baseRange = 0; // Not applicable
    
    this.damage = this.baseDamage;
    this.cooldown = this.baseCooldown;
    
    // Drop properties
    this.dropCooldown = 2000; // Time between mushroom drops
    this.activationDelay = 3000; // 3 seconds until activation
    this.maxActiveMushrooms = 5; // Maximum mushrooms on field
    
    // Cloud properties
    this.cloudRadius = 80; // Base cloud radius
    this.cloudDuration = 6000; // 6 seconds cloud duration
    this.dotDuration = 4000; // Base DoT duration (4 seconds)
    this.dotTickInterval = 1000; // DoT damage every second
    
    // State tracking
    this.mushrooms = []; // Track active mushrooms
    this.clouds = []; // Track active spore clouds
    this.lastDropTime = 0;
    
    // Evolution properties
    this.enableInfection = false; // Deathcap Mines evolution
    
    // PRD3: Define upgrade paths
    this.defineUpgradePaths();
    
    // Visual appearance
    this.setVisible(false); // Weapon sprite is invisible
  }
  
  /**
   * PRD3: Define upgrade paths for Mushroom Mines
   */
  defineUpgradePaths() {
    return [
      WeaponUpgradeTypes.DROP_COOLDOWN,
      WeaponUpgradeTypes.CLOUD_SIZE,
      WeaponUpgradeTypes.CLOUD_DURATION,
      WeaponUpgradeTypes.DOT_DURATION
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
      case WeaponUpgradeTypes.DROP_COOLDOWN:
        // Faster drops: reduce by 100ms per level (minimum 500ms)
        this.dropCooldown = Math.max(500, 2000 - (level * 100));
        this.cooldown = this.dropCooldown;
        break;
        
      case WeaponUpgradeTypes.CLOUD_SIZE:
        // Larger clouds: base 80 + (level * 15)
        this.cloudRadius = 80 + (level * 15);
        // Update existing clouds
        this.clouds.forEach(cloud => {
          if (cloud.graphics) {
            cloud.radius = this.cloudRadius;
            // Update visual
            cloud.graphics.clear();
            cloud.graphics.fillStyle(0x9370DB, 0.4); // Purple color
            cloud.graphics.fillCircle(cloud.x, cloud.y, this.cloudRadius);
          }
        });
        break;
        
      case WeaponUpgradeTypes.CLOUD_DURATION:
        // Longer cloud duration: base 6000 + (level * 1000)
        this.cloudDuration = 6000 + (level * 1000);
        break;
        
      case WeaponUpgradeTypes.DOT_DURATION:
        // Longer DoT duration: base 4000 + (level * 1000)
        this.dotDuration = 4000 + (level * 1000);
        break;
    }
  }
  
  /**
   * Update mushroom mines weapon
   */
  update(time, delta) {
    if (!this.scene || !this.scene.player || this.scene.player.isDead) {
      return;
    }
    
    // Don't update if weapon manager is paused (e.g., during upgrade screen)
    if (this.scene.weaponManager && this.scene.weaponManager.paused) {
      return;
    }
    
    const playerX = this.scene.player.x;
    const playerY = this.scene.player.y;
    
    // Update mushrooms
    this.mushrooms = this.mushrooms.filter(mushroom => {
      if (!mushroom || !mushroom.active) return false;
      this.updateMushroom(mushroom, time);
      return mushroom.active;
    });
    
    // Update clouds
    this.clouds = this.clouds.filter(cloud => {
      if (!cloud || !cloud.active) return false;
      this.updateCloud(cloud, time);
      return cloud.active;
    });
    
    // Drop new mushroom if cooldown ready and under max limit
    if (this.mushrooms.length < this.maxActiveMushrooms) {
      if (time - this.lastDropTime >= this.dropCooldown) {
        this.lastDropTime = time;
        this.dropMushroom(playerX, playerY);
      }
    }
  }
  
  /**
   * Drop a mushroom at player's current location
   */
  dropMushroom(playerX, playerY) {
    if (!this.scene) return;
    
    // Drop mushroom at player's exact location
    const dropX = playerX;
    const dropY = playerY;
    
    // Create mushroom visual
    const mushroom = this.scene.add.circle(dropX, dropY, 12, 0x8B4513, 1); // Brown stem
    mushroom.setDepth(6);
    
    // Add cap on top
    const cap = this.scene.add.circle(dropX, dropY - 8, 16, 0x9370DB, 1); // Purple cap
    cap.setDepth(6);
    
    // Store mushroom state
    const mushroomData = {
      x: dropX,
      y: dropY,
      spawnTime: this.scene.time.now,
      activationTime: this.scene.time.now + this.activationDelay,
      active: true,
      activated: false,
      sprite: mushroom,
      cap: cap
    };
    
    this.mushrooms.push(mushroomData);
    
    // Schedule activation
    this.scene.time.delayedCall(this.activationDelay, () => {
      // Check if mushroom still exists and hasn't been activated yet
      if (mushroomData && mushroomData.active && !mushroomData.activated) {
        this.activateMushroom(mushroomData);
      }
    });
  }
  
  /**
   * Activate mushroom and create spore cloud
   */
  activateMushroom(mushroom) {
    if (!mushroom || !mushroom.active || mushroom.activated) return;
    if (!this.scene) return;
    
    mushroom.activated = true;
    mushroom.active = false; // Mark as inactive so it gets removed from array
    
    // Remove mushroom visual
    if (mushroom.sprite) mushroom.sprite.destroy();
    if (mushroom.cap) mushroom.cap.destroy();
    
    // Create spore cloud
    this.createSporeCloud(mushroom.x, mushroom.y);
  }
  
  /**
   * Create spore cloud at position
   */
  createSporeCloud(x, y) {
    if (!this.scene) return;
    
    // Create cloud visual
    const graphics = this.scene.add.graphics();
    graphics.fillStyle(0x9370DB, 0.4); // Purple color with transparency
    graphics.fillCircle(0, 0, this.cloudRadius);
    graphics.x = x;
    graphics.y = y;
    graphics.setDepth(5);
    
    // Store cloud state
    const cloud = {
      x: x,
      y: y,
      radius: this.cloudRadius,
      spawnTime: this.scene.time.now,
      duration: this.cloudDuration,
      active: true,
      graphics: graphics,
      poisonedMonsters: new Map() // Track monsters with DoT applied
    };
    
    this.clouds.push(cloud);
    
    // Schedule cloud despawn
    this.scene.time.delayedCall(this.cloudDuration, () => {
      if (cloud.active && cloud.graphics) {
        cloud.graphics.destroy();
        cloud.active = false;
      }
    });
  }
  
  /**
   * Update mushroom (check for activation)
   */
  updateMushroom(mushroom, time) {
    if (!mushroom || !mushroom.active) return;
    
    // Check if it's time to activate
    if (!mushroom.activated && time >= mushroom.activationTime) {
      this.activateMushroom(mushroom);
    }
  }
  
  /**
   * Update cloud (apply DoT to monsters)
   */
  updateCloud(cloud, time) {
    if (!cloud || !cloud.active || !this.scene) return;
    
    const monsterSpawner = this.scene.monsterSpawner;
    if (!monsterSpawner) return;
    
    const monsters = monsterSpawner.getMonsters();
    if (!monsters || !monsters.children) return;
    
    // Check each monster in cloud
    monsters.children.entries.forEach(monster => {
      if (monster && !monster.isDead) {
        const dx = monster.x - cloud.x;
        const dy = monster.y - cloud.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance <= cloud.radius) {
          // Monster is in cloud
          const lastDotTime = cloud.poisonedMonsters.get(monster) || 0;
          
          // Apply DoT every second
          if (time - lastDotTime >= this.dotTickInterval) {
            monster.takeDamage(this.damage);
            cloud.poisonedMonsters.set(monster, time);
            
            // Visual feedback: tint monster purple
            monster.setTint(0x9370DB);
            this.scene.time.delayedCall(200, () => {
              if (monster && !monster.isDead) {
                monster.clearTint();
              }
            });
            
            // PRD3: Apply infection spread if evolved (Deathcap Mines)
            if (this.isEvolved && this.enableInfection) {
              this.spreadInfection(monster, time);
            }
          }
        } else {
          // Monster left cloud, remove from poisoned list
          cloud.poisonedMonsters.delete(monster);
        }
      }
    });
    
    // Update cloud visual (fade out over time)
    if (cloud.graphics) {
      const elapsed = time - cloud.spawnTime;
      const remaining = cloud.duration - elapsed;
      const alpha = Math.max(0, remaining / cloud.duration);
      cloud.graphics.clear();
      cloud.graphics.fillStyle(0x9370DB, 0.4 * alpha);
      cloud.graphics.fillCircle(0, 0, cloud.radius);
    }
  }
  
  /**
   * PRD3: Spread infection (Deathcap Mines evolution)
   */
  spreadInfection(infectedMonster, time) {
    if (!infectedMonster || infectedMonster.isDead || !this.scene) return;
    
    // Mark monster as infected
    if (!infectedMonster.isInfected) {
      infectedMonster.isInfected = true;
      infectedMonster.infectionTime = time;
      
      // After 3 seconds, infected monster can spread DoT to nearby monsters
      this.scene.time.delayedCall(3000, () => {
        if (infectedMonster && !infectedMonster.isDead && infectedMonster.isInfected) {
          this.applyInfectionSpread(infectedMonster);
        }
      });
    }
  }
  
  /**
   * Apply infection spread from infected monster
   */
  applyInfectionSpread(infectedMonster) {
    if (!infectedMonster || infectedMonster.isDead || !this.scene) return;
    
    const monsterSpawner = this.scene.monsterSpawner;
    if (!monsterSpawner) return;
    
    const monsters = monsterSpawner.getMonsters();
    if (!monsters || !monsters.children) return;
    
    const spreadRadius = 60; // Infection spread radius
    
    monsters.children.entries.forEach(monster => {
      if (monster && !monster.isDead && monster !== infectedMonster && !monster.isInfected) {
        const dx = monster.x - infectedMonster.x;
        const dy = monster.y - infectedMonster.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance <= spreadRadius) {
          // Spread infection
          monster.isInfected = true;
          monster.infectionTime = this.scene.time.now;
          
          // Apply DoT immediately
          monster.takeDamage(this.damage);
          monster.setTint(0x9370DB);
          this.scene.time.delayedCall(200, () => {
            if (monster && !monster.isDead) {
              monster.clearTint();
            }
          });
          
          // Continue DoT for dotDuration
          const dotTicks = Math.floor(this.dotDuration / this.dotTickInterval);
          for (let i = 1; i <= dotTicks; i++) {
            this.scene.time.delayedCall(i * this.dotTickInterval, () => {
              if (monster && !monster.isDead && monster.isInfected) {
                monster.takeDamage(this.damage);
              }
            });
          }
          
          // Clear infection after dotDuration
          this.scene.time.delayedCall(this.dotDuration, () => {
            if (monster && !monster.isDead) {
              monster.isInfected = false;
            }
          });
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
  }
  
  /**
   * PRD3: Apply evolution effects - transform into Deathcap Mines
   */
  applyEvolutionEffects() {
    // Transform into Deathcap Mines
    this.baseDamage *= 2; // Higher base damage
    this.damage = this.baseDamage;
    this.enableInfection = true; // Enable infection spread
  }
  
  /**
   * PRD3: Get evolution name
   */
  getEvolutionName() {
    return 'Deathcap Mines';
  }
  
  /**
   * Get upgrade description for weapon-specific upgrades
   */
  getUpgradeDescription(upgradeType) {
    const currentLevel = this.getUpgradeLevel(upgradeType);
    
    switch(upgradeType) {
      case WeaponUpgradeTypes.DROP_COOLDOWN:
        return `Faster drops (-100ms per upgrade) (Level ${currentLevel + 1})`;
      case WeaponUpgradeTypes.CLOUD_SIZE:
        return `Larger clouds (+15 radius per upgrade) (Level ${currentLevel + 1})`;
      case WeaponUpgradeTypes.CLOUD_DURATION:
        return `Longer cloud duration (+1s per upgrade) (Level ${currentLevel + 1})`;
      case WeaponUpgradeTypes.DOT_DURATION:
        return `Longer DoT duration (+1s per upgrade) (Level ${currentLevel + 1})`;
      default:
        return super.getUpgradeDescription ? super.getUpgradeDescription(upgradeType) : `Upgrade ${upgradeType}`;
    }
  }
  
  /**
   * Cleanup when weapon is destroyed
   */
  destroy() {
    // Clean up mushrooms
    this.mushrooms.forEach(mushroom => {
      if (mushroom.sprite) mushroom.sprite.destroy();
      if (mushroom.cap) mushroom.cap.destroy();
    });
    this.mushrooms = [];
    
    // Clean up clouds
    this.clouds.forEach(cloud => {
      if (cloud.graphics) cloud.graphics.destroy();
    });
    this.clouds = [];
    
    super.destroy();
  }
}

