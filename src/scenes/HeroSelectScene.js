import Phaser from 'phaser';
import { HEROES, loadHeroUnlockState } from '../game/HeroData';
import activeHeroService from '../services/ActiveHeroService';

export default class HeroSelectScene extends Phaser.Scene {
  constructor() {
    super({ key: 'HeroSelectScene' });
    this.selectedHero = null;
    this.badgerHeroes = []; // Badger NFT heroes
    this.allHeroes = []; // Combined regular + Badger heroes
  }

  preload() {
    // Load hero selection assets
    // For now, create placeholder sprites
    // In production, these would be actual hero images
    
    // Create placeholder for locked hero image
    const lockedGraphics = this.add.graphics();
    lockedGraphics.fillStyle(0x333333); // Dark gray
    lockedGraphics.fillRect(0, 0, 80, 80);
    lockedGraphics.lineStyle(4, 0x666666);
    lockedGraphics.strokeRect(0, 0, 80, 80);
    // Add lock icon (simple X pattern)
    lockedGraphics.lineStyle(2, 0x999999);
    lockedGraphics.moveTo(10, 10);
    lockedGraphics.lineTo(70, 70);
    lockedGraphics.moveTo(70, 10);
    lockedGraphics.lineTo(10, 70);
    lockedGraphics.generateTexture('_locked', 80, 80);
    lockedGraphics.destroy();
    
    // Load hero unlock state
    loadHeroUnlockState();
  }

  init(data) {
    // Reset selected hero when scene is initialized
    this.selectedHero = null;
    this.selectedHeroData = null;
  }

  /**
   * Load Badger NFT heroes from BadgerNFTService
   * @returns {Promise<void>}
   */
  async loadBadgerHeroes() {
    this.badgerHeroes = [];
    
    console.log('[HeroSelectScene] Loading Badger NFT heroes...');
    console.log('[HeroSelectScene] window.badgerNFTService:', window.badgerNFTService);
    
    // Check if BadgerNFTService is available
    if (!window.badgerNFTService) {
      console.log('[HeroSelectScene] BadgerNFTService not available yet, will retry...');
      // Retry after a delay in case service is still initializing
      this.time.delayedCall(1000, () => {
        this.loadBadgerHeroes();
      });
      return;
    }

    try {
      // Check if service has NFTs
      const nftCount = window.badgerNFTService.getBadgerNFTCount();
      console.log(`[HeroSelectScene] BadgerNFTService has ${nftCount} NFTs`);
      
      // Get Badger NFTs with parsed stats
      const badgerNFTs = window.badgerNFTService.getBadgerNFTsWithStats();
      console.log(`[HeroSelectScene] Found ${badgerNFTs.length} Badger NFT heroes with stats`);
      
      if (badgerNFTs.length === 0) {
        console.log('[HeroSelectScene] No Badger NFTs found. Checking raw NFTs...');
        const rawNFTs = window.badgerNFTService.getBadgerNFTs();
        console.log(`[HeroSelectScene] Raw Badger NFTs: ${rawNFTs.length}`);
        if (rawNFTs.length > 0) {
          console.log('[HeroSelectScene] Raw NFT sample:', rawNFTs[0]);
        }
      }
      
      // Convert each Badger NFT to a hero object
      this.badgerHeroes = badgerNFTs.map((nft, index) => {
        const stats = nft.stats;
        if (!stats) {
          console.warn(`[HeroSelectScene] Badger NFT ${index} has no parsed stats:`, nft);
          return null;
        }

        // Get token amount (BadgerCoin)
        const tokenData = nft.token || nft.token_data;
        const tokenAmount = tokenData?.tokenAmount || tokenData?.amount || '0';
        
        console.log(`[HeroSelectScene] Converting Badger NFT ${index}:`, {
          id: stats.id,
          level: stats.level,
          tokenAmount: tokenAmount
        });
        
        // Create hero object matching regular hero structure
        return {
          id: `badger-${stats.id}`,
          name: `Badger Hero #${stats.id}`,
          description: `Level ${stats.level} Badger NFT Hero`,
          locked: false,
          type: 'badger',
          image: 'badger',
          stats: {
            // Map commitment stats to game stats
            id: stats.id,
            level: stats.level,
            strength: stats.strength,
            stamina: stats.stamina,
            agility: stats.agility,
            wisdom: stats.wisdom,
            attack: stats.attack,
            defence: stats.defence,
            // Game stats derived from commitment stats
            health: 100 + (stats.stamina * 10), // Base health + stamina bonus
            speed: 150 + (stats.agility * 5), // Base speed + agility bonus
            damage: 1.0 + (stats.attack * 0.05) // Base damage + attack bonus
          },
          tokenAmount: BigInt(tokenAmount),
          originalNFT: nft // Store original NFT data
        };
      }).filter(hero => hero !== null);
      
      console.log(`[HeroSelectScene] Successfully loaded ${this.badgerHeroes.length} Badger NFT heroes`);
      if (this.badgerHeroes.length > 0) {
        console.log('[HeroSelectScene] Badger hero IDs:', this.badgerHeroes.map(h => h.id));
      }
    } catch (error) {
      console.error('[HeroSelectScene] Failed to load Badger NFT heroes:', error);
      console.error('[HeroSelectScene] Error stack:', error.stack);
      this.badgerHeroes = [];
    }
  }

