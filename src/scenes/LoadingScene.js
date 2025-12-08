import Phaser from 'phaser';

export default class LoadingScene extends Phaser.Scene {
  constructor() {
    super({ key: 'LoadingScene' });
  }

  preload() {
    const { width, height } = this.cameras.main;
    
    // Loading text
    const loadingText = this.add.text(width / 2, height / 2 - 50, 'Loading...', {
      fontSize: '32px',
      fill: '#fff',
      fontFamily: 'Arial'
    }).setOrigin(0.5);

    // Progress bar background
    const progressBarBg = this.add.rectangle(width / 2, height / 2, 400, 30, 0x333333);
    
    // Progress bar fill
    const progressBar = this.add.rectangle(width / 2 - 200, height / 2, 0, 30, 0x4a90e2)
      .setOrigin(0, 0.5);

    // Progress text
    const progressText = this.add.text(width / 2, height / 2 + 50, '0%', {
      fontSize: '20px',
      fill: '#fff',
      fontFamily: 'Arial'
    }).setOrigin(0.5);

    // Update progress bar
    this.load.on('progress', (value) => {
      progressBar.width = 400 * value;
      progressText.setText(Math.round(value * 100) + '%');
    });

    // When loading completes
    this.load.on('complete', () => {
      console.log('LoadingScene: All assets loaded, transitioning to MenuScene');
      console.log('Available audio files:', Object.keys(this.cache.audio ? this.cache.audio.entries : {}));
      // Check if we should go directly to HeroSelectScene (if Start Game was clicked)
      // Otherwise go to MenuScene (which will be hidden by React overlay)
      // We'll wait for the scene change event from React
      this.scene.start('MenuScene');
    });

    // Load assets here
    this.loadAssets();
  }

  loadAssets() {
    // Load music tracks
    this.load.audio('menu_music', 'assets/audio/music/menu.wav');
    this.load.audio('gameplay_theme', 'assets/audio/music/gameplayTheme.wav');
    this.load.audio('boss1_music', 'assets/audio/music/boss1.wav');
    
    // Load sound effects
    this.load.audio('monster_hit', 'assets/audio/sfx/monsterHit.wav');
    this.load.audio('player_hit', 'assets/audio/sfx/playerHit.wav');
    this.load.audio('player_died', 'assets/audio/sfx/playerDied.ogg');
    this.load.audio('level_up', 'assets/audio/sfx/levelUp.wav');
    this.load.audio('collect_coin', 'assets/audio/sfx/collectExperienceCoin.wav');
    this.load.audio('button_press', 'assets/audio/sfx/buttonPress.wav');
    
    // Load player dialog audio files
    this.load.audio('badger_nowWhat', 'assets/audio/dialog/badger_nowWhat.mp3');
    
    // Load boss dialog audio files (placeholder - files will be placed in public/assets/audio/dialog)
    // Phase 1 (100-66% health) dialog sounds
    this.load.audio('boss_dialog_phase1_1', 'assets/audio/dialog/boss_phase1_1.mp3');
    this.load.audio('boss_dialog_phase1_2', 'assets/audio/dialog/boss_phase1_2.mp3');
    this.load.audio('boss_dialog_phase1_3', 'assets/audio/dialog/boss_phase1_3.mp3');
    
    // Phase 2 (66-33% health) dialog sounds
    this.load.audio('boss_dialog_phase2_1', 'assets/audio/dialog/boss_phase2_1.mp3');
    this.load.audio('boss_dialog_phase2_2', 'assets/audio/dialog/boss_phase2_2.mp3');
    this.load.audio('boss_dialog_phase2_3', 'assets/audio/dialog/boss_phase2_3.mp3');
    
    // Phase 3 (33-0% health) dialog sounds
    this.load.audio('boss_dialog_phase3_1', 'assets/audio/dialog/boss_phase3_1.mp3');
    this.load.audio('boss_dialog_phase3_2', 'assets/audio/dialog/boss_phase3_2.mp3');
    this.load.audio('boss_dialog_phase3_3', 'assets/audio/dialog/boss_phase3_3.mp3');
    
    // Load player spritesheets
    // player1_spritesheet.png: 100x100 pixel frames, frames 0-4 is walk
    this.load.spritesheet('player1_spritesheet', 'assets/sprites/player/player1_spritesheet.png', {
      frameWidth: 100,
      frameHeight: 100
    });
    
    // Load monster spritesheets
    // monster_boss_spritesheet.png: 64x64 pixel frames
    this.load.spritesheet('monster_boss_spritesheet', 'assets/sprites/monsters/monster_boss_spritesheet.png', {
      frameWidth: 64,
      frameHeight: 64
    });
    
    // monster_fast_spritesheet.png: 16x16 pixel frames
    this.load.spritesheet('monster_fast_spritesheet', 'assets/sprites/monsters/monster_fast_spritesheet.png', {
      frameWidth: 16,
      frameHeight: 16
    });
    
    // cat_spritesheet.png: 32x32 pixel frames
    this.load.spritesheet('cat_spritesheet', 'assets/sprites/monsters/cat_spritesheet.png', {
      frameWidth: 32,
      frameHeight: 32
    });
    
    // ghost_spritesheet.png: 16x16 pixel frames
    this.load.spritesheet('ghost_spritesheet', 'assets/sprites/monsters/ghost_spritesheet.png', {
      frameWidth: 16,
      frameHeight: 16
    });
    
    // kobold_spritesheet.png: 32x32 pixel frames
    this.load.spritesheet('kobold_spritesheet', 'assets/sprites/monsters/kobold_spritesheet.png', {
      frameWidth: 32,
      frameHeight: 32
    });
    
    // tank_spritesheet.png: 40x40 pixel frames
    this.load.spritesheet('tank_spritesheet', 'assets/sprites/monsters/tank_spritesheet.png', {
      frameWidth: 40,
      frameHeight: 40
    });
    
    // shardsoul_spritesheet.png: 64x64 pixel frames
    this.load.spritesheet('shardsoul_spritesheet', 'assets/sprites/monsters/shardsoul_spritesheet.png', {
      frameWidth: 64,
      frameHeight: 64
    });
    
    // skeleton_spritesheet.png: 16x16 pixel frames
    this.load.spritesheet('skeleton_spritesheet', 'assets/sprites/monsters/skeleton_spritesheet.png', {
      frameWidth: 16,
      frameHeight: 16
    });
    
    // redBlob_spritesheet.png: 21x32 pixel frames
    this.load.spritesheet('redBlob_spritesheet', 'assets/sprites/monsters/redBlob_spritesheet.png', {
      frameWidth: 21,
      frameHeight: 32
    });
    
    // Load effect spritesheets
    // swirl_spritesheet.png: 98x102 pixel frames
    this.load.spritesheet('swirl_spritesheet', 'assets/sprites/effects/swirl_spritesheet.png', {
      frameWidth: 98,
      frameHeight: 102
    });
    
    // Load world background map
    // map.png: 2000x2000 pixel world background
    this.load.image('world_map', 'assets/maps/map.png');
    
    // Error handling for asset loading
    this.load.on('loaderror', (file) => {
      console.error('Failed to load asset:', file.key, file.src);
      // Continue loading other assets even if one fails
    });

    // File complete handler
    this.load.on('filecomplete', (key, type, data) => {
      console.log('Asset loaded:', key, type);
    });
    
    // Start loading
    this.load.start();
  }

  create() {
    // Loading complete - scene will transition automatically
  }
}

