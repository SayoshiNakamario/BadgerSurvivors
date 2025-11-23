/**
 * SpawnRateService - Calculates and applies BadgerCoin-based spawn rate multipliers
 * Increases monster spawn rate based on BadgerCoin amount held by active hero
 */

import activeHeroService from './ActiveHeroService';

class SpawnRateService {
  constructor() {
    this.activeHeroService = activeHeroService;
  }

  /**
   * Calculate spawn rate multiplier based on BadgerCoin amount
   * Formula: 1 + ((tokenAmount / 100) * 0.1)
   * Example: 100 coins = 1.1x, 1000 coins = 2.0x, 10000 coins = 11.0x
   * @returns {number} Spawn rate multiplier (1.0 for non-Badger heroes)
   */
  calculateSpawnRateMultiplier() {
    if (!this.activeHeroService.isBadgerHero()) {
      return 1.0; // No multiplier for non-Badger heroes
    }
    
    const badgerCoins = this.activeHeroService.getBadgerCoinAmount();
    
    if (!badgerCoins || badgerCoins === BigInt(0)) {
      return 1.0; // No multiplier if no BadgerCoins
    }
    
    // Formula: 1 + ((tokenAmount / 100) * 0.1)
    // Convert BigInt to number for calculation
    // Divide by 100 to get hundreds, then multiply by 0.1 for 10% per 100 coins
    const tokenAmountNumber = Number(badgerCoins / BigInt(100));
    const multiplier = 1 + (tokenAmountNumber * 0.1);
    
    // Cap multiplier at reasonable maximum (e.g., 10x) to prevent extreme spawn rates
    const maxMultiplier = 10.0;
    return Math.min(multiplier, maxMultiplier);
  }

  /**
   * Apply spawn rate multiplier to monster spawner
   * @param {Object} spawner - MonsterSpawner instance
   */
  applyToMonsterSpawner(spawner) {
    if (!spawner) {
      console.warn('[SpawnRateService] Cannot apply to null spawner');
      return;
    }

    const multiplier = this.calculateSpawnRateMultiplier();
    
    if (multiplier === 1.0) {
      // No change needed
      return;
    }

    console.log(`[SpawnRateService] Applying spawn rate multiplier: ${multiplier.toFixed(2)}x`);
    
    // Store original spawn rates if not already stored
    if (!spawner.originalSpawnRates) {
      spawner.originalSpawnRates = {
        spawnRate: spawner.spawnRate || 800,
        waveInterval: spawner.waveInterval || 120000,
        burstInterval: spawner.burstInterval || 300000,
        bossIntervalMin: spawner.bossIntervalMin || 360000,
        bossIntervalMax: spawner.bossIntervalMax || 480000
      };
    }
    
    // Apply multiplier to spawn rate
    // Lower spawn rate = faster spawning, so we divide by multiplier
    spawner.spawnRate = spawner.originalSpawnRates.spawnRate / multiplier;
    
    // Also apply multiplier to event intervals (waves, bursts, bosses)
    // Lower interval = more frequent events, so we divide by multiplier
    spawner.waveInterval = spawner.originalSpawnRates.waveInterval / multiplier;
    spawner.burstInterval = spawner.originalSpawnRates.burstInterval / multiplier;
    spawner.bossIntervalMin = spawner.originalSpawnRates.bossIntervalMin / multiplier;
    spawner.bossIntervalMax = spawner.originalSpawnRates.bossIntervalMax / multiplier;
    
    // Update spawn timers if the spawner has a method to reset them
    if (spawner.resetSpawnTimers && typeof spawner.resetSpawnTimers === 'function') {
      spawner.resetSpawnTimers();
    }
    
    console.log(`[SpawnRateService] Updated spawn rates:`, {
      spawnRate: spawner.spawnRate.toFixed(0),
      waveInterval: spawner.waveInterval.toFixed(0),
      burstInterval: spawner.burstInterval.toFixed(0),
      bossIntervalMin: spawner.bossIntervalMin.toFixed(0),
      bossIntervalMax: spawner.bossIntervalMax.toFixed(0),
      multiplier: multiplier.toFixed(2)
    });
  }

  /**
   * Reset spawn rates to original values
   * @param {Object} spawner - MonsterSpawner instance
   */
  resetSpawnRates(spawner) {
    if (!spawner || !spawner.originalSpawnRates) {
      return;
    }
    
    spawner.spawnRate = spawner.originalSpawnRates.spawnRate;
    spawner.waveInterval = spawner.originalSpawnRates.waveInterval;
    spawner.burstInterval = spawner.originalSpawnRates.burstInterval;
    spawner.bossIntervalMin = spawner.originalSpawnRates.bossIntervalMin;
    spawner.bossIntervalMax = spawner.originalSpawnRates.bossIntervalMax;
    
    console.log('[SpawnRateService] Reset spawn rates to original values');
  }

  /**
   * Get spawn rate information
   * @returns {Object} Spawn rate info with multiplier and BadgerCoin amount
   */
  getSpawnRateInfo() {
    const multiplier = this.calculateSpawnRateMultiplier();
    const badgerCoins = this.activeHeroService.getBadgerCoinAmount();
    
    return {
      multiplier: multiplier,
      badgerCoins: badgerCoins.toString(),
      isBadgerHero: this.activeHeroService.isBadgerHero()
    };
  }
}

// Export singleton instance
const spawnRateService = new SpawnRateService();
export default spawnRateService;

