import UpgradeableEntity from './UpgradeableEntity';

/**
 * Item - Represents a passive item that provides effects to the player
 */
export default class Item {
  constructor(itemType, baseConfig) {
    this.itemType = itemType;
    this.name = baseConfig.name || `Item: ${itemType}`;
    this.description = baseConfig.description || '';
    this.baseConfig = baseConfig;
    this.effectType = baseConfig.effectType || 'passive';
    this.isActive = true;
    this.scene = baseConfig.scene || null;
    this.player = baseConfig.player || null;
    
    // Initialize upgrade system
    this.upgradeable = new UpgradeableEntity({
      upgradeableProperties: baseConfig.upgradeableProperties || ['effect']
    });
    
    // Store reference to item for upgrade methods
    const itemRef = this;
    this.upgradeable.applyUpgradeEffects = function() {
      itemRef.applyUpgradeEffects();
    };
    this.upgradeable.getUpgradeDescription = function(property) {
      return itemRef.getUpgradeDescription(property);
    };
    
    // Initialize item-specific properties from config
    this.initializeProperties();
  }

  /**
   * Initialize item-specific properties
   */
  initializeProperties() {
    // Initialize properties based on item type
    switch(this.itemType) {
      case 'health-regen':
        this.regenAmount = 1;
        this.baseRegenAmount = 1;
        this.regenFrequency = 5000; // 5 seconds
        this.baseRegenFrequency = 5000;
        this.lastRegenTime = 0;
        break;
      case 'damage-boost':
        this.damageBoost = 10; // Percentage
        this.baseDamageBoost = 10;
        break;
      case 'speed-boost':
        this.speedBoost = 10; // Percentage
        this.baseSpeedBoost = 10;
        break;
      case 'cooldown-reduction':
        this.cooldownReduction = 5; // Percentage
        this.baseCooldownReduction = 5;
        break;
      case 'coin-collector':
        this.collectionRadiusMultiplier = 1.0; // Base multiplier (no upgrade = 1.0)
        this.baseCollectionRadiusMultiplier = 1.0;
        break;
    }
  }

  /**
   * Update item - apply passive effects
   */
  update(time, delta) {
    if (!this.isActive || this.effectType !== 'passive') return;
    
    // Apply passive effects based on item type
    switch(this.itemType) {
      case 'health-regen':
        this.updateHealthRegen(time);
        break;
      case 'damage-boost':
      case 'speed-boost':
      case 'cooldown-reduction':
      case 'coin-collector':
        // These are applied statically, no update needed
        break;
    }
  }

  /**
   * Update health regen effect
   */
  updateHealthRegen(time) {
    if (!this.player || this.player.isDead) return;
    
    // Check if it's time to regenerate health
    if (time - this.lastRegenTime >= this.regenFrequency) {
      this.player.health = Math.min(this.player.maxHealth, this.player.health + this.regenAmount);
      this.lastRegenTime = time;
      
      // Emit event for visual feedback
      if (this.scene) {
        this.scene.events.emit('playerHealthChanged', this.player.health, this.player.maxHealth);
      }
    }
  }

  /**
   * Apply passive effect to player
   */
  applyPassiveEffect(player) {
    if (!player) return;
    
    switch(this.itemType) {
      case 'damage-boost':
        // Damage boost is applied to weapons, not directly to player
        // This will be handled by WeaponManager
        break;
      case 'speed-boost':
        // Speed boost is applied to player movement
        if (!player.itemSpeedMultiplier) {
          player.itemSpeedMultiplier = 1;
        }
        player.itemSpeedMultiplier *= (1 + this.speedBoost / 100);
        break;
      case 'cooldown-reduction':
        // Cooldown reduction is applied to weapons
        // This will be handled by WeaponManager
        break;
      case 'coin-collector':
        // Coin Collector effect is applied to coins
        // This will be handled by ItemManager and ExperienceSystem
        break;
    }
  }

  /**
   * Apply upgrade effects - to be implemented based on item type
   */
  applyUpgradeEffects() {
    // Apply upgrades based on item type
    switch(this.itemType) {
      case 'health-regen':
        this.applyHealthRegenUpgrades();
        break;
      case 'damage-boost':
        this.applyDamageBoostUpgrades();
        break;
      case 'speed-boost':
        this.applySpeedBoostUpgrades();
        break;
      case 'cooldown-reduction':
        this.applyCooldownReductionUpgrades();
        break;
      case 'coin-collector':
        this.applyCoinCollectorUpgrades();
        break;
    }
    
    // Call baseConfig applyEffects if provided
    if (this.baseConfig.applyEffects) {
      this.baseConfig.applyEffects(this);
    }
  }

