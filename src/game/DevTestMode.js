import Monster from './Monster';

/**
 * Developer Test Mode - In-game testing system for weapons and features
 * Press F1 to toggle test mode
 */
export default class DevTestMode {
  constructor(scene) {
    this.scene = scene;
    this.isActive = false;
    this.currentTestWeapon = null; // Renamed to avoid conflict with method name
    this.testUI = null;
    this.testUIElements = [];
    
    // Bind key handler
    this.keyHandler = this.handleKeyPress.bind(this);
  }
  
  /**
   * Initialize test mode
   */
  init() {
    // Listen for F1 key to toggle test mode
    if (this.scene.input && this.scene.input.keyboard) {
      this.scene.input.keyboard.on('keydown-F1', () => {
        this.toggle();
      });
    }
  }
  
  /**
   * Toggle test mode on/off
   */
  toggle() {
    if (this.isActive) {
      this.deactivate();
    } else {
      this.activate();
    }
  }
  
  /**
   * Activate test mode
   */
  activate() {
    if (this.isActive) return;
    
    this.isActive = true;
    console.log('Dev Test Mode Activated');
    this.showTestMenu();
  }
  
  /**
   * Deactivate test mode
   */
  deactivate() {
    if (!this.isActive) return;
    
    this.isActive = false;
    console.log('Dev Test Mode Deactivated');
    this.hideTestMenu();
    
    // Don't remove test weapons when closing menu - user can keep them
    // Only clear the currentTestWeapon reference so it can be set again
    this.currentTestWeapon = null;
  }
  
  /**
   * Show test menu UI
   */
  showTestMenu() {
    if (!this.scene) return;
    
    const { width, height } = this.scene.cameras.main;
    
    // Background overlay
    const overlay = this.scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.7)
      .setInteractive()
      .setScrollFactor(0)
      .setDepth(1999);
    this.testUIElements.push(overlay);
    
    // Background panel
    const panelWidth = 700;
    const panelHeight = 600;
    const panelX = width / 2;
    const panelY = height / 2;
    const panel = this.scene.add.rectangle(panelX, panelY, panelWidth, panelHeight, 0x2c3e50, 0.95);
    panel.setScrollFactor(0).setDepth(2000);
    panel.setStrokeStyle(3, 0x00ff00);
    this.testUIElements.push(panel);
    
    // Handle overlay click to close
    overlay.on('pointerdown', (pointer) => {
      const worldX = pointer.worldX;
      const worldY = pointer.worldY;
      const panelBounds = {
        left: panelX - panelWidth / 2,
        right: panelX + panelWidth / 2,
        top: panelY - panelHeight / 2,
        bottom: panelY + panelHeight / 2
      };
      if (worldX < panelBounds.left || worldX > panelBounds.right ||
          worldY < panelBounds.top || worldY > panelBounds.bottom) {
        this.deactivate();
      }
    });
    
