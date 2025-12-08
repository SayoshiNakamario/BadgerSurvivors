/**
 * AudioManager - Centralized audio volume management
 * Stores volume settings in localStorage and provides getters/setters
 */
export class AudioManager {
  constructor() {
    // Load volume settings from localStorage or use defaults
    this.musicVolume = parseFloat(localStorage.getItem('musicVolume') || '0.7');
    this.sfxVolume = parseFloat(localStorage.getItem('sfxVolume') || '1.0');
    this.dialogVolume = parseFloat(localStorage.getItem('dialogVolume') || '1.0');
  }

  /**
   * Get music volume (0.0 - 1.0)
   */
  getMusicVolume() {
    return this.musicVolume;
  }

  /**
   * Set music volume (0.0 - 1.0)
   */
  setMusicVolume(volume) {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    localStorage.setItem('musicVolume', this.musicVolume.toString());
    
    // Emit event for scenes to update their music volume
    window.dispatchEvent(new CustomEvent('musicVolumeChanged', { 
      detail: { volume: this.musicVolume } 
    }));
  }

  /**
   * Get SFX volume (0.0 - 1.0)
   */
  getSFXVolume() {
    return this.sfxVolume;
  }

  /**
   * Set SFX volume (0.0 - 1.0)
   */
  setSFXVolume(volume) {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
    localStorage.setItem('sfxVolume', this.sfxVolume.toString());
    
    // Emit event for scenes to update their SFX volume
    window.dispatchEvent(new CustomEvent('sfxVolumeChanged', { 
      detail: { volume: this.sfxVolume } 
    }));
  }

  /**
   * Get dialog volume (0.0 - 1.0)
   */
  getDialogVolume() {
    return this.dialogVolume;
  }

  /**
   * Set dialog volume (0.0 - 1.0)
   */
  setDialogVolume(volume) {
    this.dialogVolume = Math.max(0, Math.min(1, volume));
    localStorage.setItem('dialogVolume', this.dialogVolume.toString());
    
    // Emit event for scenes to update their dialog volume
    window.dispatchEvent(new CustomEvent('dialogVolumeChanged', { 
      detail: { volume: this.dialogVolume } 
    }));
  }
}

// Singleton instance
export const audioManager = new AudioManager();


