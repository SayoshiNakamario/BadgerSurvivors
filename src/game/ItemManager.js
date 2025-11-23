/**
 * ItemManager - Manages player items
 */
import Item from './Item';

export default class ItemManager {
  constructor(scene, player) {
    this.scene = scene;
    this.player = player;
    this.items = [];
    this.maxItems = 6; // Maximum number of items player can have
    
    // Define item configurations
    this.itemConfigs = {
      'health-regen': {
        name: 'Badger Vitality',
        description: 'Passively regenerate health over time',
        upgradeableProperties: ['regen-rate', 'regen-amount'],
        baseEffectValue: 1,
        getUpgradeDescription: (property, level) => {
          if (property === 'regen-rate') {
            return `Reduce regen cooldown by 10% (Level ${level + 1})`;
          } else if (property === 'regen-amount') {
            return `Increase regen amount by 20% (Level ${level + 1})`;
          }
          return `Upgrade ${property} (Level ${level + 1})`;
        },
        applyEffects: (item) => {
          // Apply health regen effect to player
          // This will be called when item is upgraded
        }
      },
      'damage-boost': {
        name: 'Badger Strength',
        description: 'Increase damage dealt by all weapons',
        upgradeableProperties: ['damage-multiplier'],
        baseEffectValue: 1.1,
        getUpgradeDescription: (property, level) => {
          return `Increase damage multiplier by 5% (Level ${level + 1})`;
        },
        applyEffects: (item) => {
          // Apply damage boost to player
        }
      },
      'speed-boost': {
        name: 'Badger Swiftness',
        description: 'Increase movement speed',
        upgradeableProperties: ['speed-multiplier'],
        baseEffectValue: 1.1,
        getUpgradeDescription: (property, level) => {
          return `Increase speed multiplier by 5% (Level ${level + 1})`;
        },
        applyEffects: (item) => {
          // Apply speed boost to player
        }
      },
      'cooldown-reduction': {
        name: 'Badger Quickness',
        description: 'Reduce weapon cooldown times',
        upgradeableProperties: ['cooldown-reduction'],
        baseEffectValue: 0.9,
        getUpgradeDescription: (property, level) => {
          return `Reduce cooldowns by 5% (Level ${level + 1})`;
        },
        applyEffects: (item) => {
          // Apply cooldown reduction to weapons
        }
      },
      'coin-collector': {
        name: 'Coin Collector',
        description: 'Increases the collection radius of experience coins',
        upgradeableProperties: ['collection-radius'],
        baseEffectValue: 1.0,
        getUpgradeDescription: (property, level) => {
          const radiusIncrease = (level + 1) * 25; // +25% per level
          return `Increase collection radius by ${radiusIncrease}% (Level ${level + 1})`;
        },
        applyEffects: (item) => {
          // Apply collection radius multiplier to all coins
          // This will be handled by ExperienceSystem
        }
      }
    };
  }

  /**
   * Get all available item types that can be unlocked
   * @returns {array} Array of available item types
   */
  getAvailableItemTypes() {
    // Placeholder - will be expanded when item system is fully implemented
    return ['health-regen', 'damage-boost', 'speed-boost', 'cooldown-reduction', 'coin-collector'];
  }

  /**
   * Get items that the player doesn't have yet
   * @returns {array} Array of item types not yet owned
   */
  getUnlockedItemTypes() {
    const available = this.getAvailableItemTypes();
    return available.filter(type => !this.hasItem(type));
  }

  /**
   * Check if player has a specific item type
   * @param {string} itemType - Item type to check
   * @returns {boolean} True if player has this item
   */
  hasItem(itemType) {
    return this.items.some(item => item.itemType === itemType);
  }

  /**
   * Check if player has free item slots
   * @returns {boolean} True if slots available
   */
  hasItemSlotAvailable() {
    return this.items.length < this.maxItems;
  }

  /**
   * Get upgradeable items
   * @returns {array} Array of items that can be upgraded
   */
  getUpgradeableItems() {
    return this.items.filter(item => item.canUpgrade());
  }

  /**
   * Add an item
   * @param {string} itemType - Type of item to add
   * @returns {boolean} True if successful
   */
  addItem(itemType) {
    if (!this.hasItemSlotAvailable()) {
      return false;
    }

    if (this.hasItem(itemType)) {
      // Upgrade existing item instead
      const item = this.items.find(i => i.itemType === itemType);
      if (item && item.canUpgrade()) {
        // Upgrade the first available property
        const availableUpgrades = item.getAvailableUpgrades();
        if (availableUpgrades.length > 0) {
          return item.upgrade(availableUpgrades[0].property);
        }
      }
      return false;
    }

    // Create new item
    const config = this.itemConfigs[itemType];
    if (!config) {
      console.warn(`Unknown item type: ${itemType}`);
      return false;
    }

    const item = new Item(itemType, {
      ...config,
      scene: this.scene,
      player: this.player
    });
    this.items.push(item);
    
    // Apply initial effects
    item.applyUpgradeEffects();
    
    // Apply passive effects immediately
    item.applyPassiveEffect(this.player);
    
    // Apply coin collector effect to all coins if Coin Collector was added
    if (itemType === 'coin-collector' && this.scene.experienceSystem) {
      this.applyCoinCollectorEffect();
    }
    
    // Refresh weapon effects if weapon manager exists
    if (this.scene.weaponManager) {
      this.scene.weaponManager.applyPowerUps();
    }
    
    // Trigger UI update immediately
    if (this.scene && this.scene.updateWeaponItemDisplay) {
      this.scene.updateWeaponItemDisplay();
    }
    
    return true;
  }

