/**
 * Hero Data Structure
 * Defines all available heroes with their properties
 */

export const HEROES = [
  {
    id: 'badger',
    name: 'Badger',
    description: 'The default hero. A fierce honeybadger ready for battle.',
    locked: false,
    image: 'badger',
    stats: {
      health: 100,
      speed: 150,
      damage: 1.0
    }
  },
  {
    id: 'hero2',
    name: 'Warrior Badger',
    description: 'A battle-hardened badger with increased health.',
    locked: false,
    image: 'badger', // Placeholder - will use actual sprite later
    stats: {
      health: 120,
      speed: 140,
      damage: 1.1
    }
  },
  {
    id: 'hero3',
    name: 'Swift Badger',
    description: 'A fast-moving badger with increased speed.',
    locked: true, // Locked by default
    image: 'badger', // Placeholder
    stats: {
      health: 90,
      speed: 180,
      damage: 0.9
    }
  },
  {
    id: 'hero4',
    name: 'Tank Badger',
    description: 'A heavily armored badger with massive health.',
    locked: true,
    image: 'badger', // Placeholder
    stats: {
      health: 150,
      speed: 120,
      damage: 1.2
    }
  }
];

/**
 * Get hero by ID
 * @param {string} heroId - Hero ID
 * @returns {object|null} Hero object or null if not found
 */
export function getHeroById(heroId) {
  return HEROES.find(hero => hero.id === heroId) || null;
}

/**
 * Get all unlocked heroes
 * @returns {array} Array of unlocked heroes
 */
export function getUnlockedHeroes() {
  return HEROES.filter(hero => !hero.locked);
}

/**
 * Check if a hero is unlocked
 * @param {string} heroId - Hero ID
 * @returns {boolean} True if hero is unlocked
 */
export function isHeroUnlocked(heroId) {
  const hero = getHeroById(heroId);
  return hero ? !hero.locked : false;
}

/**
 * Unlock a hero
 * @param {string} heroId - Hero ID
 */
export function unlockHero(heroId) {
  const hero = getHeroById(heroId);
  if (hero) {
    hero.locked = false;
    // In a real implementation, this would save to localStorage or backend
    localStorage.setItem(`hero_${heroId}_unlocked`, 'true');
  }
}

/**
 * Load hero unlock state from storage
 */
export function loadHeroUnlockState() {
  HEROES.forEach(hero => {
    if (hero.id !== 'badger') { // Badger is always unlocked
      const unlocked = localStorage.getItem(`hero_${hero.id}_unlocked`) === 'true';
      hero.locked = !unlocked;
    }
  });
}

