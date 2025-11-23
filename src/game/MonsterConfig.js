/**
 * Monster Configuration
 * Centralized configuration for monster types with stats, behaviors, and sprite support
 */

/**
 * Complete monster type definitions
 * Each type includes: speed, health, damage, spriteKey, and behaviors
 */
export const monsterTypes = {
  basic: {
    speed: 65,
    speedVariation: 5,
    minSpeed: 60,
    maxSpeed: 70,
    health: 50,
    damage: 1, // Beginner monster deals 1 damage per hit
    spriteKey: 'skeleton_spritesheet', // Using skeleton_spritesheet.png (16x16, frames 0-3 movement)
    behaviors: ['chase'] // Basic behavior - just chase player
  },
  fast: {
    speed: 100,
    speedVariation: 8,
    minSpeed: 92,
    maxSpeed: 108,
    health: 30,
    damage: 1, // Beginner monster deals 1 damage per hit
    spriteKey: 'monster_fast_spritesheet', // monster_fast_spritesheet.png (16x16, frames 0-2 movement/idle)
    behaviors: ['chase', 'zigzag'] // Chase with zigzag movement
  },
  tank: {
    speed: 40,
    speedVariation: 5,
    minSpeed: 35,
    maxSpeed: 45,
    health: 100,
    damage: 15,
    spriteKey: 'tank_spritesheet', // tank_spritesheet.png (40x40, frames 0-7 movement)
    behaviors: ['chase', 'charge'] // Chase and charge attack
  },
  boss: {
    speed: 50,
    speedVariation: 5,
    minSpeed: 45,
    maxSpeed: 55,
    health: 5000,
    damage: 25,
    spriteKey: 'monster_boss_spritesheet', // monster_boss_spritesheet.png (64x64, frames 0-5 movement/idle, 8-13 attack, 16-19 hit, 24-31 dying)
    behaviors: ['chase', 'summon', 'aoe_attack'] // Advanced behaviors
  }
};

// Legacy configs for backward compatibility
export const monsterSpeedConfig = {
  basic: {
    baseSpeed: monsterTypes.basic.speed,
    speedVariation: monsterTypes.basic.speedVariation,
    minSpeed: monsterTypes.basic.minSpeed,
    maxSpeed: monsterTypes.basic.maxSpeed
  },
  fast: {
    baseSpeed: monsterTypes.fast.speed,
    speedVariation: monsterTypes.fast.speedVariation,
    minSpeed: monsterTypes.fast.minSpeed,
    maxSpeed: monsterTypes.fast.maxSpeed
  },
  tank: {
    baseSpeed: monsterTypes.tank.speed,
    speedVariation: monsterTypes.tank.speedVariation,
    minSpeed: monsterTypes.tank.minSpeed,
    maxSpeed: monsterTypes.tank.maxSpeed
  },
  boss: {
    baseSpeed: monsterTypes.boss.speed,
    speedVariation: monsterTypes.boss.speedVariation,
    minSpeed: monsterTypes.boss.minSpeed,
    maxSpeed: monsterTypes.boss.maxSpeed
  }
};

export const monsterHealthConfig = {
  basic: monsterTypes.basic.health,
  fast: monsterTypes.fast.health,
  tank: monsterTypes.tank.health,
  boss: monsterTypes.boss.health
};

export const monsterDamageConfig = {
  basic: monsterTypes.basic.damage,
  fast: monsterTypes.fast.damage,
  tank: monsterTypes.tank.damage,
  boss: monsterTypes.boss.damage
};

/**
 * Get speed for a monster type with optional variation
 * @param {string} type - Monster type
 * @param {boolean} useVariation - Whether to apply speed variation
 * @returns {number} Monster speed
 */
export function getMonsterSpeed(type, useVariation = false) {
  const config = monsterSpeedConfig[type] || monsterSpeedConfig.basic;
  
  if (useVariation && config.speedVariation) {
    const variation = (Math.random() - 0.5) * 2 * config.speedVariation;
    return Math.max(config.minSpeed, Math.min(config.maxSpeed, config.baseSpeed + variation));
  }
  
  return config.baseSpeed;
}

/**
 * Get health for a monster type
 * @param {string} type - Monster type
 * @returns {number} Monster max health
 */
export function getMonsterHealth(type) {
  return monsterHealthConfig[type] || monsterHealthConfig.basic;
}

/**
 * Get damage for a monster type
 * @param {string} type - Monster type
 * @returns {number} Monster damage
 */
export function getMonsterDamage(type) {
  return monsterDamageConfig[type] || monsterDamageConfig.basic;
}

/**
 * Get complete monster type configuration
 * @param {string} type - Monster type
 * @returns {object} Complete monster type config
 */
export function getMonsterTypeConfig(type) {
  return monsterTypes[type] || monsterTypes.basic;
}

/**
 * Get sprite key for a monster type
 * @param {string} type - Monster type
 * @returns {string} Sprite key
 */
export function getMonsterSpriteKey(type) {
  const config = getMonsterTypeConfig(type);
  return config.spriteKey || 'monster'; // Fallback to default 'monster' placeholder
}

/**
 * Get behaviors for a monster type
 * @param {string} type - Monster type
 * @returns {array} Array of behavior strings
 */
export function getMonsterBehaviors(type) {
  const config = getMonsterTypeConfig(type);
  return config.behaviors || ['chase']; // Default to chase behavior
}

