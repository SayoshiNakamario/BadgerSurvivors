import Phaser from 'phaser';

/**
 * DamageNumber - Floating damage text that appears when monsters take damage
 */
export default class DamageNumber extends Phaser.GameObjects.Text {
  constructor(scene, x, y, amount, isCritical = false) {
    // Determine color based on damage type
    const color = isCritical ? '#ff0000' : '#ffffff';
    const fontSize = isCritical ? '32px' : '24px';
    
    super(scene, x, y, amount.toString(), {
      fontSize: fontSize,
      fontFamily: 'Arial',
      color: color,
      stroke: '#000000',
      strokeThickness: 4,
      fontWeight: isCritical ? 'bold' : 'normal'
    });
    
    this.setOrigin(0.5);
    this.setDepth(10); // Render above everything
    
    // Add slight random offset for multiple hits
    this.x += Phaser.Math.Between(-10, 10);
    this.y += Phaser.Math.Between(-5, 5);
    
    // Animate the damage number
    scene.tweens.add({
      targets: this,
      y: this.y - 50, // Rise up
      alpha: 0, // Fade out
      duration: 2000, // 2 seconds
      ease: 'Power2',
      onComplete: () => {
        this.destroy();
      }
    });
    
    // Add slight scale animation for critical hits
    if (isCritical) {
      scene.tweens.add({
        targets: this,
        scaleX: 1.3,
        scaleY: 1.3,
        duration: 200,
        yoyo: true,
        ease: 'Power2'
      });
    }
    
    scene.add.existing(this);
  }
}

