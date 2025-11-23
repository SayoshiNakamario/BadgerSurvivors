import Phaser from 'phaser';
import Coin from './Coin';

export default class ExperienceSystem {
  constructor(scene, player) {
    this.scene = scene;
    this.player = player;
    this.currentXP = 0;
    this.currentLevel = 1;
    this.xpToNextLevel = this.calculateXPForLevel(2);
    this.coins = [];
    this.coinGroup = scene.physics.add.group();
    this.maxCoins = 1000; // Maximum coins before overflow handling kicks in
    this.overflowRemoveCount = 100; // Number of oldest coins to remove on overflow
    this.upgradeUIElements = [];
    this.isShowingUpgrades = false;
    
    // Listen for coin collection
    scene.events.on('coinCollected', this.onCoinCollected, this);
    
    // PRD3: Listen for weapon level-up events
    scene.events.on('weaponLevelUp', this.onWeaponLevelUp, this);
  }

  calculateXPForLevel(level) {
    // Exponential curve: XP requirements increase with level
    // Base formula: baseXP * (multiplier ^ (level - 1))
    const baseXP = 1;
    const multiplier = 1.5;
    return Math.floor(baseXP * Math.pow(multiplier, level - 1));
  }

  onCoinCollected(coinData) {
    this.addXP(coinData.xp);
  }

  addXP(amount) {
    // Apply experience multiplier from StatEffectsService (wisdom stat)
    const experienceMultiplier = this.player.experienceMultiplier || 1.0;
    const finalAmount = amount * experienceMultiplier;
    
    this.currentXP += finalAmount;
    
    // Check for level up
    while (this.currentXP >= this.xpToNextLevel) {
      this.levelUp();
    }
    
    // Emit XP change event for UI updates
    this.scene.events.emit('xpChanged', {
      currentXP: this.currentXP,
      xpToNextLevel: this.xpToNextLevel,
      level: this.currentLevel
    });
  }

  levelUp() {
    this.currentXP -= this.xpToNextLevel;
    this.currentLevel++;
    this.xpToNextLevel = this.calculateXPForLevel(this.currentLevel + 1);
    
    // Emit level up event
    this.scene.events.emit('levelUp', {
      level: this.currentLevel,
      availableUpgrades: this.getAvailableUpgrades()
    });
    
    // Notify scene of level up (for sound effects)
    if (this.scene.handleLevelUp) {
      this.scene.handleLevelUp();
    }
    
    // Manually pause game systems instead of pausing the scene
    // This keeps input enabled so buttons work
    if (this.scene.gameTimer) {
      this.scene.gameTimer.paused = true;
    }
    if (this.scene.monsterSpawner) {
      this.scene.monsterSpawner.stop();
    }
    if (this.scene.physics) {
      this.scene.physics.pause();
    }
    
    // Ensure input is enabled
    this.scene.input.enabled = true;
    this.scene.input.topOnly = false;
    
    this.showUpgradeSelection();
  }

  getAvailableUpgrades() {
    // Generate 4 upgrade options with guaranteed new weapon/item when slots available
    const options = [];
    const usedOptions = new Set(); // Track used options to avoid duplicates
    
    const weaponManager = this.scene.weaponManager;
    const itemManager = this.scene.itemManager;
    
    // 1. Guaranteed new weapon if weapon slot available
    if (weaponManager && weaponManager.weapons.length < weaponManager.maxWeapons) {
      const newWeapon = this.selectRandomNewWeapon(weaponManager, usedOptions);
      if (newWeapon) {
        options.push(newWeapon);
        usedOptions.add(`weapon-${newWeapon.weaponType}`);
      }
    }
    
    // 2. Guaranteed new item if item slot available
    if (itemManager && itemManager.hasItemSlotAvailable()) {
      const newItem = this.selectRandomNewItem(itemManager, usedOptions);
      if (newItem) {
        options.push(newItem);
        usedOptions.add(`item-${newItem.itemType}`);
      }
    }
    
    // 3. Fill remaining slots (up to 4 total) with random upgrades
    while (options.length < 4) {
      const rand = Math.random();
      
      if (rand < 0.2 && weaponManager && weaponManager.weapons.length < weaponManager.maxWeapons) {
        // 20% chance for new weapon if slot available
        const newWeapon = this.selectRandomNewWeapon(weaponManager, usedOptions);
        if (newWeapon) {
          options.push(newWeapon);
          usedOptions.add(`weapon-${newWeapon.weaponType}`);
          continue;
        }
      }
      
      if (rand < 0.4 && itemManager && itemManager.hasItemSlotAvailable()) {
        // 20% chance for new item if slot available
        const newItem = this.selectRandomNewItem(itemManager, usedOptions);
        if (newItem) {
          options.push(newItem);
          usedOptions.add(`item-${newItem.itemType}`);
          continue;
        }
      }
      
      // 60% chance for upgrade to existing weapon/item
      if (weaponManager && weaponManager.weapons.length > 0) {
        const weaponUpgrade = this.generateWeaponUpgrade(weaponManager, usedOptions);
        if (weaponUpgrade) {
          options.push(weaponUpgrade);
          usedOptions.add(`weapon-upgrade-${weaponUpgrade.weaponType}-${weaponUpgrade.property}`);
          continue;
        }
      }
      
      if (itemManager && itemManager.items.length > 0) {
        const itemUpgrade = this.generateItemUpgrade(itemManager, usedOptions);
        if (itemUpgrade) {
          options.push(itemUpgrade);
          usedOptions.add(`item-upgrade-${itemUpgrade.itemType}-${itemUpgrade.property}`);
          continue;
        }
      }
      
      // Fallback: player stat upgrades if no weapons/items to upgrade
      const statUpgrade = this.generateStatUpgrade(usedOptions);
      if (statUpgrade) {
        options.push(statUpgrade);
        usedOptions.add(`stat-${statUpgrade.type}`);
        continue;
      }
      
      // Last resort: try new weapon/item again if we haven't filled slots
      if (weaponManager && weaponManager.weapons.length < weaponManager.maxWeapons) {
        const newWeapon = this.selectRandomNewWeapon(weaponManager, usedOptions);
        if (newWeapon) {
          options.push(newWeapon);
          usedOptions.add(`weapon-${newWeapon.weaponType}`);
          continue;
        }
      }
      
      if (itemManager && itemManager.hasItemSlotAvailable()) {
        const newItem = this.selectRandomNewItem(itemManager, usedOptions);
        if (newItem) {
          options.push(newItem);
          usedOptions.add(`item-${newItem.itemType}`);
          continue;
        }
      }
      
      // If we still can't fill slots, break to avoid infinite loop
      break;
    }
    
    // Shuffle and return up to 4 options
    return this.shuffleArray(options).slice(0, 4);
  }

