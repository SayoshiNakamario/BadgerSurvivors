/**
 * Weapon Upgrade Types
 * Defines all possible upgrade types for weapons
 * Each upgrade type can be leveled up to 10 times (unless max specified)
 */

export const WeaponUpgradeTypes = {
  // Generic upgrades (available to most weapons)
  DAMAGE: 'damage',
  COOLDOWN: 'cooldown',
  RANGE: 'range',
  SPEED: 'speed',
  
  // Dirt Blaster specific
  PROJECTILES_PER_SHOT: 'projectilesPerShot',
  CONE_ANGLE: 'coneAngle',
  FIRING_RATE: 'firingRate',
  
  // Berry Swarm specific
  BERRIES_PER_SPAWN: 'berriesPerSpawn',
  ORBIT_SPEED: 'orbitSpeed',
  ORBIT_RADIUS: 'orbitRadius',
  DURATION: 'duration',
  
  // Honey Splash specific
  SPLAT_AREA: 'splatArea',
  SLOW_PERCENTAGE: 'slowPercentage',
  THROW_COOLDOWN: 'throwCooldown',
  
  // Badger Claws specific
  ATTACK_AREA: 'attackArea',
  ATTACK_COOLDOWN: 'attackCooldown',
  SHOCK_CHANCE: 'shockChance',
  
  // Boulder Roll specific
  BOULDERS_ACTIVE: 'bouldersActive',
  BOULDER_SPEED: 'boulderSpeed',
  PIERCE: 'pierce',
  
  // Burrow Burst specific
  DAMAGE_RADIUS: 'damageRadius',
  TUNNEL_DISTANCE: 'tunnelDistance',
  BURST_COOLDOWN: 'burstCooldown',
  
  // Mushroom Mines specific
  DROP_COOLDOWN: 'dropCooldown',
  CLOUD_SIZE: 'cloudSize',
  CLOUD_DURATION: 'cloudDuration',
  DOT_DURATION: 'dotDuration',
  
  // Badger Roar specific
  EFFECT_AREA: 'effectArea',
  PULSE_FREQUENCY: 'pulseFrequency',
  SLOW_EFFECT: 'slowEffect',
  
  // Stick Javelin specific
  PROJECTILE_COUNT: 'projectileCount',
  JAVELIN_PIERCE: 'javelinPierce',
  JAVELIN_COOLDOWN: 'javelinCooldown',
  
  // Beetle Brigade specific
  BEETLE_COUNT: 'beetleCount',
  BEETLE_HEALTH: 'beetleHealth',
  SPAWN_TIME: 'spawnTime',
  // Badger Den specific
  AREA_COUNT: 'areaCount'
};

/**
 * Get upgrade type display name
 * @param {string} upgradeType - The upgrade type
 * @returns {string} Display name
 */
export function getUpgradeTypeDisplayName(upgradeType) {
  const displayNames = {
    [WeaponUpgradeTypes.DAMAGE]: 'Damage',
    [WeaponUpgradeTypes.COOLDOWN]: 'Cooldown',
    [WeaponUpgradeTypes.RANGE]: 'Range',
    [WeaponUpgradeTypes.SPEED]: 'Speed',
    [WeaponUpgradeTypes.PROJECTILES_PER_SHOT]: 'Projectiles Per Shot',
    [WeaponUpgradeTypes.CONE_ANGLE]: 'Cone Angle',
    [WeaponUpgradeTypes.FIRING_RATE]: 'Firing Rate',
    [WeaponUpgradeTypes.BERRIES_PER_SPAWN]: 'Berries Per Spawn',
    [WeaponUpgradeTypes.ORBIT_SPEED]: 'Orbit Speed',
    [WeaponUpgradeTypes.ORBIT_RADIUS]: 'Orbit Radius',
    [WeaponUpgradeTypes.DURATION]: 'Duration',
    [WeaponUpgradeTypes.SPLAT_AREA]: 'Splat Area',
    [WeaponUpgradeTypes.SLOW_PERCENTAGE]: 'Slow Percentage',
    [WeaponUpgradeTypes.THROW_COOLDOWN]: 'Throw Cooldown',
    [WeaponUpgradeTypes.ATTACK_AREA]: 'Attack Area',
    [WeaponUpgradeTypes.ATTACK_COOLDOWN]: 'Attack Cooldown',
    [WeaponUpgradeTypes.SHOCK_CHANCE]: 'Shock Chance',
    [WeaponUpgradeTypes.BOULDERS_ACTIVE]: 'Boulders Active',
    [WeaponUpgradeTypes.BOULDER_SPEED]: 'Boulder Speed',
    [WeaponUpgradeTypes.PIERCE]: 'Pierce',
    [WeaponUpgradeTypes.DAMAGE_RADIUS]: 'Damage Radius',
    [WeaponUpgradeTypes.TUNNEL_DISTANCE]: 'Tunnel Distance',
    [WeaponUpgradeTypes.BURST_COOLDOWN]: 'Burst Cooldown',
    [WeaponUpgradeTypes.DROP_COOLDOWN]: 'Drop Cooldown',
    [WeaponUpgradeTypes.CLOUD_SIZE]: 'Cloud Size',
    [WeaponUpgradeTypes.CLOUD_DURATION]: 'Cloud Duration',
    [WeaponUpgradeTypes.DOT_DURATION]: 'DoT Duration',
    [WeaponUpgradeTypes.EFFECT_AREA]: 'Effect Area',
    [WeaponUpgradeTypes.PULSE_FREQUENCY]: 'Pulse Frequency',
    [WeaponUpgradeTypes.SLOW_EFFECT]: 'Slow Effect',
    [WeaponUpgradeTypes.PROJECTILE_COUNT]: 'Projectile Count',
    [WeaponUpgradeTypes.JAVELIN_PIERCE]: 'Javelin Pierce',
    [WeaponUpgradeTypes.JAVELIN_COOLDOWN]: 'Javelin Cooldown',
    [WeaponUpgradeTypes.BEETLE_COUNT]: 'Beetle Count',
    [WeaponUpgradeTypes.BEETLE_HEALTH]: 'Beetle Health',
    [WeaponUpgradeTypes.SPAWN_TIME]: 'Spawn Time',
    [WeaponUpgradeTypes.AREA_COUNT]: 'Area Count'
  };
  
  return displayNames[upgradeType] || upgradeType;
}

