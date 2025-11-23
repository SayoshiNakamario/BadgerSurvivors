import Phaser from 'phaser';
import statEffectsService from '../services/StatEffectsService';

/**
 * Projectile class for weapons that fire projectiles
 */
export default class Projectile extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, direction, config = {}) {
    // Use projectile sprite if available, otherwise fallback to weapon placeholder
    const spriteKey = scene.textures.exists('projectile') ? 'projectile' : 'weapon';
    super(scene, x, y, spriteKey);
    
    // Explicitly store scene reference
    this.scene = scene;
    
    // Add to scene and enable physics
    scene.add.existing(this);
    scene.physics.add.existing(this);
    
    // Projectile properties
    this.direction = direction; // Normalized direction vector {x, y}
    this.speed = config.speed || 200;
    this.damage = config.damage || 10;
    this.pierce = config.pierce || 0; // Number of pierces remaining
    this.maxPierce = config.pierce || 0;
    this.lifespan = config.lifespan || 2000; // Time in ms before projectile expires
    this.spawnTime = scene.time.now;
    this.hitMonsters = new Set(); // Track monsters already hit (for pierce)
    
    // Set up physics
    this.body.setSize(8, 8);
    this.setDepth(7);
    
    // Set velocity
    this.setVelocity(this.direction.x * this.speed, this.direction.y * this.speed);
    
    // Visual appearance - use projectile sprite or tint weapon placeholder
    if (spriteKey === 'projectile') {
      // Use projectile sprite with animation if available
      if (scene.anims.exists('projectile-fly')) {
        this.play('projectile-fly');
      }
      this.setScale(config.scale || 0.5);
    } else {
      // Fallback: tint weapon placeholder
      this.setTint(0x00ffff); // Cyan color for projectiles
      this.setScale(0.5);
    }
  }

  update(time, delta) {
    // Safety check - ensure scene exists and projectile is active
    if (!this.scene || !this.active) {
      return;
    }
    
    // Additional check for physics - if physics is gone, projectile is invalid
    if (!this.scene.physics) {
      this.destroy();
      return;
    }
    
    // Check if projectile has expired
    if (time - this.spawnTime > this.lifespan) {
      this.destroy();
      return;
    }
    
    // Check collisions with monsters
    // Store scene reference locally to prevent issues
    const scene = this.scene;
    if (!scene || !scene.monsterSpawner) return;
    
    const monsterSpawner = scene.monsterSpawner;
    const monsters = monsterSpawner.getMonsters();
    if (monsters && monsters.children && monsters.children.entries) {
      this.checkMonsterCollisions(monsters);
    }
  }

  checkMonsterCollisions(monsters) {
    // Double-check scene exists before using it (it can become undefined during destroy)
    if (!this.scene || !this.active || !this.scene.physics) return;
    
    // Prevent damage while level up screen is active
    if (this.scene && this.scene.isLevelUpScreenActive) {
      return;
    }
    
    // Store scene reference locally to prevent issues if it's cleared during iteration
    const scene = this.scene;
    if (!scene || !scene.physics) return;
    
    monsters.children.entries.forEach(monster => {
      // Check scene again inside loop in case it was destroyed
      if (!this.scene || !this.active || !scene.physics) return;
      
      if (monster && !monster.isDead && !this.hitMonsters.has(monster)) {
        try {
          if (scene.physics.overlap(this, monster)) {
            // Hit monster - calculate final damage using StatEffectsService (strength multiplier + flat attack bonus)
            const finalDamage = statEffectsService.calculateDamageDealt(this.damage);
            monster.takeDamage(finalDamage);
            this.hitMonsters.add(monster);
            
            // Emit hit event for weapons that need it (e.g., Stick Javelin evolution)
            this.emit('hit', {
              x: this.x,
              y: this.y,
              monster: monster
            });
            
            // PRD3: Apply slow effect if projectile has slowEffect flag (Mudstorm Blaster)
            if (this.slowEffect && this.slowAmount) {
              this.applySlowEffect(monster);
            }
            
            // Apply knockback if projectile has knockbackForce
            if (this.knockbackForce) {
              this.applyKnockback(monster);
            }
            
            // Check if projectile should be destroyed (no pierce remaining)
            if (this.pierce <= 0) {
              this.destroy();
              return;
            } else {
              // Reduce pierce count
              this.pierce--;
            }
          }
        } catch (error) {
          // If overlap check fails (e.g., scene destroyed), just skip this monster
          console.warn('Error checking projectile collision:', error);
          return;
        }
      }
    });
  }

  /**
   * PRD3: Apply slow effect to monster (for Mudstorm Blaster)
   */
  applySlowEffect(monster) {
    if (!monster || monster.isDead || !this.scene) return;
    
    // Store original speed if not already stored
    if (!monster.originalSpeed) {
      monster.originalSpeed = monster.speed;
    }
    
    // Apply slow effect
    const slowMultiplier = this.slowAmount || 0.5; // Default 50% slow
    monster.speed = monster.originalSpeed * slowMultiplier;
    
    // Visual feedback - tint monster brown/muddy
    monster.setTint(0x654321); // Dark brown/mud color
    
    // Restore speed after 3 seconds
    this.scene.time.delayedCall(3000, () => {
      if (monster && !monster.isDead && monster.originalSpeed !== undefined) {
        monster.speed = monster.originalSpeed;
        monster.clearTint();
        monster.originalSpeed = undefined; // Clean up
      }
    });
  }
  
  /**
   * Apply knockback effect to monster
   */
  applyKnockback(monster) {
    if (!monster || monster.isDead || !this.scene || !this.scene.physics) return;
    
    // Calculate knockback direction (away from projectile)
    const dx = monster.x - this.x;
    const dy = monster.y - this.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance === 0) return;
    
    // Normalize direction
    const knockbackX = (dx / distance) * this.knockbackForce;
    const knockbackY = (dy / distance) * this.knockbackForce;
    
    // Apply knockback velocity
    monster.setVelocity(
      monster.body.velocity.x + knockbackX,
      monster.body.velocity.y + knockbackY
    );
  }

  destroy() {
    // Clean up
    this.hitMonsters.clear();
    super.destroy();
  }
}