    // Close button
    const closeButton = this.scene.add.rectangle(panelX + panelWidth / 2 - 20, panelY - panelHeight / 2 + 20, 40, 30, 0xff0000, 0.8)
      .setInteractive({ useHandCursor: true })
      .setScrollFactor(0)
      .setDepth(2001);
    closeButton.on('pointerdown', () => { this.deactivate(); });
    closeButton.on('pointerover', () => { closeButton.setFillStyle(0xff4444, 0.9); });
    closeButton.on('pointerout', () => { closeButton.setFillStyle(0xff0000, 0.8); });
    this.testUIElements.push(closeButton);
    const closeText = this.scene.add.text(panelX + panelWidth / 2 - 20, panelY - panelHeight / 2 + 20, 'X', {
      fontSize: '20px', fill: '#fff', fontFamily: 'Arial', fontWeight: 'bold'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(2002);
    this.testUIElements.push(closeText);
    
    // Title
    const title = this.scene.add.text(panelX, panelY - panelHeight / 2 + 30, 'DEV TEST MODE', {
      fontSize: '28px',
      fill: '#00ff00',
      fontFamily: 'Arial',
      fontWeight: 'bold'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(2001);
    this.testUIElements.push(title);
    
    const subtitle = this.scene.add.text(panelX, panelY - panelHeight / 2 + 60, 'Press F1 to close', {
      fontSize: '14px',
      fill: '#ffffff',
      fontFamily: 'Arial'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(2001);
    this.testUIElements.push(subtitle);
    
    // Weapons section title
    const weaponsTitle = this.scene.add.text(panelX - panelWidth / 2 + 20, panelY - panelHeight / 2 + 90, 'WEAPONS', {
      fontSize: '20px', fill: '#ffaa00', fontFamily: 'Arial', fontWeight: 'bold'
    }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(2001);
    this.testUIElements.push(weaponsTitle);
    
    // Available weapon types (all weapons)
    const availableWeapons = [
      'badger-boomerang', 'badger-grenade',
      'badger-bolt', 'badger-claw', 'badger-beam', 'badger-den',
      'dirt-blaster', 'berry-swarm', 'honey-splash', 'boulder-roll',
      'burrow-burst', 'mushroom-mines', 'badger-roar', 'stick-javelin',
      'beetle-brigade'
    ];
    
    const weaponNames = {
      'badger-boomerang': 'Boomerang', 'badger-grenade': 'Grenade',
      'badger-bolt': 'Bolt', 'badger-claw': 'Claw', 'badger-beam': 'Beam',
      'badger-den': 'Den', 'dirt-blaster': 'Dirt', 'berry-swarm': 'Berry',
      'honey-splash': 'Honey', 'boulder-roll': 'Boulder', 'burrow-burst': 'Burrow',
      'mushroom-mines': 'Mushroom', 'badger-roar': 'Roar', 'stick-javelin': 'Javelin',
      'beetle-brigade': 'Beetle'
    };
    
    const iconSize = 50;
    const iconsPerRow = 6;
    // Tight horizontal spacing - just enough to fit icons across the row
    const horizontalPadding = 5; // Small padding between icons
    const availableWidth = panelWidth - 60; // Leave 30px margin on each side
    const horizontalSpacing = (availableWidth - iconSize) / (iconsPerRow - 1); // Space between icon centers
    // Tight vertical spacing
    const verticalSpacing = iconSize + 10; // Small gap between rows
    const startX = -panelWidth / 2 + 30;
    const startY = -panelHeight / 2 + 130;
    
    availableWeapons.forEach((weaponType, index) => {
      const row = Math.floor(index / iconsPerRow);
      const col = index % iconsPerRow;
      const x = startX + col * horizontalSpacing;
      const y = startY + row * verticalSpacing;
      const worldX = panelX + x;
      const worldY = panelY + y;
      
      const hasWeapon = this.scene.weaponManager && this.scene.weaponManager.weapons.some(w => w.weaponType === weaponType);
      
      const iconBg = this.scene.add.rectangle(worldX, worldY, iconSize, iconSize, hasWeapon ? 0x00ff00 : 0x444444, 0.8)
        .setInteractive({ useHandCursor: true })
        .setStrokeStyle(2, hasWeapon ? 0x00ff00 : 0x888888)
        .setScrollFactor(0)
        .setDepth(2001);
      
      iconBg.on('pointerdown', () => {
        if (this.scene.weaponManager) {
          this.scene.weaponManager.addWeapon(weaponType);
          // Find the weapon we just added and set it as current test weapon
          const weapons = this.scene.weaponManager.getWeapons();
          this.currentTestWeapon = weapons.find(w => w.weaponType === weaponType);
          // Update UI display
          if (this.scene.updateWeaponItemDisplay) {
            this.scene.updateWeaponItemDisplay();
          }
          this.hideTestMenu();
          this.showTestMenu(); // Refresh
        }
      });
      
      iconBg.on('pointerover', () => { iconBg.setFillStyle(hasWeapon ? 0x00ff00 : 0x555555, 0.9); });
      iconBg.on('pointerout', () => { iconBg.setFillStyle(hasWeapon ? 0x00ff00 : 0x444444, 0.8); });
      this.testUIElements.push(iconBg);
      
      const weaponText = this.scene.add.text(worldX, worldY, weaponNames[weaponType] || weaponType.substring(0, 4), {
        fontSize: '10px', fill: '#fff', fontFamily: 'Arial', align: 'center',
        wordWrap: { width: iconSize - 4 }
      }).setOrigin(0.5).setScrollFactor(0).setDepth(2002);
      this.testUIElements.push(weaponText);
      
      if (hasWeapon) {
        const checkmark = this.scene.add.text(worldX + iconSize / 2 - 6, worldY - iconSize / 2 + 6, '✓', {
          fontSize: '14px', fill: '#00ff00', fontFamily: 'Arial', fontWeight: 'bold'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(2002);
        this.testUIElements.push(checkmark);
      }
    });
    
    // Items section
    const itemsTitleY = panelY + startY + Math.ceil(availableWeapons.length / iconsPerRow) * verticalSpacing + 15;
    const itemsTitle = this.scene.add.text(panelX - panelWidth / 2 + 20, itemsTitleY, 'ITEMS', {
      fontSize: '20px', fill: '#00ff00', fontFamily: 'Arial', fontWeight: 'bold'
    }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(2001);
    this.testUIElements.push(itemsTitle);
    
    const availableItems = ['health-regen', 'damage-boost', 'speed-boost', 'cooldown-reduction'];
    const itemNames = {
      'health-regen': 'Vitality', 'damage-boost': 'Strength',
      'speed-boost': 'Swiftness', 'cooldown-reduction': 'Quickness'
    };
    const itemsStartY = startY + Math.ceil(availableWeapons.length / iconsPerRow) * verticalSpacing + 35;
    
    availableItems.forEach((itemType, index) => {
      const col = index % iconsPerRow;
      const row = Math.floor(index / iconsPerRow);
      const x = startX + col * horizontalSpacing;
      const y = itemsStartY + row * verticalSpacing;
      const itemWorldX = panelX + x;
      const itemWorldY = panelY + y;
      
      const hasItem = this.scene.itemManager && this.scene.itemManager.hasItem(itemType);
      const iconBg = this.scene.add.rectangle(itemWorldX, itemWorldY, iconSize, iconSize, hasItem ? 0x00ff00 : 0x444444, 0.8)
        .setInteractive({ useHandCursor: true })
        .setStrokeStyle(2, hasItem ? 0x00ff00 : 0x888888)
        .setScrollFactor(0)
        .setDepth(2001);
      
      iconBg.on('pointerdown', () => {
        if (this.scene.itemManager) {
          this.scene.itemManager.addItem(itemType);
          this.hideTestMenu();
          this.showTestMenu(); // Refresh
        }
      });
      
      iconBg.on('pointerover', () => { iconBg.setFillStyle(hasItem ? 0x00ff00 : 0x555555, 0.9); });
      iconBg.on('pointerout', () => { iconBg.setFillStyle(hasItem ? 0x00ff00 : 0x444444, 0.8); });
      this.testUIElements.push(iconBg);
      
      const itemText = this.scene.add.text(itemWorldX, itemWorldY, itemNames[itemType] || itemType.substring(0, 4), {
        fontSize: '10px', fill: '#fff', fontFamily: 'Arial', align: 'center',
        wordWrap: { width: iconSize - 4 }
      }).setOrigin(0.5).setScrollFactor(0).setDepth(2002);
      this.testUIElements.push(itemText);
      
      if (hasItem) {
        const checkmark = this.scene.add.text(itemWorldX + iconSize / 2 - 6, itemWorldY - iconSize / 2 + 6, '✓', {
          fontSize: '14px', fill: '#00ff00', fontFamily: 'Arial', fontWeight: 'bold'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(2002);
        this.testUIElements.push(checkmark);
      }
    });
    
    // Events section
    const eventsTitleY = panelY + itemsStartY + Math.ceil(availableItems.length / iconsPerRow) * verticalSpacing + 15;
    const eventsTitle = this.scene.add.text(panelX - panelWidth / 2 + 20, eventsTitleY, 'EVENTS', {
      fontSize: '20px', fill: '#ffaa00', fontFamily: 'Arial', fontWeight: 'bold'
    }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(2001);
    this.testUIElements.push(eventsTitle);
    
    const eventButtons = [
      { name: 'Wave', color: 0x00ffff, event: 'wave' },
      { name: 'Burst', color: 0xff6600, event: 'burst' },
      { name: 'Boss', color: 0xff0000, event: 'boss' }
    ];
    const eventsStartY = itemsStartY + Math.ceil(availableItems.length / iconsPerRow) * verticalSpacing + 35;
    const eventButtonWidth = 120;
    const eventButtonHeight = 40;
    const eventButtonSpacing = 20;
    const totalEventWidth = eventButtons.length * eventButtonWidth + (eventButtons.length - 1) * eventButtonSpacing;
    const eventsStartX = -totalEventWidth / 2;
    
    eventButtons.forEach((eventBtn, index) => {
      const btnX = panelX + eventsStartX + index * (eventButtonWidth + eventButtonSpacing) + eventButtonWidth / 2;
      const btnY = panelY + eventsStartY;
      
      const button = this.scene.add.rectangle(btnX, btnY, eventButtonWidth, eventButtonHeight, eventBtn.color, 0.8)
        .setInteractive({ useHandCursor: true })
        .setStrokeStyle(2, 0xffffff)
        .setScrollFactor(0)
        .setDepth(2001);
      
      button.on('pointerdown', () => {
        if (this.scene.monsterSpawner) {
          switch (eventBtn.event) {
            case 'wave': this.scene.monsterSpawner.triggerWaveEvent(); break;
            case 'burst': this.scene.monsterSpawner.triggerBurstEvent(); break;
            case 'boss': this.scene.monsterSpawner.triggerBossEvent(); break;
          }
        }
      });
      
      button.on('pointerover', () => { button.setFillStyle(eventBtn.color, 0.9); });
      button.on('pointerout', () => { button.setFillStyle(eventBtn.color, 0.8); });
      this.testUIElements.push(button);
      
      const buttonText = this.scene.add.text(btnX, btnY, eventBtn.name, {
        fontSize: '16px', fill: '#fff', fontFamily: 'Arial', fontWeight: 'bold'
      }).setOrigin(0.5).setScrollFactor(0).setDepth(2002);
      this.testUIElements.push(buttonText);
    });
    
    // Test monster spawn button (moved to bottom)
    const buttonsStartY = panelY + eventsStartY + 60;
    const buttonWidth = 180;
    const buttonSpacing = 20;
    const totalButtonsWidth = (buttonWidth * 4) + (buttonSpacing * 3); // 4 buttons now
    const buttonsStartX = panelX - totalButtonsWidth / 2 + buttonWidth / 2;
    
    const spawnButton = this.scene.add.rectangle(buttonsStartX, buttonsStartY, buttonWidth, 40, 0x333333)
      .setInteractive({ useHandCursor: true })
      .setScrollFactor(0)
      .setDepth(2001);
    spawnButton.on('pointerdown', () => { this.spawnTestMonsters(10); });
    spawnButton.on('pointerover', () => { spawnButton.setFillStyle(0x555555); });
    spawnButton.on('pointerout', () => { spawnButton.setFillStyle(0x333333); });
    this.testUIElements.push(spawnButton);
    const spawnText = this.scene.add.text(buttonsStartX, buttonsStartY, 'Spawn 10 Monsters', {
      fontSize: '14px', fill: '#ffffff', fontFamily: 'Arial'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(2002);
    this.testUIElements.push(spawnText);
    
    // Max out weapon button
    const maxButtonX = buttonsStartX + buttonWidth + buttonSpacing;
    const maxButton = this.scene.add.rectangle(maxButtonX, buttonsStartY, buttonWidth, 40, 0x333333)
      .setInteractive({ useHandCursor: true })
      .setScrollFactor(0)
      .setDepth(2001);
    maxButton.on('pointerdown', () => {
      if (this.currentTestWeapon) {
        this.maxOutWeapon(this.currentTestWeapon);
        // Refresh menu to show updated weapon state
        this.hideTestMenu();
        this.showTestMenu();
      } else {
        console.warn('No weapon selected. Click a weapon icon first to select it.');
      }
    });
    maxButton.on('pointerover', () => { maxButton.setFillStyle(0x555555); });
    maxButton.on('pointerout', () => { maxButton.setFillStyle(0x333333); });
    this.testUIElements.push(maxButton);
    const maxText = this.scene.add.text(maxButtonX, buttonsStartY, 'Max Out Weapon', {
      fontSize: '14px', fill: '#ffffff', fontFamily: 'Arial'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(2002);
    this.testUIElements.push(maxText);
    
    // Remove test weapon button
    const removeButtonX = maxButtonX + buttonWidth + buttonSpacing;
    const removeButton = this.scene.add.rectangle(removeButtonX, buttonsStartY, buttonWidth, 40, 0xff3333)
      .setInteractive({ useHandCursor: true })
      .setScrollFactor(0)
      .setDepth(2001);
    removeButton.on('pointerdown', () => { this.removeTestWeapon(); });
    removeButton.on('pointerover', () => { removeButton.setFillStyle(0xff5555); });
    removeButton.on('pointerout', () => { removeButton.setFillStyle(0xff3333); });
    this.testUIElements.push(removeButton);
    const removeText = this.scene.add.text(removeButtonX, buttonsStartY, 'Remove Weapon', {
      fontSize: '14px', fill: '#ffffff', fontFamily: 'Arial'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(2002);
    this.testUIElements.push(removeText);
    
    // Set timer to just before boss phase button
    const timerButtonX = removeButtonX + buttonWidth + buttonSpacing;
    const timerButton = this.scene.add.rectangle(timerButtonX, buttonsStartY, buttonWidth, 40, 0x00aaff)
      .setInteractive({ useHandCursor: true })
      .setScrollFactor(0)
      .setDepth(2001);
    timerButton.on('pointerdown', () => {
      if (this.scene && this.scene.gameTimeRemaining !== undefined) {
        const totalGameTime = 10 * 60 * 1000; // 10 minutes total
        // Set timer to 1 second remaining (just before boss phase starts)
        this.scene.gameTimeRemaining = 1000; // 1 second remaining
        console.log('Set game timer to 1 second remaining (just before boss phase)');
        
        // Update monster spawner's gameTime to match (elapsed time = total - remaining)
        if (this.scene.monsterSpawner) {
          const elapsedTime = totalGameTime - this.scene.gameTimeRemaining;
          this.scene.monsterSpawner.gameTime = elapsedTime;
          console.log(`Set monster spawner gameTime to ${elapsedTime / 60000} minutes elapsed`);
        }
        
        // Update timer display immediately
        if (this.scene.updateTimer) {
          this.scene.updateTimer();
        }
      }
    });
    timerButton.on('pointerover', () => { timerButton.setFillStyle(0x22bbff, 0.9); });
    timerButton.on('pointerout', () => { timerButton.setFillStyle(0x00aaff, 0.8); });
    this.testUIElements.push(timerButton);
    const timerText = this.scene.add.text(timerButtonX, buttonsStartY, 'Set Timer: Boss', {
      fontSize: '14px', fill: '#ffffff', fontFamily: 'Arial'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(2002);
    this.testUIElements.push(timerText);
  }
  
  /**
   * Hide test menu UI
   */
  hideTestMenu() {
    this.testUIElements.forEach(element => {
      if (element && element.destroy) {
        element.destroy();
      }
    });
    this.testUIElements = [];
  }
  
  /**
   * Test a specific weapon
   */
  testWeapon(weaponType) {
    if (!this.scene || !this.scene.weaponManager) return;
    
    // Remove existing test weapon
    this.removeTestWeapon();
    
    // Add weapon to player
    this.scene.weaponManager.addWeapon(weaponType);
    
    // Find the weapon we just added
    const weapons = this.scene.weaponManager.getWeapons();
    this.currentTestWeapon = weapons.find(w => w.weaponType === weaponType);
    
    if (this.currentTestWeapon) {
      console.log(`Testing weapon: ${weaponType}`);
      // Max out the weapon for testing
      this.maxOutWeapon(this.currentTestWeapon);
    }
  }
  
  /**
   * Max out a weapon for testing
   */
  maxOutWeapon(weapon) {
    if (!weapon) {
      console.warn('No weapon selected to max out');
      return;
    }
    
    console.log(`Maxing out weapon: ${weapon.weaponType}`);
    
    // Level up weapon to max level (silently, without triggering UI)
    while (weapon.level < weapon.maxLevel) {
      // Directly increment level and update damage without triggering upgrade UI
      weapon.level++;
      if (weapon.updateDamage) {
        weapon.updateDamage();
      }
    }
    
    // Apply all upgrades to max level
    const upgradePaths = weapon.getAvailableUpgradePaths();
    upgradePaths.forEach(upgradePath => {
      const maxLevel = weapon.getMaxUpgradeLevel(upgradePath.type);
      const currentLevel = weapon.getUpgradeLevel(upgradePath.type);
      
      for (let i = currentLevel; i < maxLevel; i++) {
        weapon.applyUpgrade(upgradePath.type);
      }
    });
    
    // Trigger evolution if possible
    if (weapon.canEvolve && weapon.canEvolve()) {
      weapon.evolve();
      console.log(`Weapon evolved to: ${weapon.getEvolutionName()}`);
    }
    
    // Update weapon display
    if (this.scene && this.scene.updateWeaponItemDisplay) {
      this.scene.updateWeaponItemDisplay();
    }
    
    console.log(`Weapon maxed out: Level ${weapon.level || weapon.getWeaponLevel()}, Evolved: ${weapon.isEvolved}`);
  }
  
  /**
   * Spawn test monsters around player
   */
  spawnTestMonsters(count = 10, monsterType = 'basic') {
    if (!this.scene || !this.scene.player || !this.scene.monsterSpawner) return;
    
    const playerX = this.scene.player.x;
    const playerY = this.scene.player.y;
    
    console.log(`Spawning ${count} test monsters of type: ${monsterType}`);
    
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const distance = 200;
      const spawnX = playerX + Math.cos(angle) * distance;
      const spawnY = playerY + Math.sin(angle) * distance;
      
      const monster = new Monster(this.scene, spawnX, spawnY, monsterType);
      monster.setTarget(this.scene.player);
      this.scene.monsterSpawner.monsters.add(monster);
    }
  }
  
  /**
   * Remove test weapon (only removes the currently selected test weapon)
   */
  removeTestWeapon() {
    if (!this.currentTestWeapon || !this.scene || !this.scene.weaponManager) {
      console.warn('No test weapon selected to remove');
      return;
    }
    
    const weaponType = this.currentTestWeapon.weaponType;
    console.log(`Removing test weapon: ${weaponType}`);
    
    // Remove weapon from weapon manager
    const weapons = this.scene.weaponManager.getWeapons();
    const index = weapons.indexOf(this.currentTestWeapon);
    if (index !== -1 && this.currentTestWeapon && !this.currentTestWeapon.destroyed) {
      // Check if weapon still exists and hasn't been destroyed
      try {
        this.currentTestWeapon.destroy();
        weapons.splice(index, 1);
        if (this.scene.weaponManager.weaponGroup) {
          this.scene.weaponManager.weaponGroup.remove(this.currentTestWeapon, true, true);
        }
      } catch (error) {
        console.warn('Error removing test weapon:', error);
        // Weapon might already be destroyed, just remove from array
        weapons.splice(index, 1);
      }
    } else {
      console.warn('Test weapon not found in weapons array or already destroyed');
    }
    
    this.currentTestWeapon = null;
    
    // Update weapon display
    if (this.scene && this.scene.updateWeaponItemDisplay) {
      this.scene.updateWeaponItemDisplay();
    }
  }
  
  /**
   * Get weapon display name
   */
  getWeaponDisplayName(weaponType) {
    const names = {
      'dirt-blaster': 'Dirt Blaster',
      'berry-swarm': 'Berry Swarm',
      'honey-splash': 'Honey Splash',
      'badger-claw': 'Badger Claw',
      'boulder-roll': 'Boulder Roll',
      'burrow-burst': 'Burrow Burst',
      'mushroom-mines': 'Mushroom Mines',
      'badger-roar': 'Badger Roar',
      'stick-javelin': 'Stick Javelin',
      'beetle-brigade': 'Beetle Brigade',
      'badger-den': 'Badger Den'
    };
    return names[weaponType] || weaponType;
  }
  
  /**
   * Handle key press
   */
  handleKeyPress(event) {
    if (event.key === 'F1') {
      event.preventDefault();
      this.toggle();
    }
  }
  
  /**
   * Cleanup
   */
  destroy() {
    this.deactivate();
    if (this.scene && this.scene.input && this.scene.input.keyboard) {
      this.scene.input.keyboard.off('keydown-F1');
    }
  }
}

