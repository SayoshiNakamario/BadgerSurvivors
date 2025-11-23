import Phaser from 'phaser';
import Monster from './Monster';
import { getMonsterTypeConfig } from './MonsterConfig';
import MonsterBalancer from './MonsterBalancer';
import GameTimeManager from './GameTimeManager';

export default class MonsterSpawner {
  constructor(scene, player) {
    this.scene = scene;
    this.player = player;
    this.monsters = scene.physics.add.group();
    this.spawnTimer = null;
    this.spawnRate = 800; // Spawn every 0.8 seconds initially (2.5x faster than before)
    this.maxMonsters = 50; // Maximum monsters on screen
    this.spawnDistance = 600; // Distance from player to spawn monsters
    
    // Use GameTimeManager for time tracking (respects pause states)
    this.timeManager = new GameTimeManager();
    this.gameTime = 0; // Track game time for difficulty scaling (in milliseconds) - now updated via timeManager
    
    // Event timing tracking
    this.lastWaveTime = 0;
    this.lastBurstTime = 0;
    this.lastBossTime = 0;
    this.waveInterval = 120000; // 2 minutes in ms
    this.burstInterval = 300000; // 5 minutes in ms
    this.bossIntervalMin = 360000; // 6 minutes min
    this.bossIntervalMax = 480000; // 8 minutes max
    this.nextBossInterval = this.getNextBossInterval();
    
    // Event spawn counts (scaled by difficulty)
    // 3x larger than before
    this.waveSpawnCount = 24; // Base wave spawn count (was 8, now 3x)
    this.burstSpawnCount = 45; // Base burst spawn count (was 15, now 3x)
    
    // Track boss event alternation for wave/burst
    this.bossEventCount = 0;
    
    // PRD3: Initialize monster balancer for damage capping
    this.monsterBalancer = new MonsterBalancer();
    
    // Boss phase flag - prevents auto-restart and event triggers during boss phase
    this.bossPhaseActive = false;
  }

  start() {
    // If timer exists and is not paused, don't recreate it
    if (this.spawnTimer && !this.spawnTimer.paused) {
      return;
    }
    
    // If timer exists but is paused, just unpause it
    if (this.spawnTimer && this.spawnTimer.paused) {
      this.spawnTimer.paused = false;
      return;
    }
    
    // Remove existing timer if it exists (shouldn't happen, but safety check)
    if (this.spawnTimer) {
      this.spawnTimer.remove();
      this.spawnTimer = null;
    }
    
    // Start spawning monsters
    // Use current spawnRate (may have been modified by SpawnRateService)
    this.spawnTimer = this.scene.time.addEvent({
      delay: this.spawnRate,
      callback: this.spawnMonster,
      callbackScope: this,
      loop: true,
      paused: false
    });
    
    // Only spawn initial wave if this is the first start
    if (!this.hasStarted) {
      this.hasStarted = true;
      this.spawnInitialWave();
    }
  }
  
  /**
   * Reset spawn timers (used by SpawnRateService to update spawn rates)
   */
  resetSpawnTimers() {
    // If timer exists, update its delay
    if (this.spawnTimer) {
      // Remove old timer
      const wasPaused = this.spawnTimer.paused;
      this.spawnTimer.remove();
      this.spawnTimer = null;
      
      // Create new timer with updated spawn rate
      this.spawnTimer = this.scene.time.addEvent({
        delay: this.spawnRate,
        callback: this.spawnMonster,
        callbackScope: this,
        loop: true,
        paused: wasPaused
      });
    }
  }

  stop() {
    if (this.spawnTimer) {
      // Pause instead of removing to preserve the timer
      this.spawnTimer.paused = true;
    }
  }

