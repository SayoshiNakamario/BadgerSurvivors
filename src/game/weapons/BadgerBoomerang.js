import Weapon from '../Weapon';
import UpgradeableEntity from '../UpgradeableEntity';

/**
 * Badger Boomerang - A boomerang weapon that curves away from player then returns
 */
export default class BadgerBoomerang extends Weapon {
  constructor(scene, x, y) {
    super(scene, x, y, 'badger-boomerang');
    
    // Override upgradeable properties
    this.upgradeable = new UpgradeableEntity({
      upgradeableProperties: ['damage', 'cooldown', 'range', 'speed']
    });
    
    const weaponRef = this;
    this.upgradeable.applyUpgradeEffects = function() {
      weaponRef.applyUpgradeEffects();
    };
    this.upgradeable.getUpgradeDescription = function(property) {
      return weaponRef.getUpgradeDescription(property);
    };
    
    // Boomerang-specific properties
    this.baseDamage = 20;
    this.baseCooldown = 2000; // 2 second cooldown
    this.baseRange = 300; // Max distance from player
    this.baseSpeed = 400; // Travel speed
    
    this.damage = this.baseDamage;
    this.cooldown = this.baseCooldown;
    this.range = this.baseRange;
    this.speed = this.baseSpeed;
    
    // Boomerang state
    this.boomerangProjectile = null;
    this.isReturning = false;
    this.lastFireTime = 0;
    this.hitMonsters = new Set(); // Track monsters hit per throw
    
    // Visual appearance
    this.setTint(0xff8800); // Orange color
    this.setScale(0.8);
  }

  /**
   * Update boomerang weapon
   */
  update(time, delta) {
    // Update boomerang projectile if active
    if (this.boomerangProjectile && this.boomerangProjectile.active) {
      this.updateBoomerang(time, delta);
    }
    
    // Check if we can fire again
    if (!this.boomerangProjectile || !this.boomerangProjectile.active) {
      if (time - this.lastFireTime >= this.cooldown) {
        this.fireBoomerang(time);
      }
    }
  }

  /**
   * Fire boomerang
   */
  fireBoomerang(time) {
    if (!this.scene || !this.scene.player || this.scene.player.isDead) return;
    
    const playerX = this.scene.player.x;
    const playerY = this.scene.player.y;
    
    // Determine throw direction (toward nearest monster or random direction)
    let throwAngle = Math.random() * Math.PI * 2; // Default random direction
    
    // Try to find nearest monster
    const monsterSpawner = this.scene.monsterSpawner;
    if (monsterSpawner) {
      const monsters = monsterSpawner.getMonsters();
      let nearestMonster = null;
      let nearestDistance = Infinity;
      
      monsters.children.entries.forEach(monster => {
        if (monster && !monster.isDead) {
          const dx = monster.x - playerX;
          const dy = monster.y - playerY;
          const distance = Math.sqrt(dx * dx + dy * dy);
          
          if (distance < nearestDistance && distance <= this.range * 1.5) {
            nearestDistance = distance;
            nearestMonster = monster;
          }
        }
      });
      
      if (nearestMonster) {
        throwAngle = Math.atan2(nearestMonster.y - playerY, nearestMonster.x - playerX);
      }
    }
    
    // Create boomerang projectile sprite
    const projectile = this.scene.add.sprite(playerX, playerY, 'weapon');
    projectile.setTint(0xff8800); // Orange color
    projectile.setScale(0.8);
    projectile.setDepth(7);
    
    // Add physics to projectile
    this.scene.physics.add.existing(projectile);
    projectile.body.setSize(16, 16);
    
    // Store boomerang state
    this.boomerangProjectile = projectile;
    this.isReturning = false;
    this.hitMonsters.clear();
    this.lastFireTime = time;
    
    // Store initial position and trajectory
    projectile.startX = playerX;
    projectile.startY = playerY;
    projectile.throwAngle = throwAngle;
    projectile.throwTime = time;
    projectile.maxDistance = this.range;
    projectile.currentDistance = 0;
    projectile.curveOffset = 0; // For curved path
    projectile.speed = this.speed;
    projectile.damage = this.damage;
    
    // Set initial velocity
    const velocityX = Math.cos(throwAngle) * this.speed;
    const velocityY = Math.sin(throwAngle) * this.speed;
    projectile.body.setVelocity(velocityX, velocityY);
  }

