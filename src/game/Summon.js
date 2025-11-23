import Phaser from 'phaser';

/**
 * Base class for all summons (AI-controlled allies)
 */
export default class Summon extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, spriteKey = 'monster') {
    // Use sprite key if available, otherwise fallback to monster placeholder
    const textureKey = scene.textures.exists(spriteKey) ? spriteKey : 'monster';
    super(scene, x, y, textureKey);
    
    // Add to scene and enable physics
    scene.add.existing(this);
    scene.physics.add.existing(this);
    
    // Summon properties
    this.maxHealth = 100;
    this.health = this.maxHealth;
    this.damage = 10;
    this.speed = 100;
    this.isDead = false;
    this.target = null; // Current target monster
    
    // Set up physics
    this.body.setSize(20, 20);
    this.setDepth(6); // Render above ground but below player
    
    // Visual appearance
    this.setTint(0x00ff00); // Green tint for summons (to distinguish from monsters)
    this.setScale(0.8);
  }
  
  /**
   * Update summon behavior
   * @param {number} time - Current time
   * @param {number} delta - Time delta
   * @param {Phaser.GameObjects.Group} monsters - Group of monsters
   */
  update(time, delta, monsters) {
    if (this.isDead || !this.active) return;
    
    // Find nearest monster
    this.findNearestTarget(monsters);
    
    // Move toward target or wander
    if (this.target && !this.target.isDead) {
      this.moveTowardTarget(delta);
    } else {
      this.wander(delta);
    }
    
    // Check collisions with monsters
    this.checkMonsterCollisions(monsters);
  }
  
  /**
   * Find nearest monster target
   */
  findNearestTarget(monsters) {
    if (!monsters || !monsters.children) return;
    
    let nearestMonster = null;
    let nearestDistance = Infinity;
    const maxRange = 300; // Max targeting range
    
    monsters.children.entries.forEach(monster => {
      if (monster && !monster.isDead) {
        const dx = monster.x - this.x;
        const dy = monster.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < nearestDistance && distance < maxRange) {
          nearestDistance = distance;
          nearestMonster = monster;
        }
      }
    });
    
    this.target = nearestMonster;
  }
  
  /**
   * Move toward target
   */
  moveTowardTarget(delta) {
    if (!this.target || this.target.isDead) return;
    
    const dx = this.target.x - this.x;
    const dy = this.target.y - this.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance > 0) {
      const directionX = (dx / distance) * this.speed;
      const directionY = (dy / distance) * this.speed;
      this.body.setVelocity(directionX, directionY);
    }
  }
  
  /**
   * Wander randomly
   */
  wander(delta) {
    // Slow random movement
    this.body.setVelocity(
      (Math.random() - 0.5) * this.speed * 0.3,
      (Math.random() - 0.5) * this.speed * 0.3
    );
  }
  
  /**
   * Check collisions with monsters
   */
  checkMonsterCollisions(monsters) {
    if (!monsters || !monsters.children || !this.scene || !this.scene.physics) return;
    
    monsters.children.entries.forEach(monster => {
      if (monster && !monster.isDead && !this.isDead) {
        if (this.scene.physics.overlap(this, monster)) {
          this.onCollision(monster);
        }
      }
    });
  }
  
  /**
   * Handle collision with monster
   */
  onCollision(monster) {
    if (!monster || monster.isDead || this.isDead) return;
    
    // Deal damage to monster
    monster.takeDamage(this.damage);
    
    // Take damage from monster (contact damage)
    if (monster.damage) {
      this.takeDamage(monster.damage);
    }
  }
  
  /**
   * Take damage
   */
  takeDamage(amount) {
    if (this.isDead) return;
    
    this.health -= amount;
    
    // Visual feedback
    this.setTint(0xff0000);
    this.scene.time.delayedCall(100, () => {
      if (!this.isDead) {
        this.setTint(0x00ff00); // Restore green tint
      }
    });
    
    // Check if dead
    if (this.health <= 0) {
      this.health = 0;
      this.die();
    }
  }
  
  /**
   * Die
   */
  die() {
    if (this.isDead) return;
    
    this.isDead = true;
    this.setVelocity(0, 0);
    this.setTint(0x666666);
    
    // Fade out and destroy
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      duration: 500,
      onComplete: () => {
        this.destroy();
      }
    });
  }
  
  /**
   * Mark for removal (for duration-based summons)
   */
  markForRemoval() {
    this.isDead = true;
    // Will be cleaned up by SummonManager
  }
}