  /**
   * Apply health regen upgrades
   */
  applyHealthRegenUpgrades() {
    const regenAmountUpgrades = this.upgradeable.getUpgradeLevel('regen-amount');
    const regenRateUpgrades = this.upgradeable.getUpgradeLevel('regen-rate');
    
    if (regenAmountUpgrades > 0) {
      this.regenAmount = this.baseRegenAmount + regenAmountUpgrades;
    }
    
    if (regenRateUpgrades > 0) {
      // Reduce frequency by 10% per upgrade (regen occurs more often)
      const frequencyReduction = Math.pow(0.9, regenRateUpgrades);
      this.regenFrequency = this.baseRegenFrequency * frequencyReduction;
    }
  }

  /**
   * Apply damage boost upgrades
   */
  applyDamageBoostUpgrades() {
    const damageBoostUpgrades = this.upgradeable.getUpgradeLevel('damage-multiplier');
    if (damageBoostUpgrades > 0) {
      this.damageBoost = this.baseDamageBoost + (damageBoostUpgrades * 5); // +5% per upgrade
    }
  }

  /**
   * Apply speed boost upgrades
   */
  applySpeedBoostUpgrades() {
    const speedBoostUpgrades = this.upgradeable.getUpgradeLevel('speed-multiplier');
    if (speedBoostUpgrades > 0) {
      this.speedBoost = this.baseSpeedBoost + (speedBoostUpgrades * 5); // +5% per upgrade
    }
  }

  /**
   * Apply cooldown reduction upgrades
   */
  applyCooldownReductionUpgrades() {
    const cooldownUpgrades = this.upgradeable.getUpgradeLevel('cooldown-reduction');
    if (cooldownUpgrades > 0) {
      this.cooldownReduction = this.baseCooldownReduction + (cooldownUpgrades * 5); // +5% per upgrade
    }
  }
  
  /**
   * Apply Coin Collector upgrades
   */
  applyCoinCollectorUpgrades() {
    const radiusUpgrades = this.upgradeable.getUpgradeLevel('collection-radius');
    // Multiplier = 1.0 + (upgradeLevel * 0.25)
    // Level 1: 1.25, Level 2: 1.5, Level 3: 1.75, Level 4: 2.0, Level 5: 2.25
    this.collectionRadiusMultiplier = 1.0 + (radiusUpgrades * 0.25);
  }

  /**
   * Get upgrade description for a property
   */
  getUpgradeDescription(property) {
    if (this.baseConfig.getUpgradeDescription) {
      return this.baseConfig.getUpgradeDescription(property, this.upgradeable.getUpgradeLevel(property));
    }
    
    const currentLevel = this.upgradeable.getUpgradeLevel(property);
    
    // Item-specific upgrade descriptions
    switch(this.itemType) {
      case 'health-regen':
        if (property === 'regen-rate') {
          return `Reduce regen cooldown by 10% (Level ${currentLevel + 1})`;
        } else if (property === 'regen-amount') {
          return `Increase regen amount by +1 (Level ${currentLevel + 1})`;
        }
        break;
      case 'damage-boost':
        if (property === 'damage-multiplier') {
          return `Increase damage multiplier by 5% (Level ${currentLevel + 1})`;
        }
        break;
      case 'speed-boost':
        if (property === 'speed-multiplier') {
          return `Increase speed multiplier by 5% (Level ${currentLevel + 1})`;
        }
        break;
      case 'cooldown-reduction':
        if (property === 'cooldown-reduction') {
          return `Reduce cooldowns by 5% (Level ${currentLevel + 1})`;
        }
        break;
      case 'coin-collector':
        if (property === 'collection-radius') {
          const radiusIncrease = (currentLevel + 1) * 25; // +25% per level
          return `Increase collection radius by ${radiusIncrease}% (Level ${currentLevel + 1})`;
        }
        break;
    }
    
    return `Upgrade ${property} (Level ${currentLevel + 1})`;
  }

  // Upgrade system methods (delegate to upgradeable)
  canUpgrade() {
    return this.upgradeable.canUpgrade();
  }

  upgrade(property) {
    const result = this.upgradeable.upgrade(property);
    if (result) {
      this.applyUpgradeEffects();
    }
    return result;
  }

  getLevel() {
    return this.upgradeable.getLevel();
  }

  getTotalUpgrades() {
    return this.upgradeable.getTotalUpgrades();
  }

  getUpgradeLevel(property) {
    return this.upgradeable.getUpgradeLevel(property);
  }

  getAvailableUpgrades() {
    return this.upgradeable.getAvailableUpgrades();
  }

  /**
   * Get item effect value (for passive effects)
   */
  getEffectValue() {
    // Base effect value increases with level
    const baseValue = this.baseConfig.baseEffectValue || 1;
    const levelMultiplier = 1 + ((this.upgradeable.level - 1) * 0.15); // 15% per level
    return baseValue * levelMultiplier;
  }
}