  /**
   * Update boomerang movement
   */
  updateBoomerang(time, delta) {
    if (!this.boomerangProjectile || !this.boomerangProjectile.active) return;
    
    const projectile = this.boomerangProjectile;
    const playerX = this.scene.player.x;
    const playerY = this.scene.player.y;
    
    // Calculate distance from start position
    const dx = projectile.x - projectile.startX;
    const dy = projectile.y - projectile.startY;
    const distanceFromStart = Math.sqrt(dx * dx + dy * dy);
    
    // Calculate distance to player
    const dxToPlayer = projectile.x - playerX;
    const dyToPlayer = projectile.y - playerY;
    const distanceToPlayer = Math.sqrt(dxToPlayer * dxToPlayer + dyToPlayer * dyToPlayer);
    
    // Check if boomerang should start returning
    if (!this.isReturning && distanceFromStart >= projectile.maxDistance) {
      this.isReturning = true;
    }
    
    // Apply curved path (sine wave perpendicular to throw direction)
    const elapsed = (time - projectile.throwTime) / 1000; // Time in seconds
    const curveAmplitude = 30; // How much the curve deviates
    const curveFrequency = 2; // How fast it curves
    projectile.curveOffset = Math.sin(elapsed * curveFrequency * Math.PI) * curveAmplitude;
    
    // Calculate perpendicular direction for curve
    const perpAngle = projectile.throwAngle + Math.PI / 2;
    const curveX = Math.cos(perpAngle) * projectile.curveOffset;
    const curveY = Math.sin(perpAngle) * projectile.curveOffset;
    
    if (this.isReturning) {
      // Return to player
      const returnAngle = Math.atan2(playerY - projectile.y, playerX - projectile.x);
      const returnSpeed = this.speed * 1.2; // Slightly faster on return
      
      projectile.body.setVelocity(
        Math.cos(returnAngle) * returnSpeed + curveX * 0.5,
        Math.sin(returnAngle) * returnSpeed + curveY * 0.5
      );
      
      // Check if close enough to player to catch
      if (distanceToPlayer < 30) {
        this.catchBoomerang();
        return;
      }
    } else {
      // Continue outward with curve
      const currentAngle = projectile.throwAngle;
      projectile.body.setVelocity(
        Math.cos(currentAngle) * projectile.speed + curveX,
        Math.sin(currentAngle) * projectile.speed + curveY
      );
    }
    
    // Check collisions with monsters
    this.checkBoomerangCollisions(projectile);
    
    // Safety: destroy if too far from player
    if (distanceToPlayer > this.range * 3) {
      this.catchBoomerang();
    }
  }

  /**
   * Check boomerang collisions with monsters
   */
  checkBoomerangCollisions(projectile) {
    if (!projectile || !projectile.active) return;
    
    const monsterSpawner = this.scene.monsterSpawner;
    if (!monsterSpawner) return;
    
    const monsters = monsterSpawner.getMonsters();
    monsters.children.entries.forEach(monster => {
      if (monster && !monster.isDead && !this.hitMonsters.has(monster)) {
        if (this.scene.physics.overlap(projectile, monster)) {
          // Hit monster
          monster.takeDamage(projectile.damage);
          this.hitMonsters.add(monster);
          
          // Small knockback
          const dx = monster.x - projectile.x;
          const dy = monster.y - projectile.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          if (distance > 0) {
            const knockbackForce = 30;
            monster.body.setVelocity(
              (dx / distance) * knockbackForce,
              (dy / distance) * knockbackForce
            );
          }
        }
      }
    });
  }

  /**
   * Catch boomerang when it returns
   */
  catchBoomerang() {
    if (this.boomerangProjectile) {
      this.boomerangProjectile.destroy();
      this.boomerangProjectile = null;
    }
    this.isReturning = false;
    this.hitMonsters.clear();
  }

  /**
   * Apply upgrade effects
   */
  applyUpgradeEffects() {
    // Calculate level-based damage increase
    const levelMultiplier = 1 + ((this.upgradeable.level - 1) * 0.2);
    this.baseDamage = 20 * levelMultiplier;

    // Apply property-specific upgrades
    const damageUpgrades = this.upgradeable.getUpgradeLevel('damage');
    const cooldownUpgrades = this.upgradeable.getUpgradeLevel('cooldown');
    const rangeUpgrades = this.upgradeable.getUpgradeLevel('range');
    const speedUpgrades = this.upgradeable.getUpgradeLevel('speed');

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
        return `Increase range by 10% (Level ${currentLevel + 1})`;
      case 'speed':
        return `Increase speed by 10% (Level ${currentLevel + 1})`;
      default:
        return `Upgrade ${property} (Level ${currentLevel + 1})`;
    }
  }

  /**
   * Cleanup on destroy
   */
  destroy() {
    if (this.boomerangProjectile) {
      this.boomerangProjectile.destroy();
    }
    super.destroy();
  }
}

