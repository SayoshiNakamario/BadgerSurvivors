import AutoTargetWeapon from './AutoTargetWeapon';
import { WeaponUpgradeTypes } from '../WeaponUpgradeTypes';

/**
 * Honey Splash - Lob projectile that creates sticky splats on the ground
 * Replaces Badger Grenade
 */
export default class HoneySplash extends AutoTargetWeapon {
  constructor(scene, x, y) {
    super(scene, x, y, 'honey-splash');
    
    // PRD3: Initialize weapon leveling system
    this.level = 1;
    this.maxLevel = 10;
    this.upgrades = new Map();
    this.isEvolved = false;
    
    // Honey Splash specific properties
    this.baseDamage = 20; // Initial impact damage
    this.baseCooldown = 4000; // 4 seconds between throws
    this.baseRange = 400; // Max targeting range
    
    this.damage = this.baseDamage;
    this.cooldown = this.baseCooldown;
    this.range = this.baseRange;
    
    // Splat properties
    this.splatRadius = 50; // Base splat radius
    this.slowPercentage = 25; // 25% slow effect
    this.dotDamage = 5; // Damage over time per second
    this.dotDuration = 3000; // Duration of DoT effect (3 seconds)
    this.splatDuration = 6000; // Splat stays on ground for 6 seconds
    
    // Projectile properties
    this.projectiles = [];
    this.splats = []; // Track active splats on ground
    this.lastFireTime = 0;
    
    // Evolution properties
    this.enableBeeSpawning = false;
    this.bees = []; // Track active bees
    
    // PRD3: Define upgrade paths
    this.defineUpgradePaths();
    
    // Visual appearance
    this.setVisible(false); // Weapon sprite is invisible
  }
  
  /**
   * PRD3: Define upgrade paths for Honey Splash
   */
  defineUpgradePaths() {
    return [
      WeaponUpgradeTypes.SPLAT_AREA,
      WeaponUpgradeTypes.SLOW_PERCENTAGE,
      WeaponUpgradeTypes.THROW_COOLDOWN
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
      case WeaponUpgradeTypes.SPLAT_AREA:
        // Bigger splat areas: base 50 + (level * 10)
        this.splatRadius = 50 + (level * 10);
        // Update existing splats' radius (for visual consistency)
        this.splats.forEach(splat => {
          if (splat && splat.active && splat.sprite) {
            splat.radius = this.splatRadius;
            // Update visual size
            splat.sprite.setRadius(this.splatRadius);
          }
        });
        break;
        
      case WeaponUpgradeTypes.SLOW_PERCENTAGE:
        // Increased slow percentage: base 25% + (level * 5%)
        // Base is 25% at weapon level 1, each upgrade adds 5% (max level 10 = 75%)
        this.slowPercentage = 25 + (level * 5);
        // Update existing splats' slow percentage so they apply the new slow effect
        this.splats.forEach(splat => {
          if (splat && splat.active) {
            splat.slowPercentage = this.slowPercentage;
          }
        });
        break;
        
      case WeaponUpgradeTypes.THROW_COOLDOWN:
        // Faster cooldown: reduce by 200ms per level
        this.cooldown = Math.max(1000, this.baseCooldown - (level * 200));
        break;
    }
  }
  
  /**
   * Find closest target (override from AutoTargetWeapon)
   */
  findClosestTarget() {
    if (!this.scene || !this.scene.player) return null;
    return this.findClosestMonsterInRange(
      this.scene.player.x, 
      this.scene.player.y, 
      this.range
    );
  }
  
  /**
   * Find monsters in radius (helper method for splat damage)
   */
  findMonstersInRadius(centerX, centerY, radius) {
    const monsterSpawner = this.scene.monsterSpawner;
    if (!monsterSpawner) return [];
    
    const monsters = monsterSpawner.getMonsters();
    const monstersInRadius = [];
    
    if (monsters && monsters.children && monsters.children.entries) {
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
    }
    
    return monstersInRadius;
  }
  
