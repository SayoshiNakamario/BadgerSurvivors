import Phaser from 'phaser';

/**
 * MonsterSpriteFactory - Handles monster sprite creation and animation setup
 * Similar to player animation system, supports spritesheets with fallback to placeholders
 */
export default class MonsterSpriteFactory {
  constructor(scene) {
    this.scene = scene;
    this.setupAnimations();
  }

  /**
   * Setup animations for all monster types
   * Checks for spritesheets and falls back to placeholder animations if not found
   * Frame ranges based on spritesheets.md documentation
   */
  setupAnimations() {
    const monsterTypes = [
      { type: 'basic', spriteKey: 'skeleton_spritesheet', idleFrames: { start: 0, end: 0 }, moveFrames: { start: 0, end: 3 } },
      { type: 'fast', spriteKey: 'monster_fast_spritesheet', idleFrames: { start: 0, end: 0 }, moveFrames: { start: 0, end: 2 } },
      { type: 'tank', spriteKey: 'tank_spritesheet', idleFrames: { start: 0, end: 0 }, moveFrames: { start: 0, end: 7 } },
      { type: 'boss', spriteKey: 'monster_boss_spritesheet', idleFrames: { start: 0, end: 5 }, moveFrames: { start: 0, end: 5 }, attackFrames: { start: 8, end: 13 }, hitFrames: { start: 16, end: 19 }, dyingFrames: { start: 24, end: 31 } }
    ];
    
    monsterTypes.forEach(({ type, spriteKey, idleFrames, moveFrames, attackFrames, hitFrames, dyingFrames }) => {
      const useSpritesheet = this.scene.textures.exists(spriteKey);
      
      // Idle animation
      const idleKey = `${type}-idle`;
      if (!this.scene.anims.exists(idleKey)) {
        if (useSpritesheet) {
          this.scene.anims.create({
            key: idleKey,
            frames: this.scene.anims.generateFrameNumbers(spriteKey, idleFrames),
            frameRate: 8,
            repeat: -1
          });
        } else {
          // Placeholder animation using single frame
          this.scene.anims.create({
            key: idleKey,
            frames: [{ key: `monster_${type}`, frame: 0 }],
            frameRate: 8,
            repeat: -1
          });
        }
      }

      // Move animation
      const moveKey = `${type}-move`;
      if (!this.scene.anims.exists(moveKey)) {
        if (useSpritesheet) {
          this.scene.anims.create({
            key: moveKey,
            frames: this.scene.anims.generateFrameNumbers(spriteKey, moveFrames),
            frameRate: 12,
            repeat: -1
          });
        } else {
          // Placeholder animation using single frame
          this.scene.anims.create({
            key: moveKey,
            frames: [{ key: `monster_${type}`, frame: 0 }],
            frameRate: 12,
            repeat: -1
          });
        }
      }

      // Attack animation (for boss and future use)
      const attackKey = `${type}-attack`;
      if (!this.scene.anims.exists(attackKey)) {
        if (useSpritesheet && attackFrames) {
          this.scene.anims.create({
            key: attackKey,
            frames: this.scene.anims.generateFrameNumbers(spriteKey, attackFrames),
            frameRate: 10,
            repeat: 0
          });
        } else {
          // Placeholder animation using single frame
          this.scene.anims.create({
            key: attackKey,
            frames: [{ key: `monster_${type}`, frame: 0 }],
            frameRate: 10,
            repeat: 0
          });
        }
      }

      // Hit animation (for boss)
      if (hitFrames) {
        const hitKey = `${type}-hit`;
        if (!this.scene.anims.exists(hitKey)) {
          if (useSpritesheet) {
            this.scene.anims.create({
              key: hitKey,
              frames: this.scene.anims.generateFrameNumbers(spriteKey, hitFrames),
              frameRate: 10,
              repeat: 0
            });
          }
        }
      }

      // Dying animation (for boss)
      if (dyingFrames) {
        const dyingKey = `${type}-dying`;
        if (!this.scene.anims.exists(dyingKey)) {
          if (useSpritesheet) {
            this.scene.anims.create({
              key: dyingKey,
              frames: this.scene.anims.generateFrameNumbers(spriteKey, dyingFrames),
              frameRate: 10,
              repeat: 0
            });
          }
        }
      }
    });
  }

  /**
   * Get sprite key for a monster type
   * @param {string} type - Monster type ('basic', 'fast', 'tank', 'boss')
   * @returns {string} Sprite key to use
   */
  getSpriteKey(type) {
    // Map monster types to their spritesheet keys
    const spriteKeyMap = {
      'basic': 'skeleton_spritesheet',
      'fast': 'monster_fast_spritesheet',
      'tank': 'tank_spritesheet',
      'boss': 'monster_boss_spritesheet'
    };
    
    const spriteKey = spriteKeyMap[type] || `monster_${type}`;
    
    // Check if spritesheet exists, otherwise use base sprite key
    if (this.scene.textures.exists(spriteKey)) {
      return spriteKey;
    }
    return `monster_${type}`;
  }

  /**
   * Get animation key for a monster state
   * @param {string} type - Monster type
   * @param {string} state - Animation state ('idle', 'move', 'attack')
   * @returns {string} Animation key
   */
  getAnimationKey(type, state = 'idle') {
    return `${type}-${state}`;
  }
}