  update(time, delta) {
    // Update time manager and get actual delta (0 if paused)
    const actualDelta = this.timeManager.update(time || Date.now());
    
    // Only update game time if not paused (actualDelta will be 0 when paused)
    if (actualDelta > 0) {
      this.gameTime += actualDelta;
    }
    
    // Ensure spawn timer is running (safety check)
    // Don't auto-start during boss phase
    if (!this.bossPhaseActive && (!this.spawnTimer || this.spawnTimer.paused)) {
      // Only auto-start if game is active and not showing upgrades
      if (this.scene && this.scene.gameActive && !this.scene.experienceSystem?.isShowingUpgrades) {
        this.start();
      }
    }
    
    // Handle continuous trickle spawns (already handled by timer, but we check events here)
    // Only process if not paused
    if (actualDelta > 0) {
      this.handleTrickleSpawn(time);
    }
    
    // Check for wave events (every 2 minutes) - only if not paused and not in boss phase
    if (!this.bossPhaseActive && actualDelta > 0 && this.gameTime - this.lastWaveTime >= this.waveInterval) {
      this.triggerWaveEvent();
      this.lastWaveTime = this.gameTime;
    }
    
    // Check for burst events (every 5 minutes) - only if not paused and not in boss phase
    if (!this.bossPhaseActive && actualDelta > 0 && this.gameTime - this.lastBurstTime >= this.burstInterval) {
      this.triggerBurstEvent();
      this.lastBurstTime = this.gameTime;
    }
    
    // Check for boss events (at varied intervals) - only if not paused and not in boss phase
    if (!this.bossPhaseActive && actualDelta > 0 && this.gameTime - this.lastBossTime >= this.nextBossInterval) {
      this.triggerBossEvent();
      this.lastBossTime = this.gameTime;
      this.nextBossInterval = this.getNextBossInterval();
    }
    
    // Update spawn rate based on game time (increase difficulty)
    // 2.5x faster than before: initial 800ms (was 2000ms), min 200ms (was 500ms)
    const minutesElapsed = this.gameTime / 60000;
    const newSpawnRate = Math.max(200, 800 - (minutesElapsed * 40)); // Faster spawning over time
    
    // Only update spawn rate if it changed significantly (avoid constant resets)
    // Recreate timer instead of resetting to avoid issues with reset()
    if (Math.abs(newSpawnRate - this.spawnRate) > 50 && this.spawnTimer && !this.spawnTimer.paused) {
      const wasPaused = this.spawnTimer.paused;
      
      // Remove old timer
      this.spawnTimer.remove();
      this.spawnTimer = null;
      
      // Update spawn rate
      this.spawnRate = newSpawnRate;
      
      // Create new timer with new rate
      this.spawnTimer = this.scene.time.addEvent({
        delay: this.spawnRate,
        callback: this.spawnMonster,
        callbackScope: this,
        loop: true,
        paused: wasPaused
      });
    }
    this.maxMonsters = Math.min(100, 50 + Math.floor(minutesElapsed * 5)); // More monsters over time
    
    // Scale event spawn counts with difficulty - much larger and more aggressive scaling
    // Wave: starts at 50, increases by 20 per minute
    this.waveSpawnCount = Math.floor(50 + minutesElapsed * 20);
    // Burst: starts at 100, increases by 40 per minute
    this.burstSpawnCount = Math.floor(100 + minutesElapsed * 40);
    
    // Update all monsters
    // Safety check: ensure monsters group exists
    if (!this.monsters || !this.monsters.children) {
      this.monsters = this.scene.physics.add.group();
    }
    if (this.monsters && this.monsters.children && this.monsters.children.entries) {
      this.monsters.children.entries.forEach(monster => {
        if (monster && !monster.isDead) {
          monster.update(time, delta);
          // Pass time to checkPlayerCollision for cooldown checking
          monster.checkPlayerCollision(this.player, time);
        }
      });
    }
    
    // Listen for summon events from boss monsters
    if (!this.summonListenerAdded) {
      this.scene.events.on('summonMonster', this.handleSummonMonster, this);
      this.summonListenerAdded = true;
    }
    
    // Listen for AOE attack events
    if (!this.aoeListenerAdded) {
      this.scene.events.on('monsterAoeAttack', this.handleMonsterAoeAttack, this);
      this.aoeListenerAdded = true;
    }
  }

  spawnInitialWave() {
    // Spawn 5-10 initial monsters
    const initialCount = Phaser.Math.Between(5, 10);
    for (let i = 0; i < initialCount; i++) {
      this.spawnMonster();
    }
  }