  selectRandomNewWeapon(weaponManager, usedOptions) {
    const availableTypes = [
      'badger-boomerang',
      'badger-grenade',
      'badger-bolt',
      'badger-claw',
      'badger-beam',
      'badger-den',
      'boulder-roll',
      'burrow-burst',
      'mushroom-mines',
      'badger-roar',
      'stick-javelin',
      'honey-splash',
      'dirt-blaster',
      'berry-swarm',
      'beetle-brigade'
    ];
    const available = availableTypes.filter(type => {
      const hasWeapon = weaponManager.weapons.some(w => w.weaponType === type);
      const isUsed = usedOptions.has(`weapon-${type}`);
      return !hasWeapon && !isUsed;
    });
    
    if (available.length === 0) return null;
    
    const selectedType = available[Math.floor(Math.random() * available.length)];
    
    // Get friendly names for weapons
    const weaponNames = {
      'badger-boomerang': 'Badger Boomerang',
      'badger-grenade': 'Badger Grenade',
      'badger-bolt': 'Badger Bolt',
      'badger-claw': 'Badger Claw',
      'badger-beam': 'Badger Beam',
      'badger-den': 'Badger Den',
      'boulder-roll': 'Boulder Roll',
      'burrow-burst': 'Burrow Burst',
      'mushroom-mines': 'Mushroom Mines',
      'badger-roar': 'Badger Roar',
      'stick-javelin': 'Stick Javelin',
      'honey-splash': 'Honey Splash',
      'dirt-blaster': 'Dirt Blaster',
      'berry-swarm': 'Berry Swarm',
      'beetle-brigade': 'Beetle Brigade'
    };
    
    const weaponDescriptions = {
      'badger-boomerang': 'Boomerang that curves away then returns, hitting enemies along the path',
      'badger-grenade': 'Throws grenades at nearest enemy that explode in AOE',
      'badger-bolt': 'Auto-targets closest enemy with projectiles',
      'badger-claw': 'Close-range melee attack with knockback',
      'badger-beam': 'Long-range beam attack in mouse direction',
      'badger-den': 'Spawns damage zones that deal continuous damage',
      'boulder-roll': 'Launches boulders that ricochet off screen edges. Evolves to Quake Boulder: creates earthquakes on bounce',
      'burrow-burst': 'Press E to tunnel underground and create shockwave. Evolves to Tunnel Tyrant: spawns boulders on emergence',
      'mushroom-mines': 'Drops mushrooms that activate after delay and create poison clouds. Evolves to Deathcap Mines: 2x damage and infection spread',
      'badger-roar': 'Pulses damage around player with slow effect. Evolves to Elder Roar: adds knockback to pulses',
      'stick-javelin': 'Throws javelins in mouse direction with high pierce. Evolves to Sharpened Timber: creates perpendicular projectiles on hit',
      'honey-splash': 'Lob honey projectiles that create sticky splats. Evolves to Royal Honey Flood: large pools that spawn attacking bees',
      'dirt-blaster': 'Rapid-fire cone of dirt pellets. Evolves to Mudstorm Blaster: 180° wall of sticky mud that slows enemies',
      'berry-swarm': 'Berries spawn and orbit around you. Evolves to Bloodberry Storm: larger, faster, more damaging berries',
      'beetle-brigade': 'Summons beetles that attack nearby monsters. Evolves to Titan Beetles: triple health and double damage'
    };
    
    return {
      type: 'new-weapon',
      weaponType: selectedType,
      name: weaponNames[selectedType] || `New Weapon: ${selectedType}`,
      description: weaponDescriptions[selectedType] || `Unlock ${selectedType} weapon type`
    };
  }

