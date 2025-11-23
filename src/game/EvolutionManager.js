/**
 * EvolutionManager - Manages weapon evolution system
 * Checks evolution conditions and triggers evolution when weapons meet requirements
 */
export default class EvolutionManager {
  constructor(scene) {
    this.scene = scene;
    this.weapons = []; // Track registered weapons
    this.evolutionCheckCooldown = 1000; // Check every second
    this.lastCheckTime = 0;
  }
  
  /**
   * Register a weapon for evolution tracking
   * @param {Weapon} weapon - Weapon to track
   */
  registerWeapon(weapon) {
    if (weapon && !this.weapons.includes(weapon)) {
      this.weapons.push(weapon);
    }
  }
  
  /**
   * Unregister a weapon (when destroyed)
   * @param {Weapon} weapon - Weapon to remove
   */
  unregisterWeapon(weapon) {
    const index = this.weapons.indexOf(weapon);
    if (index !== -1) {
      this.weapons.splice(index, 1);
    }
  }
  
  /**
   * Update evolution manager - check for evolution conditions
   * @param {number} time - Current time
   */
  update(time) {
    // Throttle evolution checks to avoid performance issues
    if (time - this.lastCheckTime < this.evolutionCheckCooldown) {
      return;
    }
    
    this.lastCheckTime = time;
    this.checkEvolutionConditions();
  }
  
  /**
   * Check evolution conditions for all registered weapons
   */
  checkEvolutionConditions() {
    this.weapons.forEach(weapon => {
      if (!weapon || weapon.isDead) return;
      
      // Check if weapon can evolve
      if (!weapon.isEvolved && this.canEvolve(weapon)) {
        this.evolveWeapon(weapon);
      }
    });
  }
  
  /**
   * Check if a weapon can evolve
   * @param {Weapon} weapon - Weapon to check
   * @returns {boolean} True if weapon can evolve
   */
  canEvolve(weapon) {
    if (!weapon) return false;
    
    // Use weapon's own canEvolve method if available
    if (weapon.canEvolve && typeof weapon.canEvolve === 'function') {
      return weapon.canEvolve();
    }
    
    // Default evolution condition: level >= maxLevel (level 10)
    if (weapon.level && weapon.maxLevel) {
      return weapon.level >= weapon.maxLevel;
    }
    
    return false;
  }
  
  /**
   * Check if weapon has high-level upgrades (for alternative evolution conditions)
   * @param {Weapon} weapon - Weapon to check
   * @returns {boolean} True if weapon has at least one upgrade at level 5+
   */
  hasHighLevelUpgrade(weapon) {
    if (!weapon || !weapon.upgrades) return false;
    
    // Check if weapon has upgrades Map
    if (weapon.upgrades instanceof Map) {
      for (const [upgradeType, level] of weapon.upgrades.entries()) {
        if (level >= 5) {
          return true;
        }
      }
    }
    
    return false;
  }
  
  /**
   * Evolve a weapon
   * @param {Weapon} weapon - Weapon to evolve
   */
  evolveWeapon(weapon) {
    if (!weapon || weapon.isEvolved) return;
    
    // Trigger weapon evolution (weapon handles its own evolution logic)
    const success = weapon.evolve();
    
    if (success) {
      // Create visual effects
      this.createEvolutionEffects(weapon);
      
      // Notify player of evolution
      this.notifyEvolution(weapon);
    }
  }
  
  /**
   * Create visual effects for evolution
   * @param {Weapon} weapon - Evolved weapon
   */
  createEvolutionEffects(weapon) {
    if (!this.scene || !this.scene.player) return;
    
    const playerX = this.scene.player.x;
    const playerY = this.scene.player.y;
    
    // Create particle burst effect
    for (let i = 0; i < 30; i++) {
      const angle = (Math.PI * 2 * i) / 30;
      const distance = 60 + Math.random() * 40;
      const particle = this.scene.add.circle(playerX, playerY, 4, 0xff00ff, 1).setDepth(99);
      
      this.scene.tweens.add({
        targets: particle,
        x: playerX + Math.cos(angle) * distance,
        y: playerY + Math.sin(angle) * distance,
        alpha: 0,
        scale: 0,
        duration: 1000 + Math.random() * 500,
        ease: 'Power2',
        onComplete: () => {
          particle.destroy();
        }
      });
    }
    
    // Create pulsing circle effect
    const pulseCircle = this.scene.add.circle(playerX, playerY, 30, 0xff00ff, 0.5).setDepth(98);
    this.scene.tweens.add({
      targets: pulseCircle,
      scaleX: 4,
      scaleY: 4,
      alpha: 0,
      duration: 1000,
      ease: 'Power2',
      onComplete: () => {
        pulseCircle.destroy();
      }
    });
  }
  
  /**
   * Notify player of weapon evolution
   * @param {Weapon} weapon - Evolved weapon
   */
  notifyEvolution(weapon) {
    if (!this.scene) return;
    
    const evolutionName = weapon.getEvolutionName ? weapon.getEvolutionName() : `${weapon.weaponType} Evolved!`;
    
    // Emit event for UI notification (handled by GameScene)
    this.scene.events.emit('weaponEvolved', {
      weapon: weapon,
      weaponType: weapon.weaponType,
      evolutionName: evolutionName
    });
    
    // Also emit to level-up notification system if available
    if (this.scene.experienceSystem && this.scene.experienceSystem.levelUpNotification) {
      this.scene.experienceSystem.levelUpNotification.addNotification({
        weaponName: evolutionName,
        level: 'EVOLVED'
      });
    }
  }
  
  /**
   * Get evolution progress for a weapon (0.0 to 1.0)
   * @param {Weapon} weapon - Weapon to check
   * @returns {number} Evolution progress (0.0 to 1.0)
   */
  getEvolutionProgress(weapon) {
    if (!weapon || weapon.isEvolved) return 1.0;
    
    if (weapon.level && weapon.maxLevel) {
      return weapon.level / weapon.maxLevel;
    }
    
    return 0.0;
  }
  
  /**
   * Check if weapon is close to evolution (for UI indicators)
   * @param {Weapon} weapon - Weapon to check
   * @returns {boolean} True if weapon is close to evolution
   */
  isCloseToEvolution(weapon) {
    if (!weapon || weapon.isEvolved) return false;
    
    const progress = this.getEvolutionProgress(weapon);
    return progress >= 0.8; // 80% or more toward evolution
  }
  
  /**
   * Clear all registered weapons
   */
  clear() {
    this.weapons = [];
  }
  
  /**
   * Destroy evolution manager
   */
  destroy() {
    this.clear();
  }
}

