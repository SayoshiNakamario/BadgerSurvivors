import Summon from './Summon';

/**
 * Beetle Summon - AI-controlled beetle ally for Beetle Brigade weapon
 */
export default class BeetleSummon extends Summon {
  constructor(scene, x, y, config = {}) {
    // Use beetle sprite if available, otherwise fallback to monster
    const spriteKey = scene.textures.exists('beetle') ? 'beetle' : 'monster';
    super(scene, x, y, spriteKey);
    
    // Beetle-specific properties
    this.maxHealth = config.health || 30; // 3x basic monster health (basic monster has 10)
    this.health = this.maxHealth;
    this.damage = config.damage || 15; // Medium damage
    this.speed = config.speed || 120;
    this.duration = config.duration || 8000; // 8 seconds default
    this.isPermanent = config.isPermanent || false;
    
    // Time tracking
    this.spawnTime = scene.time.now;
    this.timeAlive = 0;
    
    // Visual appearance - darker green/brown for beetles
    this.setTint(0x228B22); // Forest green color for beetles
    this.setScale(0.9);
    
    // Health bar (optional visual indicator)
    this.healthBar = null;
    this.createHealthBar();
  }
  
  /**
   * Create health bar visual
   */
  createHealthBar() {
    if (!this.scene) return;
    
    // Create small health bar above beetle
    const barWidth = 20;
    const barHeight = 3;
    
    this.healthBar = this.scene.add.graphics();
    this.updateHealthBar();
  }
  
  /**
   * Update health bar visual
   */
  updateHealthBar() {
    if (!this.healthBar || !this.active) return;
    
    this.healthBar.clear();
    
    const barWidth = 20;
    const barHeight = 3;
    const barX = this.x - barWidth / 2;
    const barY = this.y - 20; // Above beetle
    
    // Background
    this.healthBar.fillStyle(0x000000, 0.5);
    this.healthBar.fillRect(barX, barY, barWidth, barHeight);
    
    // Health fill
    const healthPercentage = this.health / this.maxHealth;
    const healthColor = healthPercentage > 0.5 ? 0x00ff00 : healthPercentage > 0.25 ? 0xffff00 : 0xff0000;
    this.healthBar.fillStyle(healthColor, 1);
    this.healthBar.fillRect(barX, barY, barWidth * healthPercentage, barHeight);
  }
  
  /**
   * Update beetle summon
   */
  update(time, delta, monsters) {
    if (this.isDead || !this.active) return;
    
    // Update time alive
    if (!this.isPermanent) {
      this.timeAlive += delta;
      if (this.timeAlive >= this.duration) {
        this.markForRemoval();
        return;
      }
    }
    
    // Call parent update
    super.update(time, delta, monsters);
    
    // Update health bar position
    if (this.healthBar) {
      this.updateHealthBar();
    }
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
      
      // Update health bar
      this.updateHealthBar();
    }
  }
  
  /**
   * Take damage
   */
  takeDamage(amount) {
    super.takeDamage(amount);
    
    // Update health bar
    if (this.healthBar) {
      this.updateHealthBar();
    }
  }
  
  /**
   * Die
   */
  die() {
    // Clean up health bar
    if (this.healthBar) {
      this.healthBar.destroy();
      this.healthBar = null;
    }
    
    super.die();
  }
  
  /**
   * Mark for removal
   */
  markForRemoval() {
    // Fade out before removal
    if (this.scene && this.active) {
      this.scene.tweens.add({
        targets: this,
        alpha: 0,
        duration: 500,
        onComplete: () => {
          this.isDead = true;
          if (this.healthBar) {
            this.healthBar.destroy();
            this.healthBar = null;
          }
          this.destroy();
        }
      });
    } else {
      this.isDead = true;
    }
  }
  
  /**
   * Set permanent (for evolution)
   */
  setPermanent() {
    this.isPermanent = true;
    this.duration = Infinity; // Never despawn
  }
}

