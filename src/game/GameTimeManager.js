/**
 * GameTimeManager - Central time management system that tracks pause states
 * Ensures wave timers and other time-based events pause correctly when game is paused
 */
export default class GameTimeManager {
  constructor() {
    this.isPaused = false;
    this.isLevelUpActive = false;
    this.lastUpdateTime = 0;
    this.accumulatedTime = 0; // Total time accumulated (excluding paused time)
  }
  
  /**
   * Check if time should be paused
   * @returns {boolean} True if time is paused
   */
  isTimePaused() {
    return this.isPaused || this.isLevelUpActive;
  }
  
  /**
   * Update time tracking
   * @param {number} currentTime - Current time in milliseconds
   * @returns {number} Delta time elapsed since last update (0 if paused)
   */
  update(currentTime) {
    if (this.lastUpdateTime === 0) {
      // First update - initialize
      this.lastUpdateTime = currentTime;
      return 0;
    }
    
    if (this.isTimePaused()) {
      // Time is paused - update lastUpdateTime but return 0 delta
      this.lastUpdateTime = currentTime;
      return 0; // No time elapsed when paused
    }
    
    // Time is not paused - calculate delta
    const deltaTime = currentTime - this.lastUpdateTime;
    this.lastUpdateTime = currentTime;
    this.accumulatedTime += deltaTime;
    
    return deltaTime;
  }
  
  /**
   * Set paused state (e.g., when settings menu opens)
   * @param {boolean} isPaused - Whether the game is paused
   */
  setPaused(isPaused) {
    this.isPaused = isPaused;
  }
  
  /**
   * Set level up screen active state
   * @param {boolean} isActive - Whether the level up screen is active
   */
  setLevelUpActive(isActive) {
    this.isLevelUpActive = isActive;
  }
  
  /**
   * Get accumulated time (total time excluding paused periods)
   * @returns {number} Accumulated time in milliseconds
   */
  getAccumulatedTime() {
    return this.accumulatedTime;
  }
  
  /**
   * Reset the time manager (for new game)
   */
  reset() {
    this.isPaused = false;
    this.isLevelUpActive = false;
    this.lastUpdateTime = 0;
    this.accumulatedTime = 0;
  }
}

