import AOEWeapon from './AOEWeapon';
import UpgradeableEntity from '../UpgradeableEntity';

/**
 * Pulse Circle Weapon - Pulses every second, damaging monsters in radius
 */
export default class PulseCircleWeapon extends AOEWeapon {
  constructor(scene, x, y) {
    super(scene, x, y, 'pulse-circle', {
      radius: 100,
      effectType: 'damage',
      upgradeableProperties: ['damage', 'cooldown', 'radius', 'slowEffect']
    });
    
    // Override upgradeable to include slowEffect
    this.upgradeable = new UpgradeableEntity({
      upgradeableProperties: ['damage', 'cooldown', 'radius', 'slowEffect']
    });
    
    const weaponRef = this;
    this.upgradeable.applyUpgradeEffects = function() {
      weaponRef.applyUpgradeEffects();
    };
    this.upgradeable.getUpgradeDescription = function(property) {
      return weaponRef.getUpgradeDescription(property);
    };
    
    // Pulse-specific properties
    this.baseDamage = 15;
    this.baseCooldown = 1000; // 1 second
    this.damage = this.baseDamage;
    this.cooldown = this.baseCooldown;
    this.slowEffect = 0; // Percentage slow effect
    this.pulseGraphics = null; // Visual effect
    
    // Initialize lastActivationTime to allow immediate first pulse
    this.lastActivationTime = 0;
  }

  /**
   * Update pulse weapon
   */
  update(time, delta) {
    // Don't call super.update() - handle everything ourselves to prevent base Weapon interference
    this.lastUpdateTime = time || 0;
    
    if (!this.scene || !this.scene.player || this.scene.player.isDead) return;
    
    // Don't update if weapon manager is paused (e.g., during upgrade screen)
    if (this.scene.weaponManager && this.scene.weaponManager.paused) {
      return;
    }
    
    const playerX = this.scene.player.x;
    const playerY = this.scene.player.y;
    
    // CRITICAL: Lock weapon sprite to player position EVERY FRAME
    // Set both sprite position and body position directly
    this.x = playerX;
    this.y = playerY;
    if (this.body) {
      this.body.x = playerX;
      this.body.y = playerY;
      this.body.setVelocity(0, 0);
      // Ensure body doesn't move
      this.body.moves = false;
    }
    
    // Ensure isActive stays false so base Weapon.update() never runs
    this.isActive = false;
    
    // Check cooldown
    if (this.canActivate(time)) {
      this.lastActivationTime = time;
      
      // Find all monsters in radius
      const monstersInRadius = this.findMonstersInRadius(playerX, playerY, this.radius);
      
      // Apply damage and effects
      monstersInRadius.forEach(monster => {
        monster.takeDamage(this.damage);
        
        // Apply slow effect if upgraded
        if (this.slowEffect > 0) {
          this.applySlowEffect(monster);
        }
      });
      
      // Create visual pulse effect
      this.createPulseEffect(playerX, playerY);
    }
  }

  /**
   * Apply slow effect to monster
   */
  applySlowEffect(monster) {
    if (!monster || monster.isDead) return;
    
    // Reduce monster speed temporarily
    const originalSpeed = monster.speed;
    const slowMultiplier = 1 - (this.slowEffect / 100);
    monster.speed = originalSpeed * slowMultiplier;
    
    // Restore speed after 2 seconds
    this.scene.time.delayedCall(2000, () => {
      if (monster && !monster.isDead) {
        monster.speed = originalSpeed;
      }
    });
  }

  /**
   * Create visual pulse effect
   */
  createPulseEffect(centerX, centerY) {
    // Create circle graphic - use a container to properly handle scaling
    const container = this.scene.add.container(centerX, centerY);
    const graphics = this.scene.add.graphics();
    
    // Draw circle at origin matching the damage radius exactly
    // The visual should match the damage radius, so we draw at full radius
    graphics.lineStyle(3, 0x00ffff, 1); // Cyan color
    graphics.strokeCircle(0, 0, this.radius);
    graphics.setDepth(7);
    
    // Add graphics to container
    container.add(graphics);
    container.setDepth(7);
    
    // Set initial alpha
    container.setAlpha(1);
    
    // Animate pulse - slight expansion (1.1x) to show pulse effect, but keep it close to damage radius
    // This way the visual matches the damage radius more closely
    this.scene.tweens.add({
      targets: container,
      alpha: { from: 1, to: 0 },
      scaleX: { from: 1, to: 1.1 }, // Reduced from 1.5 to 1.1 to match damage radius better
      scaleY: { from: 1, to: 1.1 },
      duration: 300,
      ease: 'Power2',
      onComplete: () => {
        if (container && container.destroy) {
          container.destroy();
        }
      }
    });
  }

  /**
   * Apply upgrade effects
   */
  applyUpgradeEffects() {
    super.applyUpgradeEffects();
    
    // Apply slow effect upgrades
    const slowUpgrades = this.upgradeable.getUpgradeLevel('slowEffect');
    if (slowUpgrades > 0) {
      // First upgrade adds 10%, subsequent upgrades add 5%
      this.slowEffect = 10 + (slowUpgrades - 1) * 5;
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
      case 'radius':
        return `Increase radius by 20% (Level ${currentLevel + 1})`;
      case 'slowEffect':
        if (currentLevel === 0) {
          return `Add 10% slow effect (Level 1)`;
        } else {
          return `Increase slow effect by 5% (Level ${currentLevel + 1})`;
        }
      default:
        return `Upgrade ${property} (Level ${currentLevel + 1})`;
    }
  }
}

