import Phaser from 'phaser';
import { audioManager } from '../utils/AudioManager';

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
    this.menuMusic = null;
    this.menuMusicPending = false;
    this.musicRetryCount = 0;
    this.maxRetries = 20; // Stop retrying after 20 attempts (10 seconds)
  }

  preload() {
    // Load menu assets here
    // Example: this.load.image('menuBackground', 'assets/menu/background.png');
  }

  create() {
    console.log('MenuScene.create() called');
    
    // Initialize menu music (restart if already exists)
    // Wait a bit for audio to be ready, then try to initialize music
    this.time.delayedCall(100, () => {
      this.initializeMenuMusic();
    });
    
    // Also try immediately
    this.initializeMenuMusic();
    
    // Initialize button press sound for menu
    this.initializeButtonSound();
    
    // Set up volume change listeners
    this.setupVolumeListeners();
    
    // Set up scene change listeners
    this.setupSceneChangeListeners();
  }
  
  initializeMenuMusic() {
    // Check all available sounds for debugging
    const allSounds = this.cache.audio ? Object.keys(this.cache.audio.entries) : [];
    console.log('initializeMenuMusic() called, available sounds:', allSounds);
    
    // Check if audio file is cached (not if sound object exists)
    const audioExists = this.cache.audio?.exists('menu_music');
    console.log('Checking if menu_music exists in cache:', audioExists);
    
    if (audioExists) {
      // Stop existing music if playing
      if (this.menuMusic && this.menuMusic.isPlaying) {
        this.menuMusic.stop();
        console.log('menu music stopped');
      }
      
      this.menuMusic = this.sound.add('menu_music', { 
        loop: true, 
        volume: audioManager.getMusicVolume() 
      });
      console.log('menu music added and ready to play');
      
      // Try to play, but handle autoplay restrictions
      try {
        const playResult = this.menuMusic.play();
        if (!playResult) {
          // Play failed (likely autoplay restriction)
          console.warn('Could not autoplay menu music (autoplay restriction)');
          this.menuMusicPending = true;
        }
      } catch (err) {
        console.warn('Could not autoplay menu music:', err);
        this.menuMusicPending = true;
      }
      
      // Also try to start music when user interacts (click anywhere)
      const tryStartMusic = () => {
        if (this.menuMusic && !this.menuMusic.isPlaying && this.menuMusicPending) {
          try {
            const playResult = this.menuMusic.play();
            if (playResult) {
              this.menuMusicPending = false;
            }
          } catch (err) {
            console.warn('Still could not play menu music:', err);
          }
        }
      };
      
      // Listen for user interaction
      this.input.once('pointerdown', tryStartMusic);
      this.input.keyboard?.once('keydown', tryStartMusic);
      
      // Reset retry count on success
      this.musicRetryCount = 0;
    } else {
      this.musicRetryCount++;
      console.log(`menu_music not ready yet, retry ${this.musicRetryCount}/${this.maxRetries}`);
      
      // Stop retrying after max attempts
      if (this.musicRetryCount >= this.maxRetries) {
        console.error('Failed to load menu_music after', this.maxRetries, 'retries. Audio may not have loaded properly.');
        return;
      }
      
      // Retry after a delay if audio isn't ready
      if (!this.musicRetryTimer) {
        this.musicRetryTimer = this.time.delayedCall(500, () => {
          this.musicRetryTimer = null;
          this.initializeMenuMusic();
        });
      }
    }
  }
  
  shutdown() {
    // Stop menu music
    if (this.menuMusic && this.menuMusic.isPlaying) {
      this.menuMusic.stop();
    }
    
    // Cleanup button sound function
    if (window.playButtonSound) {
      delete window.playButtonSound;
    }
    
    // Cleanup event listeners
    if (this.sceneChangeHandler) {
      window.removeEventListener('phaser-scene-change', this.sceneChangeHandler);
    }
    if (this.musicVolumeHandler) {
      window.removeEventListener('musicVolumeChanged', this.musicVolumeHandler);
    }
    if (this.sfxVolumeHandler) {
      window.removeEventListener('sfxVolumeChanged', this.sfxVolumeHandler);
    }
  }

  initializeButtonSound() {
    // Check if audio file is cached
    if (this.cache.audio?.exists('button_press')) {
      this.buttonPressSound = this.sound.add('button_press', { 
        loop: false, 
        volume: audioManager.getSFXVolume() 
      });
      
      // Expose playButtonSound function for React components
      const sceneRef = this; // Store reference for closure
      window.playButtonSound = () => {
        if (sceneRef.buttonPressSound) {
          const sound = sceneRef.sound.add('button_press', { 
            volume: audioManager.getSFXVolume() 
          });
          sound.play();
          
          // Also try to start menu music if it's pending
          if (sceneRef.menuMusic && !sceneRef.menuMusic.isPlaying && sceneRef.menuMusicPending) {
            try {
              const playResult = sceneRef.menuMusic.play();
              if (playResult) {
                sceneRef.menuMusicPending = false;
              }
            } catch (err) {
              console.warn('Could not play menu music after button press:', err);
            }
          }
        }
      };
    } else {
      // Retry button sound initialization if not ready
      if (!this.buttonRetryTimer) {
        this.buttonRetryTimer = this.time.delayedCall(500, () => {
          this.buttonRetryTimer = null;
          this.initializeButtonSound();
        });
      }
    }
  }

  setupVolumeListeners() {
    const handleMusicVolumeChange = (e) => {
      if (this.menuMusic) {
        this.menuMusic.setVolume(audioManager.getMusicVolume());
      }
    };
    
    const handleSFXVolumeChange = (e) => {
      if (this.buttonPressSound) {
        this.buttonPressSound.setVolume(audioManager.getSFXVolume());
      }
    };
    
    window.addEventListener('musicVolumeChanged', handleMusicVolumeChange);
    window.addEventListener('sfxVolumeChanged', handleSFXVolumeChange);
    this.musicVolumeHandler = handleMusicVolumeChange;
    this.sfxVolumeHandler = handleSFXVolumeChange;
  }
  
  setupSceneChangeListeners() {
    // MenuScene is now handled by React MenuScreen component
    // This scene is mostly empty since React handles the menu UI
    // It will transition to HeroSelectScene when Start Game is clicked
    
    // Listen for scene change events from React
    const handleSceneChange = (event) => {
      if (event.detail?.scene === 'HeroSelectScene') {
        // Don't stop menu music here - keep it playing through hero selection
        // Music will stop when GameScene starts
        this.scene.start('HeroSelectScene', event.detail.data);
      }
    };

    // Check if there's already a pending scene change
    window.addEventListener('phaser-scene-change', handleSceneChange);
    
    // Store handler for cleanup
    this.sceneChangeHandler = handleSceneChange;
    
    // Also check immediately in case the event was fired before this scene was created
    // This handles the case where Start Game is clicked before LoadingScene finishes
    setTimeout(() => {
      // Small delay to ensure event system is ready
    }, 100);
  }

  update() {
    // Update logic for menu scene
  }
}

