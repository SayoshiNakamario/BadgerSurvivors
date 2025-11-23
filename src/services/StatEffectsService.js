/**
 * StatEffectsService - Applies Badger NFT hero stats to gameplay mechanics
 * Calculates stat bonuses and multipliers based on commitment stats
 */

import activeHeroService from './ActiveHeroService';

class StatEffectsService {
  constructor() {
    this.activeHeroService = activeHeroService;
  }

  /**
   * Get damage multiplier based on strength stat
   * Formula: 1 + (strength / 10)
   * @returns {number} Damage multiplier (1.0 for non-Badger heroes)
   */
  getDamageMultiplier() {
    if (!this.activeHeroService.isBadgerHero()) {
      return 1.0; // No multiplier for non-Badger heroes
    }
    
    const stats = this.activeHeroService.getHeroStats();
    if (!stats || stats.strength === undefined) {
      return 1.0;
    }
    
    // Formula: 1 + (strength / 10)
    // Example: strength 5 = 1.5x damage, strength 10 = 2.0x damage
    return 1 + (stats.strength / 10);
  }

  /**
   * Get health bonus based on stamina stat
   * Formula: +10 health per stamina point
   * @returns {number} Health bonus (0 for non-Badger heroes)
   */
  getHealthBonus() {
    if (!this.activeHeroService.isBadgerHero()) {
      return 0; // No bonus for non-Badger heroes
    }
    
    const stats = this.activeHeroService.getHeroStats();
    if (!stats || stats.stamina === undefined) {
      return 0;
    }
    
    // Formula: +10 health per stamina point
    // Example: stamina 5 = +50 health, stamina 10 = +100 health
    return stats.stamina * 10;
  }

  /**
   * Get speed bonus multiplier based on agility stat
   * Formula: +5% speed per agility point
   * @returns {number} Speed multiplier (0 for non-Badger heroes, meaning no bonus)
   */
  getSpeedBonus() {
    if (!this.activeHeroService.isBadgerHero()) {
      return 0; // No bonus for non-Badger heroes
    }
    
    const stats = this.activeHeroService.getHeroStats();
    if (!stats || stats.agility === undefined) {
      return 0;
    }
    
    // Formula: +5% speed per agility point
    // Example: agility 5 = +25% speed, agility 10 = +50% speed
    return stats.agility * 0.05;
  }

  /**
   * Get experience gain bonus multiplier based on wisdom stat
   * Formula: +10% experience per wisdom point
   * @returns {number} Experience multiplier (0 for non-Badger heroes, meaning no bonus)
   */
  getExperienceBonus() {
    if (!this.activeHeroService.isBadgerHero()) {
      return 0; // No bonus for non-Badger heroes
    }
    
    const stats = this.activeHeroService.getHeroStats();
    if (!stats || stats.wisdom === undefined) {
      return 0;
    }
    
    // Formula: +10% experience per wisdom point
    // Example: wisdom 5 = +50% experience, wisdom 10 = +100% experience
    return stats.wisdom * 0.1;
  }

  /**
   * Get flat damage bonus based on attack stat
   * Formula: +attack points to damage
   * @returns {number} Flat damage bonus (0 for non-Badger heroes)
   */
  getFlatDamageBonus() {
    if (!this.activeHeroService.isBadgerHero()) {
      return 0; // No bonus for non-Badger heroes
    }
    
    const stats = this.activeHeroService.getHeroStats();
    if (!stats || stats.attack === undefined) {
      return 0;
    }
    
    // Formula: +attack points to damage
    // Example: attack 5 = +5 damage, attack 10 = +10 damage
    return stats.attack;
  }

  /**
   * Calculate damage taken after defence reduction
   * Formula: max(1, monsterDamage - defence)
   * @param {number} monsterDamage - Base damage from monster
   * @returns {number} Final damage taken (minimum 1)
   */
  calculateDamageTaken(monsterDamage) {
    if (!this.activeHeroService.isBadgerHero()) {
      return monsterDamage; // No reduction for non-Badger heroes
    }
    
    const stats = this.activeHeroService.getHeroStats();
    if (!stats || stats.defence === undefined) {
      return monsterDamage;
    }
    
    // Formula: max(1, monsterDamage - defence)
    // Example: defence 5 reduces 10 damage to 5, defence 10 reduces 10 damage to 1
    return Math.max(1, monsterDamage - stats.defence);
  }

