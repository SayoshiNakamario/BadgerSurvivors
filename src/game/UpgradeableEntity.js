/**
 * UpgradeableEntity - Base class for weapons and items that can be upgraded
 * Implements the upgrade tracking system with max 10 upgrades per entity
 */

export default class UpgradeableEntity {
  constructor(baseConfig) {
    this.baseConfig = baseConfig;
    this.level = 1;
    this.totalUpgrades = 0;
    this.maxUpgrades = 10;
    this.upgradeableProperties = baseConfig.upgradeableProperties || [];
    this.upgrades = {};
    
    // Initialize upgrade tracking for each property
    this.upgradeableProperties.forEach(prop => {
      this.upgrades[prop] = 0;
    });
  }

  /**
   * Check if entity can be upgraded further
   * @returns {boolean} True if can upgrade
   */
  canUpgrade() {
    return this.totalUpgrades < this.maxUpgrades;
  }

  /**
   * Upgrade a specific property
   * @param {string} property - Property to upgrade
   * @returns {boolean} True if upgrade successful
   */
  upgrade(property) {
    if (!this.canUpgrade()) {
      return false;
    }
    
    if (!this.upgradeableProperties.includes(property)) {
      return false;
    }

    this.upgrades[property]++;
    this.totalUpgrades++;
    this.level++;

    // Apply upgrade effects (implemented by subclasses)
    this.applyUpgradeEffects();

    return true;
  }

  /**
   * Apply upgrade effects - to be implemented by subclasses
   */
  applyUpgradeEffects() {
    // Override in subclasses
  }

  /**
   * Get available upgrade options for this entity
   * @returns {array} Array of upgrade options
   */
  getAvailableUpgrades() {
    if (!this.canUpgrade()) {
      return [];
    }

    return this.upgradeableProperties.map(prop => ({
      property: prop,
      currentLevel: this.upgrades[prop],
      description: this.getUpgradeDescription(prop)
    }));
  }

  /**
   * Get upgrade description for a property - to be implemented by subclasses
   * @param {string} property - Property name
   * @returns {string} Description of upgrade effect
   */
  getUpgradeDescription(property) {
    return `Upgrade ${property}`;
  }

  /**
   * Get upgrade level for a specific property
   * @param {string} property - Property name
   * @returns {number} Current upgrade level
   */
  getUpgradeLevel(property) {
    return this.upgrades[property] || 0;
  }

  /**
   * Get total upgrade count
   * @returns {number} Total number of upgrades applied
   */
  getTotalUpgrades() {
    return this.totalUpgrades;
  }

  /**
   * Get current level
   * @returns {number} Current level
   */
  getLevel() {
    return this.level;
  }
}

