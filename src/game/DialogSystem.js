import Phaser from 'phaser';
import { audioManager } from '../utils/AudioManager';

/**
 * DialogSystem - StarFox64 style dialog display
 * Shows speaker picture on the left with text displayed beside it
 */
export default class DialogSystem {
  constructor(scene) {
    this.scene = scene;
    this.activeDialog = null;
    this.dialogElements = [];
  }

  /**
   * Show a dialog message
   * @param {string} speaker - Speaker identifier ('player' or 'boss')
   * @param {string} text - Dialog text to display
   * @param {string} position - Position on screen ('bottom-left', 'top-right', etc.)
   * @param {number} duration - Duration in milliseconds (0 = until manually closed)
   * @param {string} speakerImageKey - Optional sprite key for speaker image
   * @param {string} audioKey - Optional audio key to play when dialog is shown
   */
  showDialog(speaker, text, position = 'bottom-left', duration = 0, speakerImageKey = null, audioKey = null) {
    // Close any existing dialog
    this.closeDialog();

    // Play dialog audio if provided
    if (audioKey && this.scene.cache.audio && this.scene.cache.audio.exists(audioKey)) {
      try {
        const dialogVol = audioManager.getDialogVolume();
        const dialogSound = this.scene.sound.add(audioKey, {
          volume: dialogVol,
          loop: false
        });
        dialogSound.play();
        console.log(`Playing dialog audio: ${audioKey} at ${Math.round(dialogVol * 100)}% volume`);
      } catch (err) {
        console.warn(`Could not play dialog audio "${audioKey}":`, err);
      }
    } else if (audioKey) {
      console.warn(`Dialog audio "${audioKey}" not found in cache`);
    }

    const { width, height } = this.scene.cameras.main;
    this.activeDialog = { speaker, text, position, duration };

    // Determine position coordinates
    let dialogX, dialogY;
    const dialogWidth = 500;
    const dialogHeight = 120;
    const padding = 20;

    switch (position) {
      case 'bottom-left':
        dialogX = padding + dialogWidth / 2;
        dialogY = height - padding - dialogHeight / 2;
        break;
      case 'top-right':
        dialogX = width - padding - dialogWidth / 2;
        dialogY = padding + dialogHeight / 2;
        break;
      case 'top-left':
        dialogX = padding + dialogWidth / 2;
        dialogY = padding + dialogHeight / 2;
        break;
      case 'bottom-right':
        dialogX = width - padding - dialogWidth / 2;
        dialogY = height - padding - dialogHeight / 2;
        break;
      default:
        dialogX = padding + dialogWidth / 2;
        dialogY = height - padding - dialogHeight / 2;
    }

    // Create dialog background
    const dialogBg = this.scene.add.rectangle(dialogX, dialogY, dialogWidth, dialogHeight, 0x000000, 0.8)
      .setStrokeStyle(2, 0xffffff)
      .setScrollFactor(0)
      .setDepth(400);
    this.dialogElements.push(dialogBg);

    // Create speaker image area (left side)
    const imageSize = 80;
    const imageX = dialogX - dialogWidth / 2 + imageSize / 2 + 10;
    const imageY = dialogY;

    // Use speaker image if provided, otherwise use placeholder
    let speakerImage;
    if (speakerImageKey && this.scene.textures.exists(speakerImageKey)) {
      speakerImage = this.scene.add.image(imageX, imageY, speakerImageKey)
        .setScrollFactor(0)
        .setDepth(401)
        .setDisplaySize(imageSize, imageSize);
    } else {
      // Create placeholder rectangle for speaker
      const placeholderColor = speaker === 'player' ? 0x8B4513 : 0xff0000; // Brown for player, red for boss
      speakerImage = this.scene.add.rectangle(imageX, imageY, imageSize, imageSize, placeholderColor)
        .setStrokeStyle(2, 0xffffff)
        .setScrollFactor(0)
        .setDepth(401);
    }
    this.dialogElements.push(speakerImage);

    // Create text area (right side of image)
    const textX = imageX + imageSize / 2 + 20;
    const textY = dialogY;
    const textWidth = dialogWidth - imageSize - 40;

    const dialogText = this.scene.add.text(textX, textY, text, {
      fontSize: '18px',
      fill: '#ffffff',
      fontFamily: 'Arial',
      wordWrap: { width: textWidth },
      align: 'left'
    })
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(401);
    this.dialogElements.push(dialogText);

    // Auto-close after duration if specified
    if (duration > 0) {
      this.scene.time.delayedCall(duration, () => {
        this.closeDialog();
      });
    }

    return this.activeDialog;
  }

  /**
   * Close the current dialog
   */
  closeDialog() {
    if (this.dialogElements && this.dialogElements.length > 0) {
      this.dialogElements.forEach(element => {
        if (element && element.destroy) {
          element.destroy();
        }
      });
      this.dialogElements = [];
    }
    this.activeDialog = null;
  }

  /**
   * Check if a dialog is currently active
   * @returns {boolean}
   */
  isDialogActive() {
    return this.activeDialog !== null;
  }

  /**
   * Cleanup when dialog system is destroyed
   */
  destroy() {
    this.closeDialog();
  }
}