  /**
   * Apply all stat effects to player object
   * @param {Object} player - Player object to modify
   */
  applyStatsToPlayer(player) {
    if (!player) {
      console.warn('[StatEffectsService] Cannot apply stats to null player');
      return;
    }

    if (!this.activeHeroService.isBadgerHero()) {
      // No stat effects for non-Badger heroes
      return;
    }

    const stats = this.activeHeroService.getHeroStats();
    if (!stats) {
      console.warn('[StatEffectsService] No stats available to apply');
      return;
    }

    console.log('[StatEffectsService] Applying stat effects to player:', {
      strength: stats.strength,
      stamina: stats.stamina,
      agility: stats.agility,
      wisdom: stats.wisdom,
      attack: stats.attack,
      defence: stats.defence
    });

    // Apply health bonus
    const healthBonus = this.getHealthBonus();
    if (healthBonus > 0) {
      const oldMaxHealth = player.maxHealth || 100;
      player.maxHealth = oldMaxHealth + healthBonus;
      // Update current health proportionally or cap at max
      if (player.health !== undefined) {
        const healthRatio = player.health / oldMaxHealth;
        player.health = Math.min(player.health + healthBonus, player.maxHealth);
        // Alternatively, maintain health ratio: player.health = Math.min(player.maxHealth * healthRatio, player.maxHealth);
      }
      console.log(`[StatEffectsService] Applied health bonus: +${healthBonus} (${oldMaxHealth} -> ${player.maxHealth})`);
    }

    // Apply speed bonus
    const speedBonus = this.getSpeedBonus();
    if (speedBonus > 0) {
      const oldSpeed = player.speed || 150;
      player.speed = oldSpeed * (1 + speedBonus);
      console.log(`[StatEffectsService] Applied speed bonus: +${(speedBonus * 100).toFixed(0)}% (${oldSpeed} -> ${player.speed.toFixed(0)})`);
    }

    // Apply damage multiplier
    const damageMultiplier = this.getDamageMultiplier();
    if (damageMultiplier !== 1.0) {
      const oldDamageMultiplier = player.damageMultiplier || 1.0;
      player.damageMultiplier = oldDamageMultiplier * damageMultiplier;
      console.log(`[StatEffectsService] Applied damage multiplier: x${damageMultiplier.toFixed(2)} (${oldDamageMultiplier} -> ${player.damageMultiplier.toFixed(2)})`);
    }

    // Apply flat damage bonus
    const flatDamageBonus = this.getFlatDamageBonus();
    if (flatDamageBonus > 0) {
      player.flatDamageBonus = (player.flatDamageBonus || 0) + flatDamageBonus;
      console.log(`[StatEffectsService] Applied flat damage bonus: +${flatDamageBonus}`);
    }

    // Apply experience multiplier
    const experienceBonus = this.getExperienceBonus();
    if (experienceBonus > 0) {
      player.experienceMultiplier = (player.experienceMultiplier || 1.0) + experienceBonus;
      console.log(`[StatEffectsService] Applied experience bonus: +${(experienceBonus * 100).toFixed(0)}% (multiplier: ${player.experienceMultiplier.toFixed(2)})`);
    }

    // Store defence stat for damage calculation
    player.defenceStat = stats.defence || 0;
    console.log(`[StatEffectsService] Set defence stat: ${player.defenceStat}`);
  }

  /**
   * Calculate final damage dealt by player (including all bonuses)
   * @param {number} baseDamage - Base damage from weapon/attack
   * @returns {number} Final damage with multipliers and bonuses applied
   */
  calculateDamageDealt(baseDamage) {
    const damageMultiplier = this.getDamageMultiplier();
    const flatBonus = this.getFlatDamageBonus();
    
    // Apply multiplier first, then add flat bonus
    return (baseDamage * damageMultiplier) + flatBonus;
  }
}

// Export singleton instance
const statEffectsService = new StatEffectsService();
export default statEffectsService;

