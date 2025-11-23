/**
 * ActiveHeroService - Manages the currently selected hero
 * Stores complete Badger NFT data including commitment stats and BadgerCoin amount
 */

class ActiveHeroService {
  constructor() {
    this.activeHero = null;
    this.updateListeners = []; // Listeners for hero updates
    
    // Load persisted hero on initialization
    this.loadPersistedHero();
  }

  /**
   * Set the active hero
   * @param {Object} hero - Hero object (regular or Badger NFT)
   */
  setActiveHero(hero) {
    console.log('[ActiveHeroService] Setting active hero:', {
      id: hero?.id,
      name: hero?.name,
      type: hero?.type,
      isBadgerHero: hero?.type === 'badger'
    });
    
    this.activeHero = hero;
    this.persistActiveHero();
    this.notifyListeners();
  }

  /**
   * Get the active hero
   * @returns {Object|null} Active hero object or null
   */
  getActiveHero() {
    return this.activeHero;
  }

  /**
   * Check if active hero is a Badger NFT hero
   * @returns {boolean} True if active hero is a Badger NFT
   */
  isBadgerHero() {
    return this.activeHero?.type === 'badger';
  }

  /**
   * Get hero stats (commitment stats for Badger heroes, regular stats for others)
   * @returns {Object|null} Hero stats or null
   */
  getHeroStats() {
    return this.activeHero?.stats || null;
  }

  /**
   * Get BadgerCoin amount
   * @returns {BigInt} BadgerCoin amount (0 if not a Badger hero)
   */
  getBadgerCoinAmount() {
    if (!this.isBadgerHero()) {
      return BigInt(0);
    }
    return this.activeHero?.tokenAmount || BigInt(0);
  }

  /**
   * Get original NFT data (only for Badger heroes)
   * @returns {Object|null} Original NFT UTXO or null
   */
  getOriginalNFT() {
    if (!this.isBadgerHero()) {
      return null;
    }
    return this.activeHero?.originalNFT || null;
  }

  /**
   * Clear the active hero
   */
  clearActiveHero() {
    console.log('[ActiveHeroService] Clearing active hero');
    this.activeHero = null;
    this.persistActiveHero();
    this.notifyListeners();
  }

  /**
   * Persist active hero to localStorage
   * Handles BigInt serialization
   */
  persistActiveHero() {
    if (this.activeHero) {
      try {
        const serialized = JSON.stringify({
          id: this.activeHero.id,
          name: this.activeHero.name,
          type: this.activeHero.type,
          description: this.activeHero.description,
          image: this.activeHero.image,
          stats: this.activeHero.stats,
          tokenAmount: this.activeHero.tokenAmount ? this.activeHero.tokenAmount.toString() : '0',
          // Don't store originalNFT in localStorage to avoid large objects
          // It can be retrieved from BadgerNFTService if needed
          originalNFT: undefined
        });
        localStorage.setItem('activeHero', serialized);
        console.log('[ActiveHeroService] Persisted active hero to localStorage');
      } catch (error) {
        console.error('[ActiveHeroService] Failed to persist active hero:', error);
      }
    } else {
      localStorage.removeItem('activeHero');
      console.log('[ActiveHeroService] Removed active hero from localStorage');
    }
  }

  /**
   * Load persisted hero from localStorage
   * Handles BigInt deserialization
   */
  loadPersistedHero() {
    const stored = localStorage.getItem('activeHero');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        // Convert tokenAmount string back to BigInt
        if (parsed.tokenAmount) {
          parsed.tokenAmount = BigInt(parsed.tokenAmount);
        }
        this.activeHero = parsed;
        console.log('[ActiveHeroService] Loaded persisted hero:', {
          id: parsed.id,
          name: parsed.name,
          type: parsed.type
        });
      } catch (error) {
        console.error('[ActiveHeroService] Failed to load persisted hero:', error);
        this.activeHero = null;
      }
    }
  }

  /**
   * Add listener for hero updates
   * @param {Function} listener - Callback function(hero)
   */
  addUpdateListener(listener) {
    if (typeof listener === 'function') {
      this.updateListeners.push(listener);
      console.log(`[ActiveHeroService] Added update listener, total: ${this.updateListeners.length}`);
    }
  }

  /**
   * Remove listener for hero updates
   * @param {Function} listener - Callback function to remove
   */
  removeUpdateListener(listener) {
    this.updateListeners = this.updateListeners.filter(l => l !== listener);
    console.log(`[ActiveHeroService] Removed update listener, remaining: ${this.updateListeners.length}`);
  }

  /**
   * Notify all update listeners
   */
  notifyListeners() {
    if (this.updateListeners && this.updateListeners.length > 0) {
      console.log(`[ActiveHeroService] Notifying ${this.updateListeners.length} update listeners`);
      this.updateListeners.forEach((listener, index) => {
        try {
          listener(this.activeHero);
        } catch (error) {
          console.error(`[ActiveHeroService] Error in update listener ${index + 1}:`, error);
        }
      });
    }
  }
}

// Export singleton instance
const activeHeroService = new ActiveHeroService();
export default activeHeroService;