  selectRandomNewItem(itemManager, usedOptions) {
    const available = itemManager.getUnlockedItemTypes().filter(type => {
      return !usedOptions.has(`item-${type}`);
    });
    
    if (available.length === 0) return null;
    
    const selectedType = available[Math.floor(Math.random() * available.length)];
    return {
      type: 'new-item',
      itemType: selectedType,
      name: itemManager.getItemName(selectedType),
      description: itemManager.getItemDescription(selectedType)
    };
  }

  generateWeaponUpgrade(weaponManager, usedOptions) {
    const weapons = weaponManager.getWeapons();
    const upgradeable = weapons.filter(w => w.canUpgrade());
    
    if (upgradeable.length === 0) return null;
    
    // Get all available upgrade options from all weapons
    const allUpgrades = [];
    upgradeable.forEach(weapon => {
      const availableUpgrades = weapon.getAvailableUpgrades();
      availableUpgrades.forEach(upgrade => {
        const key = `weapon-upgrade-${weapon.weaponType}-${upgrade.property}`;
        if (!usedOptions.has(key)) {
          allUpgrades.push({
            weapon: weapon,
            property: upgrade.property,
            description: upgrade.description,
            key: key
          });
        }
      });
    });
    
    if (allUpgrades.length === 0) return null;
    
    // Select a random upgrade
    const selected = allUpgrades[Math.floor(Math.random() * allUpgrades.length)];
    
    return {
      type: 'weapon-upgrade',
      weaponType: selected.weapon.weaponType,
      property: selected.property,
      name: `Upgrade ${selected.weapon.weaponType} - ${selected.property}`,
      description: selected.description
    };
  }

  generateItemUpgrade(itemManager, usedOptions) {
    const upgradeable = itemManager.getUpgradeableItems();
    
    if (upgradeable.length === 0) return null;
    
    // Get all available upgrade options from all items
    const allUpgrades = [];
    upgradeable.forEach(item => {
      const availableUpgrades = item.getAvailableUpgrades();
      availableUpgrades.forEach(upgrade => {
        const key = `item-upgrade-${item.itemType}-${upgrade.property}`;
        if (!usedOptions.has(key)) {
          allUpgrades.push({
            item: item,
            property: upgrade.property,
            description: upgrade.description,
            key: key
          });
        }
      });
    });
    
    if (allUpgrades.length === 0) return null;
    
    // Select a random upgrade
    const selected = allUpgrades[Math.floor(Math.random() * allUpgrades.length)];
    
    return {
      type: 'item-upgrade',
      itemType: selected.item.itemType,
      property: selected.property,
      name: `Upgrade ${selected.item.name} - ${selected.property}`,
      description: selected.description
    };
  }

  generateStatUpgrade(usedOptions) {
    const stats = [
      {
        type: 'health',
        name: 'Max Health +20',
        description: 'Increase maximum health'
      },
      {
        type: 'speed',
        name: 'Movement Speed +10%',
        description: 'Move faster'
      },
      {
        type: 'coinCollector',
        name: 'Coin Collector',
        description: (level) => `Increases coin collection radius by ${(level || 0) * 25}%`,
        getDescription: (level) => `Increases coin collection radius by ${level * 25}%`
      }
    ];
    
    // Filter out Coin Collector if already at max level (5)
    const available = stats.filter(s => {
      if (s.type === 'coinCollector') {
        const currentLevel = this.player.coinCollectorLevel || 0;
        return currentLevel < 5 && !usedOptions.has(`stat-${s.type}`);
      }
      return !usedOptions.has(`stat-${s.type}`);
    });
    
    if (available.length === 0) return null;
    
    const selected = available[Math.floor(Math.random() * available.length)];
    
    // For Coin Collector, add current level info to description
    if (selected.type === 'coinCollector') {
      const currentLevel = this.player.coinCollectorLevel || 0;
      return {
        ...selected,
        name: `Coin Collector (Level ${currentLevel + 1}/5)`,
        description: selected.getDescription(currentLevel + 1)
      };
    }
    
    return selected;
  }

  shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  showUpgradeSelection() {
    // Prevent showing upgrade screen if already showing
    if (this.isShowingUpgrades) {
      return;
    }
    
    // Clean up any existing upgrade UI first
    this.cleanupUpgradeUI();
    
    const upgrades = this.getAvailableUpgrades();
    
    if (upgrades.length === 0) {
      // No upgrades available, resume game systems
      if (this.scene.gameTimer) {
        this.scene.gameTimer.paused = false;
      }
      if (this.scene.monsterSpawner) {
        this.scene.monsterSpawner.start();
      }
      if (this.scene.physics) {
        this.scene.physics.resume();
      }
      return;
    }
    
    this.isShowingUpgrades = true;
    
    // Set level up screen active flag to prevent damage
    if (this.scene && this.scene.setLevelUpScreenActive) {
      this.scene.setLevelUpScreenActive(true);
    }
    
    // Hide any open tooltips when showing upgrade screen
    if (this.scene && this.scene.hideTooltip) {
      this.scene.hideTooltip();
    }
    
    // Pause weapon manager to stop all weapon effects
    if (this.scene.weaponManager) {
      this.scene.weaponManager.paused = true;
    }
    
    // Create upgrade selection UI
    // Use game width/height instead of camera for consistent positioning
    const width = this.scene.scale.gameSize.width;
    const height = this.scene.scale.gameSize.height;
    
    // Store UI elements for cleanup
    this.upgradeUIElements = [];
    
    // Background overlay
    const overlay = this.scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.8);
    overlay.setScrollFactor(0);
    overlay.setDepth(100);
    this.upgradeUIElements.push(overlay);
    