  spawnMonster() {
    // Don't spawn during boss phase
    if (this.bossPhaseActive) {
      return;
    }
    
    // Safety check: ensure monsters group exists
    if (!this.monsters || !this.monsters.children) {
      this.monsters = this.scene.physics.add.group();
    }
    
    // Don't spawn if timer is paused or doesn't exist
    if (!this.spawnTimer || this.spawnTimer.paused) {
      return;
    }
    
    // Calculate spawn multiplier based on game time
    // Starting at 1 minute: 2x, then triple at 4 mins, increasing every 3 minutes until 18 mins
    const minutesElapsed = this.gameTime / 60000;
    let spawnMultiplier = 1;
    
    if (minutesElapsed >= 1) {
      // At 1 min: 2x, at 4 min: 3x, at 7 min: 4x, etc.
      // Formula: multiplier = 2 + floor((minutesElapsed - 1) / 3)
      // Cap at 8x (reached at 18 minutes: 2 + floor((18-1)/3) = 2 + 5 = 7, but we want 8 at 18+)
      if (minutesElapsed >= 18) {
        spawnMultiplier = 8;
      } else {
        spawnMultiplier = 2 + Math.floor((minutesElapsed - 1) / 3);
      }
    }
    
    // Spawn multiple monsters based on multiplier
    for (let i = 0; i < spawnMultiplier; i++) {
      // Don't spawn if we've reached max monsters
      if (!this.monsters || !this.monsters.children || !this.monsters.children.entries) {
        this.monsters = this.scene.physics.add.group();
      }
      const aliveMonsters = this.monsters.children.entries.filter(m => m && !m.isDead).length;
      if (aliveMonsters >= this.maxMonsters) {
        return;
      }

      // Get player position
      const playerX = this.player.x;
      const playerY = this.player.y;

      // Spawn at random position around player (off-screen)
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const distance = Phaser.Math.FloatBetween(this.spawnDistance, this.spawnDistance + 200);
      
      const spawnX = playerX + Math.cos(angle) * distance;
      const spawnY = playerY + Math.sin(angle) * distance;

      // Determine monster type based on game time
      const monsterType = this.getMonsterType();

      // Create monster
      const monster = new Monster(this.scene, spawnX, spawnY, monsterType);
      monster.setTarget(this.player);
      
      // PRD3: Balance monster damage (cap at 50)
      if (this.monsterBalancer) {
        this.monsterBalancer.balanceMonster(monster);
      }
      
      // Add to group
      this.monsters.add(monster);
    }
  }
  
  /**
   * Get number of alive monsters
   */
  getAliveMonsterCount() {
    // Safety check: ensure monsters group exists
    if (!this.monsters || !this.monsters.children) {
      return 0;
    }
    return this.monsters.children.entries.filter(m => m && !m.isDead).length;
  }
  
  /**
   * Get spawn timer status
   */
  getSpawnTimerStatus() {
    if (!this.spawnTimer) return 'Not Started';
    if (this.spawnTimer.paused) return 'Paused';
    return 'Running';
  }

  getMonsterType() {
    // Monster type distribution changes over time
    const minutesElapsed = this.gameTime / 60000;
    const rand = Math.random();
    
    if (minutesElapsed > 15) {
      // Late game: more variety
      if (rand < 0.1) return 'boss';
      if (rand < 0.3) return 'tank';
      if (rand < 0.6) return 'fast';
      return 'basic';
    } else if (minutesElapsed > 10) {
      // Mid game: more tanks and fast
      if (rand < 0.2) return 'tank';
      if (rand < 0.5) return 'fast';
      return 'basic';
    } else if (minutesElapsed > 5) {
      // Early-mid game: some fast monsters
      if (rand < 0.3) return 'fast';
      return 'basic';
    } else {
      // Early game: mostly basic
      if (rand < 0.1) return 'fast';
      return 'basic';
    }
  }

  getMonsters() {
    return this.monsters;
  }

  clearAll() {
    if (this.monsters && this.monsters.children && this.monsters.children.entries) {
      this.monsters.children.entries.forEach(monster => {
        if (monster) {
          monster.destroy();
        }
      });
      this.monsters.clear(true, true);
    }
    // Recreate the group if it was destroyed
    if (!this.monsters || !this.monsters.children) {
      this.monsters = this.scene.physics.add.group();
    }
    
    // Reset spawn timer
    if (this.spawnTimer) {
      this.spawnTimer.remove();
      this.spawnTimer = null;
    }
    
    // Reset game time and time manager
    this.gameTime = 0;
    this.lastWaveTime = 0;
    this.lastBurstTime = 0;
    this.lastBossTime = 0;
    this.nextBossInterval = this.getNextBossInterval();
    
    // Reset time manager
    if (this.timeManager) {
      this.timeManager.reset();
    }
    
    // Reset boss phase flag
    this.bossPhaseActive = false;
  }

  // Continuous trickle spawn handler
  handleTrickleSpawn(gameTime) {
    // Trickle spawns are handled by the spawnTimer event
    // This method exists for consistency with the design pattern
    // and can be used for additional trickle spawn logic if needed
  }

  // Wave event: Small wave of monsters every 2 minutes
  triggerWaveEvent() {
    // Don't trigger during boss phase
    if (this.bossPhaseActive) {
      return;
    }
    
    const count = this.waveSpawnCount;
    this.showEventNotification('Wave Incoming!', 0x00ffff, 2000); // Cyan color, 2 seconds
    
    // Spawn wave monsters over a short period (spread out over 2 seconds)
    for (let i = 0; i < count; i++) {
      this.scene.time.delayedCall(i * (2000 / count), () => {
        this.spawnMonster();
      });
    }
    
    // Emit event for potential audio cues
    this.scene.events.emit('waveEvent', { count });
  }

