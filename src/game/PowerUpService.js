/**
 * PowerUpService - Manages power-up state and active effects
 */

import { powerUps } from './PowerUps';

class PowerUpService {
  constructor() {
    this.unlockedPowerUps = this.loadUnlockedPowerUps();
  }

  /**
   * Load unlocked power-ups from localStorage
   * @returns {object} Object mapping power-up IDs to their levels
   */
  loadUnlockedPowerUps() {
    try {
      const saved = localStorage.getItem('badgerSurvivors_powerUps');
      return saved ? JSON.parse(saved) : {};
    } catch (error) {
      console.error('Error loading power-ups:', error);
      return {};
    }
  }

  /**
   * Save power-ups to localStorage
   */
  savePowerUps() {
    try {
      localStorage.setItem('badgerSurvivors_powerUps', JSON.stringify(this.unlockedPowerUps));
    } catch (error) {
      console.error('Error saving power-ups:', error);
    }
  }

  /**
   * Get the current level of a power-up
   * @param {number} powerUpId - Power-up ID
   * @returns {number} Current level (0 if not unlocked)
   */
  getPowerUpLevel(powerUpId) {
    return this.unlockedPowerUps[powerUpId] || 0;
  }

  /**
   * Unlock or level up a power-up
   * @param {number} powerUpId - Power-up ID
   * @returns {boolean} True if successful, false otherwise
   */
  unlockPowerUp(powerUpId) {
    // Check if power-up exists
    const powerUp = powerUps.find(p => p.id === powerUpId);
    if (!powerUp) {
      console.error('Power-up not found:', powerUpId);
      return false;
    }

    // Get current level
    const currentLevel = this.getPowerUpLevel(powerUpId);

    // Check if already at max level
    if (currentLevel >= powerUp.maxLevel) {
      console.log('Power-up already at max level:', powerUpId);
      return false;
    }

    // Unlock or level up
    this.unlockedPowerUps[powerUpId] = currentLevel + 1;
    this.savePowerUps();
    return true;
  }

  /**
   * Get all power-ups with their current state
   * @returns {array} Array of power-ups with current level and unlock status
   */
  getAllPowerUps() {
    return powerUps.map(powerUp => ({
      ...powerUp,
      currentLevel: this.getPowerUpLevel(powerUp.id),
      isUnlocked: this.getPowerUpLevel(powerUp.id) > 0,
      isMaxLevel: this.getPowerUpLevel(powerUp.id) >= powerUp.maxLevel
    }));
  }

  /**
   * Get all active power-up effects combined
   * @returns {object} Object containing all effect multipliers
   */
  getActiveEffects() {
    // Initialize effects with base values
    const effects = {
      damageMultiplier: 1.0,
      healthMultiplier: 1.0,
      cooldownMultiplier: 1.0,
      speedMultiplier: 1.0,
      rangeMultiplier: 1.0
    };

    // Calculate combined effects of all unlocked power-ups
    powerUps.forEach(powerUp => {
      const level = this.getPowerUpLevel(powerUp.id);
      if (level > 0) {
        // Apply effect based on level
        Object.keys(powerUp.effect).forEach(key => {
          const baseEffect = powerUp.effect[key];
          // For multipliers, compound the effect (e.g., 1.1^level)
          // For additive effects, multiply by level
          const effectValue = key.includes('Multiplier')
            ? Math.pow(baseEffect, level) // Compound multipliers
            : baseEffect * level; // Stack additive effects

          effects[key] = effects[key] * effectValue;
        });
      }
    });

    return effects;
  }

  /**
   * Reset all effects (for testing or new game)
   */
  resetEffects() {
    this.unlockedPowerUps = {};
    this.savePowerUps();
  }

  /**
   * Get currency (placeholder - will be connected to game currency system later)
   * @returns {number} Available currency
   */
  getCurrency() {
    // Placeholder - in a real implementation, this would come from game state
    const saved = localStorage.getItem('badgerSurvivors_currency');
    return saved ? parseInt(saved, 10) : 0;
  }

  /**
   * Set currency (placeholder)
   * @param {number} amount - Currency amount
   */
  setCurrency(amount) {
    localStorage.setItem('badgerSurvivors_currency', amount.toString());
  }

  /**
   * Add currency
   * @param {number} amount - Amount to add
   */
  addCurrency(amount) {
    const current = this.getCurrency();
    this.setCurrency(current + amount);
  }

  /**
   * Spend currency
   * @param {number} amount - Amount to spend
   * @returns {boolean} True if successful, false if insufficient funds
   */
  spendCurrency(amount) {
    const current = this.getCurrency();
    if (current >= amount) {
      this.setCurrency(current - amount);
      return true;
    }
    return false;
  }
}

// Export singleton instance
const powerUpService = new PowerUpService();
export default powerUpService;