  /**
   * Update honey splash weapon
   */
  update(time, delta) {
    // Update active projectiles
    this.projectiles = this.projectiles.filter(proj => {
      if (!proj || !proj.active) return false;
      this.updateProjectile(proj, time, delta);
      return proj.active;
    });
    
    // Update active splats
    this.splats = this.splats.filter(splat => {
      if (!splat || !splat.active) return false;
      this.updateSplat(splat, time, delta);
      return splat.active;
    });
    
    // Update active bees (if evolved)
    if (this.enableBeeSpawning) {
      this.bees = this.bees.filter(bee => {
        if (!bee || !bee.active) return false;
        this.updateBee(bee, time, delta);
        return bee.active;
      });
    }
    
    // Check if we can fire
    if (time - this.lastFireTime >= this.cooldown) {
      const target = this.findClosestTarget();
      if (target) {
        this.throwProjectile(time, target);
      }
    }
  }
  
  /**
   * Throw projectile at target
   */
  throwProjectile(time, target) {
    if (!this.scene || !this.scene.player || this.scene.player.isDead) return;
    if (!target || target.isDead) return;
    
    const playerX = this.scene.player.x;
    const playerY = this.scene.player.y;
    
    // Calculate trajectory to target
    const targetX = target.x;
    const targetY = target.y;
    const dx = targetX - playerX;
    const dy = targetY - playerY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance === 0) return;
    
    // Create honey projectile sprite
    const projectile = this.scene.add.sprite(playerX, playerY, 'weapon');
    projectile.setTint(0xffd700); // Gold/yellow color for honey
    projectile.setScale(0.5);
    projectile.setDepth(7);
    
    // Add physics
    this.scene.physics.add.existing(projectile);
    projectile.body.setSize(10, 10);
    
    // Calculate arc trajectory (parabolic)
    const flightTime = distance / 250; // Time to reach target
    const gravity = 400; // Gravity effect
    
    // Initial velocity components
    const velocityX = (dx / distance) * 250;
    const velocityY = (dy / distance) * 250 - (gravity * flightTime * 0.5);
    
    projectile.body.setVelocity(velocityX, velocityY);
    
    // Store projectile state
    projectile.startX = playerX;
    projectile.startY = playerY;
    projectile.targetX = targetX;
    projectile.targetY = targetY;
    projectile.fireTime = time;
    projectile.damage = this.damage;
    projectile.splatRadius = this.splatRadius;
    projectile.slowPercentage = this.slowPercentage;
    projectile.dotDamage = this.dotDamage;
    projectile.dotDuration = this.dotDuration;
    projectile.landed = false;
    