    // Title
    const title = this.scene.add.text(width / 2, height / 2 - 250, 'Level Up!', {
      fontSize: '64px',
      fill: '#fff',
      fontFamily: 'Arial',
      fontWeight: 'bold'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(101);
    this.upgradeUIElements.push(title);
    
    const subtitle = this.scene.add.text(width / 2, height / 2 - 180, 'Choose an upgrade:', {
      fontSize: '28px',
      fill: '#fff',
      fontFamily: 'Arial'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(101);
    this.upgradeUIElements.push(subtitle);
    
    // Create upgrade buttons - properly centered for 4 options
    const buttonWidth = 280; // Slightly smaller to fit 4 buttons
    const buttonHeight = 180;
    const spacing = 20; // Reduced spacing for 4 buttons
    const totalWidth = (buttonWidth * upgrades.length) + (spacing * (upgrades.length - 1));
    const startX = (width - totalWidth) / 2 + (buttonWidth / 2);
    
    upgrades.forEach((upgrade, index) => {
      const x = startX + index * (buttonWidth + spacing);
      const y = height / 2 + 50;
      
      // Button background
      const button = this.scene.add.rectangle(x, y, buttonWidth, buttonHeight, 0x4a90e2)
        .setInteractive({ useHandCursor: true })
        .setScrollFactor(0)
        .setDepth(101);
      
      // Set input to always be enabled (even when scene is paused)
      button.setInteractive();
      
      button.on('pointerdown', () => {
        console.log('Button clicked:', upgrade.name);
        this.isShowingUpgrades = false;
        
        // Clear level up screen active flag to re-enable damage
        if (this.scene && this.scene.setLevelUpScreenActive) {
          this.scene.setLevelUpScreenActive(false);
        }
        
        this.selectUpgrade(upgrade);
        this.cleanupUpgradeUI();
        
        // Emit event to restore music volume
        this.scene.events.emit('closeUpgradeWindow');
        
        // Resume game systems (including weapon manager)
        this.resumeGameSystems();
        
        // Update weapon/item display to show new levels
        if (this.scene && this.scene.updateWeaponItemDisplay) {
          this.scene.updateWeaponItemDisplay();
        }
      });
      
      button.on('pointerover', () => {
        button.setFillStyle(0x5ba0f2);
      });
      
      button.on('pointerout', () => {
        button.setFillStyle(0x4a90e2);
      });
      
      this.upgradeUIElements.push(button);
      
      // Button border
      const border = this.scene.add.rectangle(x, y, buttonWidth, buttonHeight, 0x000000, 0)
        .setStrokeStyle(3, 0xffffff)
        .setScrollFactor(0)
        .setDepth(102);
      this.upgradeUIElements.push(border);
      
      // Button name text
      const buttonText = this.scene.add.text(x, y - 50, upgrade.name, {
        fontSize: '20px',
        fill: '#fff',
        fontFamily: 'Arial',
        fontWeight: 'bold',
        wordWrap: { width: buttonWidth - 30 },
        align: 'center'
      }).setOrigin(0.5).setScrollFactor(0).setDepth(102);
      
      this.upgradeUIElements.push(buttonText);
      
      // Description text
      const desc = this.scene.add.text(x, y + 10, upgrade.description, {
        fontSize: '14px',
        fill: '#e0e0e0',
        fontFamily: 'Arial',
        wordWrap: { width: buttonWidth - 30 },
        align: 'center'
      }).setOrigin(0.5).setScrollFactor(0).setDepth(102);
      
      this.upgradeUIElements.push(desc);
    });
  }

  cleanupUpgradeUI() {
    this.isShowingUpgrades = false;
    
    // Clear level up screen active flag to re-enable damage
    if (this.scene && this.scene.setLevelUpScreenActive) {
      this.scene.setLevelUpScreenActive(false);
    }
    
    if (this.upgradeUIElements && this.upgradeUIElements.length > 0) {
      this.upgradeUIElements.forEach(element => {
        if (element && element.active !== false) {
          try {
            if (element.destroy) {
              element.destroy();
            } else if (element.removeFromDisplayList) {
              element.removeFromDisplayList();
            }
          } catch (error) {
            console.warn('Error cleaning up upgrade UI element:', error);
          }
        }
      });
      this.upgradeUIElements = [];
    }
    
    // Also remove any text objects that might have been created but not tracked
    // This is a safety measure to ensure no orphaned UI elements
    if (this.scene && this.scene.children) {
      const width = this.scene.scale.gameSize.width;
      const height = this.scene.scale.gameSize.height;
      const children = this.scene.children.getChildren();
      const toRemove = [];
      
      // First, collect all elements to remove (don't modify while iterating)
      children.forEach(child => {
        // Remove any text or graphics that are at depth 100-102 (our UI depth range)
        // and have scrollFactor of 0 (UI elements)
        if (child && child.active !== false && child.depth >= 100 && child.depth <= 102 && child.scrollFactorX === 0) {
          // Check if it's part of our upgrade UI by checking if it's in the center area
          if (child.x >= width / 2 - 600 && child.x <= width / 2 + 600 &&
              child.y >= height / 2 - 300 && child.y <= height / 2 + 300) {
            toRemove.push(child);
          }
        }
      });
      
      // Then remove them
      toRemove.forEach(child => {
        try {
          if (child && child.destroy) {
            child.destroy();
          }
        } catch (error) {
          // Ignore errors for safety cleanup
        }
      });
    }
  }

  /**
   * PRD3: Handle weapon level-up event
   * @param {Object} data - Event data containing weapon and level
   */
  onWeaponLevelUp(data) {
    const { weapon, level } = data;
    
    // Show level-up notification
    if (this.levelUpNotification) {
      const weaponName = weapon.getEvolutionName ? (weapon.isEvolved ? weapon.getEvolutionName() : weapon.weaponType) : weapon.weaponType;
      this.levelUpNotification.addNotification({
        weaponName: weaponName,
        level: level
      });
    }
    
    // Show weapon upgrade selection UI using new UpgradeUI system
    if (this.upgradeUI) {
      this.upgradeUI.showUpgradeUI(weapon, level);
    } else {
      // Fallback to old system
      this.showWeaponUpgradeSelection(weapon, level);
    }
  }
  
  /**
   * PRD3: Show upgrade selection UI for weapon level-up
   * @param {Weapon} weapon - The weapon that leveled up
   * @param {number} level - The new weapon level
   */
  showWeaponUpgradeSelection(weapon, level) {
    // Prevent showing upgrade screen if already showing
    if (this.isShowingUpgrades) {
      return;
    }
    
    // Clean up any existing upgrade UI first
    this.cleanupUpgradeUI();
    
    // Get available upgrade paths for this weapon
    const upgradePaths = weapon.getAvailableUpgradePaths();
    
    // Filter to only show upgrades that can still be upgraded
    const availableUpgrades = upgradePaths.filter(path => path.canUpgrade);
    
    if (availableUpgrades.length === 0) {
      // No upgrades available, resume game systems
      this.resumeGameSystems();
      return;
    }
    
    this.isShowingUpgrades = true;
    
    // Set level up screen active flag to prevent damage
    if (this.scene && this.scene.setLevelUpScreenActive) {
      this.scene.setLevelUpScreenActive(true);
    }
    
    // Hide any open tooltips when showing upgrade screen
    if (this.scene && this.scene.hideTooltip) {
      this.scene.hideTooltip();
    }
    
    // Pause weapon manager to stop all weapon effects
    if (this.scene.weaponManager) {
      this.scene.weaponManager.paused = true;
    }
    
    // Create upgrade selection UI
    const width = this.scene.scale.gameSize.width;
    const height = this.scene.scale.gameSize.height;
    
    // Store UI elements for cleanup
    this.upgradeUIElements = [];
    
    // Background overlay
    const overlay = this.scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.8);
    overlay.setScrollFactor(0);
    overlay.setDepth(100);
    this.upgradeUIElements.push(overlay);
    
    // Title
    const title = this.scene.add.text(width / 2, height / 2 - 250, 'Weapon Level Up!', {
      fontSize: '64px',
      fill: '#fff',
      fontFamily: 'Arial',
      fontWeight: 'bold'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(101);
    this.upgradeUIElements.push(title);
    
    const subtitle = this.scene.add.text(width / 2, height / 2 - 180, `${weapon.weaponType} reached level ${level}! Choose an upgrade:`, {
      fontSize: '28px',
      fill: '#fff',
      fontFamily: 'Arial'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(101);
    this.upgradeUIElements.push(subtitle);
    
    // Create upgrade buttons
    const buttonWidth = 280;
    const buttonHeight = 180;
    const spacing = 20;
    const totalWidth = (buttonWidth * availableUpgrades.length) + (spacing * (availableUpgrades.length - 1));
    const startX = (width - totalWidth) / 2 + (buttonWidth / 2);
    
    availableUpgrades.forEach((upgradePath, index) => {
      const x = startX + index * (buttonWidth + spacing);
      const y = height / 2 + 50;
      
      // Button background
      const button = this.scene.add.rectangle(x, y, buttonWidth, buttonHeight, 0x4a90e2)
        .setInteractive({ useHandCursor: true })
        .setScrollFactor(0)
        .setDepth(101);
      
      button.setInteractive();
      
      button.on('pointerdown', () => {
        console.log('Weapon upgrade selected:', upgradePath.type);
        this.isShowingUpgrades = false;
        
        // Apply upgrade first
        this.selectWeaponUpgrade(weapon, upgradePath.type);
        
        // Small delay to ensure upgrade is fully applied and UI is updated before cleanup
        this.scene.time.delayedCall(100, () => {
          this.cleanupUpgradeUI();
          
          // Emit event to restore music volume
          this.scene.events.emit('closeUpgradeWindow');
          
          // Resume game systems
          this.resumeGameSystems();
        });
      });
      
      button.on('pointerover', () => {
        button.setFillStyle(0x5ba0f2);
      });
      
      button.on('pointerout', () => {
        button.setFillStyle(0x4a90e2);
      });
      
      this.upgradeUIElements.push(button);
      
      // Button border
      const border = this.scene.add.rectangle(x, y, buttonWidth, buttonHeight, 0x000000, 0)
        .setStrokeStyle(3, 0xffffff)
        .setScrollFactor(0)
        .setDepth(102);
      this.upgradeUIElements.push(border);
      
      // Button name text
      const buttonText = this.scene.add.text(x, y - 50, upgradePath.displayName, {
        fontSize: '20px',
        fill: '#fff',
        fontFamily: 'Arial',
        fontWeight: 'bold',
        wordWrap: { width: buttonWidth - 30 },
        align: 'center'
      }).setOrigin(0.5).setScrollFactor(0).setDepth(102);
      
      this.upgradeUIElements.push(buttonText);
      
      // Level indicator
      const levelText = this.scene.add.text(x, y + 10, `Level ${upgradePath.currentLevel + 1}/${upgradePath.maxLevel}`, {
        fontSize: '14px',
        fill: '#e0e0e0',
        fontFamily: 'Arial',
        align: 'center'
      }).setOrigin(0.5).setScrollFactor(0).setDepth(102);
      
      this.upgradeUIElements.push(levelText);
      
      // Description text (placeholder - will be enhanced by weapon-specific descriptions)
      const desc = this.scene.add.text(x, y + 40, `Upgrade ${upgradePath.displayName}`, {
        fontSize: '14px',
        fill: '#e0e0e0',
        fontFamily: 'Arial',
        wordWrap: { width: buttonWidth - 30 },
        align: 'center'
      }).setOrigin(0.5).setScrollFactor(0).setDepth(102);
      
      this.upgradeUIElements.push(desc);
    });
  }
  
  /**
   * PRD3: Select and apply weapon upgrade
   * @param {Weapon} weapon - The weapon to upgrade
   * @param {string} upgradeType - The upgrade type to apply
   */
  selectWeaponUpgrade(weapon, upgradeType) {
    console.log('Applying weapon upgrade:', upgradeType, 'to weapon:', weapon.weaponType);
    console.log('Weapon upgrades before:', weapon.upgrades ? Array.from(weapon.upgrades.entries()) : 'none');
    console.log('Weapon level before:', weapon.getWeaponLevel ? weapon.getWeaponLevel() : weapon.level);
    
    const success = weapon.applyUpgrade(upgradeType);
    
    if (success) {
      // Verify upgrade was applied
      const upgradeLevel = weapon.getUpgradeLevel ? weapon.getUpgradeLevel(upgradeType) : (weapon.upgrades ? weapon.upgrades.get(upgradeType) || 0 : 0);
      const newWeaponLevel = weapon.getWeaponLevel ? weapon.getWeaponLevel() : weapon.level;
      console.log(`Weapon upgrade applied: ${upgradeType} -> level ${upgradeLevel}, total weapon level: ${newWeaponLevel}`);
      console.log('Weapon upgrades after:', weapon.upgrades ? Array.from(weapon.upgrades.entries()) : 'none');
      
      // Reapply power-ups to ensure stats are correct
      if (this.scene.weaponManager) {
        this.scene.weaponManager.applyPowerUps();
      }
      
      // Trigger UI update
      if (this.scene && this.scene.updateWeaponItemDisplay) {
        this.scene.updateWeaponItemDisplay();
      }
      
      console.log('Weapon upgrade applied successfully');
    } else {
      console.warn('Failed to apply weapon upgrade:', upgradeType);
      console.warn('Current upgrade level:', weapon.getUpgradeLevel ? weapon.getUpgradeLevel(upgradeType) : 'unknown');
      console.warn('Max upgrade level:', weapon.getMaxUpgradeLevel ? weapon.getMaxUpgradeLevel(upgradeType) : 'unknown');
    }
  }
  
  /**
   * Resume game systems after upgrade selection
   */
  resumeGameSystems() {
    if (this.scene.gameTimer) {
      this.scene.gameTimer.paused = false;
    }
    if (this.scene.monsterSpawner) {
      this.scene.monsterSpawner.start();
      if (this.scene.monsterSpawner.spawnTimer) {
        this.scene.monsterSpawner.spawnTimer.paused = false;
      }
    }
    if (this.scene.physics) {
      this.scene.physics.resume();
    }
    // Resume weapon manager to allow weapon effects again
    if (this.scene.weaponManager) {
      this.scene.weaponManager.paused = false;
    }
  }

  selectUpgrade(upgrade) {
    console.log('Selecting upgrade:', upgrade);
    
    switch (upgrade.type) {
      case 'weapon-upgrade':
        if (this.scene.weaponManager) {
          const weapon = this.scene.weaponManager.weapons.find(w => w.weaponType === upgrade.weaponType);
          if (weapon && upgrade.property) {
            console.log('Upgrading weapon:', upgrade.weaponType, 'property:', upgrade.property);
            const success = weapon.upgrade(upgrade.property);
            if (success) {
              // Reapply power-ups to ensure stats are correct
              this.scene.weaponManager.applyPowerUps();
              
              // Trigger UI update to show new level
              if (this.scene && this.scene.updateWeaponItemDisplay) {
                this.scene.updateWeaponItemDisplay();
              }
              
              console.log(`Weapon ${upgrade.weaponType} upgrade applied successfully, new level: ${weapon.getWeaponLevel ? weapon.getWeaponLevel() : weapon.level}`);
            } else {
              console.warn(`Failed to apply upgrade to weapon ${upgrade.weaponType}`);
            }
          } else {
            console.warn('Weapon not found for upgrade:', upgrade.weaponType);
          }
        } else {
          console.warn('WeaponManager not found');
        }
        break;
        
      case 'new-weapon':
        if (this.scene.weaponManager) {
          console.log('Adding new weapon:', upgrade.weaponType);
          this.scene.weaponManager.addWeapon(upgrade.weaponType);
        } else {
          console.warn('WeaponManager not found');
        }
        break;
        
      case 'new-item':
        if (this.scene.itemManager) {
          console.log('Adding new item:', upgrade.itemType);
          this.scene.itemManager.addItem(upgrade.itemType);
        } else {
          console.warn('ItemManager not found');
        }
        break;
        
      case 'item-upgrade':
        if (this.scene.itemManager && upgrade.property) {
          console.log('Upgrading item:', upgrade.itemType, 'property:', upgrade.property);
          this.scene.itemManager.upgradeItem(upgrade.itemType, upgrade.property);
        } else {
          console.warn('ItemManager not found or property missing');
        }
        break;
        
      case 'health':
        if (this.player) {
          console.log('Upgrading health');
          this.player.maxHealth += 20;
          this.player.health += 20;
          this.scene.events.emit('playerHealthChanged', this.player.health, this.player.maxHealth);
        } else {
          console.warn('Player not found');
        }
        break;
        
      case 'speed':
        if (this.player) {
          console.log('Upgrading speed');
          this.player.baseSpeed = this.player.baseSpeed || this.player.speed;
          this.player.baseSpeed *= 1.1;
          this.player.applyPowerUps(); // Reapply power-ups to update speed
        } else {
          console.warn('Player not found');
        }
        break;
        
      case 'coinCollector':
        if (this.player) {
          console.log('Upgrading Coin Collector');
          // Initialize if not set
          if (this.player.coinCollectorLevel === undefined) {
            this.player.coinCollectorLevel = 0;
          }
          
          // Increment level (max 5)
          if (this.player.coinCollectorLevel < 5) {
            this.player.coinCollectorLevel++;
            
            // Update all existing coins with new multiplier
            const multiplier = 1.0 + (this.player.coinCollectorLevel * 0.25);
            this.coins.forEach(coin => {
              if (coin && coin.setCollectionRadiusMultiplier) {
                coin.setCollectionRadiusMultiplier(multiplier);
              }
            });
            
            console.log(`Coin Collector upgraded to level ${this.player.coinCollectorLevel}`);
          } else {
            console.warn('Coin Collector already at max level');
          }
        } else {
          console.warn('Player not found');
        }
        break;
        
      default:
        console.warn('Unknown upgrade type:', upgrade.type);
    }
    
    console.log('Upgrade selected:', upgrade.name);
  }

  spawnCoin(x, y, xpValue = 10) {
    // Check if we've reached the coin limit
    if (this.coins.length >= this.maxCoins) {
      // Handle overflow: remove oldest coins and create red coin
      return this.handleCoinOverflow(x, y, xpValue);
    } else {
      // Normal coin spawn
      const coin = new Coin(this.scene, x, y, xpValue, false);
      
      // Apply Coin Collector multiplier from item if exists
      let multiplier = 1.0;
      if (this.scene.itemManager) {
        multiplier = this.scene.itemManager.getCoinCollectorMultiplier() || 1.0;
      }
      
      // Apply Coin Collector upgrade multiplier from player
      if (this.player && this.player.coinCollectorLevel) {
        multiplier *= (1.0 + (this.player.coinCollectorLevel * 0.25));
      }
      
      coin.setCollectionRadiusMultiplier(multiplier);
      
      this.coinGroup.add(coin);
      this.coins.push(coin);
      return coin;
    }
  }

  /**
   * Handle coin overflow by removing oldest coins and creating a red coin
   */
  handleCoinOverflow(spawnX, spawnY, newCoinValue) {
    // Get all coins sorted by creation time (oldest first)
    const sortedCoins = [...this.coins].sort((a, b) => {
      const timeA = a.getCreationTime ? a.getCreationTime() : (a.creationTime || 0);
      const timeB = b.getCreationTime ? b.getCreationTime() : (b.creationTime || 0);
      return timeA - timeB;
    });

    // Calculate total value of coins to be removed
    let totalValue = newCoinValue; // Include the new coin's value
    const coinsToRemove = sortedCoins.slice(0, this.overflowRemoveCount);
    
    coinsToRemove.forEach(coin => {
      totalValue += coin.getValue ? coin.getValue() : coin.xpValue;
      // Remove from group and array
      this.coinGroup.remove(coin, true, true);
      const index = this.coins.indexOf(coin);
      if (index > -1) {
        this.coins.splice(index, 1);
      }
      coin.destroy();
    });

    // Create a red experience coin near the edge of player's visible area
    const playerX = this.player ? this.player.x : spawnX;
    const playerY = this.player ? this.player.y : spawnY;
    
    // Spawn red coin at a distance from player (near edge of visible area)
    const angle = Math.random() * Math.PI * 2;
    const distance = Phaser.Math.Between(300, 400); // Distance from player
    const redCoinX = playerX + Math.cos(angle) * distance;
    const redCoinY = playerY + Math.sin(angle) * distance;

    // Ensure red coin is within world bounds
    const worldBounds = this.scene.physics ? this.scene.physics.world.bounds : null;
    let finalX = redCoinX;
    let finalY = redCoinY;
    
    if (worldBounds) {
      finalX = Phaser.Math.Clamp(redCoinX, worldBounds.x + 20, worldBounds.width - 20);
      finalY = Phaser.Math.Clamp(redCoinY, worldBounds.y + 20, worldBounds.height - 20);
    }

    // Spawn red coin with accumulated value
    const redCoin = new Coin(this.scene, finalX, finalY, totalValue, true);
    
    // Apply Coin Collector multiplier from item if exists
    let multiplier = 1.0;
    if (this.scene.itemManager) {
      multiplier = this.scene.itemManager.getCoinCollectorMultiplier() || 1.0;
    }
    
    // Apply Coin Collector upgrade multiplier from player
    if (this.player && this.player.coinCollectorLevel) {
      multiplier *= (1.0 + (this.player.coinCollectorLevel * 0.25));
    }
    
    redCoin.setCollectionRadiusMultiplier(multiplier);
    
    this.coinGroup.add(redCoin);
    this.coins.push(redCoin);
    
    console.log(`Coin overflow: Removed ${coinsToRemove.length} oldest coins, created red coin with ${totalValue} XP`);
    
    return redCoin;
  }

  update(time, delta, player) {
    // Store player reference for overflow handling
    this.player = player;
    
    // Update level-up notifications
    if (this.levelUpNotification) {
      this.levelUpNotification.update();
    }
    
    // Update coins (no timeout - coins persist until collected)
    this.coins = this.coins.filter(coin => {
      if (!coin || !coin.active) return false;
      coin.update(time, delta, player);
      coin.checkPlayerCollision(player, time, delta);
      return coin.active;
    });
  }

  getXPPercentage() {
    if (this.xpToNextLevel === 0) return 1;
    return this.currentXP / this.xpToNextLevel;
  }
}

