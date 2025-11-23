import Phaser from 'phaser';

/**
 * LevelUpNotification - Manages level-up notifications
 */
export default class LevelUpNotification {
  constructor(scene) {
    this.scene = scene;
    this.notifications = [];
    this.displayDuration = 3000; // 3 seconds
    this.notificationElements = [];
  }
  
  /**
   * Add a level-up notification
   * @param {Object} data - Notification data
   * @param {string} data.weaponName - Name of the weapon
   * @param {number} data.level - New level
   */
  addNotification(data) {
    const { weaponName, level } = data;
    
    this.notifications.push({
      weaponName: weaponName,
      level: level,
      timestamp: this.scene.time.now,
      id: Phaser.Math.RND.uuid()
    });
    
    // Create visual notification
    this.createNotificationVisual(weaponName, level);
  }
  
  /**
   * Create visual notification
   */
  createNotificationVisual(weaponName, level) {
    if (!this.scene) return;
    
    const width = this.scene.scale.gameSize.width;
    const height = this.scene.scale.gameSize.height;
    
    // Calculate position (top-right, stacking vertically)
    const notificationCount = this.notifications.length;
    const startY = 100;
    const spacing = 60;
    const y = startY + (notificationCount - 1) * spacing;
    const x = width - 300;
    
    // Background panel
    const panel = this.scene.add.rectangle(x, y, 280, 50, 0x000000, 0.7);
    panel.setScrollFactor(0).setDepth(200);
    panel.setStrokeStyle(2, 0x4a90e2);
    
    // Text
    const text = this.scene.add.text(x, y, `${weaponName} Level ${level}!`, {
      fontSize: '18px',
      fill: '#fff',
      fontFamily: 'Arial',
      fontWeight: 'bold'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(201);
    
    // Store elements for cleanup
    const notificationData = {
      panel: panel,
      text: text,
      startTime: this.scene.time.now
    };
    
    this.notificationElements.push(notificationData);
    
    // Animate in
    panel.setAlpha(0);
    text.setAlpha(0);
    
    this.scene.tweens.add({
      targets: [panel, text],
      alpha: 1,
      duration: 300,
      ease: 'Power2'
    });
    
    // Schedule fade out and removal
    this.scene.time.delayedCall(this.displayDuration, () => {
      this.removeNotification(notificationData);
    });
  }
  
  /**
   * Remove notification
   */
  removeNotification(notificationData) {
    if (!notificationData) return;
    
    // Fade out
    this.scene.tweens.add({
      targets: [notificationData.panel, notificationData.text],
      alpha: 0,
      duration: 300,
      ease: 'Power2',
      onComplete: () => {
        if (notificationData.panel) notificationData.panel.destroy();
        if (notificationData.text) notificationData.text.destroy();
        
        // Remove from array
        const index = this.notificationElements.indexOf(notificationData);
        if (index !== -1) {
          this.notificationElements.splice(index, 1);
        }
      }
    });
    
    // Remove from notifications array
    const index = this.notifications.findIndex(n => n.timestamp === notificationData.startTime);
    if (index !== -1) {
      this.notifications.splice(index, 1);
    }
  }
  
  /**
   * Update notifications (remove expired ones)
   */
  update() {
    if (!this.scene) return;
    
    const currentTime = this.scene.time.now;
    
    // Remove expired notifications
    this.notifications = this.notifications.filter(notification => {
      return currentTime - notification.timestamp < this.displayDuration;
    });
    
    // Update positions for remaining notifications
    this.notificationElements.forEach((element, index) => {
      if (element && element.panel && element.text) {
        const y = 100 + index * 60;
        element.panel.y = y;
        element.text.y = y;
      }
    });
  }
  
  /**
   * Clear all notifications
   */
  clear() {
    this.notificationElements.forEach(element => {
      if (element.panel) element.panel.destroy();
      if (element.text) element.text.destroy();
    });
    this.notificationElements = [];
    this.notifications = [];
  }
  
  /**
   * Destroy notification system
   */
  destroy() {
    this.clear();
  }
}

