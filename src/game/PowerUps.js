/**
 * Power-up Types and Data Structure
 */

export const powerUpTypes = {
  DAMAGE: 'damage',
  HEALTH: 'health',
  COOLDOWN: 'cooldown',
  SPEED: 'speed',
  RANGE: 'range'
};

export const powerUps = [
  {
    id: 1,
    type: powerUpTypes.DAMAGE,
    name: 'Sharper Claws',
    description: 'Increases damage by 10%',
    level: 1,
    maxLevel: 5,
    effect: { damageMultiplier: 1.1 },
    cost: 100,
    icon: 'damage' // Placeholder - will use actual icon path later
  },
  {
    id: 2,
    type: powerUpTypes.HEALTH,
    name: 'Tough Hide',
    description: 'Increases max health by 15%',
    level: 1,
    maxLevel: 5,
    effect: { healthMultiplier: 1.15 },
    cost: 100,
    icon: 'health'
  },
  {
    id: 3,
    type: powerUpTypes.COOLDOWN,
    name: 'Quick Strikes',
    description: 'Reduces attack cooldowns by 8%',
    level: 1,
    maxLevel: 5,
    effect: { cooldownMultiplier: 0.92 },
    cost: 150,
    icon: 'cooldown'
  },
  {
    id: 4,
    type: powerUpTypes.SPEED,
    name: 'Swift Paws',
    description: 'Increases movement speed by 10%',
    level: 1,
    maxLevel: 5,
    effect: { speedMultiplier: 1.1 },
    cost: 100,
    icon: 'speed'
  },
  {
    id: 5,
    type: powerUpTypes.RANGE,
    name: 'Extended Reach',
    description: 'Increases attack range by 12%',
    level: 1,
    maxLevel: 5,
    effect: { rangeMultiplier: 1.12 },
    cost: 120,
    icon: 'range'
  }
];

/**
 * Get power-up by ID
 * @param {number} powerUpId - Power-up ID
 * @returns {object|null} Power-up object or null if not found
 */
export function getPowerUpById(powerUpId) {
  return powerUps.find(p => p.id === powerUpId) || null;
}

/**
 * Get power-ups by type
 * @param {string} type - Power-up type
 * @returns {array} Array of power-ups of the specified type
 */
export function getPowerUpsByType(type) {
  return powerUps.filter(p => p.type === type);
}

