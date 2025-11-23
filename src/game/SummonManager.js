import Summon from './Summon';

/**
 * Manages all active summons in the game
 */
export default class SummonManager {
  constructor(scene) {
    this.scene = scene;
    this.summons = []; // Array of active summons
  }
  
  /**
   * Add a summon
   * @param {Summon} summon - The summon to add
   */
  addSummon(summon) {
    if (summon && !this.summons.includes(summon)) {
      this.summons.push(summon);
    }
  }
  
  /**
   * Remove a summon
   * @param {Summon} summon - The summon to remove
   */
  removeSummon(summon) {
    const index = this.summons.indexOf(summon);
    if (index !== -1) {
      this.summons.splice(index, 1);
    }
  }
  
  /**
   * Update all summons
   * @param {number} time - Current time
   * @param {number} delta - Time delta
   * @param {Phaser.GameObjects.Group} monsters - Group of monsters
   */
  updateSummons(time, delta, monsters) {
    // Clean up dead summons
    this.summons = this.summons.filter(summon => {
      if (!summon || !summon.active || summon.isDead) {
        if (summon && summon.destroy) {
          summon.destroy();
        }
        return false;
      }
      return true;
    });
    
    // Update active summons
    this.summons.forEach(summon => {
      if (summon && summon.update) {
        summon.update(time, delta, monsters);
      }
    });
  }
  
  /**
   * Check collisions between summons and monsters
   * @param {Phaser.GameObjects.Group} monsters - Group of monsters
   */
  checkCollisions(monsters) {
    // Collisions are handled in Summon.update() and Summon.onCollision()
    // This method is kept for potential future use
  }
  
  /**
   * Get all active summons
   * @returns {Array<Summon>} Array of active summons
   */
  getSummons() {
    return this.summons.filter(summon => summon && !summon.isDead);
  }
  
  /**
   * Get number of active summons
   * @returns {number} Number of active summons
   */
  getSummonCount() {
    return this.getSummons().length;
  }
  
  /**
   * Clear all summons
   */
  clear() {
    this.summons.forEach(summon => {
      if (summon && summon.destroy) {
        summon.destroy();
      }
    });
    this.summons = [];
  }
  
  /**
   * Cleanup when manager is destroyed
   */
  destroy() {
    this.clear();
  }
}