    this.projectiles.push(projectile);
    this.lastFireTime = time;
  }
  
  /**
   * Update projectile movement
   */
  updateProjectile(projectile, time, delta) {
    if (!projectile || !projectile.active) return;
    
    // Apply gravity
    const gravity = 400;
    projectile.body.setVelocityY(projectile.body.velocity.y + gravity * (delta / 1000));
    
    // Check if projectile hit ground or reached target
    const distanceToTarget = Math.sqrt(
      Math.pow(projectile.x - projectile.targetX, 2) + 
      Math.pow(projectile.y - projectile.targetY, 2)
    );
    
    // Check if projectile is close to target or moving downward and near ground
    if (distanceToTarget < 30 || (projectile.body.velocity.y > 0 && projectile.y >= projectile.targetY - 10)) {
      if (!projectile.landed) {
        projectile.landed = true;
        this.createSplat(projectile.x, projectile.y, projectile);
        projectile.destroy();
      }
    }
  }
  
  /**
   * Create splat effect on ground
   */
  createSplat(x, y, projectile) {
    if (!this.scene) return;
    
    // Apply initial damage to enemies in impact area
    const hitMonsters = this.findMonstersInRadius(x, y, projectile.splatRadius);
    hitMonsters.forEach(monster => {
      monster.takeDamage(projectile.damage);
    });
    
    // Create splat visual
    const splat = this.scene.add.circle(x, y, projectile.splatRadius, 0xffd700, 0.6); // Gold/yellow, semi-transparent
    splat.setDepth(1); // On ground layer
    splat.setStrokeStyle(2, 0xffaa00); // Orange border
    
    // Store splat state - use current slowPercentage from weapon (may have been upgraded)
    const splatData = {
      x: x,
      y: y,
      radius: projectile.splatRadius,
      slowPercentage: this.slowPercentage, // Use current weapon slowPercentage (includes upgrades)
      dotDamage: projectile.dotDamage,
      dotDuration: projectile.dotDuration,
      spawnTime: this.scene.time.now,
      duration: this.splatDuration,
      active: true,
      sprite: splat,
      affectedMonsters: new Set() // Track monsters currently in splat
    };
    
    this.splats.push(splatData);
    
    // Schedule despawn as backup (but updateSplat will also check expiration)
    const cleanupTimer = this.scene.time.delayedCall(this.splatDuration, () => {
      if (splatData.active) {
        splatData.active = false;
        if (splatData.sprite && splatData.sprite.destroy) {
          splatData.sprite.destroy();
          splatData.sprite = null;
        }
        
        // Restore speed for affected monsters
        splatData.affectedMonsters.forEach(monster => {
          if (monster && !monster.isDead && monster.originalSpeed !== undefined) {
            monster.speed = monster.originalSpeed;
            monster.clearTint();
            monster.originalSpeed = undefined;
          }
        });
        splatData.affectedMonsters.clear();
      }
    });
    
    // Store timer reference for potential cleanup
    splatData.cleanupTimer = cleanupTimer;
    
    // PRD3: Spawn bees if evolved (Royal Honey Flood)
    if (this.enableBeeSpawning) {
      this.spawnBees(x, y);
    }
  }
  
  /**
   * Update splat effects
   */
  updateSplat(splat, time, delta) {
    if (!splat || !splat.active || !this.scene) return;
    
    // Check if splat has expired - use scene time for consistency
    const currentTime = this.scene.time.now;
    if (currentTime - splat.spawnTime >= splat.duration) {
      // Splat expired - clean it up immediately
      splat.active = false;
      
      // Destroy sprite
      if (splat.sprite && splat.sprite.destroy) {
        splat.sprite.destroy();
        splat.sprite = null;
      }
      
      // Restore speed for all affected monsters
      splat.affectedMonsters.forEach(monster => {
        if (monster && !monster.isDead && monster.originalSpeed !== undefined) {
          monster.speed = monster.originalSpeed;
          monster.clearTint();
          monster.originalSpeed = undefined;
        }
      });
      splat.affectedMonsters.clear();
      
      return;
    }
    
    // Find monsters in splat area
    const monstersInSplat = this.findMonstersInRadius(splat.x, splat.y, splat.radius);
    const currentMonsters = new Set(monstersInSplat);
    
    // Remove monsters that left the splat
    splat.affectedMonsters.forEach(monster => {
      if (!currentMonsters.has(monster)) {
        // Monster left splat - restore speed
        if (monster && !monster.isDead && monster.originalSpeed !== undefined) {
          monster.speed = monster.originalSpeed;
          monster.clearTint();
          monster.originalSpeed = undefined;
        }
        splat.affectedMonsters.delete(monster);
      }
    });
    
    // Apply effects to monsters in splat
    monstersInSplat.forEach(monster => {
      if (!monster || monster.isDead) return;
      
      // Apply slow effect (25% base at weapon level 1, increases with SLOW_PERCENTAGE upgrades)
      if (!monster.originalSpeed) {
        monster.originalSpeed = monster.speed;
      }
      const slowMultiplier = 1 - (splat.slowPercentage / 100);
      monster.speed = monster.originalSpeed * slowMultiplier;
      monster.setTint(0xffd700); // Gold tint for honey
      
      // Track monster
      splat.affectedMonsters.add(monster);
      
      // Apply DoT (damage over time)
      if (!monster.lastDotTime) {
        monster.lastDotTime = currentTime;
      }
      
      if (currentTime - monster.lastDotTime >= 1000) { // Damage every second
        monster.takeDamage(splat.dotDamage);
        monster.lastDotTime = currentTime;
      }
    });
  }
  
  /**
   * PRD3: Spawn bees from honey pools (Royal Honey Flood evolution)
   */
  spawnBees(poolX, poolY) {
    if (!this.scene) return;
    
    // Spawn 2-3 bees periodically from each pool
    const beeCount = 2 + Math.floor(Math.random() * 2); // 2-3 bees
    
    for (let i = 0; i < beeCount; i++) {
      // Delay bee spawn slightly for visual effect
      this.scene.time.delayedCall(i * 200, () => {
        this.createBee(poolX, poolY);
      });
    }
  }
  
  /**
   * Create a bee that attacks nearby enemies
   */
  createBee(startX, startY) {
    if (!this.scene) return;
    
    // Create bee sprite
    const bee = this.scene.add.sprite(startX, startY, 'weapon');
    bee.setTint(0xffff00); // Yellow color for bee
    bee.setScale(0.4);
    bee.setDepth(7);
    
    // Add physics
    this.scene.physics.add.existing(bee);
    bee.body.setSize(8, 8);
    
    // Bee properties
    bee.damage = this.damage * 0.5; // Bees do 50% of weapon damage
    bee.speed = 150;
    bee.spawnTime = this.scene.time.now;
    bee.lifespan = 10000; // Despawn after 10 seconds
    bee.target = null;
    bee.lastAttackTime = 0;
    bee.attackCooldown = 1000; // Attack every second
    
    this.bees.push(bee);
  }
  
  /**
   * Update bee behavior
   */
  updateBee(bee, time, delta) {
    if (!bee || !bee.active || !this.scene) return;
    
    // Check if bee has expired
    if (time - bee.spawnTime > bee.lifespan) {
      bee.destroy();
      return;
    }
    
    // Find nearest monster
    const monsterSpawner = this.scene.monsterSpawner;
    if (!monsterSpawner) return;
    
    const monsters = monsterSpawner.getMonsters();
    let nearestMonster = null;
    let nearestDistance = Infinity;
    
    monsters.children.entries.forEach(monster => {
      if (monster && !monster.isDead) {
        const dx = monster.x - bee.x;
        const dy = monster.y - bee.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < nearestDistance && distance < 200) { // 200 pixel range
          nearestDistance = distance;
          nearestMonster = monster;
        }
      }
    });
    
    // Move toward nearest monster or wander
    if (nearestMonster) {
      const dx = nearestMonster.x - bee.x;
      const dy = nearestMonster.y - bee.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      if (distance > 0) {
        const directionX = (dx / distance) * bee.speed;
        const directionY = (dy / distance) * bee.speed;
        bee.body.setVelocity(directionX, directionY);
        
        // Attack if close enough
        if (distance < 30 && time - bee.lastAttackTime > bee.attackCooldown) {
          nearestMonster.takeDamage(bee.damage);
          bee.lastAttackTime = time;
        }
      }
    } else {
      // Wander randomly
      bee.body.setVelocity(
        (Math.random() - 0.5) * bee.speed * 0.5,
        (Math.random() - 0.5) * bee.speed * 0.5
      );
    }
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
   * PRD3: Apply evolution effects - transform into Royal Honey Flood
   */
  applyEvolutionEffects() {
    // Transform into Royal Honey Flood
    this.splatRadius *= 2; // Splats become large pools
    this.enableBeeSpawning = true; // Enable bee spawning from pools
  }
  
  /**
   * PRD3: Get evolution name
   */
  getEvolutionName() {
    return 'Royal Honey Flood';
  }
  
  /**
   * Get upgrade description for weapon-specific upgrades
   */
  getUpgradeDescription(upgradeType) {
    const currentLevel = this.getUpgradeLevel(upgradeType);
    
    switch(upgradeType) {
      case WeaponUpgradeTypes.SPLAT_AREA:
        return `Bigger splat areas (Level ${currentLevel + 1})`;
      case WeaponUpgradeTypes.SLOW_PERCENTAGE:
        return `Increased slow percentage (Level ${currentLevel + 1})`;
      case WeaponUpgradeTypes.THROW_COOLDOWN:
        return `Faster cooldown between throws (Level ${currentLevel + 1})`;
      default:
        return super.getUpgradeDescription ? super.getUpgradeDescription(upgradeType) : `Upgrade ${upgradeType}`;
    }
  }
  
  /**
   * Cleanup when weapon is destroyed
   */
  destroy() {
    // Clean up projectiles
    this.projectiles.forEach(proj => {
      if (proj && proj.destroy) proj.destroy();
    });
    this.projectiles = [];
    
    // Clean up splats
    this.splats.forEach(splat => {
      if (splat && splat.sprite && splat.sprite.destroy) {
        splat.sprite.destroy();
      }
      // Restore monster speeds
      splat.affectedMonsters.forEach(monster => {
        if (monster && !monster.isDead && monster.originalSpeed !== undefined) {
          monster.speed = monster.originalSpeed;
          monster.clearTint();
          monster.originalSpeed = undefined;
        }
      });
    });
    this.splats = [];
    
    // Clean up bees
    this.bees.forEach(bee => {
      if (bee && bee.destroy) bee.destroy();
    });
    this.bees = [];
    
    super.destroy();
  }
}

