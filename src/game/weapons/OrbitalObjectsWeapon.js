import AOEWeapon from './AOEWeapon';
import UpgradeableEntity from '../UpgradeableEntity';

/**
 * Orbital Objects Weapon - Objects that orbit around player and damage on contact
 */
export default class OrbitalObjectsWeapon extends AOEWeapon {
  constructor(scene, x, y) {
    super(scene, x, y, 'orbital-objects', {
      radius: 80, // Orbit radius
      effectType: 'damage',
      upgradeableProperties: ['damage', 'objectCount', 'rotationSpeed', 'stunChance']
    });
    
    // Override upgradeable to include orbital-specific properties
    this.upgradeable = new UpgradeableEntity({
      upgradeableProperties: ['damage', 'objectCount', 'rotationSpeed', 'stunChance']
    });
    
    const weaponRef = this;
    this.upgradeable.applyUpgradeEffects = function() {
      weaponRef.applyUpgradeEffects();
    };
    this.upgradeable.getUpgradeDescription = function(property) {
      return weaponRef.getUpgradeDescription(property);
    };
    
    // Orbital-specific properties
    this.baseDamage = 20;
    this.baseCooldown = 0; // No cooldown, continuous rotation
    this.damage = this.baseDamage;
    this.cooldown = this.baseCooldown;
    this.objectCount = 1;
    this.baseRotationSpeed = 1; // Rotations per second
    this.rotationSpeed = this.baseRotationSpeed;
    this.stunChance = 0; // Percentage chance to stun
    this.orbitRadius = 80;
    this.baseOrbitRadius = 80;
    
    // Orbital objects
    this.orbitals = [];
    this.orbitalSprites = []; // Visual representations (sprites or graphics)
    this.createOrbitals();
  }

  /**
   * Create orbital objects
   */
  createOrbitals() {
    this.orbitals = [];
    this.orbitalSprites = [];
    
    // Use orbital-projectile sprite if available, otherwise use graphics
    const useSprites = this.scene.textures.exists('orbital-projectile');
    
    for (let i = 0; i < this.objectCount; i++) {
      const angle = (i / this.objectCount) * Math.PI * 2;
      this.orbitals.push({
        angle: angle,
        lastHitTime: 0,
        hitCooldown: 500 // 0.5 seconds between hits from same orbital
      });
      
      if (useSprites) {
        // Create sprite representation
        const sprite = this.scene.add.sprite(0, 0, 'orbital-projectile');
        sprite.setDepth(7);
        sprite.setScale(1);
        // Play animation if available
        if (this.scene.anims.exists('orbital-projectile')) {
          sprite.play('orbital-projectile');
        }
        this.orbitalSprites.push(sprite);
      } else {
        // Fallback: create visual representation (circle graphics)
        const graphics = this.scene.add.graphics();
        graphics.fillStyle(0xffaa00, 1); // Orange color
        graphics.fillCircle(0, 0, 12); // 12 pixel radius
        graphics.setDepth(7);
        this.orbitalSprites.push(graphics);
      }
    }
  }