  // Burst event: Large burst of monsters every 5 minutes
  triggerBurstEvent() {
    // Don't trigger during boss phase
    if (this.bossPhaseActive) {
      return;
    }
    
    const count = this.burstSpawnCount;
    this.showEventNotification('Burst Event!', 0xff6600, 3000); // Orange color, 3 seconds
    
    // Spawn burst monsters quickly (spread out over 3 seconds)
    for (let i = 0; i < count; i++) {
      this.scene.time.delayedCall(i * (3000 / count), () => {
        this.spawnMonster();
      });
    }
    
    // Emit event for potential audio cues
    this.scene.events.emit('burstEvent', { count });
  }

  // Boss event: Boss monster at varied intervals
  triggerBossEvent() {
    // Don't trigger during boss phase (this is for regular boss events, not the final boss phase)
    if (this.bossPhaseActive) {
      return;
    }
    
    this.bossEventCount++;
    this.showEventNotification('Boss Approaching!', 0xff0000, 4000); // Red color, 4 seconds
    
    // Spawn boss monster
    const playerX = this.player.x;
    const playerY = this.player.y;
    
    // Spawn boss further away
    const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
    const distance = Phaser.Math.FloatBetween(this.spawnDistance + 200, this.spawnDistance + 400);
    
    const spawnX = playerX + Math.cos(angle) * distance;
    const spawnY = playerY + Math.sin(angle) * distance;
    
    const monster = new Monster(this.scene, spawnX, spawnY, 'boss');
    monster.setTarget(this.player);
    
    // Boss monsters have 750x health (5x more than the previous 150x)
    const baseConfig = getMonsterTypeConfig('boss');
    monster.maxHealth = baseConfig.health * 750;
    monster.health = monster.maxHealth;
    
    // Boss monsters have 5x damage (but will be capped by MonsterBalancer)
    monster.damage = baseConfig.damage * 5;
    
    // PRD3: Balance boss damage (cap at 50)
    this.monsterBalancer.balanceBossDamage(monster);
    
    // Visual indicator: much larger
    monster.setScale(2.0);
    
    this.monsters.add(monster);
    
    // Also spawn regular monsters with the boss - scales with game time
    const minutesElapsed = this.gameTime / 60000;
    const escortCount = Math.floor(10 + minutesElapsed * 5); // Starts at 10, increases by 5 per minute
    for (let i = 0; i < escortCount; i++) {
      this.scene.time.delayedCall(i * 300, () => {
        this.spawnMonster();
      });
    }
    
    // Alternate between wave and burst event with each boss
    // Odd boss events get wave, even boss events get burst
    if (this.bossEventCount % 2 === 1) {
      // Trigger wave event with boss
      this.scene.time.delayedCall(1000, () => {
        this.triggerWaveEvent();
      });
    } else {
      // Trigger burst event with boss
      this.scene.time.delayedCall(1000, () => {
        this.triggerBurstEvent();
      });
    }
    
    // Emit event for potential audio cues
    this.scene.events.emit('bossEvent', { boss: monster });
  }

  // Get next boss interval (randomized between min and max)
  getNextBossInterval() {
    return Phaser.Math.Between(this.bossIntervalMin, this.bossIntervalMax);
  }

  // Handle summon monster event from boss
  handleSummonMonster(data) {
    // Spawn a monster at the specified location
    const monster = new Monster(this.scene, data.x, data.y, data.type || 'basic');
    monster.setTarget(this.player);
    this.monsters.add(monster);
  }

  // Handle monster AOE attack
  handleMonsterAoeAttack(data) {
    // Check if player is in AOE range
    const dx = this.player.x - data.x;
    const dy = this.player.y - data.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance <= data.radius && !this.player.isDead) {
      this.player.takeDamage(data.damage);
    }
  }

  // Show visual notification for events
  showEventNotification(text, color, duration) {
    const { width, height } = this.scene.cameras.main;
    
    // Create background overlay
    const overlay = this.scene.add.rectangle(width / 2, height / 2, width, 100, 0x000000, 0.7);
    overlay.setScrollFactor(0);
    overlay.setDepth(300);
    
    // Create text
    const notificationText = this.scene.add.text(width / 2, height / 2, text, {
      fontSize: '32px',
      fill: `#${color.toString(16).padStart(6, '0')}`,
      fontFamily: 'Arial',
      fontWeight: 'bold',
      stroke: '#000000',
      strokeThickness: 4
    });
    notificationText.setOrigin(0.5);
    notificationText.setScrollFactor(0);
    notificationText.setDepth(301);
    
    // Fade out and destroy
    this.scene.tweens.add({
      targets: [overlay, notificationText],
      alpha: 0,
      duration: duration,
      onComplete: () => {
        overlay.destroy();
        notificationText.destroy();
      }
    });
  }
}