  async create() {
    const { width, height } = this.cameras.main;
    
    // Clear any previous selection (ensure it's reset)
    this.selectedHero = null;
    
    // Load Badger NFT heroes
    await this.loadBadgerHeroes();
    
    // Set up listener for Badger NFT updates
    if (window.badgerNFTService) {
      this.nftUpdateListener = () => {
        console.log('[HeroSelectScene] Badger NFTs updated, reloading heroes...');
        this.loadBadgerHeroes().then(() => {
          // Re-render hero grid if scene is still active
          if (this.scene && this.scene.isActive()) {
            this.refreshHeroGrid();
            // Clear selection if selected hero was a Badger NFT that no longer exists
            if (this.selectedHeroData && this.selectedHeroData.type === 'badger') {
              const stillExists = this.badgerHeroes.some(h => h.id === this.selectedHero);
              if (!stillExists) {
                this.selectedHero = null;
                this.selectedHeroData = null;
                if (this.heroDetails) {
                  this.heroDetails.forEach(element => element.destroy());
                  this.heroDetails = [];
                }
                this.updateStartButton();
              }
            }
          }
        });
      };
      window.badgerNFTService.addNFTUpdateListener(this.nftUpdateListener);
    }
    
    // Combine regular heroes and Badger NFT heroes
    this.allHeroes = [...HEROES, ...this.badgerHeroes];
    
    console.log(`[HeroSelectScene] Total heroes: ${this.allHeroes.length} (${HEROES.length} regular + ${this.badgerHeroes.length} Badger NFT)`);
    
    // Title
    this.titleText = this.add.text(width / 2, 50, 'Select Hero', {
      fontSize: '36px',
      fill: '#fff',
      fontFamily: 'Arial',
      fontWeight: 'bold'
    }).setOrigin(0.5);

    // Store slot rectangles for selection updates
    this.heroSlotRects = [];
    this.heroDetails = null;
    this.heroSlotElements = []; // Store all hero slot UI elements for cleanup

    // Render the hero grid
    this.renderHeroGrid();

    // Check if assets are loaded before allowing game start
    this.assetsLoaded = this.checkAssetsLoaded();
    console.log('HeroSelectScene: Assets loaded:', this.assetsLoaded);
    
    // Start button (initially disabled)
    this.startButtonRect = this.add.rectangle(width / 2, height - 100, 200, 50, 0x666666)
      .setInteractive({ useHandCursor: false })
      .on('pointerdown', () => {
        // Check if assets are loaded
        if (!this.checkAssetsLoaded()) {
          console.warn('Assets not loaded yet, please wait...');
          return;
        }
        
        if (this.selectedHero) {
          console.log('Starting game with hero:', this.selectedHero);
          
          // Store hero in ActiveHeroService
          const heroToStore = this.selectedHeroData || HEROES.find(h => h.id === this.selectedHero);
          if (heroToStore) {
            activeHeroService.setActiveHero(heroToStore);
            console.log('[HeroSelectScene] Stored hero in ActiveHeroService:', heroToStore.id);
          }
          
          // Stop this scene and start GameScene with selected hero
          // Pass full hero data if it's a Badger NFT hero
          const heroData = this.selectedHeroData || null;
          this.scene.stop();
          this.scene.start('GameScene', { 
            selectedHero: this.selectedHero,
            heroData: heroData // Include full hero data for Badger NFT heroes
          });
        } else {
          console.warn('No hero selected, cannot start game');
        }
      });
    
    this.startButtonText = this.add.text(width / 2, height - 100, this.assetsLoaded ? 'Start' : 'Loading...', {
      fontSize: '20px',
      fill: '#999'
    }).setOrigin(0.5);
    
    // Initialize start button state (disabled initially)
    this.updateStartButton();
    
    // If assets aren't loaded, check periodically
    if (!this.assetsLoaded) {
      this.assetCheckTimer = this.time.addEvent({
        delay: 100,
        callback: () => {
          if (this.checkAssetsLoaded()) {
            this.assetsLoaded = true;
            if (this.startButtonText) {
              this.startButtonText.setText('Start');
            }
            this.updateStartButton();
            if (this.assetCheckTimer) {
              this.assetCheckTimer.remove();
              this.assetCheckTimer = null;
            }
          }
        },
        loop: true
      });
    }

    // Back button
    const backButton = this.add.rectangle(100, 50, 100, 40, 0x666666)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        // Dispatch event to React to return to main menu
        window.dispatchEvent(new CustomEvent('return-to-menu'));
      });
    
    this.add.text(100, 50, 'Back', {
      fontSize: '16px',
      fill: '#fff'
    }).setOrigin(0.5);
  }

  showHeroDetails(hero) {
    const { width, height } = this.cameras.main;
    
    // Remove previous details
    if (this.heroDetails) {
      this.heroDetails.forEach(element => element.destroy());
    }
    
    this.heroDetails = [];
    
    // Determine panel height based on hero type
    const isBadgerHero = hero.type === 'badger';
    const panelHeight = isBadgerHero ? 200 : 120;
    const panelWidth = 400;
    
    // Position panel on the right side of the screen
    const panelX = width - (panelWidth / 2) - 20; // 20px margin from right edge
    const panelY = height / 2; // Center vertically
    
    // Details panel
    const detailsBg = this.add.rectangle(panelX, panelY, panelWidth, panelHeight, 0x000000, 0.8);
    detailsBg.setStrokeStyle(2, isBadgerHero ? 0xffd700 : 0x4a90e2); // Gold border for Badger heroes
    this.heroDetails.push(detailsBg);
    
    // Hero name
    const nameText = this.add.text(panelX, panelY - (panelHeight / 2) + 20, hero.name, {
      fontSize: '24px',
      fill: '#fff',
      fontFamily: 'Arial',
      fontWeight: 'bold'
    }).setOrigin(0.5);
    this.heroDetails.push(nameText);
    
    // Hero description
    const descText = this.add.text(panelX, panelY - (panelHeight / 2) + 50, hero.description, {
      fontSize: '14px',
      fill: '#ccc',
      fontFamily: 'Arial',
      wordWrap: { width: panelWidth - 40 } // Wrap text within panel
    }).setOrigin(0.5);
    this.heroDetails.push(descText);
    
    if (isBadgerHero) {
      // Badger NFT hero - show commitment stats and BadgerCoin
      const stats = hero.stats;
      
      // Commitment stats row 1
      const statsRow1 = this.add.text(panelX, panelY - 20, 
        `Level: ${stats.level} | Strength: ${stats.strength} | Stamina: ${stats.stamina} | Agility: ${stats.agility}`, {
        fontSize: '11px',
        fill: '#aaa',
        fontFamily: 'Arial',
        wordWrap: { width: panelWidth - 40 }
      }).setOrigin(0.5);
      this.heroDetails.push(statsRow1);
      
      // Commitment stats row 2
      const statsRow2 = this.add.text(panelX, panelY + 5, 
        `Wisdom: ${stats.wisdom} | Attack: ${stats.attack} | Defence: ${stats.defence}`, {
        fontSize: '11px',
        fill: '#aaa',
        fontFamily: 'Arial',
        wordWrap: { width: panelWidth - 40 }
      }).setOrigin(0.5);
      this.heroDetails.push(statsRow2);
      
      // Game stats derived from commitment
      const gameStats = this.add.text(panelX, panelY + 30, 
        `Health: ${stats.health} | Speed: ${stats.speed} | Damage: ${(stats.damage * 100).toFixed(0)}%`, {
        fontSize: '11px',
        fill: '#4a90e2',
        fontFamily: 'Arial',
        wordWrap: { width: panelWidth - 40 }
      }).setOrigin(0.5);
      this.heroDetails.push(gameStats);
      
      // BadgerCoin amount
      const tokenAmount = hero.tokenAmount ? hero.tokenAmount.toString() : '0';
      const coinText = this.add.text(panelX, panelY + 55, 
        `BadgerCoins: ${tokenAmount}`, {
        fontSize: '12px',
        fill: '#ffd700',
        fontFamily: 'Arial',
        fontWeight: 'bold'
      }).setOrigin(0.5);
      this.heroDetails.push(coinText);
    } else {
      // Regular hero - show standard stats
      const statsText = this.add.text(panelX, panelY + 25, 
        `Health: ${hero.stats.health} | Speed: ${hero.stats.speed} | Damage: ${(hero.stats.damage * 100).toFixed(0)}%`, {
        fontSize: '12px',
        fill: '#aaa',
        fontFamily: 'Arial',
        wordWrap: { width: panelWidth - 40 }
      }).setOrigin(0.5);
      this.heroDetails.push(statsText);
    }
  }

  /**
   * Check if essential game assets are loaded
   * @returns {boolean} True if assets are loaded
   */
  checkAssetsLoaded() {
    // Check if key assets exist in cache
    // Check for player spritesheet, world map, and at least one audio file
    const hasPlayerSprite = this.textures.exists('player1_spritesheet');
    const hasWorldMap = this.textures.exists('world_map');
    const hasAudio = this.cache.audio && this.cache.audio.exists('menu_music');
    
    // Assets are loaded if we have player sprite, world map, and audio
    return hasPlayerSprite && hasWorldMap && hasAudio;
  }

  updateStartButton() {
    if (!this.startButtonRect || !this.startButtonText) {
      return; // UI elements not created yet
    }
    
    // Check if scene is still valid
    if (!this.scene || !this.scene.sys) {
      return; // Scene is being destroyed or not initialized
    }
    
    // Re-check assets loaded status (in case they loaded after scene creation)
    if (!this.assetsLoaded) {
      this.assetsLoaded = this.checkAssetsLoaded();
    }
    
    // Determine button color
    const buttonColor = this.selectedHero ? 0x2ecc71 : 0x666666; // Green if selected, grey if not
    
    // Use setFillStyle like the hero slot rectangles do
    this.startButtonRect.setFillStyle(buttonColor);
    this.startButtonRect.setInteractive({ useHandCursor: this.selectedHero ? true : false });
    
    // Update text color
    if (this.selectedHero) {
      this.startButtonText.setFill('#fff');
    } else {
      this.startButtonText.setFill('#999');
    }
  }

  update() {
    // Update hero selection UI
  }
  
  /**
   * Refresh hero grid when Badger NFTs are updated
   */
  /**
   * Render the hero grid with all heroes
   */
  renderHeroGrid() {
    const { width, height } = this.cameras.main;
    
    // Clear existing hero slots
    this.clearHeroGrid();
    
    // Re-combine heroes
    this.allHeroes = [...HEROES, ...this.badgerHeroes];
    
    console.log(`[HeroSelectScene] Rendering hero grid: ${this.allHeroes.length} total heroes (${HEROES.length} regular + ${this.badgerHeroes.length} Badger NFT)`);
    
    // Hero selection grid - use combined heroes
    // Position grid on the left side to leave room for details panel on the right
    const gridCols = 2; // 2 columns
    const gridRows = Math.ceil(this.allHeroes.length / gridCols);
    const slotWidth = 120;
    const slotHeight = 140;
    const spacing = 20;
    const detailsPanelWidth = 420; // 400px panel + 20px margin
    const gridAreaWidth = (gridCols * slotWidth) + ((gridCols - 1) * spacing);
    const leftAreaWidth = width - detailsPanelWidth;
    const startX = (leftAreaWidth / 2) - (gridAreaWidth / 2) + 20; // Center in left area with margin
    const startY = height / 2 - ((gridRows - 1) * (slotHeight + spacing)) / 2;

    // Store slot rectangles for selection updates
    this.heroSlotRects = [];
    this.heroSlotElements = [];

    this.allHeroes.forEach((hero, index) => {
      const col = index % gridCols;
      const row = Math.floor(index / gridCols);
      const x = startX + col * (slotWidth + spacing);
      const y = startY + row * (slotHeight + spacing);
      
      // Hero slot background - different color for Badger NFT heroes
      const isBadgerHero = hero.type === 'badger';
      const slotColor = hero.locked ? 0x333333 : (isBadgerHero ? 0x8B6914 : 0x4a90e2); // Brown for Badger, blue for regular
      const slotRect = this.add.rectangle(x, y, slotWidth, slotHeight, slotColor)
        .setInteractive({ useHandCursor: !hero.locked })
        .setStrokeStyle(2, hero.locked ? 0x555555 : (isBadgerHero ? 0xffd700 : 0xffffff)); // Gold border for Badger heroes
      
      this.heroSlotRects.push({ rect: slotRect, hero: hero, index: index });
      this.heroSlotElements.push(slotRect);
      
      // Hero image or locked placeholder
      if (hero.locked) {
        // Show locked image
        const lockedImg = this.add.image(x, y - 20, '_locked');
        lockedImg.setScale(0.8);
        this.heroSlotElements.push(lockedImg);
      } else {
        // Show hero placeholder (brown rectangle for now)
        const heroImg = this.add.rectangle(x, y - 20, 60, 60, isBadgerHero ? 0xffd700 : 0x8B4513); // Gold for Badger heroes
        heroImg.setStrokeStyle(2, isBadgerHero ? 0x8B6914 : 0xffffff);
        this.heroSlotElements.push(heroImg);
      }
      
      // Badger NFT badge indicator
      if (isBadgerHero && !hero.locked) {
        const badge = this.add.text(x + slotWidth / 2 - 10, y - slotHeight / 2 + 10, 'NFT', {
          fontSize: '10px',
          fill: '#ffd700',
          fontFamily: 'Arial',
          fontWeight: 'bold',
          backgroundColor: '#000',
          padding: { x: 4, y: 2 }
        }).setOrigin(0.5);
        this.heroSlotElements.push(badge);
      }
      
      // Hero name
      const nameText = this.add.text(x, y + 40, hero.name, {
        fontSize: '14px',
        fill: hero.locked ? '#999' : '#fff',
        fontFamily: 'Arial',
        fontWeight: 'bold'
      }).setOrigin(0.5);
      this.heroSlotElements.push(nameText);
      
      // Locked indicator
      if (hero.locked) {
        const lockedText = this.add.text(x, y + 60, 'LOCKED', {
          fontSize: '12px',
          fill: '#ff0000',
          fontFamily: 'Arial'
        }).setOrigin(0.5);
        this.heroSlotElements.push(lockedText);
      }
      
      if (!hero.locked) {
        slotRect.on('pointerdown', () => {
          this.selectedHero = hero.id;
          this.selectedHeroData = hero; // Store full hero data
          console.log('Hero selected:', this.selectedHero, hero.type === 'badger' ? '(Badger NFT)' : '(Regular)');
          
          // Update visual selection - highlight selected, reset others
          this.heroSlotRects.forEach((item) => {
            if (item.index === index) {
              item.rect.setStrokeStyle(4, 0xffff00);
              item.rect.setFillStyle(0x5ba0f2);
            } else {
              item.rect.setStrokeStyle(2, item.hero.locked ? 0x555555 : 0xffffff);
              item.rect.setFillStyle(item.hero.locked ? 0x333333 : 0x4a90e2);
            }
          });
          
          // Show hero details
          this.showHeroDetails(hero);
          
          // Update start button - use a small delay to ensure scene is stable
          this.time.delayedCall(10, () => {
            console.log('Calling updateStartButton, selectedHero:', this.selectedHero);
            this.updateStartButton();
          });
        });
        
        // Hover effect
        slotRect.on('pointerover', () => {
          if (this.selectedHero !== hero.id) {
            slotRect.setFillStyle(0x5ba0f2);
          }
        });
        
        slotRect.on('pointerout', () => {
          if (this.selectedHero !== hero.id) {
            slotRect.setFillStyle(hero.type === 'badger' ? 0x8B6914 : 0x4a90e2);
          }
        });
      }
    });
  }

  /**
   * Clear all hero grid UI elements
   */
  clearHeroGrid() {
    // Destroy all hero slot elements
    if (this.heroSlotElements) {
      this.heroSlotElements.forEach(element => {
        if (element && element.destroy) {
          element.destroy();
        }
      });
      this.heroSlotElements = [];
    }
    
    // Clear slot rectangles array
    this.heroSlotRects = [];
  }

  refreshHeroGrid() {
    // Re-combine heroes
    this.allHeroes = [...HEROES, ...this.badgerHeroes];
    
    // Re-render the entire hero grid
    console.log(`[HeroSelectScene] Hero grid refreshed: ${this.allHeroes.length} total heroes`);
    
    // Store current selection to restore it after re-render
    const previousSelectedHero = this.selectedHero;
    const previousSelectedHeroData = this.selectedHeroData;
    
    // Re-render the grid
    this.renderHeroGrid();
    
    // Restore selection if the hero still exists
    if (previousSelectedHero) {
      const heroIndex = this.allHeroes.findIndex(h => h.id === previousSelectedHero);
      if (heroIndex !== -1) {
        // Restore selection visually
        this.selectedHero = previousSelectedHero;
        this.selectedHeroData = previousSelectedHeroData;
        
        // Update visual selection
        this.heroSlotRects.forEach((item) => {
          if (item.hero.id === previousSelectedHero) {
            item.rect.setStrokeStyle(4, 0xffff00);
            item.rect.setFillStyle(0x5ba0f2);
          } else {
            const isBadgerHero = item.hero.type === 'badger';
            item.rect.setStrokeStyle(2, item.hero.locked ? 0x555555 : (isBadgerHero ? 0xffd700 : 0xffffff));
            item.rect.setFillStyle(item.hero.locked ? 0x333333 : (isBadgerHero ? 0x8B6914 : 0x4a90e2));
          }
        });
        
        // Show hero details again
        this.showHeroDetails(previousSelectedHeroData);
        this.updateStartButton();
      } else {
        // Selected hero no longer exists, clear selection
        this.selectedHero = null;
        this.selectedHeroData = null;
        if (this.heroDetails) {
          this.heroDetails.forEach(element => element.destroy());
          this.heroDetails = [];
        }
        this.updateStartButton();
      }
    }
  }

  shutdown() {
    // Clean up asset check timer if it exists
    if (this.assetCheckTimer) {
      this.assetCheckTimer.remove();
      this.assetCheckTimer = null;
    }
    
    // Remove Badger NFT update listener
    if (window.badgerNFTService && this.nftUpdateListener) {
      window.badgerNFTService.removeNFTUpdateListener(this.nftUpdateListener);
      this.nftUpdateListener = null;
    }
  }
}