  /**
   * Upgrade a specific item property
   * @param {string} itemType - Type of item
   * @param {string} property - Property to upgrade
   * @returns {boolean} True if successful
   */
  upgradeItem(itemType, property) {
    const item = this.items.find(i => i.itemType === itemType);
    if (!item) {
      return false;
    }
    
    const result = item.upgrade(property);
    if (result) {
      // Reapply effects after upgrade
      this.applyItemEffectsToPlayer();
      
      // Apply coin collector effect to all coins if Coin Collector was upgraded
      if (itemType === 'coin-collector' && this.scene.experienceSystem) {
        this.applyCoinCollectorEffect();
      }
      
      // Refresh weapon effects if weapon manager exists
      if (this.scene.weaponManager) {
        this.scene.weaponManager.applyPowerUps();
      }
      
      // Trigger UI update immediately
      if (this.scene && this.scene.updateWeaponItemDisplay) {
        this.scene.updateWeaponItemDisplay();
      }
    }
    return result;
  }

  /**
   * Get item name by type
   * @param {string} itemType - Item type
   * @returns {string} Item name
   */
  getItemName(itemType) {
    const names = {
      'health-regen': 'Badger Vitality',
      'damage-boost': 'Badger Strength',
      'speed-boost': 'Badger Swiftness',
      'cooldown-reduction': 'Badger Quickness',
      'coin-collector': 'Coin Collector'
    };
    return names[itemType] || `Item: ${itemType}`;
  }

  /**
   * Get item description by type
   * @param {string} itemType - Item type
   * @returns {string} Item description
   */
  getItemDescription(itemType) {
    const descriptions = {
      'health-regen': 'Passively regenerate health over time',
      'damage-boost': 'Increase damage dealt by all weapons',
      'speed-boost': 'Increase movement speed',
      'cooldown-reduction': 'Reduce weapon cooldown times',
      'coin-collector': 'Increases the collection radius of experience coins'
    };
    return descriptions[itemType] || `Item effect: ${itemType}`;
  }

  /**
   * Get items array
   * @returns {array} Array of items
   */
  getItems() {
    return this.items;
  }

  /**
   * Update all items
   */
  update(time, delta) {
    this.items.forEach(item => {
      if (item && item.update) {
        item.update(time, delta);
      }
    });
  }

  /**
   * Get item effects for weapon manager
   */
  getItemEffects() {
    const effects = {
      damageMultiplier: 1,
      speedMultiplier: 1,
      cooldownMultiplier: 1
    };
    
    this.items.forEach(item => {
      if (!item.isActive) return;
      
      switch(item.itemType) {
        case 'damage-boost':
          effects.damageMultiplier *= (1 + item.damageBoost / 100);
          break;
        case 'speed-boost':
          effects.speedMultiplier *= (1 + item.speedBoost / 100);
          break;
        case 'cooldown-reduction':
          effects.cooldownMultiplier *= (1 - item.cooldownReduction / 100);
          break;
      }
    });
    
    return effects;
  }

  /**
   * Apply item effects to player
   */
  applyItemEffectsToPlayer() {
    if (!this.player) return;
    
    // Reset multipliers
    this.player.itemSpeedMultiplier = 1;
    
    // Apply speed boost from items
    this.items.forEach(item => {
      if (item.isActive && item.itemType === 'speed-boost') {
        if (!this.player.itemSpeedMultiplier) {
          this.player.itemSpeedMultiplier = 1;
        }
        this.player.itemSpeedMultiplier *= (1 + item.speedBoost / 100);
      }
    });
  }

  /**
   * Apply Coin Collector effect to all coins
   */
  applyCoinCollectorEffect() {
    if (!this.scene || !this.scene.experienceSystem) return;
    
    // Find Coin Collector item
    const coinCollectorItem = this.items.find(item => item.itemType === 'coin-collector');
    if (!coinCollectorItem) {
      // No Coin Collector item - reset all coins to base multiplier
      this.scene.experienceSystem.coins.forEach(coin => {
        if (coin && coin.setCollectionRadiusMultiplier) {
          coin.setCollectionRadiusMultiplier(1.0);
        }
      });
      return;
    }
    
    // Calculate multiplier based on upgrade level
    // Level 1: +25% (1.25), Level 2: +50% (1.5), Level 3: +75% (1.75), Level 4: +100% (2.0), Level 5: +125% (2.25)
    const upgradeLevel = coinCollectorItem.getUpgradeLevel('collection-radius');
    const multiplier = 1.0 + (upgradeLevel * 0.25); // Base 1.0 + 0.25 per level
    
    // Apply multiplier to all existing coins
    this.scene.experienceSystem.coins.forEach(coin => {
      if (coin && coin.setCollectionRadiusMultiplier) {
        coin.setCollectionRadiusMultiplier(multiplier);
      }
    });
  }
  
  /**
   * Get Coin Collector multiplier (for new coins)
   */
  getCoinCollectorMultiplier() {
    const coinCollectorItem = this.items.find(item => item.itemType === 'coin-collector');
    if (!coinCollectorItem) {
      return 1.0;
    }
    
    const upgradeLevel = coinCollectorItem.getUpgradeLevel('collection-radius');
    return 1.0 + (upgradeLevel * 0.25); // Base 1.0 + 0.25 per level
  }
  
  /**
   * Clear all items
   */
  clearAll() {
    this.items = [];
  }
}

