import Phaser from 'phaser';
import { getUpgradeTypeDisplayName } from './WeaponUpgradeTypes';

/**
 * UpgradeUI - Manages weapon upgrade selection UI
 */
export default class UpgradeUI {
  constructor(scene) {
    this.scene = scene;
    this.isVisible = false;
    this.currentWeapon = null;
    this.upgradeOptions = [];
    this.upgradeUIElements = [];
  }
  
  /**
   * Show upgrade UI for a weapon
   * @param {Weapon} weapon - The weapon that leveled up
   * @param {number} level - The new weapon level
   */
  showUpgradeUI(weapon, level) {
    if (this.isVisible) {
      return; // Already showing
    }
    
    this.currentWeapon = weapon;
    this.isVisible = true;
    
    // Clean up any existing UI
    this.cleanup();
    
    // Generate upgrade options
    this.generateUpgradeOptions();
    
    if (this.upgradeOptions.length === 0) {
      // No upgrades available
      this.hideUpgradeUI();
      return;
    }
    
    // Set level up screen active flag to prevent damage
    if (this.scene && this.scene.setLevelUpScreenActive) {
      this.scene.setLevelUpScreenActive(true);
    }
    
    // Pause game systems
    this.pauseGame();
    
    // Render UI
    this.render(weapon, level);
  }
  
  /**
   * Hide upgrade UI
   */
  hideUpgradeUI() {
    this.isVisible = false;
    this.currentWeapon = null;
    this.upgradeOptions = [];
    
    // Clear level up screen active flag to re-enable damage
    if (this.scene && this.scene.setLevelUpScreenActive) {
      this.scene.setLevelUpScreenActive(false);
    }
    
    // Clean up UI elements
    this.cleanup();
    
    // Resume game systems
    this.resumeGame();
  }
  
  /**
   * Generate upgrade options for current weapon
   */
  generateUpgradeOptions() {
    if (!this.currentWeapon) return;
    
    this.upgradeOptions = [];
    
    // Get available upgrade paths
    const upgradePaths = this.currentWeapon.getAvailableUpgradePaths();
    
    // Filter to only show upgrades that can still be upgraded
    const availableUpgrades = upgradePaths.filter(path => path.canUpgrade);
    
    availableUpgrades.forEach(upgradePath => {
      this.upgradeOptions.push({
        type: upgradePath.type,
        displayName: upgradePath.displayName,
        description: this.getUpgradeDescription(upgradePath.type, upgradePath.currentLevel + 1),
        currentLevel: upgradePath.currentLevel,
        maxLevel: upgradePath.maxLevel
      });
    });
  }
  
  /**
   * Get upgrade description
   */
  getUpgradeDescription(upgradeType, nextLevel) {
    if (!this.currentWeapon) return '';
    
    // Try to get description from weapon
    if (this.currentWeapon.getUpgradeDescription) {
      return this.currentWeapon.getUpgradeDescription(upgradeType);
    }
    
    // Fallback to generic description
    return `Upgrade ${getUpgradeTypeDisplayName(upgradeType)} to level ${nextLevel}`;
  }
  
  /**
   * Select an upgrade
   * @param {number} index - Index of upgrade option
   */
  selectUpgrade(index) {
    if (!this.currentWeapon || index >= this.upgradeOptions.length) return;
    
    const selectedUpgrade = this.upgradeOptions[index];
    
    // Apply upgrade to weapon
    if (this.currentWeapon.applyUpgrade) {
      this.currentWeapon.applyUpgrade(selectedUpgrade.type);
    }
    
    // Hide UI after selection
    this.hideUpgradeUI();
    
    // Update weapon/item display to show new level
    if (this.scene && this.scene.updateWeaponItemDisplay) {
      this.scene.updateWeaponItemDisplay();
    }
    
    // Emit event to notify other systems
    if (this.scene && this.scene.events) {
      this.scene.events.emit('closeUpgradeWindow');
      this.scene.events.emit('upgradeApplied', {
        weapon: this.currentWeapon,
        upgradeType: selectedUpgrade.type
      });
    }
  }
  
  /**
   * Render upgrade UI
   */
  render(weapon, level) {
    if (!this.scene) return;
    
    const width = this.scene.scale.gameSize.width;
    const height = this.scene.scale.gameSize.height;
    
    // Background overlay
    const overlay = this.scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.8);
    overlay.setScrollFactor(0).setDepth(100);
    this.upgradeUIElements.push(overlay);
    
