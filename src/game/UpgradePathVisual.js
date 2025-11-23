import Phaser from 'phaser';
import { getUpgradeTypeDisplayName } from './WeaponUpgradeTypes';

/**
 * UpgradePathVisual - Visual representation of weapon upgrade paths
 */
export default class UpgradePathVisual {
  constructor(scene, weapon) {
    this.scene = scene;
    this.weapon = weapon;
    this.upgradeIcons = new Map();
    this.visualElements = [];
  }
  
  /**
   * Initialize upgrade icons
   */
  initializeIcons() {
    if (!this.weapon || !this.scene) return;
    
    // Get available upgrade paths
    const upgradePaths = this.weapon.getAvailableUpgradePaths();
    
    upgradePaths.forEach(upgradePath => {
      const icon = this.createUpgradeIcon(upgradePath.type);
      this.upgradeIcons.set(upgradePath.type, icon);
    });
  }
  
  /**
   * Create upgrade icon
   */
  createUpgradeIcon(upgradeType) {
    if (!this.scene) return null;
    
    // Create icon container (will be positioned by parent)
    const icon = {
      type: upgradeType,
      sprite: null,
      levelBar: null,
      tooltip: null,
      elements: []
    };
    
    return icon;
  }
  
  /**
   * Update visual representation
   */
  update() {
    if (!this.weapon || !this.scene) return;
    
    // Update each upgrade icon
    this.upgradeIcons.forEach((icon, upgradeType) => {
      const level = this.weapon.getUpgradeLevel(upgradeType);
      const maxLevel = this.weapon.getMaxUpgradeLevel(upgradeType);
      
      // Update fill level if level bar exists
      if (icon.levelBar) {
        const fillPercentage = maxLevel > 0 ? level / maxLevel : 0;
        this.updateLevelBar(icon.levelBar, fillPercentage);
      }
      
      // Update tooltip if it exists
      if (icon.tooltip) {
        const tooltipText = this.getUpgradeTooltip(upgradeType, level, maxLevel);
        if (icon.tooltip.setText) {
          icon.tooltip.setText(tooltipText);
        }
      }
    });
  }
  
  /**
   * Update level bar fill
   */
  updateLevelBar(levelBar, fillPercentage) {
    if (!levelBar || !this.scene) return;
    
    // Clear and redraw level bar
    levelBar.clear();
    
    const barWidth = 40;
    const barHeight = 4;
    const fillWidth = barWidth * fillPercentage;
    
    // Background
    levelBar.fillStyle(0x333333, 1);
    levelBar.fillRect(0, 0, barWidth, barHeight);
    
    // Fill
    const fillColor = fillPercentage >= 1 ? 0x00ff00 : 0x4a90e2;
    levelBar.fillStyle(fillColor, 1);
    levelBar.fillRect(0, 0, fillWidth, barHeight);
  }
  
  /**
   * Get upgrade tooltip text
   */
  getUpgradeTooltip(upgradeType, level, maxLevel) {
    const displayName = getUpgradeTypeDisplayName(upgradeType);
    const description = this.getUpgradeDescription(upgradeType, level);
    
    return `${displayName}: ${level}/${maxLevel}\n${description}`;
  }
  
  /**
   * Get upgrade description
   */
  getUpgradeDescription(upgradeType, level) {
    if (!this.weapon) return '';
    
    // Try to get description from weapon
    if (this.weapon.getUpgradeDescription) {
      return this.weapon.getUpgradeDescription(upgradeType);
    }
    
    // Fallback
    return `Current level: ${level}`;
  }
  
  /**
   * Create visual representation in UI (for weapon display)
   */
  createUIElements(x, y, width) {
    if (!this.scene || !this.weapon) return;
    
    // Clear existing elements
    this.destroyUIElements();
    
    const upgradePaths = this.weapon.getAvailableUpgradePaths();
    const iconSize = 30;
    const spacing = 5;
    const totalWidth = (iconSize + spacing) * upgradePaths.length - spacing;
    const startX = x - totalWidth / 2;
    
    upgradePaths.forEach((upgradePath, index) => {
      const iconX = startX + index * (iconSize + spacing);
      const iconY = y;
      
      // Create icon background
      const iconBg = this.scene.add.rectangle(iconX, iconY, iconSize, iconSize, 0x4a90e2, 0.8);
      iconBg.setScrollFactor(0).setDepth(50);
      this.visualElements.push(iconBg);
      
      // Create level bar
      const levelBar = this.scene.add.graphics();
      levelBar.setScrollFactor(0).setDepth(51);
      levelBar.x = iconX - 20;
      levelBar.y = iconY + 18;
      
      const level = this.weapon.getUpgradeLevel(upgradePath.type);
      const maxLevel = this.weapon.getMaxUpgradeLevel(upgradePath.type);
      const fillPercentage = maxLevel > 0 ? level / maxLevel : 0;
      this.updateLevelBar(levelBar, fillPercentage);
      
      this.visualElements.push(levelBar);
      
      // Create tooltip on hover
      iconBg.setInteractive({ useHandCursor: true });
      iconBg.on('pointerover', () => {
        this.showTooltip(iconX, iconY - 30, upgradePath.type, level, maxLevel);
      });
      iconBg.on('pointerout', () => {
        this.hideTooltip();
      });
    });
  }
  
  /**
   * Show tooltip
   */
  showTooltip(x, y, upgradeType, level, maxLevel) {
    if (!this.scene) return;
    
    const tooltipText = this.getUpgradeTooltip(upgradeType, level, maxLevel);
    
    // Create tooltip background
    const tooltipBg = this.scene.add.rectangle(x, y, 200, 60, 0x000000, 0.9);
    tooltipBg.setScrollFactor(0).setDepth(200);
    tooltipBg.setStrokeStyle(2, 0xffffff);
    
    // Create tooltip text
    const tooltip = this.scene.add.text(x, y, tooltipText, {
      fontSize: '12px',
      fill: '#fff',
      fontFamily: 'Arial',
      wordWrap: { width: 180 },
      align: 'center'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(201);
    
    this.tooltipElements = [tooltipBg, tooltip];
  }
  
  /**
   * Hide tooltip
   */
  hideTooltip() {
    if (this.tooltipElements) {
      this.tooltipElements.forEach(element => {
        if (element && element.destroy) {
          element.destroy();
        }
      });
      this.tooltipElements = [];
    }
  }
  
  /**
   * Destroy UI elements
   */
  destroyUIElements() {
    this.visualElements.forEach(element => {
      if (element && element.destroy) {
        element.destroy();
      }
    });
    this.visualElements = [];
    this.hideTooltip();
  }
  
  /**
   * Destroy visual system
   */
  destroy() {
    this.destroyUIElements();
    this.upgradeIcons.clear();
    this.weapon = null;
  }
}

