import Phaser from 'phaser';
import Player from '../game/Player';
import Monster from '../game/Monster';
import MonsterSpawner from '../game/MonsterSpawner';
import WeaponManager from '../game/WeaponManager';
import ItemManager from '../game/ItemManager';
import ExperienceSystem from '../game/ExperienceSystem';
import DamageNumber from '../game/DamageNumber';
import SummonManager from '../game/SummonManager';
import DevTestMode from '../game/DevTestMode';
import { audioManager } from '../utils/AudioManager';
import DialogSystem from '../game/DialogSystem';
import BossCombatSystem from '../game/BossCombatSystem';
import activeHeroService from '../services/ActiveHeroService';
import spawnRateService from '../services/SpawnRateService';

export default class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
    this.selectedHero = null;
    this.gameTimer = null;
    this.gameTimeRemaining = 10 * 60 * 1000; // 10 minutes in milliseconds (reduced from 20 for boss phase)
    this.bossMusicStarted = false; // Track if boss music has started
    this.monsterHitCooldown = 0; // Cooldown for monster hit sounds
    this.playerHitCooldown = 0; // Cooldown for player hit sounds
    this.player = null;
    this.monsterSpawner = null;
    this.weaponManager = null;
    this.itemManager = null;
    this.experienceSystem = null;
    this.summonManager = null;
    this.gameActive = true;
    this.score = 0;
    this.monstersKilled = 0;
    // Debug UI elements
    this.devTestMode = null; // Developer test mode
    // Game over screen elements
    this.gameOverElements = [];
    // Hitbox debug visualization
    this.showHitboxes = false;
    this.hitboxGraphics = null;
    // Level Up screen state - prevents damage while upgrade screen is active
    this.isLevelUpScreenActive = false;
    // Boss phase state
    this.bossPhaseActive = false;
    this.bossPhaseStarted = false;
    this.bossMonster = null; // Reference to the boss monster
    this.bossCombatSystem = null; // Boss combat system
    // Camera shake state
    this.cameraShakeActive = false;
    this.cameraShakeOffset = { x: 0, y: 0 };
    this.cameraWasFollowing = false; // Track if camera was following before shake
  }

  init(data) {
    // Receive data from previous scene (e.g., selected hero)
    // Reset selectedHero to ensure clean state
    this.selectedHero = data?.selectedHero || 'default';
    console.log('GameScene.init() called with selectedHero:', this.selectedHero);
  }

  preload() {
    // Load game assets
    // For now, create a placeholder rectangle sprite for the badger
    // This will be replaced with actual sprite sheet later
    
    // Try to load player spritesheet if it exists
    // If the spritesheet file exists, it will be loaded automatically
    // Example: this.load.spritesheet('badger-spritesheet', 'assets/sprites/badger.png', { 
    //   frameWidth: 64, 
    //   frameHeight: 64 
    // });
    
    // Helper function to generate texture only if it doesn't exist
    const generateTextureIfNeeded = (key, width, height, generator) => {
      if (!this.textures.exists(key)) {
        const graphics = this.add.graphics();
        generator(graphics);
        graphics.generateTexture(key, width, height);
        graphics.destroy();
      }
    };
    
    // Create a simple colored rectangle as placeholder for badger
    generateTextureIfNeeded('badger', 32, 32, (g) => {
      g.fillStyle(0x8B4513); // Brown color for badger
      g.fillRect(0, 0, 32, 32);
    });
    
    // Create placeholder sprites for each monster type
    // Basic monster (red)
    generateTextureIfNeeded('monster_basic', 24, 24, (g) => {
      g.fillStyle(0xff0000); // Red color for basic monster
      g.fillRect(0, 0, 24, 24);
    });
    
    // Fast monster (orange/yellow)
    generateTextureIfNeeded('monster_fast', 24, 24, (g) => {
      g.fillStyle(0xffaa00); // Orange color for fast monster
      g.fillRect(0, 0, 24, 24);
    });
    
    // Tank monster (dark blue/purple)
    generateTextureIfNeeded('monster_tank', 24, 24, (g) => {
      g.fillStyle(0x4444ff); // Blue color for tank monster
      g.fillRect(0, 0, 24, 24);
    });
    
    // Boss monster (purple/magenta)
    generateTextureIfNeeded('monster_boss', 32, 32, (g) => {
      g.fillStyle(0xff00ff); // Magenta color for boss monster
      g.fillRect(0, 0, 32, 32); // Boss is slightly larger
    });
    
    // Generic monster placeholder (for backward compatibility)
    generateTextureIfNeeded('monster', 24, 24, (g) => {
      g.fillStyle(0xff0000); // Red color for monster
      g.fillRect(0, 0, 24, 24);
    });
    
    // Create placeholder sprites for weapons and projectiles
    // Generic weapon placeholder (yellow/orange circle)
    generateTextureIfNeeded('weapon', 16, 16, (g) => {
      g.fillStyle(0xffaa00); // Orange color for weapon
      g.fillCircle(8, 8, 8);
    });
    
    // Projectile sprite (small cyan circle)
    generateTextureIfNeeded('projectile', 8, 8, (g) => {
      g.fillStyle(0x00ffff); // Cyan color for projectiles
      g.fillCircle(4, 4, 4);
    });
    
    // Orbital projectile sprite (orange circle)
    generateTextureIfNeeded('orbital-projectile', 12, 12, (g) => {
      g.fillStyle(0xffaa00); // Orange color for orbital projectiles
      g.fillCircle(6, 6, 6);
    });
    
    // Pulse effect sprite (cyan circle)
    generateTextureIfNeeded('pulse-effect', 32, 32, (g) => {
      g.fillStyle(0x00ffff, 0.5); // Semi-transparent cyan
      g.fillCircle(16, 16, 16);
    });
    
    // Beam effect sprite (cyan line/rectangle)
    generateTextureIfNeeded('beam-effect', 64, 4, (g) => {
      g.fillStyle(0x00ffff); // Cyan color for beam
      g.fillRect(0, 0, 64, 4); // Long thin rectangle
    });
    
    // Claw effect sprite (orange arc)
    generateTextureIfNeeded('claw-effect', 16, 16, (g) => {
      g.fillStyle(0xff8800); // Orange color for claw
      g.fillCircle(8, 8, 8);
    });
    
    // Create placeholder sprite for coin (green circle)
    generateTextureIfNeeded('coin', 16, 16, (g) => {
      g.fillStyle(0x00ff00); // Green color for coin
      g.fillCircle(8, 8, 8);
    });
    
    // Note: When actual spritesheets are available, uncomment and update:
    // this.load.spritesheet('badger-spritesheet', 'assets/sprites/badger.png', { 
    //   frameWidth: 64, 
    //   frameHeight: 64 
    // });
  }

  create() {
    const { width, height } = this.cameras.main;
    
    // Clean up any existing game objects before starting a new game
    this.cleanupAllGameObjects();
    
    // Clean up any existing game over screen elements first
    this.cleanupGameOverScreen();
    
    // Reset game state
    this.gameActive = true;
    this.score = 0;
    this.monstersKilled = 0;
    this.gameTimeRemaining = 10 * 60 * 1000; // Reset to 10 minutes (reduced from 20 for boss phase)
    this.bossMusicStarted = false;
    this.isSettingsOpen = false;
    this.isLevelUpScreenActive = false; // Reset level up screen flag
    this.bossPhaseActive = false; // Reset boss phase flag
    this.bossPhaseStarted = false; // Reset boss phase started flag
    this.bossMonster = null; // Reset boss monster reference
    this.bossCombatSystem = null; // Reset boss combat system
    this.cameraShakeActive = false; // Reset camera shake flag
    this.cameraShakeOffset = { x: 0, y: 0 }; // Reset camera shake offset
    this.cameraWasFollowing = false; // Reset camera following state
    
    // Stop menu music when game starts
    if (window.phaserGame && window.phaserGame.scene) {
      const menuScene = window.phaserGame.scene.getScene('MenuScene');
      if (menuScene && menuScene.menuMusic && menuScene.menuMusic.isPlaying) {
        menuScene.menuMusic.stop();
        console.log('Menu music stopped - game started');
      }
    }
    
    // Enable input for mouse/touch
    this.input.setDefaultCursor('crosshair');
    
    // Resume physics if it was paused
    if (this.physics && this.physics.isPaused && this.physics.isPaused()) {
      this.physics.resume();
    }
    
    // Create game world boundaries (larger than screen for scrolling)
    const worldWidth = 2000;
    const worldHeight = 2000;
    this.physics.world.setBounds(0, 0, worldWidth, worldHeight);
    
    // Add world background map
    if (this.textures.exists('world_map')) {
      const background = this.add.image(worldWidth / 2, worldHeight / 2, 'world_map');
      background.setOrigin(0.5, 0.5);
      background.setDepth(0); // Behind everything else
    }
    
    // Create player at center of world
    // Pass heroData if available (for Badger NFT heroes)
    this.player = new Player(this, worldWidth / 2, worldHeight / 2, this.selectedHero, this.heroData);
    
    // Set up camera to follow player
    this.cameras.main.setBounds(0, 0, worldWidth, worldHeight);
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    this.cameras.main.setZoom(1);
    
    // Ensure input pointer updates world coordinates correctly
    this.input.on('pointermove', (pointer) => {
      // Force update world coordinates
      if (pointer && this.cameras.main) {
        pointer.worldX = this.cameras.main.getWorldPoint(pointer.x, pointer.y).x;
        pointer.worldY = this.cameras.main.getWorldPoint(pointer.x, pointer.y).y;
      }
    });
    
    // Create UI elements (fixed to camera)
    this.createUI();
    
    // Initialize sound system
    this.initializeSoundSystem();
    
    // Start game timer
    this.gameTimer = this.time.addEvent({
      delay: 1000, // Update every second
      callback: this.updateTimer,
      callbackScope: this,
      loop: true
    });

    // Initialize monster sprite factory
    // Import synchronously since we need it immediately
    import('../game/MonsterSpriteFactory').then(module => {
      const MonsterSpriteFactory = module.default;
      this.monsterSpriteFactory = new MonsterSpriteFactory(this);
    }).catch(err => {
      console.warn('Failed to load MonsterSpriteFactory:', err);
      // Game continues without sprite factory - monsters will use fallback animations
    });
    
    // Initialize weapon sprite factory
    import('../game/WeaponSpriteFactory').then(module => {
      const WeaponSpriteFactory = module.default;
      this.weaponSpriteFactory = new WeaponSpriteFactory(this);
    }).catch(err => {
      console.warn('Failed to load WeaponSpriteFactory:', err);
      // Game continues without sprite factory - weapons will use fallback graphics
    });
    
    // Initialize monster spawner
    this.monsterSpawner = new MonsterSpawner(this, this.player);
    
    // Apply BadgerCoin spawn rate multiplier if active hero is a Badger NFT
    spawnRateService.applyToMonsterSpawner(this.monsterSpawner);
    
    this.monsterSpawner.start();
    
    // Add collision between monsters so they don't overlap
    this.physics.add.collider(
      this.monsterSpawner.monsters,
      this.monsterSpawner.monsters,
      null, // No callback needed, just collision
      null, // No process callback
      this
    );
    
    // Initialize weapon manager and give player starting weapon
    this.weaponManager = new WeaponManager(this, this.player);
    this.weaponManager.addWeapon('badger-claw'); // Start with Badger Claw
    // Power-ups are automatically applied when weapon is added
    
    // Initialize item manager
    this.itemManager = new ItemManager(this, this.player);
    
    // Initialize experience system
    this.experienceSystem = new ExperienceSystem(this, this.player);
    
    // Initialize summon manager
    this.summonManager = new SummonManager(this);
    
    // Initialize dialog system
    this.dialogSystem = new DialogSystem(this);
    
    // Initialize developer test mode
    this.devTestMode = new DevTestMode(this);
    this.devTestMode.init();
    
    // Setup F2 key to toggle hitbox visualization
    this.setupHitboxDebug();
    
    // Set summon manager reference for weapons that need it
    if (this.weaponManager) {
      this.weaponManager.weapons.forEach(weapon => {
        if (weapon.setSummonManager) {
          weapon.setSummonManager(this.summonManager);
        }
      });
    }
    
    // Add collision between monsters and summons (monsters collide with summons but ignore them)
    // This will be set up after monsters are created, handled in update loop
    
    // Listen for monster death events (for coin drops, etc.)
    this.events.on('monsterDied', this.handleMonsterDeath, this);
    
    // Listen for monster hit events (for sound effects)
    this.events.on('monsterHit', this.handleMonsterHit, this);
    
    // Listen for game over events (player death)
    this.events.on('gameOver', this.handleGameOver, this);
    
    // PRD3: Listen for weapon evolution events
    this.events.on('weaponEvolved', this.handleWeaponEvolution, this);
  }

  handleMonsterDeath(monsterData) {
    // Update score and kill count
    this.monstersKilled++;
    this.score += 10; // Base score per monster
    this.updateScoreDisplay();
    
    // Spawn coin with chance (50% drop rate)
    if (Math.random() < 0.5 && this.experienceSystem) {
      this.experienceSystem.spawnCoin(monsterData.x, monsterData.y, 10);
    }
    
    // Play monster death sound
    if (this.monsterDeathSound) {
      this.monsterDeathSound.play();
    }
  }
  
  /**
   * PRD3: Handle weapon evolution visual effects
   * @param {Object} data - Event data containing weapon
   */
  handleWeaponEvolution(data) {
    const { weapon } = data;
    
    if (!weapon || !this.player) return;
    
    // Create particle effect at player position
    const playerX = this.player.x;
    const playerY = this.player.y;
    
    // Create evolution notification text
    const evolutionName = weapon.getEvolutionName ? weapon.getEvolutionName() : `${weapon.weaponType} Evolved!`;
    const notification = this.add.text(playerX, playerY - 50, evolutionName, {
      fontSize: '24px',
      fill: '#ff00ff',
      fontFamily: 'Arial',
      fontWeight: 'bold',
      stroke: '#000000',
      strokeThickness: 4
    }).setOrigin(0.5).setDepth(100);
    
    // Animate notification
    this.tweens.add({
      targets: notification,
      y: playerY - 100,
      alpha: 0,
      duration: 2000,
      ease: 'Power2',
      onComplete: () => {
        notification.destroy();
      }
    });
    
    // Create particle burst effect (simple circle particles)
    for (let i = 0; i < 20; i++) {
      const angle = (Math.PI * 2 * i) / 20;
      const distance = 50 + Math.random() * 30;
      const particle = this.add.circle(playerX, playerY, 4, 0xff00ff, 1)
        .setDepth(99);
      
      this.tweens.add({
        targets: particle,
        x: playerX + Math.cos(angle) * distance,
        y: playerY + Math.sin(angle) * distance,
        alpha: 0,
        scale: 0,
        duration: 1000 + Math.random() * 500,
        ease: 'Power2',
        onComplete: () => {
          particle.destroy();
        }
      });
    }
    
    // Create pulsing circle effect
    const pulseCircle = this.add.circle(playerX, playerY, 20, 0xff00ff, 0.5)
      .setDepth(98);
    
    this.tweens.add({
      targets: pulseCircle,
      scaleX: 3,
      scaleY: 3,
      alpha: 0,
      duration: 1000,
      ease: 'Power2',
      onComplete: () => {
        pulseCircle.destroy();
      }
    });
    
    // Update weapon display immediately
    if (this.updateWeaponItemDisplay) {
      this.updateWeaponItemDisplay();
    }
    
    console.log('Weapon evolved:', weapon.weaponType, '->', evolutionName);
  }

  updateScoreDisplay() {
    if (this.scoreText) {
      this.scoreText.setText(`Score: ${this.score}`);
    }
  }

  handleGameOver() {
    // Player died - end game with defeat
    // Reduce gameplay theme to half volume, then play death sound
    const currentMusic = this.bossMusicStarted && this.bossMusic && this.bossMusic.isPlaying 
      ? this.bossMusic 
      : this.gameMusic;
    
    if (currentMusic && currentMusic.isPlaying) {
      const originalVolume = currentMusic.volume;
      currentMusic.setVolume(originalVolume * 0.5);
    }
    
    // Play player death sound
    if (this.playerDiedSound) {
      this.playerDiedSound.play();
    }
    
    this.endGame(false);
  }

  /**
   * Initialize sound system
   */
  initializeSoundSystem() {
    const musicVol = audioManager.getMusicVolume();
    const sfxVol = audioManager.getSFXVolume();
    
    // Create sound objects
    // Check if audio files are loaded (they should be from LoadingScene)
    if (this.cache.audio?.exists('gameplay_theme')) {
      this.gameMusic = this.sound.add('gameplay_theme', { 
        loop: true, 
        volume: musicVol 
      });
      
      // Try to play, handle autoplay restrictions
      try {
        const playResult = this.gameMusic.play();
        if (!playResult) {
          console.warn('Could not autoplay gameplay music (autoplay restriction)');
        }
      } catch (err) {
        console.warn('Could not autoplay gameplay music:', err);
      }
    } else {
      console.warn('gameplay_theme audio not loaded yet - LoadingScene may not have completed');
    }
    
    if (this.cache.audio?.exists('boss1_music')) {
      this.bossMusic = this.sound.add('boss1_music', { 
        loop: true, 
        volume: musicVol 
      });
    }
    
    if (this.cache.audio?.exists('player_died')) {
      this.playerDiedSound = this.sound.add('player_died', { 
        loop: false, 
        volume: sfxVol 
      });
    }
    
    if (this.cache.audio?.exists('level_up')) {
      this.levelUpSound = this.sound.add('level_up', { 
        loop: false, 
        volume: sfxVol 
      });
    }
    
    if (this.cache.audio?.exists('monster_hit')) {
      this.monsterHitSound = this.sound.add('monster_hit', { 
        loop: false, 
        volume: sfxVol 
      });
    }
    
    if (this.cache.audio?.exists('player_hit')) {
      this.playerHitSound = this.sound.add('player_hit', { 
        loop: false, 
        volume: sfxVol 
      });
    }
    
    if (this.cache.audio?.exists('collect_coin')) {
      this.collectCoinSound = this.sound.add('collect_coin', { 
        loop: false, 
        volume: sfxVol 
      });
    }
    
    // Listen for volume changes
    const handleMusicVolumeChange = (e) => {
      if (this.gameMusic) {
        this.gameMusic.setVolume(audioManager.getMusicVolume());
      }
      if (this.bossMusic) {
        this.bossMusic.setVolume(audioManager.getMusicVolume());
      }
    };
    
    const handleSFXVolumeChange = (e) => {
      const sfxVol = audioManager.getSFXVolume();
      if (this.playerDiedSound) this.playerDiedSound.setVolume(sfxVol);
      if (this.levelUpSound) this.levelUpSound.setVolume(sfxVol);
      if (this.monsterHitSound) this.monsterHitSound.setVolume(sfxVol);
      if (this.playerHitSound) this.playerHitSound.setVolume(sfxVol);
      if (this.collectCoinSound) this.collectCoinSound.setVolume(sfxVol);
    };
    
    window.addEventListener('musicVolumeChanged', handleMusicVolumeChange);
    window.addEventListener('sfxVolumeChanged', handleSFXVolumeChange);
    
    this.musicVolumeHandler = handleMusicVolumeChange;
    this.sfxVolumeHandler = handleSFXVolumeChange;
    
    // Listen for coin collection
    this.events.on('coinCollected', () => {
      if (this.collectCoinSound) {
        this.collectCoinSound.play();
      }
    });
    
    // Listen for player health changes (for hit sound)
    this.events.on('playerHealthChanged', (health, maxHealth) => {
      // Only play if health decreased (player took damage)
      if (health < maxHealth && this.playerHitCooldown <= 0) {
        if (this.playerHitSound) {
          this.playerHitSound.play();
          this.playerHitCooldown = 1000; // 1 second cooldown
        }
      }
    });
  }

  /**
   * Handle level up (called from ExperienceSystem)
   */
  handleLevelUp() {
    // Play level up sound
    if (this.levelUpSound) {
      this.levelUpSound.play();
    }
    
    // Reduce game music volume temporarily (use current playing music)
    const currentMusic = this.bossMusicStarted && this.bossMusic && this.bossMusic.isPlaying 
      ? this.bossMusic 
      : this.gameMusic;
    
    if (currentMusic && currentMusic.isPlaying) {
      const originalVolume = currentMusic.volume;
      currentMusic.setVolume(originalVolume * 0.5);
      
      // Restore volume when upgrade window closes
      this.events.once('closeUpgradeWindow', () => {
        if (currentMusic) {
          currentMusic.setVolume(originalVolume);
        }
      });
    }
  }

  /**
   * Handle monster hit (called when monster takes damage)
   */
  handleMonsterHit(monster, damage) {
    // Play hit sound with throttling (max once per 100ms to avoid audio spam)
    if (this.monsterHitSound && this.monsterHitCooldown <= 0) {
      this.monsterHitSound.play();
      this.monsterHitCooldown = 100; // 100ms cooldown
    }
    
    // Create damage number (handled in Monster.takeDamage)
  }

  /**
   * Create damage number at position
   */
  createDamageNumber(x, y, amount, isCritical = false) {
    // Use world coordinates directly - DamageNumber is a world object
    // It will follow the camera naturally
    new DamageNumber(this, x, y, amount, isCritical);
  }

  /**
   * Create weapon/item display UI
   */
  createWeaponItemDisplay() {
    const { width, height } = this.cameras.main;
    
    // Calculate positions - titles above icons with more spacing
    const weaponsTitleY = height - 110; // Title row
    const weaponsIconsY = height - 80;  // Icons row below title (30px gap)
    const itemsTitleY = height - 50;    // Title row (30px gap from weapons icons)
    const itemsIconsY = height - 20;    // Icons row below title (30px gap)
    
    // Create background panels (taller to accommodate title + icons with spacing)
    this.weaponsPanel = this.add.rectangle(width - 110, (weaponsTitleY + weaponsIconsY) / 2, 200, 70, 0x000000, 0.7)
      .setScrollFactor(0)
      .setOrigin(0.5);
    
    this.itemsPanel = this.add.rectangle(width - 110, (itemsTitleY + itemsIconsY) / 2, 200, 70, 0x000000, 0.7)
      .setScrollFactor(0)
      .setOrigin(0.5);
    
    // Create labels above icons
    this.weaponsTitle = this.add.text(width - 200, weaponsTitleY, 'Weapons:', {
      fontSize: '14px',
      fill: '#fff',
      fontFamily: 'Arial',
      fontWeight: 'bold'
    }).setOrigin(0, 0.5).setScrollFactor(0);
    
    this.itemsTitle = this.add.text(width - 200, itemsTitleY, 'Items:', {
      fontSize: '14px',
      fill: '#fff',
      fontFamily: 'Arial',
      fontWeight: 'bold'
    }).setOrigin(0, 0.5).setScrollFactor(0);
    
    // Store icon Y positions for use in updateWeaponItemDisplay
    this.weaponsIconsY = weaponsIconsY;
    this.itemsIconsY = itemsIconsY;
    
    // Update display with initial weapons/items
    this.updateWeaponItemDisplay();
  }

  /**
   * Update weapon/item display
   */
  updateWeaponItemDisplay() {
    // Don't update if display hasn't been created yet
    if (!this.weaponsPanel || !this.itemsPanel) {
      return;
    }
    
    // Clear existing icons safely
    this.weaponIcons.forEach(icon => {
      if (icon && icon.destroy) {
        icon.destroy();
      }
    });
    this.itemIcons.forEach(icon => {
      if (icon && icon.destroy) {
        icon.destroy();
      }
    });
    this.weaponIcons = [];
    this.itemIcons = [];
    
    const { width, height } = this.cameras.main;
    
    // Get player weapons and items
    const weapons = this.weaponManager ? this.weaponManager.getWeapons() : [];
    const items = this.itemManager ? this.itemManager.getItems() : [];
    
    // Create weapon icons
    weapons.forEach((weapon, index) => {
      if (!weapon || !weapon.weaponType) return;
      
      const iconX = width - 180 + (index * 40);
      const iconY = this.weaponsIconsY || (height - 70); // Use stored Y position
      
      // PRD3: Get weapon level (1-10) and evolution state
      // Always call getWeaponLevel() to ensure it's calculated from current upgrades
      let weaponLevel = 1;
      if (weapon.getWeaponLevel && typeof weapon.getWeaponLevel === 'function') {
        weaponLevel = weapon.getWeaponLevel();
        // Debug: Log weapon level and upgrades for troubleshooting
        console.log(`Weapon ${weapon.weaponType} level: ${weaponLevel}, upgrades:`, 
          weapon.upgrades ? Array.from(weapon.upgrades.entries()) : 'none');
      } else if (weapon.level !== undefined) {
        weaponLevel = weapon.level;
        console.log(`Weapon ${weapon.weaponType} using fallback level: ${weaponLevel}`);
      } else {
        console.warn(`Weapon ${weapon.weaponType} has no level method or level property`);
      }
      const isEvolved = weapon.isEvolved || false;
      
      // PRD3: Change icon color based on evolution state
      const iconColor = isEvolved ? 0xff00ff : 0xffaa00; // Purple for evolved, orange for normal
      const iconAlpha = isEvolved ? 1.0 : 0.8; // More visible when evolved
      
      // Create icon placeholder (will use weapon sprite if available)
      // Use lower depth than tooltip to ensure tooltip always appears on top
      const icon = this.add.rectangle(iconX, iconY, 32, 32, iconColor, iconAlpha)
        .setScrollFactor(0)
        .setInteractive({ useHandCursor: true })
        .setDepth(100); // Lower than tooltip depth (10000)
      
      // PRD3: Add evolution border if evolved
      if (isEvolved) {
        const evolutionBorder = this.add.rectangle(iconX, iconY, 36, 36, 0x000000, 0)
          .setStrokeStyle(2, 0xff00ff) // Purple border for evolved weapons
          .setScrollFactor(0)
          .setDepth(103); // Above level text but below tooltip
        this.weaponIcons.push(evolutionBorder);
      }
      
      // Add weapon name text
      const weaponName = isEvolved && weapon.getEvolutionName ? weapon.getEvolutionName() : this.getWeaponDisplayName(weapon.weaponType);
      const nameText = this.add.text(iconX, iconY, weaponName.substring(0, 1).toUpperCase(), {
        fontSize: '12px',
        fill: '#fff',
        fontFamily: 'Arial',
        fontWeight: 'bold'
      }).setOrigin(0.5).setScrollFactor(0).setDepth(101); // Slightly above icon but below tooltip
      
      // PRD3: Add weapon level indicator (1-10)
      // Ensure weaponLevel is a valid number
      const displayLevel = Math.max(1, Math.min(10, Math.floor(weaponLevel)));
      const levelText = this.add.text(iconX + 12, iconY - 12, displayLevel.toString(), {
        fontSize: '10px',
        fill: isEvolved ? '#ff00ff' : '#ffff00', // Purple for evolved, yellow for normal
        fontFamily: 'Arial',
        fontWeight: 'bold'
      }).setOrigin(0.5).setScrollFactor(0).setDepth(102); // Slightly above name text but below tooltip
      
      // Burrow Burst cooldown indicator
      if (weapon.weaponType === 'burrow-burst') {
        const currentTime = this.time.now;
        const timeSinceActivation = currentTime - (weapon.lastActivationTime || 0);
        const cooldownRemaining = Math.max(0, weapon.cooldown - timeSinceActivation);
        const cooldownProgress = cooldownRemaining > 0 ? cooldownRemaining / weapon.cooldown : 0;
        const isOnCooldown = cooldownRemaining > 0;
        
          // Cooldown overlay (greyed out when on cooldown)
          if (isOnCooldown) {
            // Grey overlay covering the icon
            const cooldownOverlay = this.add.rectangle(iconX, iconY, 32, 32, 0x000000, 0.5)
              .setScrollFactor(0)
              .setDepth(105); // Above icon but below tooltip
            this.weaponIcons.push(cooldownOverlay);
            
            // Clock-like cooldown fill (clockwise from top)
            const cooldownMask = this.add.graphics();
            cooldownMask.setScrollFactor(0);
            cooldownMask.setDepth(106); // Above overlay but below tooltip
          
          // Draw arc from top (12 o'clock) clockwise
          // Progress goes from 1 (full cooldown) to 0 (ready)
          const startAngle = -Math.PI / 2; // Top (12 o'clock)
          const endAngle = startAngle + ((1 - cooldownProgress) * Math.PI * 2); // Clockwise
          
          cooldownMask.fillStyle(0x666666, 0.7);
          cooldownMask.beginPath();
          cooldownMask.moveTo(iconX, iconY);
          cooldownMask.arc(iconX, iconY, 16, startAngle, endAngle, false);
          cooldownMask.lineTo(iconX, iconY);
          cooldownMask.fillPath();
          
          this.weaponIcons.push(cooldownMask);
          
          // Store references for updating
          weapon.cooldownOverlay = cooldownOverlay;
          weapon.cooldownMask = cooldownMask;
          weapon.cooldownIcon = icon;
          weapon.cooldownIconX = iconX;
          weapon.cooldownIconY = iconY;
        } else {
          // Ready effect - pulse and grow animation (only show once when ready)
          const lastReadyTime = weapon.lastReadyEffectTime || 0;
          if (currentTime - lastReadyTime > 100) { // Show effect every 100ms max
            weapon.lastReadyEffectTime = currentTime;
            
            // "E Ready!" text
            const readyText = this.add.text(iconX, iconY - 20, 'E Ready!', {
              fontSize: '12px',
              fill: '#00ff00',
              fontFamily: 'Arial',
              fontWeight: 'bold',
              stroke: '#000000',
              strokeThickness: 2
            }).setOrigin(0.5).setScrollFactor(0).setDepth(107); // Above other icon elements but below tooltip
            this.weaponIcons.push(readyText);
            
            // Pulse animation
            this.tweens.add({
              targets: icon,
              scaleX: { from: 1, to: 1.3 },
              scaleY: { from: 1, to: 1.3 },
              alpha: { from: iconAlpha, to: 1.0 },
              duration: 300,
              yoyo: true,
              ease: 'Power2',
              onComplete: () => {
                icon.setScale(1);
                icon.setAlpha(iconAlpha);
                readyText.destroy();
              }
            });
          }
        }
      }
      
      // PRD3: Add evolution indicator (star icon) if evolved
      if (isEvolved) {
        const evolutionStar = this.add.text(iconX - 12, iconY - 12, '★', {
          fontSize: '12px',
          fill: '#ff00ff',
          fontFamily: 'Arial',
          fontWeight: 'bold'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(104); // Above border but below tooltip
        this.weaponIcons.push(evolutionStar);
      } else {
        // PRD3: Show evolution progress indicator if close to evolution
        if (this.weaponManager && this.weaponManager.evolutionManager) {
          const evolutionProgress = this.weaponManager.evolutionManager.getEvolutionProgress(weapon);
          const isCloseToEvolution = this.weaponManager.evolutionManager.isCloseToEvolution(weapon);
          
          if (isCloseToEvolution && evolutionProgress < 1.0) {
            // Show progress bar
            const progressBarBg = this.add.rectangle(iconX, iconY + 18, 30, 3, 0x333333, 1)
              .setScrollFactor(0).setOrigin(0.5).setDepth(104); // Below tooltip
            const progressFill = this.add.rectangle(iconX - 15 + (evolutionProgress * 15), iconY + 18, evolutionProgress * 30, 3, 0xff00ff, 1)
              .setScrollFactor(0).setOrigin(0, 0.5).setDepth(105); // Above bg but below tooltip
            this.weaponIcons.push(progressBarBg, progressFill);
            
            // Add pulsing glow effect
            this.tweens.add({
              targets: icon,
              alpha: { from: 0.8, to: 1.0 },
              duration: 500,
              yoyo: true,
              repeat: -1
            });
          }
        }
      }
      
      // Add tooltip on hover
      icon.on('pointerover', () => {
        const evolutionStatus = isEvolved ? ' (Evolved)' : '';
        const tooltipTitle = `${weaponName}${evolutionStatus}`;
        const tooltipDesc = this.getWeaponDescription(weapon.weaponType);
        
        // Build upgrade details array - show all upgrade paths with level > 0
        const upgradeDetails = [];
        if (weapon.getAvailableUpgradePaths && typeof weapon.getAvailableUpgradePaths === 'function') {
          try {
            const upgradePaths = weapon.getAvailableUpgradePaths();
            upgradePaths.forEach(path => {
              let level = 0;
              if (weapon.getUpgradeLevel && typeof weapon.getUpgradeLevel === 'function') {
                level = weapon.getUpgradeLevel(path.type);
              } else if (weapon.upgrades && weapon.upgrades instanceof Map) {
                level = weapon.upgrades.get(path.type) || 0;
              }
              // Show upgrade if it has any level (even level 1)
              if (level > 0) {
                upgradeDetails.push({ name: path.displayName, level: level });
              }
            });
          } catch (error) {
            console.warn(`Error getting upgrade paths for ${weapon.weaponType}:`, error);
          }
        }
        
        this.showTooltip(iconX, iconY - 40, tooltipTitle, tooltipDesc, weaponLevel, isEvolved, upgradeDetails);
      });
      
      icon.on('pointerout', () => {
        this.hideTooltip();
      });
      
      this.weaponIcons.push(icon);
      this.weaponIcons.push(nameText);
      this.weaponIcons.push(levelText);
    });
    
    // Create item icons (similar to weapons)
    items.forEach((item, index) => {
      if (!item || !item.itemType) return;
      
      const iconX = width - 180 + (index * 40);
      const iconY = this.itemsIconsY || (height - 20); // Use stored Y position
      
      // Create icon placeholder
      const icon = this.add.rectangle(iconX, iconY, 32, 32, 0x00ff00, 0.8)
        .setScrollFactor(0)
        .setInteractive({ useHandCursor: true });
      
      // Add item name text
      const itemName = item.itemType || 'Item';
      const nameText = this.add.text(iconX, iconY, itemName.substring(0, 1).toUpperCase(), {
        fontSize: '12px',
        fill: '#fff',
        fontFamily: 'Arial',
        fontWeight: 'bold'
      }).setOrigin(0.5).setScrollFactor(0);
      
      // Add level indicator
      const itemLevel = item.getLevel ? item.getLevel() : (item.level || 1);
      const levelText = this.add.text(iconX + 12, iconY - 12, itemLevel.toString(), {
        fontSize: '10px',
        fill: '#ffff00',
        fontFamily: 'Arial',
        fontWeight: 'bold'
      }).setOrigin(0.5).setScrollFactor(0);
      
      // Add tooltip on hover
      icon.on('pointerover', () => {
        const config = this.itemManager ? this.itemManager.itemConfigs[item.itemType] : null;
        const itemDisplayName = config ? config.name : itemName;
        const itemDesc = config ? config.description : 'No description available';
        
        // Build upgrade details array for items (if they have upgrades)
        const upgradeDetails = [];
        if (item.getAvailableUpgradePaths && typeof item.getAvailableUpgradePaths === 'function') {
          try {
            const upgradePaths = item.getAvailableUpgradePaths();
            upgradePaths.forEach(path => {
              let level = 0;
              if (item.getUpgradeLevel && typeof item.getUpgradeLevel === 'function') {
                level = item.getUpgradeLevel(path.type);
              } else if (item.upgrades && item.upgrades instanceof Map) {
                level = item.upgrades.get(path.type) || 0;
              }
              if (level > 0) {
                upgradeDetails.push({ name: path.displayName, level: level });
              }
            });
          } catch (error) {
            // Items might not have upgrade paths, ignore error
          }
        }
        
        this.showTooltip(iconX, iconY - 40, itemDisplayName, itemDesc, itemLevel, false, upgradeDetails);
      });
      
      icon.on('pointerout', () => {
        this.hideTooltip();
      });
      
      this.itemIcons.push(icon);
      this.itemIcons.push(nameText);
      this.itemIcons.push(levelText);
    });
  }

  /**
   * Show tooltip for weapon/item
   * @param {number} x - X position
   * @param {number} y - Y position
   * @param {string} name - Item/weapon name
   * @param {string} description - Description text
   * @param {number} level - Level (weapon level 1-10 or item level)
   * @param {boolean} isEvolved - Whether weapon is evolved (optional)
   * @param {Array} upgradeDetails - Array of upgrade objects with {name, level} (optional)
   */
  showTooltip(x, y, name, description, level, isEvolved = false, upgradeDetails = []) {
    this.hideTooltip(); // Remove existing tooltip
    
    // Use very high depth to ensure tooltip is always on top
    const tooltipDepth = 10000;
    
    // Create temporary text to measure description height
    const tempDesc = this.add.text(0, 0, description, {
      fontSize: '12px',
      fontFamily: 'Arial',
      wordWrap: { width: 180 },
      align: 'center'
    }).setOrigin(0.5);
    const descriptionHeight = Math.max(40, tempDesc.height + 10); // Minimum 40px, add padding
    tempDesc.destroy();
    
    // Calculate tooltip height based on content
    const nameHeight = 25;
    const levelHeight = 20;
    const padding = 10;
    const separatorHeight = 5;
    const upgradesHeaderHeight = 20;
    const upgradesRowHeight = 15;
    const upgradesHeight = upgradeDetails.length > 0 ? separatorHeight + upgradesHeaderHeight + (upgradeDetails.length * upgradesRowHeight) + padding : 0;
    const tooltipHeight = nameHeight + levelHeight + descriptionHeight + upgradesHeight + (padding * 2);
    
    // Create tooltip background
    this.tooltip = this.add.rectangle(x, y, 200, tooltipHeight, 0x000000, 0.8)
      .setScrollFactor(0)
      .setOrigin(0.5)
      .setDepth(tooltipDepth);
    
    // PRD3: Add evolution border if evolved
    if (isEvolved) {
      const evolutionBorder = this.add.rectangle(x, y, 200, tooltipHeight, 0x000000, 0)
        .setStrokeStyle(2, 0xff00ff)
        .setScrollFactor(0)
        .setOrigin(0.5)
        .setDepth(tooltipDepth + 1);
      this.tooltipElements = this.tooltipElements || [];
      this.tooltipElements.push(evolutionBorder);
    }
    
    // Calculate Y positions dynamically
    let currentY = y - (tooltipHeight / 2) + padding;
    
    // Create tooltip text
    const nameColor = isEvolved ? '#ff00ff' : '#fff';
    this.tooltipText = this.add.text(x, currentY, name, {
      fontSize: '18px',
      fill: nameColor,
      fontFamily: 'Arial',
      fontWeight: 'bold',
      align: 'center'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(tooltipDepth + 1);
    currentY += nameHeight;
    
    // PRD3: Show weapon level (1-10) with evolution indicator
    // Ensure level is a valid number
    const displayLevel = Math.max(1, Math.min(10, Math.floor(level)));
    const levelText = isEvolved ? `Level: ${displayLevel}/10 ★` : `Level: ${displayLevel}/10`;
    const levelColor = isEvolved ? '#ff00ff' : '#ffff00';
    this.tooltipLevel = this.add.text(x, currentY, levelText, {
      fontSize: '14px',
      fill: levelColor,
      fontFamily: 'Arial',
      align: 'center'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(tooltipDepth + 1);
    currentY += levelHeight;
    
    // Description text - positioned after level
    this.tooltipDesc = this.add.text(x, currentY, description, {
      fontSize: '12px',
      fill: '#fff',
      fontFamily: 'Arial',
      align: 'center',
      wordWrap: { width: 180 }
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(tooltipDepth + 1); // Top origin for proper positioning
    currentY += descriptionHeight;
    
    // Add upgrades section if there are upgrades
    if (upgradeDetails.length > 0) {
      // Separator line with different background color
      const separatorBg = this.add.rectangle(x, currentY + (separatorHeight + upgradesHeaderHeight) / 2, 200, separatorHeight + upgradesHeaderHeight, 0x333333, 0.9)
        .setScrollFactor(0)
        .setOrigin(0.5)
        .setDepth(tooltipDepth + 1);
      this.tooltipElements = this.tooltipElements || [];
      this.tooltipElements.push(separatorBg);
      
      // "Upgrades" header text
      const upgradesHeader = this.add.text(x, currentY + (separatorHeight + upgradesHeaderHeight) / 2, 'Upgrades', {
        fontSize: '14px',
        fill: '#ffff00',
        fontFamily: 'Arial',
        fontWeight: 'bold',
        align: 'center'
      }).setOrigin(0.5).setScrollFactor(0).setDepth(tooltipDepth + 2);
      this.tooltipElements.push(upgradesHeader);
      
      currentY += separatorHeight + upgradesHeaderHeight;
      
      // List each upgrade
      upgradeDetails.forEach((upgrade, index) => {
        const upgradeY = currentY + (index * upgradesRowHeight);
        const upgradeText = this.add.text(x, upgradeY, `${upgrade.name}: ${upgrade.level}`, {
          fontSize: '11px',
          fill: '#e0e0e0',
          fontFamily: 'Arial',
          align: 'center'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(tooltipDepth + 2);
        this.tooltipElements.push(upgradeText);
      });
    }
  }

  /**
   * Hide tooltip
   */
  hideTooltip() {
    if (this.tooltip) this.tooltip.destroy();
    if (this.tooltipText) this.tooltipText.destroy();
    if (this.tooltipLevel) this.tooltipLevel.destroy();
    if (this.tooltipDesc) this.tooltipDesc.destroy();
    
    // PRD3: Clean up evolution border and other tooltip elements
    if (this.tooltipElements) {
      this.tooltipElements.forEach(element => {
        if (element && element.destroy) {
          element.destroy();
        }
      });
      this.tooltipElements = [];
    }
    
    this.tooltip = null;
    this.tooltipText = null;
    this.tooltipLevel = null;
    this.tooltipDesc = null;
  }

  /**
   * Create debug button and info display (DEPRECATED - use F1 menu instead)
   */
  createDebugButton() {
    // Debug button removed - use F1 menu instead
    return;
    const { width } = this.cameras.main;
    
    // Create debug button in top left corner
    this.debugButton = this.add.rectangle(50, 50, 80, 30, 0x333333, 0.8)
      .setScrollFactor(0)
      .setInteractive({ useHandCursor: true })
      .setDepth(100);
    
    const debugButtonText = this.add.text(50, 50, 'DEBUG', {
      fontSize: '14px',
      fill: '#fff',
      fontFamily: 'Arial',
      fontWeight: 'bold'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(101);
    
    this.debugButton.on('pointerdown', () => {
      if (this.debugPopupOpen) {
        this.closeDebugPopup();
      } else {
        this.openDebugPopup();
      }
      // Toggle debug info visibility
      this.toggleDebugInfo();
    });
    
    this.debugButton.on('pointerover', () => {
      this.debugButton.setFillStyle(0x444444, 0.9);
    });
    
    this.debugButton.on('pointerout', () => {
      this.debugButton.setFillStyle(0x333333, 0.8);
    });
    
    // Create debug info display (initially hidden)
    this.createDebugInfo();
  }
  
  /**
   * Create debug info display
   */
  createDebugInfo() {
    // Will be updated in updateDebugInfo()
  }
  
  /**
   * Toggle debug info visibility
   */
  toggleDebugInfo() {
    this.debugInfoVisible = !this.debugInfoVisible;
    if (this.debugInfoVisible) {
      this.updateDebugInfo();
    } else {
      this.hideDebugInfo();
    }
  }
  
  /**
   * Update debug info display
   */
  updateDebugInfo() {
    // Clear existing debug info
    this.hideDebugInfo();
    
    if (!this.debugInfoVisible || !this.monsterSpawner) return;
    
    const { width, height } = this.cameras.main;
    const startX = 10;
    const startY = 90;
    const lineHeight = 20;
    const bgWidth = 250;
    const bgHeight = 120;
    
    // Background panel
    const bg = this.add.rectangle(startX + bgWidth / 2, startY + bgHeight / 2, bgWidth, bgHeight, 0x000000, 0.7)
      .setScrollFactor(0)
      .setDepth(99)
      .setStrokeStyle(2, 0x00ff00);
    this.debugInfoElements.push(bg);
    
    // Debug info text
    const aliveCount = this.monsterSpawner.getAliveMonsterCount();
    const timerStatus = this.monsterSpawner.getSpawnTimerStatus();
    const spawnRate = this.monsterSpawner.spawnRate;
    const maxMonsters = this.monsterSpawner.maxMonsters;
    const gameTime = Math.floor(this.monsterSpawner.gameTime / 1000);
    
    const infoLines = [
      `Monsters: ${aliveCount}/${maxMonsters}`,
      `Timer: ${timerStatus}`,
      `Spawn Rate: ${spawnRate}ms`,
      `Game Time: ${gameTime}s`,
      `Next Wave: ${Math.max(0, Math.floor((this.monsterSpawner.waveInterval - (this.monsterSpawner.gameTime - this.monsterSpawner.lastWaveTime)) / 1000))}s`
    ];
    
    infoLines.forEach((line, index) => {
      const text = this.add.text(startX + 10, startY + 10 + (index * lineHeight), line, {
        fontSize: '12px',
        fill: '#00ff00',
        fontFamily: 'Arial',
        fontStyle: 'bold'
      }).setScrollFactor(0).setDepth(100);
      this.debugInfoElements.push(text);
    });
  }
  
  /**
   * Hide debug info display
   */
  hideDebugInfo() {
    if (this.debugInfoElements) {
      this.debugInfoElements.forEach(element => {
        if (element && element.destroy) {
          element.destroy();
        }
      });
      this.debugInfoElements = [];
    }
  }

  /**
   * Open debug popup with weapon/item selection
   */
  openDebugPopup() {
    if (this.debugPopupOpen) return;
    
    const { width, height } = this.cameras.main;
    this.debugPopupOpen = true;
    this.debugPopupElements = [];
    
    // Background overlay - only closes when clicking outside panel
    const overlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.7)
      .setInteractive()
      .setScrollFactor(0)
      .setDepth(199); // Below panel
    
    this.debugPopupElements.push(overlay);
    
    // Popup panel
    const panelWidth = 600;
    const panelHeight = 500;
    const panelX = width / 2;
    const panelY = height / 2;
    const panel = this.add.rectangle(panelX, panelY, panelWidth, panelHeight, 0x2c3e50, 0.95)
      .setStrokeStyle(2, 0xffffff)
      .setScrollFactor(0)
      .setDepth(200); // Panel depth
    
    this.debugPopupElements.push(panel);
    
    // Handle overlay click - only close if clicking outside panel
    overlay.on('pointerdown', (pointer) => {
      // Get world coordinates
      const worldX = pointer.worldX;
      const worldY = pointer.worldY;
      
      // Check if click is outside panel bounds
      const panelBounds = {
        left: panelX - panelWidth / 2,
        right: panelX + panelWidth / 2,
        top: panelY - panelHeight / 2,
        bottom: panelY + panelHeight / 2
      };
      
      if (worldX < panelBounds.left || worldX > panelBounds.right ||
          worldY < panelBounds.top || worldY > panelBounds.bottom) {
        this.closeDebugPopup();
      }
    });
    
    // Title
    const title = this.add.text(width / 2, height / 2 - panelHeight / 2 + 30, 'DEBUG MENU', {
      fontSize: '28px',
      fill: '#fff',
      fontFamily: 'Arial',
      fontWeight: 'bold'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(201);
    
    if (!this.debugPopupElements) {
      this.debugPopupElements = [];
    }
    this.debugPopupElements.push(title);
    
    // Close button
    const closeButton = this.add.rectangle(width / 2 + panelWidth / 2 - 20, height / 2 - panelHeight / 2 + 20, 40, 30, 0xff0000, 0.8)
      .setInteractive({ useHandCursor: true })
      .setScrollFactor(0)
      .setDepth(201); // Ensure it's above other elements
    
    closeButton.on('pointerdown', (pointer) => {
      // Prevent overlay from receiving this event
      if (pointer.event) {
        pointer.event.stopPropagation();
      }
      this.closeDebugPopup();
    });
    
    closeButton.on('pointerover', () => {
      closeButton.setFillStyle(0xff4444, 0.9);
    });
    
    closeButton.on('pointerout', () => {
      closeButton.setFillStyle(0xff0000, 0.8);
    });
    
    if (!this.debugPopupElements) {
      this.debugPopupElements = [];
    }
    this.debugPopupElements.push(closeButton);
    
    const closeText = this.add.text(width / 2 + panelWidth / 2 - 20, height / 2 - panelHeight / 2 + 20, 'X', {
      fontSize: '20px',
      fill: '#fff',
      fontFamily: 'Arial',
      fontWeight: 'bold'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(202);
    
    if (!this.debugPopupElements) {
      this.debugPopupElements = [];
    }
    this.debugPopupElements.push(closeText);
    
    // Weapons section
    const weaponsTitle = this.add.text(width / 2 - panelWidth / 2 + 20, height / 2 - panelHeight / 2 + 80, 'WEAPONS', {
      fontSize: '20px',
      fill: '#ffaa00',
      fontFamily: 'Arial',
      fontWeight: 'bold'
    }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(201);
    
    if (!this.debugPopupElements) {
      this.debugPopupElements = [];
    }
    this.debugPopupElements.push(weaponsTitle);
    
    // Available weapon types
    const availableWeapons = [
      'badger-boomerang',
      'badger-grenade',
      'badger-bolt',
      'badger-claw',
      'badger-beam',
      'badger-den'
    ];
    
    const weaponNames = {
      'badger-boomerang': 'Boomerang',
      'badger-grenade': 'Grenade',
      'badger-bolt': 'Bolt',
      'badger-claw': 'Claw',
      'badger-beam': 'Beam',
      'badger-den': 'Den'
    };
    
    const startX = -panelWidth / 2 + 30;
    const startY = -panelHeight / 2 + 120;
    const iconSize = 60;
    const iconSpacing = 70;
    const iconsPerRow = 4;
    
    availableWeapons.forEach((weaponType, index) => {
      const row = Math.floor(index / iconsPerRow);
      const col = index % iconsPerRow;
      const x = startX + col * iconSpacing;
      const y = startY + row * iconSpacing;
      
      // Check if player already has this weapon
      const hasWeapon = this.weaponManager && this.weaponManager.weapons.some(w => w.weaponType === weaponType);
      
      // Icon background - calculate world position
      const worldX = panelX + x;
      const worldY = panelY + y;
      
      const iconBg = this.add.rectangle(worldX, worldY, iconSize, iconSize, hasWeapon ? 0x00ff00 : 0x444444, 0.8)
        .setInteractive({ useHandCursor: true })
        .setStrokeStyle(2, hasWeapon ? 0x00ff00 : 0x888888)
        .setScrollFactor(0)
        .setDepth(201); // Above panel
      
      iconBg.on('pointerdown', (pointer) => {
        // Prevent overlay from receiving this event
        if (pointer.event) {
          pointer.event.stopPropagation();
        }
        if (this.weaponManager) {
          this.weaponManager.addWeapon(weaponType);
          this.closeDebugPopup();
          this.openDebugPopup(); // Refresh popup
        }
      });
      
      iconBg.on('pointerover', () => {
        iconBg.setFillStyle(hasWeapon ? 0x00ff00 : 0x555555, 0.9);
      });
      
      iconBg.on('pointerout', () => {
        iconBg.setFillStyle(hasWeapon ? 0x00ff00 : 0x444444, 0.8);
      });
      
      this.debugPopupElements.push(iconBg);
      
      // Weapon name text
      const weaponText = this.add.text(worldX, worldY, weaponNames[weaponType] || weaponType.substring(0, 4), {
        fontSize: '12px',
        fill: '#fff',
        fontFamily: 'Arial',
        align: 'center',
        wordWrap: { width: iconSize - 4 }
      }).setOrigin(0.5).setScrollFactor(0).setDepth(202);
      
      if (!this.debugPopupElements) {
        this.debugPopupElements = [];
      }
      this.debugPopupElements.push(weaponText);
      
      // Checkmark if already owned
      if (hasWeapon) {
        const checkmark = this.add.text(worldX + iconSize / 2 - 8, worldY - iconSize / 2 + 8, '✓', {
          fontSize: '16px',
          fill: '#00ff00',
          fontFamily: 'Arial',
          fontWeight: 'bold'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(202);
        
        if (!this.debugPopupElements) {
          this.debugPopupElements = [];
        }
        this.debugPopupElements.push(checkmark);
      }
    });
    
    // Items section
    const itemsTitleY = panelY + startY + Math.ceil(availableWeapons.length / iconsPerRow) * iconSpacing + 20;
    const itemsTitle = this.add.text(panelX - panelWidth / 2 + 20, itemsTitleY, 'ITEMS', {
      fontSize: '20px',
      fill: '#00ff00',
      fontFamily: 'Arial',
      fontWeight: 'bold'
    }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(201);
    
    this.debugPopupElements.push(itemsTitle);
    
    // Available item types
    const availableItems = ['health-regen', 'damage-boost', 'speed-boost', 'cooldown-reduction'];
    
    const itemNames = {
      'health-regen': 'Vitality',
      'damage-boost': 'Strength',
      'speed-boost': 'Swiftness',
      'cooldown-reduction': 'Quickness'
    };
    
    const itemsStartY = startY + Math.ceil(availableWeapons.length / iconsPerRow) * iconSpacing + 60;
    
    availableItems.forEach((itemType, index) => {
      const row = Math.floor(index / iconsPerRow);
      const col = index % iconsPerRow;
      const x = startX + col * iconSpacing;
      const y = itemsStartY + row * iconSpacing;
      
      // Check if player already has this item
      const hasItem = this.itemManager && this.itemManager.hasItem(itemType);
      
      // Icon background - calculate world position
      const itemWorldX = panelX + x;
      const itemWorldY = panelY + y;
      
      const iconBg = this.add.rectangle(itemWorldX, itemWorldY, iconSize, iconSize, hasItem ? 0x00ff00 : 0x444444, 0.8)
        .setInteractive({ useHandCursor: true })
        .setStrokeStyle(2, hasItem ? 0x00ff00 : 0x888888)
        .setScrollFactor(0)
        .setDepth(201); // Ensure it's above overlay
      
      iconBg.on('pointerdown', (pointer) => {
        // Prevent overlay from receiving this event
        if (pointer.event) {
          pointer.event.stopPropagation();
        }
        if (this.itemManager) {
          this.itemManager.addItem(itemType);
          this.closeDebugPopup();
          this.openDebugPopup(); // Refresh popup
        }
      });
      
      iconBg.on('pointerover', () => {
        iconBg.setFillStyle(hasItem ? 0x00ff00 : 0x555555, 0.9);
      });
      
      iconBg.on('pointerout', () => {
        iconBg.setFillStyle(hasItem ? 0x00ff00 : 0x444444, 0.8);
      });
      
      this.debugPopupElements.push(iconBg);
      
      // Item name text
      const itemText = this.add.text(itemWorldX, itemWorldY, itemNames[itemType] || itemType.substring(0, 4), {
        fontSize: '12px',
        fill: '#fff',
        fontFamily: 'Arial',
        align: 'center',
        wordWrap: { width: iconSize - 4 }
      }).setOrigin(0.5).setScrollFactor(0).setDepth(202);
      
      this.debugPopupElements.push(itemText);
      
      // Checkmark if already owned
      if (hasItem) {
        const checkmark = this.add.text(itemWorldX + iconSize / 2 - 8, itemWorldY - iconSize / 2 + 8, '✓', {
          fontSize: '16px',
          fill: '#00ff00',
          fontFamily: 'Arial',
          fontWeight: 'bold'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(202);
        
        this.debugPopupElements.push(checkmark);
      }
    });
    
    // Events section
    const eventsTitleY = panelY + startY + Math.ceil(availableWeapons.length / iconsPerRow) * iconSpacing + Math.ceil(availableItems.length / iconsPerRow) * iconSpacing + 80;
    const eventsTitle = this.add.text(panelX - panelWidth / 2 + 20, eventsTitleY, 'EVENTS', {
      fontSize: '20px',
      fill: '#ffaa00',
      fontFamily: 'Arial',
      fontWeight: 'bold'
    }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(201);
    
    this.debugPopupElements.push(eventsTitle);
    
    // Event buttons
    const eventButtons = [
      { name: 'Wave', color: 0x00ffff, event: 'wave' },
      { name: 'Burst', color: 0xff6600, event: 'burst' },
      { name: 'Boss', color: 0xff0000, event: 'boss' }
    ];
    
    const eventsStartY = startY + Math.ceil(availableWeapons.length / iconsPerRow) * iconSpacing + Math.ceil(availableItems.length / iconsPerRow) * iconSpacing + 120;
    const eventButtonWidth = 120;
    const eventButtonHeight = 40;
    const eventButtonSpacing = 20;
    const totalEventWidth = eventButtons.length * eventButtonWidth + (eventButtons.length - 1) * eventButtonSpacing;
    const eventsStartX = -totalEventWidth / 2;
    
    eventButtons.forEach((eventBtn, index) => {
      const btnX = panelX + eventsStartX + index * (eventButtonWidth + eventButtonSpacing) + eventButtonWidth / 2;
      const btnY = panelY + eventsStartY;
      
      const button = this.add.rectangle(btnX, btnY, eventButtonWidth, eventButtonHeight, eventBtn.color, 0.8)
        .setInteractive({ useHandCursor: true })
        .setStrokeStyle(2, 0xffffff)
        .setScrollFactor(0)
        .setDepth(201);
      
      button.on('pointerdown', (pointer) => {
        // Prevent overlay from receiving this event
        if (pointer.event) {
          pointer.event.stopPropagation();
        }
        if (this.monsterSpawner) {
          switch (eventBtn.event) {
            case 'wave':
              this.monsterSpawner.triggerWaveEvent();
              break;
            case 'burst':
              this.monsterSpawner.triggerBurstEvent();
              break;
            case 'boss':
              this.monsterSpawner.triggerBossEvent();
              break;
          }
          this.closeDebugPopup();
        }
      });
      
      button.on('pointerover', () => {
        button.setFillStyle(eventBtn.color, 0.9);
      });
      
      button.on('pointerout', () => {
        button.setFillStyle(eventBtn.color, 0.8);
      });
      
      this.debugPopupElements.push(button);
      
      const buttonText = this.add.text(btnX, btnY, eventBtn.name, {
        fontSize: '16px',
        fill: '#fff',
        fontFamily: 'Arial',
        fontWeight: 'bold'
      }).setOrigin(0.5).setScrollFactor(0).setDepth(202);
      
      this.debugPopupElements.push(buttonText);
    });
  }

  /**
   * Close debug popup
   */
  closeDebugPopup() {
    if (!this.debugPopupOpen) return;
    
    // Destroy all popup elements
    if (this.debugPopupElements) {
      this.debugPopupElements.forEach(element => {
        if (element && element.destroy) {
          element.destroy();
        }
      });
      this.debugPopupElements = [];
    }
    
    this.debugPopupOpen = false;
  }

  /**
   * Get weapon display name
   */
  getWeaponDisplayName(weaponType) {
    const names = {
      'badger-bolt': 'Badger Bolt',
      'badger-claw': 'Badger Claw',
      'badger-beam': 'Badger Beam',
      'badger-den': 'Badger Den',
      'badger-boomerang': 'Badger Boomerang',
      'badger-grenade': 'Badger Grenade',
      'dirt-blaster': 'Dirt Blaster',
      'berry-swarm': 'Berry Swarm',
      'honey-splash': 'Honey Splash',
      'beetle-brigade': 'Beetle Brigade',
      'boulder-roll': 'Boulder Roll',
      'burrow-burst': 'Burrow Burst',
      'mushroom-mines': 'Mushroom Mines',
      'badger-roar': 'Badger Roar',
      'stick-javelin': 'Stick Javelin'
    };
    return names[weaponType] || weaponType;
  }

  /**
   * Get weapon description
   */
  getWeaponDescription(weaponType) {
    const descriptions = {
      'badger-bolt': 'Auto-targeting projectiles',
      'badger-claw': 'Melee attack with electricity effects. Evolves to Frenzy Claws: triple simultaneous attacks',
      'badger-beam': 'Long-range beam attack',
      'badger-den': 'Spawns damage zones on the map',
      'badger-boomerang': 'Boomerang curves away then returns',
      'badger-grenade': 'Throws grenades that explode in AOE',
      'dirt-blaster': 'Rapid-fire cone of dirt pellets. Evolves to Mudstorm Blaster: 180° wall of sticky mud that slows enemies',
      'berry-swarm': 'Berries spawn and orbit around you. Evolves to Bloodberry Storm: larger, faster, more damaging berries',
      'honey-splash': 'Lob honey projectiles that create sticky splats. Evolves to Royal Honey Flood: large pools that spawn attacking bees',
      'badger-claw': 'Melee attack with electricity effects. Evolves to Frenzy Claws: triple simultaneous attacks',
      'beetle-brigade': 'Summons beetles that attack nearby monsters. Evolves to Titan Beetles: triple health and double damage',
      'boulder-roll': 'Launches boulders that ricochet off screen edges. Evolves to Quake Boulder: creates earthquakes on bounce',
      'burrow-burst': 'Press E to tunnel underground and create shockwave. Evolves to Tunnel Tyrant: spawns boulders on emergence',
      'mushroom-mines': 'Drops mushrooms that activate after delay and create poison clouds. Evolves to Deathcap Mines: 2x damage and infection spread',
      'badger-roar': 'Pulses damage around player with slow effect. Evolves to Elder Roar: adds knockback to pulses',
      'stick-javelin': 'Throws javelins in mouse direction with high pierce. Evolves to Sharpened Timber: creates perpendicular projectiles on hit'
    };
    return descriptions[weaponType] || 'No description available';
  }

  createUI() {
    const { width, height } = this.cameras.main;
    
    // Score display at top center
    this.scoreText = this.add.text(width / 2, 30, 'Score: 0', {
      fontSize: '32px',
      fill: '#fff',
      fontFamily: 'Arial',
      fontWeight: 'bold',
      stroke: '#000000',
      strokeThickness: 4
    }).setOrigin(0.5).setScrollFactor(0); // Fixed to camera
    
    // Timer display below score
    this.timerText = this.add.text(width / 2, 70, this.formatTime(this.gameTimeRemaining), {
      fontSize: '24px',
      fill: '#fff',
      fontFamily: 'Arial',
      fontWeight: 'bold',
      stroke: '#000000',
      strokeThickness: 3
    }).setOrigin(0.5).setScrollFactor(0); // Fixed to camera

    // Health bar
    this.healthBar = this.add.graphics();
    this.healthBar.setScrollFactor(0); // Fix to camera
    
    // XP bar
    this.xpBar = this.add.graphics();
    this.xpBar.setScrollFactor(0); // Fix to camera
    
    // Level text
    this.levelText = this.add.text(10, 60, 'Level: 1', {
      fontSize: '16px',
      fill: '#fff',
      fontFamily: 'Arial'
    }).setScrollFactor(0);
    
    // Boss health bar (initially hidden)
    this.bossHealthBarBg = null;
    this.bossHealthBarFill = null;
    this.bossHealthBarText = null;
    
    // Update health bar when player health changes
    this.events.on('playerHealthChanged', this.updateHealthBar, this);
    
    // Update XP bar when XP changes
    this.events.on('xpChanged', this.updateXPBar, this);
    
    // Initial health bar render
    if (this.player) {
      this.updateHealthBar(this.player.health, this.player.maxHealth);
    }
    
    // Initial XP bar render
    if (this.experienceSystem) {
      this.updateXPBar({
        currentXP: 0,
        xpToNextLevel: this.experienceSystem.xpToNextLevel,
        level: 1
      });
    }
    
    // Initialize weapon/item display (will be created after managers are initialized)
    this.weaponIcons = [];
    this.itemIcons = [];
    this.tooltip = null;
    this.tooltipText = null;
    this.tooltipLevel = null;
    this.tooltipDesc = null;
    
    // Delay weapon/item display creation to ensure managers are initialized
    this.time.delayedCall(100, () => {
      this.createWeaponItemDisplay();
    });
    
    // Settings button in bottom-right corner
    this.createSettingsButton(width, height);
    
    // Create debug button (top left corner)
    // Debug button removed - use F1 menu instead
  }
  
  /**
   * Update Burrow Burst cooldown indicators
   */
  updateBurrowBurstCooldowns(time) {
    if (!this.weaponManager) return;
    
    const weapons = this.weaponManager.getWeapons();
    weapons.forEach(weapon => {
      if (weapon.weaponType === 'burrow-burst' && weapon.cooldownMask) {
        const timeSinceActivation = time - (weapon.lastActivationTime || 0);
        const cooldownRemaining = Math.max(0, weapon.cooldown - timeSinceActivation);
        const cooldownProgress = cooldownRemaining > 0 ? cooldownRemaining / weapon.cooldown : 0;
        const isOnCooldown = cooldownRemaining > 0;
        
        if (isOnCooldown && weapon.cooldownMask && weapon.cooldownIconX !== undefined) {
          // Update cooldown mask
          weapon.cooldownMask.clear();
          const startAngle = -Math.PI / 2; // Top (12 o'clock)
          const endAngle = startAngle + ((1 - cooldownProgress) * Math.PI * 2); // Clockwise
          
          weapon.cooldownMask.fillStyle(0x666666, 0.7);
          weapon.cooldownMask.beginPath();
          weapon.cooldownMask.moveTo(weapon.cooldownIconX, weapon.cooldownIconY);
          weapon.cooldownMask.arc(weapon.cooldownIconX, weapon.cooldownIconY, 16, startAngle, endAngle, false);
          weapon.cooldownMask.lineTo(weapon.cooldownIconX, weapon.cooldownIconY);
          weapon.cooldownMask.fillPath();
        } else if (!isOnCooldown) {
          // Remove cooldown indicators
          if (weapon.cooldownOverlay) {
            weapon.cooldownOverlay.destroy();
            weapon.cooldownOverlay = null;
          }
          if (weapon.cooldownMask) {
            weapon.cooldownMask.destroy();
            weapon.cooldownMask = null;
          }
          // Trigger ready effect and update display
          if (weapon.lastActivationTime && time - weapon.lastActivationTime > weapon.cooldown - 100) {
            this.updateWeaponItemDisplay();
          }
        }
      }
    });
  }

  updateXPBar(xpData) {
    // Ensure xpBar exists and is valid
    if (!this.xpBar || !this.xpBar.active) {
      this.xpBar = this.add.graphics();
      this.xpBar.setScrollFactor(0);
    }
    
    this.xpBar.clear();
    
    const barWidth = 200;
    const barHeight = 10;
    const x = 10;
    const y = 50;
    
    // Background
    this.xpBar.fillStyle(0x000000, 0.5);
    this.xpBar.fillRect(x, y, barWidth, barHeight);
    
    // XP fill
    const xpPercentage = xpData.xpToNextLevel > 0 ? xpData.currentXP / xpData.xpToNextLevel : 1;
    this.xpBar.fillStyle(0x00ffff, 1);
    this.xpBar.fillRect(x, y, barWidth * xpPercentage, barHeight);
    
    // Border
    this.xpBar.lineStyle(2, 0xffffff, 1);
    this.xpBar.strokeRect(x, y, barWidth, barHeight);
    
    // Update level text - check if it exists and is active
    if (!this.levelText || !this.levelText.active) {
      this.levelText = this.add.text(10, 60, 'Level: 1', {
        fontSize: '16px',
        fill: '#fff',
        fontFamily: 'Arial'
      }).setScrollFactor(0);
    }
    this.levelText.setText(`Level: ${xpData.level}`);
  }

  updateHealthBar(health, maxHealth) {
    // Ensure healthBar exists and is valid
    if (!this.healthBar || !this.healthBar.active) {
      this.healthBar = this.add.graphics();
      this.healthBar.setScrollFactor(0);
    }
    
    this.healthBar.clear();
    
    const barWidth = 200;
    const barHeight = 20;
    const x = 10;
    const y = 10;
    
    // Background
    this.healthBar.fillStyle(0x000000, 0.5);
    this.healthBar.fillRect(x, y, barWidth, barHeight);
    
    // Health fill
    const healthPercentage = health / maxHealth;
    const healthColor = healthPercentage > 0.5 ? 0x00ff00 : healthPercentage > 0.25 ? 0xffff00 : 0xff0000;
    this.healthBar.fillStyle(healthColor, 1);
    this.healthBar.fillRect(x, y, barWidth * healthPercentage, barHeight);
    
    // Border
    this.healthBar.lineStyle(2, 0xffffff, 1);
    this.healthBar.strokeRect(x, y, barWidth, barHeight);
    
    // Health text - check if it exists and is active
    if (!this.healthText || !this.healthText.active) {
      this.healthText = this.add.text(x + barWidth / 2, y + barHeight / 2, '', {
        fontSize: '14px',
        fill: '#fff',
        fontFamily: 'Arial'
      }).setOrigin(0.5).setScrollFactor(0);
    }
    this.healthText.setText(`${Math.ceil(health)}/${Math.ceil(maxHealth)}`);
  }

  update(time, delta) {
    // Don't update game logic if settings is open
    if (this.isSettingsOpen) {
      return;
    }
    
    // Apply camera shake offset if active
    // When shake is active, camera following is temporarily disabled
    // Shake is applied by adjusting scroll position relative to player
    if (this.cameraShakeActive && this.cameras && this.cameras.main && this.cameraShakeOffset && this.player) {
      // Center camera on player, then apply shake offset
      const targetX = this.player.x - this.cameras.main.width / 2;
      const targetY = this.player.y - this.cameras.main.height / 2;
      
      this.cameras.main.setScroll(
        targetX + this.cameraShakeOffset.x,
        targetY + this.cameraShakeOffset.y
      );
    }
    
    // Update hitbox visualization if enabled
    if (this.showHitboxes) {
      this.drawHitboxes();
    } else if (this.hitboxGraphics) {
      this.hitboxGraphics.clear();
    }
    
    // Update boss combat system
    if (this.bossCombatSystem && this.bossMonster && !this.bossMonster.isDead) {
      this.bossCombatSystem.update(time, delta);
    }
    
    // Check if boss is dead and trigger win screen
    if (this.bossMonster && this.bossMonster.isDead && this.bossPhaseActive && this.gameActive) {
      console.log('Boss defeated! Showing win screen...');
      this.endGame(true); // End game with victory
    }
    
    // Update boss health bar
    if (this.bossMonster) {
      this.updateBossHealthBar();
    }
    
    // Update audio cooldowns
    if (this.monsterHitCooldown > 0) {
      this.monsterHitCooldown -= delta;
    }
    if (this.playerHitCooldown > 0) {
      this.playerHitCooldown -= delta;
    }
    
    // Game loop
    // Update Burrow Burst cooldown indicators
    this.updateBurrowBurstCooldowns(time);
    
    // Update player
    if (this.player && !this.player.isDead) {
      this.player.update();
    }
    
    // Update monster spawner and monsters
    if (this.monsterSpawner) {
      this.monsterSpawner.update(time, delta);
    }
    
    // Update weapon manager and weapons
    if (this.weaponManager) {
      this.weaponManager.update(time, delta);
    }
    
    // Update experience system and coins
    if (this.experienceSystem && this.player) {
      this.experienceSystem.update(time, delta, this.player);
    }
    
    // Update item manager and items
    if (this.itemManager) {
      this.itemManager.update(time, delta);
      // Apply item effects to player
      this.itemManager.applyItemEffectsToPlayer();
    }
    
    // PRD3: Update summon manager and summons
    if (this.summonManager && this.monsterSpawner) {
      const monsters = this.monsterSpawner.getMonsters();
      this.summonManager.updateSummons(time, delta, monsters);
      
      // Add collision between monsters and summons (monsters collide but ignore summons)
      // This ensures physical collision but monsters don't target summons
      const summons = this.summonManager.getSummons();
      if (summons.length > 0 && monsters) {
        summons.forEach(summon => {
          if (summon && summon.active && !summon.isDead) {
            // Collision is handled in Summon.onCollision()
            // Monsters will collide with summons but won't target them (handled in Monster AI)
          }
        });
      }
    }
    
  }

  updateTimer() {
    if (!this.gameActive) return;
    
    // Don't decrement timer if it's already at or below 0
    if (this.gameTimeRemaining > 0) {
      this.gameTimeRemaining -= 1000;
      
      // Clamp timer to 0 to prevent negative values
      if (this.gameTimeRemaining < 0) {
        this.gameTimeRemaining = 0;
      }
    }
    
    // Boss music transition is now handled in startBossPhase() when timer reaches 0
    
    if (this.timerText && this.timerText.active) {
      // Clamp timer display to 0 to prevent negative values
      const displayTime = Math.max(0, this.gameTimeRemaining);
      const minutes = Math.floor(displayTime / 60000);
      const seconds = Math.floor((displayTime % 60000) / 1000);
      this.timerText.setText(`Time: ${minutes}:${seconds < 10 ? '0' : ''}${seconds}`);
      
      // Change color when time is running low
      if (displayTime < 60000) { // Less than 1 minute
        this.timerText.setFill('#ff0000'); // Red
      } else if (displayTime < 300000) { // Less than 5 minutes
        this.timerText.setFill('#ffff00'); // Yellow
      } else {
        this.timerText.setFill('#fff'); // White
      }
    }
    
    // Update score display
    if (this.scoreText && this.scoreText.active) {
      this.scoreText.setText(`Score: ${this.score}`);
    }
    
    // Update weapon/item display periodically (every 2 seconds) as backup
    // Primary updates happen immediately when weapons/items are added/upgraded
    const currentTime = this.time.now;
    if (!this.lastWeaponItemUpdate || currentTime - this.lastWeaponItemUpdate >= 2000) {
      this.updateWeaponItemDisplay();
      this.lastWeaponItemUpdate = currentTime;
    }
    
    if (this.gameTimeRemaining <= 0) {
      // Timer reached 0 - transition to boss phase
      this.startBossPhase();
    }
  }

  formatTime(milliseconds) {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }

  endGame(victory = false) {
    if (!this.gameActive) return; // Already ended
    
    this.gameActive = false;
    
    // Stop timer
    if (this.gameTimer) {
      this.gameTimer.remove();
      this.gameTimer = null;
    }
    
    // Stop monster spawning (but don't destroy monsters yet - they'll be cleaned up when starting new game)
    if (this.monsterSpawner) {
      this.monsterSpawner.stop();
    }
    
    // Stop weapon updates (but don't destroy weapons yet - they'll be cleaned up when starting new game)
    if (this.weaponManager) {
      this.weaponManager.paused = true;
    }
    
    // Stop boss combat system
    if (this.bossCombatSystem) {
      // Clean up boss projectiles
      if (this.bossCombatSystem.activeProjectiles) {
        this.bossCombatSystem.activeProjectiles.forEach(projectileData => {
          if (projectileData && projectileData.circle) {
            projectileData.circle.destroy();
          }
        });
        this.bossCombatSystem.activeProjectiles = [];
      }
      this.bossCombatSystem = null;
    }
    
    // Stop boss music if playing
    if (this.bossMusic && this.bossMusic.isPlaying) {
      this.bossMusic.stop();
    }
    
    // Stop game music if playing (for victory)
    if (victory && this.gameMusic && this.gameMusic.isPlaying) {
      this.gameMusic.stop();
    }
    
    // Don't stop music here for defeat - music reduction and death sound are handled in handleGameOver()
    // For victory, music is stopped above
    // Music will be stopped and menu music restarted when "Return to Menu" button is clicked
    
    // Pause physics
    this.physics.pause();
    
    // Show game over/win screen
    this.showGameOverScreen(victory);
  }
  
  stopGameplayMusicAndRestartMenuMusic() {
    // Stop gameplay music
    if (this.gameMusic && this.gameMusic.isPlaying) {
      this.gameMusic.stop();
    }
    if (this.bossMusic && this.bossMusic.isPlaying) {
      this.bossMusic.stop();
    }
    
    // Restart menu music
    if (window.phaserGame && window.phaserGame.scene) {
      const menuScene = window.phaserGame.scene.getScene('MenuScene');
      if (menuScene && menuScene.menuMusic && !menuScene.menuMusic.isPlaying) {
        try {
          menuScene.menuMusic.play();
        } catch (err) {
          console.warn('Could not restart menu music:', err);
        }
      }
    }
  }

  showGameOverScreen(victory) {
    // Clean up any existing game over screen elements first
    this.cleanupGameOverScreen();
    
    const { width, height } = this.cameras.main;
    
    // Background overlay
    const overlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.9);
    overlay.setScrollFactor(0);
    overlay.setDepth(200);
    this.gameOverElements.push(overlay);
    
    // Title
    const titleText = victory ? 'Victory!' : 'Game Over';
    const titleColor = victory ? '#ffff00' : '#ff0000';
    const title = this.add.text(width / 2, height / 2 - 150, titleText, {
      fontSize: '64px',
      fill: titleColor,
      fontFamily: 'Arial',
      fontWeight: 'bold',
      stroke: '#000000',
      strokeThickness: 4
    }).setOrigin(0.5).setScrollFactor(0).setDepth(201);
    this.gameOverElements.push(title);
    
    // Victory message for boss defeat
    if (victory) {
      const victoryMessage = this.add.text(width / 2, height / 2 - 80, 'Boss Defeated!', {
        fontSize: '32px',
        fill: '#00ff00',
        fontFamily: 'Arial',
        fontWeight: 'bold',
        stroke: '#000000',
        strokeThickness: 2
      }).setOrigin(0.5).setScrollFactor(0).setDepth(201);
      this.gameOverElements.push(victoryMessage);
    }
    
    // Calculate time survived
    const timeSurvived = 10 * 60 * 1000 - this.gameTimeRemaining;
    const minutes = Math.floor(timeSurvived / 60000);
    const seconds = Math.floor((timeSurvived % 60000) / 1000);
    
    // Stats
    const statsY = height / 2 - 50;
    const stats = [
      `Final Score: ${this.score}`,
      `Monsters Killed: ${this.monstersKilled}`,
      `Level Reached: ${this.experienceSystem ? this.experienceSystem.currentLevel : 1}`,
      `Time Survived: ${minutes}:${seconds.toString().padStart(2, '0')}`
    ];
    
    stats.forEach((stat, index) => {
      const statText = this.add.text(width / 2, statsY + (index * 30), stat, {
        fontSize: '20px',
        fill: '#fff',
        fontFamily: 'Arial'
      }).setOrigin(0.5).setScrollFactor(0).setDepth(201);
      this.gameOverElements.push(statText);
    });
    
    // Return to menu button
    const buttonY = height / 2 + 150;
    const menuButton = this.add.rectangle(width / 2, buttonY, 200, 50, 0x4a90e2)
      .setInteractive({ useHandCursor: true })
      .setScrollFactor(0)
      .setDepth(201)
      .on('pointerdown', () => {
        // Reset cursor to default
        if (this.input) {
          this.input.setDefaultCursor('default');
        }
        
        // Clean up ALL game objects before returning to menu
        this.cleanupAllGameObjects();
        
        // Clean up game over screen
        this.cleanupGameOverScreen();
        
        // Stop gameplay music and restart menu music
        this.stopGameplayMusicAndRestartMenuMusic();
        
        // Stop this scene and return to MenuScene
        this.scene.stop();
        this.scene.start('MenuScene');
        
        // Dispatch event to React to return to menu
        window.dispatchEvent(new CustomEvent('return-to-menu'));
      })
      .on('pointerover', () => {
        menuButton.setFillStyle(0x5ba0f2);
      })
      .on('pointerout', () => {
        menuButton.setFillStyle(0x4a90e2);
      });
    this.gameOverElements.push(menuButton);
    
    const buttonText = this.add.text(width / 2, buttonY, 'Return to Menu', {
      fontSize: '20px',
      fill: '#fff',
      fontFamily: 'Arial'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(202);
    this.gameOverElements.push(buttonText);
  }
  
  cleanupGameOverScreen() {
    if (this.gameOverElements && this.gameOverElements.length > 0) {
      this.gameOverElements.forEach(element => {
        if (element && element.destroy) {
          element.destroy();
        }
      });
      this.gameOverElements = [];
    }
  }
  
  cleanupAllGameObjects() {
    // Clean up monsters (including boss)
    if (this.bossCombatSystem) {
      // Clean up all projectiles using the cleanup method
      if (this.bossCombatSystem.cleanupAllProjectiles) {
        this.bossCombatSystem.cleanupAllProjectiles();
      }
      this.bossCombatSystem = null;
    }
    if (this.bossMonster) {
      if (this.bossMonster.destroy) {
        this.bossMonster.destroy();
      }
      this.bossMonster = null;
    }
    if (this.monsterSpawner) {
      this.monsterSpawner.stop();
      this.monsterSpawner.clearAll();
      // Recreate the monsters group if it was destroyed
      if (!this.monsterSpawner.monsters || !this.monsterSpawner.monsters.children) {
        this.monsterSpawner.monsters = this.physics.add.group();
      }
    }
    
    // Clean up weapons and projectiles
    if (this.weaponManager) {
      this.weaponManager.clearAll();
    }
    
    // Clean up experience coins
    if (this.experienceSystem) {
      // Destroy all coins
      if (this.experienceSystem.coins) {
        this.experienceSystem.coins.forEach(coin => {
          if (coin && coin.destroy) {
            coin.destroy();
          }
        });
        this.experienceSystem.coins = [];
      }
      if (this.experienceSystem.coinGroup) {
        // Check if coinGroup is still valid before clearing
        // A valid group should have a children property that exists
        try {
          if (this.experienceSystem.coinGroup.children !== undefined) {
            this.experienceSystem.coinGroup.clear(true, true);
          }
        } catch (error) {
          // Group may have been destroyed, ignore and continue cleanup
          console.warn('Error clearing coinGroup during cleanup:', error);
        }
        // Reset coinGroup reference to allow recreation
        this.experienceSystem.coinGroup = null;
      }
      // Clean up upgrade UI if showing
      if (this.experienceSystem.upgradeUIElements) {
        this.experienceSystem.upgradeUIElements.forEach(element => {
          if (element && element.destroy) {
            element.destroy();
          }
        });
        this.experienceSystem.upgradeUIElements = [];
      }
      this.experienceSystem.isShowingUpgrades = false;
    }
    
    // Clean up summons
    if (this.summonManager) {
      if (this.summonManager.clear) {
        this.summonManager.clear();
      } else if (this.summonManager.summons) {
        this.summonManager.summons.forEach(summon => {
          if (summon && summon.destroy) {
            summon.destroy();
          }
        });
        this.summonManager.summons = [];
      }
    }
    
    // Clean up player if exists
    if (this.player) {
      this.player.destroy();
      this.player = null;
    }
    
    // Clean up game timer
    if (this.gameTimer) {
      this.gameTimer.remove();
      this.gameTimer = null;
    }
    
    // Clean up dev test mode
    if (this.devTestMode) {
      if (this.devTestMode.debugPopupElements) {
        this.devTestMode.debugPopupElements.forEach(element => {
          if (element && element.destroy) {
            element.destroy();
          }
        });
      }
      this.devTestMode = null;
    }
  }

  // Lifecycle events
  pause() {
    // Pause game logic
    if (this.gameTimer) {
      this.gameTimer.paused = true;
    }
    if (this.monsterSpawner) {
      this.monsterSpawner.stop();
    }
  }

  resume() {
    // Resume game logic
    if (this.gameTimer) {
      this.gameTimer.paused = false;
    }
    if (this.monsterSpawner) {
      this.monsterSpawner.start();
    }
  }

  /**
   * Start boss phase when timer reaches 0
   * Implements the boss phase transition sequence
   */
  startBossPhase() {
    if (this.bossPhaseStarted) {
      return; // Already started
    }
    
    this.bossPhaseStarted = true;
    this.bossPhaseActive = true;
    console.log('Boss phase starting - timer reached 0');
    
    // 1. Delete all monsters
    this.deleteAllMonsters();
    
    // 2. Music transition (fade out gameplay, fade in boss music)
    this.transitionToBossMusic();
    
    // 3. Screen shake effect for 5 seconds
    this.startScreenShake(5000);
    
    // 4. Player dialog ("Now what?") - show after a short delay
    this.time.delayedCall(1000, () => {
      if (this.dialogSystem) {
        this.dialogSystem.showDialog('player', 'Now what?', 'bottom-left', 3000, null, 'badger_nowWhat');
      }
    });
    
    // 5. Boss appearance and dialog ("Die!") - show after player dialog
    this.time.delayedCall(4500, () => {
      this.spawnBoss();
    });
    
    // 6. Boss combat - will be implemented next
  }
  
  /**
   * Delete all monsters from the game
   */
  deleteAllMonsters() {
    if (this.monsterSpawner) {
      // Stop monster spawning completely
      this.monsterSpawner.stop();
      
      // Completely remove spawn timer to prevent auto-restart
      if (this.monsterSpawner.spawnTimer) {
        this.monsterSpawner.spawnTimer.remove();
        this.monsterSpawner.spawnTimer = null;
      }
      
      // Set a flag to prevent auto-restart during boss phase
      this.monsterSpawner.bossPhaseActive = true;

      // Clear all monsters
      this.monsterSpawner.clearAll();

      console.log('All monsters deleted and spawning stopped for boss phase');
    }
  }
  
  /**
   * Transition music from gameplay to boss music
   */
  transitionToBossMusic() {
    // Fade out currently playing game music
    const currentMusic = this.bossMusicStarted && this.bossMusic && this.bossMusic.isPlaying 
      ? this.bossMusic 
      : this.gameMusic;
    
    if (currentMusic && currentMusic.isPlaying) {
      this.tweens.add({
        targets: currentMusic,
        volume: 0,
        duration: 2000, // 2 second fade
        onComplete: () => {
          currentMusic.stop();
          
          // Fade in boss music
          if (this.bossMusic) {
            this.bossMusic.setVolume(0);
            this.bossMusic.play();
            this.tweens.add({
              targets: this.bossMusic,
              volume: audioManager.getMusicVolume(),
              duration: 2000 // 2 second fade in
            });
          }
        }
      });
    } else if (this.bossMusic) {
      // If no music was playing, just start boss music
      this.bossMusic.setVolume(audioManager.getMusicVolume());
      this.bossMusic.play();
    }
  }
  
  /**
   * Start screen shake effect
   * @param {number} duration - Duration in milliseconds
   */
  startScreenShake(duration) {
    const intensity = 20; // Shake intensity in pixels
    const frequency = 50; // Update frequency in milliseconds
    
    // Store shake state
    this.cameraShakeOffset = { x: 0, y: 0 };
    this.cameraShakeActive = true;
    
    // Temporarily stop camera following to apply shake manually
    if (this.cameras && this.cameras.main && this.cameras.main._follow) {
      this.cameras.main.stopFollow();
      this.cameraWasFollowing = true;
    } else {
      this.cameraWasFollowing = false;
    }
    
    let shakeTimer = this.time.addEvent({
      delay: frequency,
      callback: () => {
        // Random shake offset
        const offsetX = (Math.random() - 0.5) * intensity;
        const offsetY = (Math.random() - 0.5) * intensity;
        
        // Store offset to be applied in update loop
        this.cameraShakeOffset.x = offsetX;
        this.cameraShakeOffset.y = offsetY;
      },
      repeat: Math.floor(duration / frequency)
    });
    
    // Reset camera shake after duration completes
    this.time.delayedCall(duration, () => {
      this.cameraShakeActive = false;
      this.cameraShakeOffset = { x: 0, y: 0 };
      
      // Restore camera following if it was active
      if (this.cameraWasFollowing && this.player && this.cameras && this.cameras.main) {
        this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
        this.cameraWasFollowing = false;
      }
      
      if (shakeTimer) {
        shakeTimer.remove();
      }
      console.log('Screen shake completed');
    });
    
    console.log('Screen shake started for', duration, 'ms');
  }
  
  /**
   * Spawn the boss monster and show dialog
   */
  spawnBoss() {
    if (!this.player) {
      console.warn('Cannot spawn boss: player not found');
      return;
    }

    const worldWidth = 2000;
    const worldHeight = 2000;
    
    // Spawn boss at a distance from player (opposite side of screen)
    const spawnDistance = 400;
    const angle = Math.random() * Math.PI * 2; // Random angle around player
    const bossX = Phaser.Math.Clamp(
      this.player.x + Math.cos(angle) * spawnDistance,
      100,
      worldWidth - 100
    );
    const bossY = Phaser.Math.Clamp(
      this.player.y + Math.sin(angle) * spawnDistance,
      100,
      worldHeight - 100
    );

    // Create boss monster
    this.bossMonster = new Monster(this, bossX, bossY, 'boss');
    
    // Ensure boss uses the correct sprite (monster_boss_spritesheet)
    if (this.textures.exists('monster_boss_spritesheet')) {
      this.bossMonster.setTexture('monster_boss_spritesheet');
      console.log('[GameScene] Boss sprite set to monster_boss_spritesheet');
      // Force refresh to ensure texture is applied
      this.bossMonster.setFrame(0);
    } else {
      console.error('[GameScene] ERROR: monster_boss_spritesheet not found! Available textures:', Object.keys(this.textures.list));
      console.error('[GameScene] Boss will use fallback texture:', this.bossMonster.texture.key);
    }
    
    this.bossMonster.setTarget(this.player);
    
    // Initialize boss combat system
    this.bossCombatSystem = new BossCombatSystem(this.bossMonster, this);
    this.bossCombatSystem.setPlayer(this.player);
    
    // Create boss health bar
    this.createBossHealthBar();
    
    // Create boss health bar
    this.createBossHealthBar();
    
    // Add boss to physics world
    if (this.monsterSpawner && this.monsterSpawner.monsters) {
      this.monsterSpawner.monsters.add(this.bossMonster);
    }

    // Boss appearance effect - flash/scale animation
    this.bossMonster.setScale(0);
    this.tweens.add({
      targets: this.bossMonster,
      scaleX: 1.171875, // Boss scale from Monster.js
      scaleY: 1.171875,
      duration: 500,
      ease: 'Back.easeOut',
      onComplete: () => {
        // Show boss dialog after appearance animation
        if (this.dialogSystem) {
          this.dialogSystem.showDialog('boss', 'Die!', 'top-right', 3000);
        }
      }
    });

    // Make boss visible and active
    this.bossMonster.setActive(true);
    this.bossMonster.setVisible(true);
    
    console.log('Boss spawned at', bossX, bossY);
  }
  
  /**
   * Create boss health bar UI
   */
  createBossHealthBar() {
    const { width } = this.cameras.main;
    const barWidth = 600;
    const barHeight = 30;
    const barX = width / 2;
    const barY = 50;
    
    // Background
    this.bossHealthBarBg = this.add.rectangle(barX, barY, barWidth, barHeight, 0x000000, 0.8)
      .setStrokeStyle(2, 0xffffff)
      .setScrollFactor(0)
      .setDepth(100)
      .setVisible(false);
    
    // Health fill
    this.bossHealthBarFill = this.add.rectangle(
      barX - barWidth / 2,
      barY,
      0,
      barHeight - 4,
      0xff0000,
      1
    )
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(101)
      .setVisible(false);
    
    // Health text
    this.bossHealthBarText = this.add.text(barX, barY, 'BOSS', {
      fontSize: '18px',
      fill: '#fff',
      fontFamily: 'Arial',
      fontWeight: 'bold',
      stroke: '#000000',
      strokeThickness: 3
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(102)
      .setVisible(false);
  }
  
  /**
   * Update boss health bar
   */
  updateBossHealthBar() {
    if (!this.bossMonster || this.bossMonster.isDead) {
      // Hide health bar if boss is dead
      if (this.bossHealthBarBg) {
        this.bossHealthBarBg.setVisible(false);
      }
      if (this.bossHealthBarFill) {
        this.bossHealthBarFill.setVisible(false);
      }
      if (this.bossHealthBarText && this.bossHealthBarText.active) {
        this.bossHealthBarText.setVisible(false);
      }
      return;
    }
    
    // Show health bar
    if (this.bossHealthBarBg && this.bossHealthBarBg.active) {
      this.bossHealthBarBg.setVisible(true);
    }
    if (this.bossHealthBarFill && this.bossHealthBarFill.active) {
      this.bossHealthBarFill.setVisible(true);
    }
    if (this.bossHealthBarText && this.bossHealthBarText.active) {
      this.bossHealthBarText.setVisible(true);
    }
    
    // Update health fill
    const healthPercent = Math.max(0, this.bossMonster.health / this.bossMonster.maxHealth);
    const barWidth = 600;
    const fillWidth = (barWidth - 4) * healthPercent;
    
    if (this.bossHealthBarFill) {
      this.bossHealthBarFill.width = fillWidth;
    }
    
    // Update text
    if (this.bossHealthBarText && this.bossHealthBarText.active) {
      const healthText = `BOSS: ${Math.ceil(this.bossMonster.health)} / ${this.bossMonster.maxHealth}`;
      this.bossHealthBarText.setText(healthText);
      
      // Change color based on health
      if (healthPercent > 0.66) {
        this.bossHealthBarFill.setFillStyle(0xff0000, 1); // Red
      } else if (healthPercent > 0.33) {
        this.bossHealthBarFill.setFillStyle(0xff8800, 1); // Orange
      } else {
        this.bossHealthBarFill.setFillStyle(0xffff00, 1); // Yellow
      }
    }
  }
  
  /**
   * Set the level up screen active state
   * This prevents all damage while the upgrade screen is active
   * @param {boolean} active - Whether the level up screen is active
   */
  setLevelUpScreenActive(active) {
    this.isLevelUpScreenActive = active;
    console.log('Level Up screen active:', active);
    
    // Update time manager when level up screen state changes
    if (this.monsterSpawner && this.monsterSpawner.timeManager) {
      this.monsterSpawner.timeManager.setLevelUpActive(active);
    }
  }

  /**
   * Setup F2 key to toggle hitbox visualization
   */
  setupHitboxDebug() {
    if (this.input && this.input.keyboard) {
      this.input.keyboard.on('keydown-F2', () => {
        this.showHitboxes = !this.showHitboxes;
        console.log('Hitbox visualization:', this.showHitboxes ? 'ON' : 'OFF');
        
        if (!this.showHitboxes && this.hitboxGraphics) {
          this.hitboxGraphics.clear();
        }
      });
    }
  }
  
  /**
   * Draw red borders around all hitboxes (player and monsters)
   */
  drawHitboxes() {
    // Create or reuse graphics object
    if (!this.hitboxGraphics) {
      this.hitboxGraphics = this.add.graphics();
      this.hitboxGraphics.setDepth(1000); // Draw on top of everything
    }
    
    // Clear previous frame
    this.hitboxGraphics.clear();
    this.hitboxGraphics.lineStyle(2, 0xff0000, 1); // Red border, 2px width
    
    // Draw player hitbox
    if (this.player && this.player.body) {
      const body = this.player.body;
      const x = body.x;
      const y = body.y;
      const width = body.width;
      const height = body.height;
      this.hitboxGraphics.strokeRect(x, y, width, height);
    }
    
    // Draw monster hitboxes
    if (this.monsterSpawner && this.monsterSpawner.monsters) {
      const monsters = this.monsterSpawner.monsters;
      if (monsters.children && monsters.children.entries) {
        monsters.children.entries.forEach(monster => {
          if (monster && monster.body && !monster.isDead) {
            const body = monster.body;
            const x = body.x;
            const y = body.y;
            const width = body.width;
            const height = body.height;
            this.hitboxGraphics.strokeRect(x, y, width, height);
          }
        });
      }
    }
  }

  shutdown() {
    // Reset cursor to default when leaving game scene
    if (this.input) {
      this.input.setDefaultCursor('default');
    }
    
    // Clean up hitbox graphics
    if (this.hitboxGraphics) {
      this.hitboxGraphics.destroy();
      this.hitboxGraphics = null;
    }
    
    // Clean up all game objects when scene is shut down
    this.cleanupAllGameObjects();
    
    // Stop all music when leaving game scene
    if (this.gameMusic && this.gameMusic.isPlaying) {
      this.gameMusic.stop();
    }
    if (this.bossMusic && this.bossMusic.isPlaying) {
      this.bossMusic.stop();
    }
    
    // Cleanup volume event listeners
    if (this.musicVolumeHandler) {
      window.removeEventListener('musicVolumeChanged', this.musicVolumeHandler);
    }
    if (this.sfxVolumeHandler) {
      window.removeEventListener('sfxVolumeChanged', this.sfxVolumeHandler);
    }
    
    // Cleanup when scene is shut down
    if (this.gameTimer) {
      this.gameTimer.remove();
      this.gameTimer = null;
    }
    if (this.monsterSpawner) {
      this.monsterSpawner.stop();
      this.monsterSpawner.clearAll();
      this.monsterSpawner = null;
    }
    if (this.weaponManager) {
      this.weaponManager.clearAll();
      this.weaponManager = null;
    }
    if (this.experienceSystem) {
      this.experienceSystem = null;
    }
    if (this.summonManager) {
      if (this.summonManager.clear) {
        this.summonManager.clear();
      }
      this.summonManager = null;
    }
    
    // Clean up dialog system
    if (this.dialogSystem) {
      this.dialogSystem.destroy();
      this.dialogSystem = null;
    }
    if (this.itemManager) {
      this.itemManager = null;
    }
    if (this.healthBar) {
      this.healthBar.destroy();
      this.healthBar = null;
    }
    if (this.healthText) {
      this.healthText.destroy();
      this.healthText = null;
    }
    if (this.xpBar) {
      this.xpBar.destroy();
      this.xpBar = null;
    }
    
    // Clean up boss health bar
    if (this.bossHealthBarBg) {
      this.bossHealthBarBg.destroy();
      this.bossHealthBarBg = null;
    }
    if (this.bossHealthBarFill) {
      this.bossHealthBarFill.destroy();
      this.bossHealthBarFill = null;
    }
    if (this.bossHealthBarText) {
      this.bossHealthBarText.destroy();
      this.bossHealthBarText = null;
    }
    if (this.levelText) {
      this.levelText.destroy();
      this.levelText = null;
    }
    this.timerText = null;
    this.selectedHero = null;
    this.player = null;
    
    // Cleanup weapon/item display
    if (this.weaponIcons) {
      this.weaponIcons.forEach(icon => icon.destroy());
    }
    if (this.itemIcons) {
      this.itemIcons.forEach(icon => icon.destroy());
    }
    this.hideTooltip();
    
    // Cleanup game over screen
    this.cleanupGameOverScreen();
    
    // Cleanup settings button
    if (this.settingsButtonBg) {
      this.settingsButtonBg.destroy();
    }
    if (this.settingsButtonBorder) {
      this.settingsButtonBorder.destroy();
    }
    if (this.settingsIcon) {
      this.settingsIcon.destroy();
    }
    
    // Cleanup debug UI
    // Debug button removed - use F1 menu instead
  }
  
  createSettingsButton(width, height) {
    const buttonSize = 40;
    const padding = 10;
    // Bottom-left corner instead of bottom-right
    const buttonX = buttonSize / 2 + padding;
    const buttonY = height - buttonSize / 2 - padding;
    
    // Create button background
    const buttonBg = this.add.rectangle(buttonX, buttonY, buttonSize, buttonSize, 0x333333, 0.8)
      .setScrollFactor(0)
      .setInteractive({ useHandCursor: true })
      .setDepth(1000);
    
    // Add border
    const buttonBorder = this.add.rectangle(buttonX, buttonY, buttonSize, buttonSize, 0x000000, 0)
      .setScrollFactor(0)
      .setStrokeStyle(2, 0xffffff, 0.5)
      .setDepth(1001);
    
    // Settings icon (gear symbol using text)
    const settingsIcon = this.add.text(buttonX, buttonY, '⚙', {
      fontSize: '24px',
      fill: '#ffffff',
      fontFamily: 'Arial'
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1002);
    
    // Hover effects
    buttonBg.on('pointerover', () => {
      buttonBg.setFillStyle(0x444444, 0.9);
      buttonBorder.setStrokeStyle(2, 0xffffff, 0.8);
    });
    
    buttonBg.on('pointerout', () => {
      buttonBg.setFillStyle(0x333333, 0.8);
      buttonBorder.setStrokeStyle(2, 0xffffff, 0.5);
    });
    
    // Click handler - pause game and dispatch event to React to open settings
    buttonBg.on('pointerdown', () => {
      console.log('Settings button clicked, isSettingsOpen:', this.isSettingsOpen);
      if (!this.isSettingsOpen) {
        console.log('Pausing game for settings...');
        this.pauseGameForSettings();
        // Dispatch custom event to React
        window.dispatchEvent(new CustomEvent('open-settings'));
      } else {
        console.log('Settings already open, ignoring click');
      }
    });
    
    // Store references for cleanup
    this.settingsButtonBg = buttonBg;
    this.settingsButtonBorder = buttonBorder;
    this.settingsIcon = settingsIcon;
    this.isSettingsOpen = false;
  }
  
  pauseGameForSettings() {
    if (this.isSettingsOpen) {
      return; // Already paused
    }
    
    this.isSettingsOpen = true;
    
    // Update time manager - pause wave timers
    if (this.monsterSpawner && this.monsterSpawner.timeManager) {
      this.monsterSpawner.timeManager.setPaused(true);
    }
    
    // Pause game systems (same as level-up screen)
    if (this.gameTimer) {
      this.gameTimer.paused = true;
    }
    if (this.monsterSpawner) {
      this.monsterSpawner.stop();
      if (this.monsterSpawner.spawnTimer) {
        this.monsterSpawner.spawnTimer.paused = true;
      }
    }
    if (this.physics) {
      this.physics.pause();
    }
    // Pause weapon manager to stop all weapon effects
    if (this.weaponManager) {
      this.weaponManager.paused = true;
    }
    
    // Listen for settings close event from window (React component dispatches window event)
    // Remove any existing listener first to avoid duplicates
    if (this.settingsCloseHandler) {
      window.removeEventListener('close-settings', this.settingsCloseHandler);
    }
    
    this.settingsCloseHandler = () => {
      this.resumeGameFromSettings();
    };
    window.addEventListener('close-settings', this.settingsCloseHandler);
  }
  
  resumeGameFromSettings() {
    if (!this.isSettingsOpen) {
      return; // Already resumed
    }
    
    console.log('Resuming game from settings...');
    this.isSettingsOpen = false;
    
    // Update time manager - resume wave timers
    if (this.monsterSpawner && this.monsterSpawner.timeManager) {
      this.monsterSpawner.timeManager.setPaused(false);
    }
    
    // Remove event listener
    if (this.settingsCloseHandler) {
      window.removeEventListener('close-settings', this.settingsCloseHandler);
      this.settingsCloseHandler = null;
    }
    
    // Resume game systems
    if (this.gameTimer) {
      this.gameTimer.paused = false;
    }
    if (this.monsterSpawner) {
      this.monsterSpawner.start();
      if (this.monsterSpawner.spawnTimer) {
        this.monsterSpawner.spawnTimer.paused = false;
      }
    }
    if (this.physics) {
      this.physics.resume();
    }
    // Resume weapon manager
    if (this.weaponManager) {
      this.weaponManager.paused = false;
    }
    
    // Ensure player body is active and can move
    if (this.player && this.player.body) {
      this.player.body.enable = true;
      this.player.setActive(true);
      this.player.setVisible(true);
      // Ensure the body is not sleeping
      if (this.player.body.setAwake) {
        this.player.body.setAwake(true);
      }
    }
    
    // Ensure input is enabled
    if (this.input) {
      this.input.enabled = true;
    }
    
    console.log('Game resumed from settings');
  }
}

