import AutoTargetWeapon from './AutoTargetWeapon';
import UpgradeableEntity from '../UpgradeableEntity';

/**
 * Badger Grenade - Throws grenades at nearest monster, explodes in AOE
 */
export default class BadgerGrenade extends AutoTargetWeapon {
  constructor(scene, x, y) {
    super(scene, x, y, 'badger-grenade');
    
    // Override upgradeable properties
    this.upgradeable = new UpgradeableEntity({
      upgradeableProperties: ['damage', 'cooldown', 'range', 'aoeRadius']
    });
    
    const weaponRef = this;
    this.upgradeable.applyUpgradeEffects = function() {
      weaponRef.applyUpgradeEffects();
    };
    this.upgradeable.getUpgradeDescription = function(property) {
      return weaponRef.getUpgradeDescription(property);
    };
    
    // Grenade-specific properties
    this.baseDamage = 30;
    this.baseCooldown = 4000; // 4 second cooldown
    this.baseRange = 400; // Max targeting range
    this.baseAoeRadius = 80; // Explosion radius
    
    this.damage = this.baseDamage;
    this.cooldown = this.baseCooldown;
    this.range = this.baseRange;
    this.aoeRadius = this.baseAoeRadius;
    
    // Grenade projectiles
    this.grenades = [];
    this.lastFireTime = 0;
    
    // Visual appearance
    this.setVisible(false); // Weapon sprite is invisible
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
   * Update grenade weapon
   */
  update(time, delta) {
    // Update active grenades
    this.grenades = this.grenades.filter(grenade => {
      if (!grenade || !grenade.active) return false;
      this.updateGrenade(grenade, time, delta);
      return grenade.active;
    });
    
    // Check if we can fire
    if (time - this.lastFireTime >= this.cooldown) {
      const target = this.findClosestTarget();
      if (target) {
        this.fireGrenade(time, target);
      }
    }
  }

  /**
   * Fire grenade at target
   */
  fireGrenade(time, target) {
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
    
    // Create grenade projectile sprite
    const grenade = this.scene.add.sprite(playerX, playerY, 'weapon');
    grenade.setTint(0x00ff00); // Green color for grenade
    grenade.setScale(0.6);
    grenade.setDepth(7);
    
    // Add physics
    this.scene.physics.add.existing(grenade);
    grenade.body.setSize(12, 12);
    
    // Calculate arc trajectory (parabolic)
    const flightTime = distance / 300; // Time to reach target (adjust speed as needed)
    const gravity = 500; // Gravity effect
    
    // Initial velocity components
    const velocityX = (dx / distance) * 300;
    const velocityY = (dy / distance) * 300 - (gravity * flightTime * 0.5);
    
    grenade.body.setVelocity(velocityX, velocityY);
    
    // Store grenade state
    grenade.startX = playerX;
    grenade.startY = playerY;
    grenade.targetX = targetX;
    grenade.targetY = targetY;
    grenade.fireTime = time;
    grenade.damage = this.damage;
    grenade.aoeRadius = this.aoeRadius;
    grenade.exploded = false;
    grenade.rotationSpeed = 0.1; // Rotation animation
    
    this.grenades.push(grenade);
    this.lastFireTime = time;
  }

  /**
   * Update grenade movement
   */
  updateGrenade(grenade, time, delta) {
    if (!grenade || !grenade.active) return;
    
    // Apply gravity
    const gravity = 500;
    grenade.body.setVelocityY(grenade.body.velocity.y + gravity * (delta / 1000));
    
    // Rotate grenade
    grenade.rotation += grenade.rotationSpeed;
    
    // Check if grenade reached target or hit ground
    const dx = grenade.x - grenade.startX;
    const dy = grenade.y - grenade.startY;
    const distanceTraveled = Math.sqrt(dx * dx + dy * dy);
    const distanceToTarget = Math.sqrt(
      Math.pow(grenade.x - grenade.targetX, 2) + 
      Math.pow(grenade.y - grenade.targetY, 2)
    );
    
    // Explode when close to target or after max flight time
    const flightTime = (time - grenade.fireTime) / 1000;
    if (distanceToTarget < 30 || flightTime > 3 || grenade.body.velocity.y > 0 && grenade.y > grenade.startY + 200) {
      this.explodeGrenade(grenade, time);
    }
  }

  /**
   * Explode grenade and damage enemies in AOE
   */
  explodeGrenade(grenade, time) {
    if (!grenade || grenade.exploded) return;
    
    grenade.exploded = true;
    const explosionX = grenade.x;
    const explosionY = grenade.y;
    
    // Find all monsters in explosion radius
    const monsterSpawner = this.scene.monsterSpawner;
    if (monsterSpawner) {
      const monsters = monsterSpawner.getMonsters();
      const hitMonsters = [];
      
      monsters.children.entries.forEach(monster => {
        if (monster && !monster.isDead) {
          const dx = monster.x - explosionX;
          const dy = monster.y - explosionY;
          const distance = Math.sqrt(dx * dx + dy * dy);
          
          if (distance <= grenade.aoeRadius) {
            // Deal damage
            monster.takeDamage(grenade.damage);
            hitMonsters.push(monster);
            
            // Apply knockback
            if (distance > 0) {
              const knockbackForce = 50;
              monster.body.setVelocity(
                (dx / distance) * knockbackForce,
                (dy / distance) * knockbackForce
              );
            }
          }
        }
      });
    }
    
    // Create visual explosion effect
    this.createExplosionEffect(explosionX, explosionY, grenade.aoeRadius);
    
    // Destroy grenade
    grenade.destroy();
  }

  /**
   * Create visual explosion effect
   */
  createExplosionEffect(x, y, radius) {
    // Create explosion container
    const container = this.scene.add.container(x, y);
    
    // Create multiple expanding circles for explosion effect
    for (let i = 0; i < 3; i++) {
      const graphics = this.scene.add.graphics();
      const color = i === 0 ? 0xff0000 : (i === 1 ? 0xff8800 : 0xffff00); // Red, orange, yellow
      const startRadius = radius * (0.3 + i * 0.2);
      
      graphics.lineStyle(4 - i, color, 1);
      graphics.strokeCircle(0, 0, startRadius);
      graphics.setDepth(7);
      
      container.add(graphics);
      
      // Animate explosion
      this.scene.tweens.add({
        targets: graphics,
        alpha: { from: 1, to: 0 },
        scaleX: { from: 1, to: 1.5 },
        scaleY: { from: 1, to: 1.5 },
        duration: 400 - (i * 50),
        delay: i * 50,
        ease: 'Power2',
        onComplete: () => {
          if (graphics && graphics.destroy) {
            graphics.destroy();
          }
        }
      });
    }
    
    // Destroy container after animation
    this.scene.time.delayedCall(500, () => {
      if (container && container.destroy) {
        container.destroy();
      }
    });
  }

  /**
   * Apply upgrade effects
   */
  applyUpgradeEffects() {
    // Calculate level-based damage increase
    const levelMultiplier = 1 + ((this.upgradeable.level - 1) * 0.2);
    this.baseDamage = 30 * levelMultiplier;

    // Apply property-specific upgrades
    const damageUpgrades = this.upgradeable.getUpgradeLevel('damage');
    const cooldownUpgrades = this.upgradeable.getUpgradeLevel('cooldown');
    const rangeUpgrades = this.upgradeable.getUpgradeLevel('range');
    const aoeRadiusUpgrades = this.upgradeable.getUpgradeLevel('aoeRadius');

    // Damage: +15% per upgrade
    const damageMultiplier = 1 + (damageUpgrades * 0.15);
    this.damage = this.baseDamage * damageMultiplier;

    // Cooldown: -10% per upgrade (multiplicative)
    const cooldownReduction = Math.pow(0.9, cooldownUpgrades);
    this.cooldown = this.baseCooldown * cooldownReduction;

    // Range: +10% per upgrade
    const rangeMultiplier = 1 + (rangeUpgrades * 0.10);
    this.range = this.baseRange * rangeMultiplier;

    // AOE Radius: +15% per upgrade
    const aoeRadiusMultiplier = 1 + (aoeRadiusUpgrades * 0.15);
    this.aoeRadius = this.baseAoeRadius * aoeRadiusMultiplier;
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
        return `Increase targeting range by 10% (Level ${currentLevel + 1})`;
      case 'aoeRadius':
        return `Increase explosion radius by 15% (Level ${currentLevel + 1})`;
      default:
        return `Upgrade ${property} (Level ${currentLevel + 1})`;
    }
  }

  /**
   * Cleanup on destroy
   */
  destroy() {
    this.grenades.forEach(grenade => {
      if (grenade && grenade.destroy) {
        grenade.destroy();
      }
    });
    this.grenades = [];
    super.destroy();
  }
}

