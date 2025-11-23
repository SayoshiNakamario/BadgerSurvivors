/**
 * Asset Loader Utility
 * Centralized asset loading and management for the game
 */

export class AssetLoader {
  constructor(scene) {
    this.scene = scene;
    this.loadedAssets = new Map();
  }

  /**
   * Load an image asset
   * @param {string} key - Asset key
   * @param {string} path - Path to asset file
   */
  loadImage(key, path) {
    this.scene.load.image(key, path);
    this.loadedAssets.set(key, { type: 'image', path });
  }

  /**
   * Load a sprite sheet
   * @param {string} key - Asset key
   * @param {string} path - Path to sprite sheet
   * @param {object} frameConfig - Frame configuration { frameWidth, frameHeight }
   */
  loadSpriteSheet(key, path, frameConfig) {
    this.scene.load.spritesheet(key, path, frameConfig);
    this.loadedAssets.set(key, { type: 'spritesheet', path, config: frameConfig });
  }

  /**
   * Load an audio file
   * @param {string} key - Asset key
   * @param {string} path - Path to audio file
   */
  loadAudio(key, path) {
    this.scene.load.audio(key, path);
    this.loadedAssets.set(key, { type: 'audio', path });
  }

  /**
   * Load multiple assets from a manifest
   * @param {object} manifest - Asset manifest object
   */
  loadManifest(manifest) {
    if (manifest.images) {
      manifest.images.forEach(({ key, path }) => {
        this.loadImage(key, path);
      });
    }

    if (manifest.spritesheets) {
      manifest.spritesheets.forEach(({ key, path, frameConfig }) => {
        this.loadSpriteSheet(key, path, frameConfig);
      });
    }

    if (manifest.audio) {
      manifest.audio.forEach(({ key, path }) => {
        this.loadAudio(key, path);
      });
    }
  }

  /**
   * Check if an asset is loaded
   * @param {string} key - Asset key
   * @returns {boolean}
   */
  isLoaded(key) {
    return this.scene.textures.exists(key) || this.scene.cache.audio.exists(key);
  }

  /**
   * Get loaded asset count
   * @returns {number}
   */
  getLoadedCount() {
    return this.loadedAssets.size;
  }
}

/**
 * Asset manifest - centralized list of all game assets
 */
export const ASSET_MANIFEST = {
  images: [
    // Character images
    // { key: 'badger', path: 'assets/characters/badger.png' },
    // { key: 'locked', path: 'assets/heroes/_locked.png' },
    
    // Monster images
    // { key: 'monster1', path: 'assets/monsters/monster1.png' },
    
    // Item images
    // { key: 'coin', path: 'assets/items/coin.png' },
    
    // UI images
    // { key: 'button', path: 'assets/ui/button.png' },
  ],
  spritesheets: [
    // Character sprite sheets
    // { key: 'badger', path: 'assets/characters/badger.png', frameConfig: { frameWidth: 32, frameHeight: 32 } },
    
    // Monster sprite sheets
    // { key: 'monster1', path: 'assets/monsters/monster1.png', frameConfig: { frameWidth: 32, frameHeight: 32 } },
  ],
  audio: [
    // Sound effects
    // { key: 'coinPickup', path: 'assets/audio/coin_pickup.mp3' },
    // { key: 'attack', path: 'assets/audio/attack.mp3' },
    
    // Music
    // { key: 'bgMusic', path: 'assets/audio/background_music.mp3' },
  ]
};