    // Title
    const title = this.scene.add.text(width / 2, height / 2 - 250, 'Weapon Level Up!', {
      fontSize: '64px',
      fill: '#fff',
      fontFamily: 'Arial',
      fontWeight: 'bold'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(101);
    this.upgradeUIElements.push(title);
    
    // Subtitle
    const weaponName = weapon.getEvolutionName ? (weapon.isEvolved ? weapon.getEvolutionName() : weapon.weaponType) : weapon.weaponType;
    const subtitle = this.scene.add.text(width / 2, height / 2 - 180, `${weaponName} reached level ${level}! Choose an upgrade:`, {
      fontSize: '28px',
      fill: '#fff',
      fontFamily: 'Arial'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(101);
    this.upgradeUIElements.push(subtitle);
    
    // Create upgrade buttons
    const buttonWidth = 280;
    const buttonHeight = 180;
    const spacing = 20;
    const totalWidth = (buttonWidth * this.upgradeOptions.length) + (spacing * (this.upgradeOptions.length - 1));
    const startX = (width - totalWidth) / 2 + (buttonWidth / 2);
    
    this.upgradeOptions.forEach((upgradeOption, index) => {
      const x = startX + index * (buttonWidth + spacing);
      const y = height / 2 + 50;
      
      // Button background
      const button = this.scene.add.rectangle(x, y, buttonWidth, buttonHeight, 0x4a90e2)
        .setInteractive({ useHandCursor: true })
        .setScrollFactor(0)
        .setDepth(101);
      
      button.on('pointerdown', () => {
        this.selectUpgrade(index);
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
      const buttonText = this.scene.add.text(x, y - 50, upgradeOption.displayName, {
        fontSize: '20px',
        fill: '#fff',
        fontFamily: 'Arial',
        fontWeight: 'bold',
        wordWrap: { width: buttonWidth - 30 },
        align: 'center'
      }).setOrigin(0.5).setScrollFactor(0).setDepth(102);
      this.upgradeUIElements.push(buttonText);
      
      // Level indicator
      const levelText = this.scene.add.text(x, y + 10, `Level ${upgradeOption.currentLevel + 1}/${upgradeOption.maxLevel}`, {
        fontSize: '14px',
        fill: '#e0e0e0',
        fontFamily: 'Arial',
        align: 'center'
      }).setOrigin(0.5).setScrollFactor(0).setDepth(102);
      this.upgradeUIElements.push(levelText);
      
      // Description
      const desc = this.scene.add.text(x, y + 40, upgradeOption.description, {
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
   * Pause game systems
   */
  pauseGame() {
    if (!this.scene) return;
    
    // Pause game timer
    if (this.scene.gameTimer) {
      this.scene.gameTimer.paused = true;
    }
    
    // Pause monster spawner
    if (this.scene.monsterSpawner) {
      this.scene.monsterSpawner.pause();
      if (this.scene.monsterSpawner.spawnTimer) {
        this.scene.monsterSpawner.spawnTimer.paused = true;
      }
    }
    
    // Pause weapon manager to stop all weapon effects
    if (this.scene.weaponManager) {
      this.scene.weaponManager.paused = true;
    }
    
    // Pause physics
    if (this.scene.physics) {
      this.scene.physics.pause();
    }
    
    // Make player invulnerable
    if (this.scene.player) {
      this.scene.player.isInvulnerable = true;
    }
    
    // Disable weapons (they won't update)
    if (this.scene.weaponManager) {
      this.scene.weaponManager.paused = true;
    }
  }
  
  /**
   * Resume game systems
   */
  resumeGame() {
    if (!this.scene) return;
    
    // Resume game timer
    if (this.scene.gameTimer) {
      this.scene.gameTimer.paused = false;
    }
    
    // Resume monster spawner
    if (this.scene.monsterSpawner) {
      this.scene.monsterSpawner.start();
      if (this.scene.monsterSpawner.spawnTimer) {
        this.scene.monsterSpawner.spawnTimer.paused = false;
      }
    }
    
    // Resume weapon manager to allow weapon effects again
    if (this.scene.weaponManager) {
      this.scene.weaponManager.paused = false;
    }
    
    // Resume physics
    if (this.scene.physics) {
      this.scene.physics.resume();
    }
    
    // Remove player invulnerability
    if (this.scene.player) {
      this.scene.player.isInvulnerable = false;
    }
    
    // Re-enable weapons
    if (this.scene.weaponManager) {
      this.scene.weaponManager.paused = false;
    }
  }
  
  /**
   * Clean up UI elements
   */
  cleanup() {
    if (this.upgradeUIElements && this.upgradeUIElements.length > 0) {
      this.upgradeUIElements.forEach(element => {
        if (element && element.active !== false) {
          try {
            if (element.destroy) {
              element.destroy();
            }
          } catch (error) {
            console.warn('Error cleaning up upgrade UI element:', error);
          }
        }
      });
      this.upgradeUIElements = [];
    }
  }
  
  /**
   * Destroy upgrade UI
   */
  destroy() {
    this.cleanup();
    this.isVisible = false;
    this.currentWeapon = null;
    this.upgradeOptions = [];
  }
}