  /**
   * Update orbital weapon
   */
  update(time, delta) {
    super.update(time, delta);
    
    if (!this.scene || !this.scene.player || this.scene.player.isDead) {
      return;
    }
    
    const playerX = this.scene.player.x;
    const playerY = this.scene.player.y;
    
    // Calculate angle change based on rotation speed
    // Ensure delta is valid (default to 16ms for ~60fps if not provided)
    const deltaMs = delta || 16;
    const deltaSeconds = deltaMs / 1000;
    const angleChange = deltaSeconds * this.rotationSpeed * Math.PI * 2;
    
    // Update each orbital
    this.orbitals.forEach((orbital, index) => {
      // Update angle continuously (don't wrap to prevent angle jumps)
      orbital.angle += angleChange;
      // Normalize angle to 0-2π range for calculations, but keep full value for smooth rotation
      const normalizedAngle = ((orbital.angle % (Math.PI * 2)) + (Math.PI * 2)) % (Math.PI * 2);
      
      // Calculate orbital position using normalized angle
      // This ensures smooth circular motion even as player moves
      const orbitalX = playerX + Math.cos(normalizedAngle) * this.orbitRadius;
      const orbitalY = playerY + Math.sin(normalizedAngle) * this.orbitRadius;
      
      // Update visual representation (sprite or graphics)
      const visual = this.orbitalSprites[index];
      if (visual) {
        // Use setPosition for sprites to ensure physics body updates correctly
        if (visual.setPosition) {
          visual.setPosition(orbitalX, orbitalY);
        } else {
          // For graphics objects, set position directly
          visual.x = orbitalX;
          visual.y = orbitalY;
          // Redraw graphics at new position (relative to its own position)
          if (visual.clear && visual.fillCircle) {
            visual.clear();
            visual.fillStyle(0xffaa00, 1);
            // Draw circle at (0, 0) relative to graphics position
            visual.fillCircle(0, 0, 12);
          }
        }
      }
      
      // Check for monster collisions
      const hitRadius = 20; // Hit detection radius around orbital
      const hitMonsters = this.findMonstersInRadius(orbitalX, orbitalY, hitRadius);
      
      hitMonsters.forEach(monster => {
        // Check if this orbital can hit this monster (cooldown)
        if (time - orbital.lastHitTime > orbital.hitCooldown) {
          monster.takeDamage(this.damage);
          orbital.lastHitTime = time;
          
          // Apply stun effect if upgraded
          if (this.stunChance > 0 && Math.random() < this.stunChance / 100) {
            this.applyStunEffect(monster);
          }
        }
      });
    });
  }

  /**
   * Apply stun effect to monster
   */
  applyStunEffect(monster) {
    if (!monster || monster.isDead) return;
    
    // Stop monster movement temporarily
    const originalVelocity = { x: monster.body.velocity.x, y: monster.body.velocity.y };
    monster.setVelocity(0, 0);
    
    // Visual feedback
    monster.setTint(0xffff00); // Yellow tint
    
    // Restore after 2 seconds
    this.scene.time.delayedCall(2000, () => {
      if (monster && !monster.isDead) {
        monster.clearTint();
        // Don't restore velocity - let monster AI handle it
      }
    });
  }

  /**
   * Apply upgrade effects
   */
  applyUpgradeEffects() {
    // Apply base damage upgrades
    const damageUpgrades = this.upgradeable.getUpgradeLevel('damage');
    const damageMultiplier = 1 + (damageUpgrades * 0.15);
    this.damage = this.baseDamage * damageMultiplier;
    
    // Handle object count upgrades
    const objectCountUpgrades = this.upgradeable.getUpgradeLevel('objectCount');
    const newObjectCount = 1 + objectCountUpgrades; // Start with 1, add more with upgrades
    
    if (newObjectCount !== this.objectCount) {
      // Clean up old visuals
      this.orbitalSprites.forEach(visual => {
        if (visual) visual.destroy();
      });
      
      this.objectCount = newObjectCount;
      this.createOrbitals();
    }
    
    // Handle rotation speed upgrades
    const rotationSpeedUpgrades = this.upgradeable.getUpgradeLevel('rotationSpeed');
    if (rotationSpeedUpgrades > 0) {
      this.rotationSpeed = this.baseRotationSpeed * (1 + rotationSpeedUpgrades * 0.2); // 20% increase per upgrade
    }
    
    // Handle stun chance upgrades
    const stunChanceUpgrades = this.upgradeable.getUpgradeLevel('stunChance');
    if (stunChanceUpgrades > 0) {
      // First upgrade adds 5%, subsequent upgrades add 3%
      this.stunChance = 5 + (stunChanceUpgrades - 1) * 3;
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
      case 'objectCount':
        return `Add orbital object (Level ${currentLevel + 1})`;
      case 'rotationSpeed':
        return `Increase rotation speed by 20% (Level ${currentLevel + 1})`;
      case 'stunChance':
        if (currentLevel === 0) {
          return `Add 5% stun chance (Level 1)`;
        } else {
          return `Increase stun chance by 3% (Level ${currentLevel + 1})`;
        }
      default:
        return `Upgrade ${property} (Level ${currentLevel + 1})`;
    }
  }

  /**
   * Cleanup when weapon is destroyed
   */
  destroy() {
    // Clean up orbital visuals
    this.orbitalSprites.forEach(visual => {
      if (visual) visual.destroy();
    });
    this.orbitalSprites = [];
    
    super.destroy();
  }
}

