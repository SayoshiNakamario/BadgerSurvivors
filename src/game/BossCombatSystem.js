import Phaser from 'phaser';
import { audioManager } from '../utils/AudioManager';

/**
 * BossCombatSystem - Manages boss combat mechanics
 * Implements pattern-based attacks, multiple phases, and unique movement patterns
 */
export default class BossCombatSystem {
  constructor(boss, scene) {
    this.boss = boss;
    this.scene = scene;
    this.player = null;
    
    // Phase system (based on health percentage)
    this.currentPhase = 1;
    this.phases = [
      { healthPercent: 1.0, name: 'Phase 1: Aggressive', movementPattern: 'orbit', attackPatterns: ['projectile_spread'] },
      { healthPercent: 0.66, name: 'Phase 2: Enraged', movementPattern: 'charge', attackPatterns: ['projectile_rapid', 'projectile_spread'] },
      { healthPercent: 0.33, name: 'Phase 3: Desperate', movementPattern: 'circle', attackPatterns: ['projectile_ring', 'projectile_rapid', 'projectile_spread'] }
    ];
    
    // Pattern cycling for phases with multiple patterns
    this.patternIndex = 0; // Current pattern index within phase
    
    // Movement pattern state
    this.movementState = {
      pattern: 'orbit',
      orbitCenter: { x: 0, y: 0 },
      orbitRadius: 300,
      orbitAngle: 0,
      orbitSpeed: 0.02,
      chargeTarget: null,
      chargeCooldown: 0,
      circleCenter: { x: 0, y: 0 },
      circleRadius: 250,
      circleAngle: 0,
      circleSpeed: 0.03
    };
    
    // Attack pattern state
    this.attackState = {
      pattern: 'projectile_spread',
      patterns: ['projectile_spread'], // Available patterns for current phase
      lastAttackTime: 0,
      attackCooldown: 3000, // 3 seconds base cooldown
      projectileCount: 0,
      ringAttackIndex: 0,
      patternCycleCount: 0 // Count attacks to cycle through patterns
    };
    
    // Projectile tracking
    this.activeProjectiles = [];
    
    // Dialog audio tracking
    this.dialogCooldown = 0; // Cooldown timer for dialog audio
    this.dialogInterval = 10000; // 10 seconds between dialog audio
    this.lastDialogTime = 0; // Last time dialog audio was played
    
    // Update timers
    this.lastUpdateTime = 0;
  }
  
  /**
   * Set the player target
   */
  setPlayer(player) {
    this.player = player;
    if (player) {
      // Initialize movement patterns with player position
      this.movementState.orbitCenter = { x: player.x, y: player.y };
      this.movementState.circleCenter = { x: player.x, y: player.y };
    }
  }
  
  /**
   * Update boss combat system
   */
  update(time, delta) {
    if (!this.boss || this.boss.isDead || !this.player) return;
    
    // Update phase based on health
    this.updatePhase();
    
    // Update movement pattern
    this.updateMovement(time, delta);
    
    // Update attack pattern
    this.updateAttacks(time, delta);
    
    // Update projectiles
    this.updateProjectiles(time, delta);
    
    // Update dialog audio cooldown and play if ready
    this.updateDialogAudio(time, delta);
    
    this.lastUpdateTime = time || 0;
  }
  
  /**
   * Update boss phase based on health percentage
   */
  updatePhase() {
    const healthPercent = this.boss.health / this.boss.maxHealth;
    
    // Find current phase
    let newPhase = 1;
    for (let i = this.phases.length - 1; i >= 0; i--) {
      if (healthPercent <= this.phases[i].healthPercent) {
        newPhase = i + 1;
        break;
      }
    }
    
    // Phase transition
    if (newPhase !== this.currentPhase) {
      const oldPhase = this.currentPhase;
      this.currentPhase = newPhase;
      const phaseData = this.phases[newPhase - 1];
      
      // Update movement and attack patterns
      this.movementState.pattern = phaseData.movementPattern;
      this.attackState.patterns = phaseData.attackPatterns;
      this.attackState.pattern = phaseData.attackPatterns[0]; // Start with first pattern
      this.patternIndex = 0;
      
      // Reset attack cooldowns on phase change
      this.attackState.lastAttackTime = 0;
      this.attackState.projectileCount = 0;
      this.attackState.ringAttackIndex = 0;
      this.attackState.patternCycleCount = 0;
      
      // Reset dialog cooldown on phase change to allow immediate dialog
      this.dialogCooldown = 0;
      this.lastDialogTime = 0;
      
      console.log(`Boss phase transition: ${oldPhase} -> ${newPhase} (${phaseData.name})`);
      console.log(`Available attack patterns: ${phaseData.attackPatterns.join(', ')}`);
      
      // Play dialog audio immediately on phase change
      this.playBossDialogAudio();
      
      // Emit phase change event
      if (this.scene && this.scene.events) {
        this.scene.events.emit('bossPhaseChange', {
          oldPhase,
          newPhase,
          phaseData
        });
      }
    }
  }
  
  /**
   * Update movement pattern
   */
  updateMovement(time, delta) {
    if (!this.player) return;
    
    const dx = this.player.x - this.boss.x;
    const dy = this.player.y - this.boss.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    let targetX = this.boss.x;
    let targetY = this.boss.y;
    let velocityX = 0;
    let velocityY = 0;
    
    switch (this.movementState.pattern) {
      case 'orbit':
        // Orbit around player at a distance
        this.movementState.orbitCenter.x = this.player.x;
        this.movementState.orbitCenter.y = this.player.y;
        this.movementState.orbitAngle += this.movementState.orbitSpeed;
        
        targetX = this.movementState.orbitCenter.x + Math.cos(this.movementState.orbitAngle) * this.movementState.orbitRadius;
        targetY = this.movementState.orbitCenter.y + Math.sin(this.movementState.orbitAngle) * this.movementState.orbitRadius;
        
        // Move towards orbit position
        const orbitDx = targetX - this.boss.x;
        const orbitDy = targetY - this.boss.y;
        const orbitDist = Math.sqrt(orbitDx * orbitDx + orbitDy * orbitDy);
        
        if (orbitDist > 10) {
          velocityX = (orbitDx / orbitDist) * this.boss.speed * 0.8; // Slightly slower for smoother orbit
          velocityY = (orbitDy / orbitDist) * this.boss.speed * 0.8;
        }
        break;
        
      case 'charge':
        // Charge at player, then retreat (faster in phase 2)
        const chargeSpeedMultiplier = this.currentPhase === 2 ? 2.2 : 1.5; // Faster in phase 2
        const retreatSpeedMultiplier = this.currentPhase === 2 ? 0.8 : 0.6; // Faster retreat in phase 2
        
        if (this.movementState.chargeCooldown <= 0) {
          // Charge phase
          if (distance > 150) {
            velocityX = (dx / distance) * this.boss.speed * chargeSpeedMultiplier;
            velocityY = (dy / distance) * this.boss.speed * chargeSpeedMultiplier;
          } else {
            // Close enough, start retreat cooldown
            this.movementState.chargeCooldown = 2000; // 2 second retreat
          }
        } else {
          // Retreat phase
          velocityX = -(dx / distance) * this.boss.speed * retreatSpeedMultiplier;
          velocityY = -(dy / distance) * this.boss.speed * retreatSpeedMultiplier;
          this.movementState.chargeCooldown -= delta;
        }
        break;
        
      case 'circle':
        // Circle around player (faster and more erratic in phase 3)
        this.movementState.circleCenter.x = this.player.x;
        this.movementState.circleCenter.y = this.player.y;
        
        // Erratic movement: vary circle speed and add random offsets
        let circleSpeedMultiplier = 1.0;
        let speedMultiplier = 1.0;
        let erraticOffsetX = 0;
        let erraticOffsetY = 0;
        
        if (this.currentPhase === 3) {
          // Phase 3: Faster and more erratic
          circleSpeedMultiplier = 1.8; // Faster circling
          speedMultiplier = 1.5; // Faster movement speed
          
          // Add random erratic movement (changes every 200ms)
          const erraticTime = Math.floor((time || this.lastUpdateTime) / 200);
          const erraticSeed = erraticTime % 8; // Cycle through 8 positions
          const erraticAngle = (erraticSeed / 8) * Math.PI * 2;
          const erraticRadius = 30; // Random offset radius
          erraticOffsetX = Math.cos(erraticAngle) * erraticRadius;
          erraticOffsetY = Math.sin(erraticAngle) * erraticRadius;
        }
        
        this.movementState.circleAngle += this.movementState.circleSpeed * circleSpeedMultiplier;
        
        targetX = this.movementState.circleCenter.x + Math.cos(this.movementState.circleAngle) * this.movementState.circleRadius + erraticOffsetX;
        targetY = this.movementState.circleCenter.y + Math.sin(this.movementState.circleAngle) * this.movementState.circleRadius + erraticOffsetY;
        
        // Move towards circle position
        const circleDx = targetX - this.boss.x;
        const circleDy = targetY - this.boss.y;
        const circleDist = Math.sqrt(circleDx * circleDx + circleDy * circleDy);
        
        if (circleDist > 10) {
          velocityX = (circleDx / circleDist) * this.boss.speed * speedMultiplier;
          velocityY = (circleDy / circleDist) * this.boss.speed * speedMultiplier;
        }
        break;
        
      default:
        // Fallback to basic chase
        if (distance > 0) {
          velocityX = (dx / distance) * this.boss.speed * 0.5; // Slower than normal monsters
          velocityY = (dy / distance) * this.boss.speed * 0.5;
        }
    }
    
    // Apply velocity
    this.boss.setVelocity(velocityX, velocityY);
  }
  
  /**
   * Update attack patterns
   */
  updateAttacks(time, delta) {
    if (!this.player) return;
    
    const currentTime = time || this.lastUpdateTime;
    const timeSinceLastAttack = currentTime - this.attackState.lastAttackTime;
    
    // Phase-specific attack cooldowns (more aggressive)
    let attackCooldown = this.attackState.attackCooldown;
    if (this.currentPhase === 2) {
      attackCooldown *= 0.4; // Much faster attacks in phase 2 (was 0.7)
    } else if (this.currentPhase === 3) {
      attackCooldown *= 0.25; // Very fast in phase 3 (was 0.5)
    }
    
    if (timeSinceLastAttack < attackCooldown) {
      return; // Still on cooldown
    }
    
    // Cycle through patterns if phase has multiple patterns
    if (this.attackState.patterns.length > 1) {
      // Cycle pattern every attack
      this.patternIndex = this.attackState.patternCycleCount % this.attackState.patterns.length;
      this.attackState.pattern = this.attackState.patterns[this.patternIndex];
      this.attackState.patternCycleCount++;
    }
    
    // Execute attack based on current pattern
    switch (this.attackState.pattern) {
      case 'projectile_spread':
        this.executeProjectileSpreadAttack();
        break;
        
      case 'projectile_rapid':
        this.executeProjectileRapidAttack();
        break;
        
      case 'projectile_ring':
        this.executeProjectileRingAttack();
        break;
    }
    
    this.attackState.lastAttackTime = currentTime;
  }
  
  /**
   * Execute projectile spread attack pattern (Phase 1)
   */
  executeProjectileSpreadAttack() {
    // Fire projectiles in a spread pattern towards player
    // More projectiles in later phases
    let projectileCount = 5;
    let spreadAngle = Math.PI / 3; // 60 degree spread
    let speed = 200;
    
    if (this.currentPhase === 2) {
      projectileCount = 7; // More projectiles in phase 2
      spreadAngle = Math.PI / 2; // Wider spread
      speed = 220;
    } else if (this.currentPhase === 3) {
      projectileCount = 9; // Even more projectiles in phase 3
      spreadAngle = Math.PI * 0.7; // Very wide spread
      speed = 240;
    }
    
    const dx = this.player.x - this.boss.x;
    const dy = this.player.y - this.boss.y;
    const baseAngle = Math.atan2(dy, dx);
    
    for (let i = 0; i < projectileCount; i++) {
      const angle = baseAngle + (i - (projectileCount - 1) / 2) * (spreadAngle / (projectileCount - 1));
      this.createProjectile(angle, speed);
    }
    
    this.attackState.projectileCount++;
  }
  
  /**
   * Execute rapid projectile attack pattern (Phase 2)
   */
  executeProjectileRapidAttack() {
    // Rapid fire projectiles directly at player
    // More aggressive in later phases
    let projectileCount = 3;
    let delayBetween = 200;
    let speed = 250;
    
    if (this.currentPhase === 2) {
      projectileCount = 5; // More projectiles in phase 2
      delayBetween = 150; // Faster bursts
      speed = 270;
    } else if (this.currentPhase === 3) {
      projectileCount = 7; // Even more projectiles in phase 3
      delayBetween = 100; // Very fast bursts
      speed = 290;
    }
    
    const dx = this.player.x - this.boss.x;
    const dy = this.player.y - this.boss.y;
    const angle = Math.atan2(dy, dx);
    
    for (let i = 0; i < projectileCount; i++) {
      const delay = i * delayBetween; // Stagger projectiles
      this.scene.time.delayedCall(delay, () => {
        this.createProjectile(angle, speed);
      });
    }
    
    this.attackState.projectileCount++;
  }
  
  /**
   * Execute projectile ring attack pattern (Phase 3)
   */
  executeProjectileRingAttack() {
    // Fire projectiles in all directions (ring pattern)
    // More projectiles in phase 3
    let projectileCount = 8;
    let speed = 180;
    
    if (this.currentPhase === 3) {
      projectileCount = 12; // More projectiles in phase 3
      speed = 200; // Faster projectiles
    }
    
    const angleStep = (Math.PI * 2) / projectileCount;
    
    for (let i = 0; i < projectileCount; i++) {
      const angle = i * angleStep;
      this.createProjectile(angle, speed);
    }
    
    this.attackState.ringAttackIndex++;
  }
  
  /**
   * Create a projectile with visible circle
   */
  createProjectile(angle, speed) {
    const projectileRadius = 15;
    const projectileX = this.boss.x;
    const projectileY = this.boss.y;
    
    // Create visible circle for projectile
    const projectile = this.scene.add.circle(projectileX, projectileY, projectileRadius, 0xff0000, 0.8);
    projectile.setStrokeStyle(2, 0xffffff, 1);
    projectile.setDepth(10);
    
    // Add physics body
    this.scene.physics.add.existing(projectile);
    projectile.body.setCircle(projectileRadius);
    projectile.body.setVelocity(
      Math.cos(angle) * speed,
      Math.sin(angle) * speed
    );
    
    // Store projectile data
    const projectileData = {
      circle: projectile,
      damage: this.boss.damage * 0.4, // Projectiles do 40% of boss damage
      lifetime: 5000, // 5 second lifetime
      createdAt: this.scene.time.now
    };
    
    this.activeProjectiles.push(projectileData);
    
    // Clean up projectile after lifetime
    this.scene.time.delayedCall(projectileData.lifetime, () => {
      this.removeProjectile(projectileData);
    });
  }
  
  /**
   * Remove a projectile
   */
  removeProjectile(projectileData) {
    if (!projectileData) return;
    
    if (projectileData.circle && projectileData.circle.active) {
      projectileData.circle.destroy();
    }
    const index = this.activeProjectiles.indexOf(projectileData);
    if (index > -1) {
      this.activeProjectiles.splice(index, 1);
    }
  }
  
  /**
   * Clean up all projectiles (called when boss dies or game restarts)
   */
  cleanupAllProjectiles() {
    for (let i = this.activeProjectiles.length - 1; i >= 0; i--) {
      const projectileData = this.activeProjectiles[i];
      if (projectileData && projectileData.circle && projectileData.circle.active) {
        projectileData.circle.destroy();
      }
    }
    this.activeProjectiles = [];
  }
  
  /**
   * Update projectiles and check collisions
   */
  updateProjectiles(time, delta) {
    if (!this.player) return;
    
    // Check each projectile for collision with player
    for (let i = this.activeProjectiles.length - 1; i >= 0; i--) {
      const projectileData = this.activeProjectiles[i];
      
      // Skip if projectileData is undefined or invalid
      if (!projectileData) {
        this.activeProjectiles.splice(i, 1);
        continue;
      }
      
      const projectile = projectileData.circle;
      
      if (!projectile || !projectile.active) {
        this.activeProjectiles.splice(i, 1);
        continue;
      }
      
      // Check if projectile hit player
      const dx = this.player.x - projectile.x;
      const dy = this.player.y - projectile.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      if (distance < projectileData.circle.radius + (this.player.body ? this.player.body.width / 2 : 25)) {
        // Hit player
        if (!this.player.isDead) {
          this.player.takeDamage(projectileData.damage);
        }
        this.removeProjectile(projectileData);
        continue;
      }
      
      // Check if projectile is out of bounds (world is 2000x2000)
      if (projectile.x < -100 || projectile.x > 2100 || projectile.y < -100 || projectile.y > 2100) {
        this.removeProjectile(projectileData);
        continue;
      }
    }
  }
  
  /**
   * Update dialog audio cooldown and play if ready
   */
  updateDialogAudio(time, delta) {
    if (!this.scene || !this.scene.sound) return;
    
    const currentTime = time || this.lastUpdateTime;
    
    // Update cooldown
    if (this.dialogCooldown > 0) {
      this.dialogCooldown -= delta;
      return;
    }
    
    // Check if enough time has passed since last dialog
    const timeSinceLastDialog = currentTime - this.lastDialogTime;
    if (timeSinceLastDialog >= this.dialogInterval) {
      this.playBossDialogAudio();
      this.lastDialogTime = currentTime;
      this.dialogCooldown = this.dialogInterval; // Reset cooldown
    }
  }
  
  /**
   * Play boss dialog audio based on current phase
   */
  playBossDialogAudio() {
    if (!this.scene || !this.scene.sound || !this.boss || this.boss.isDead) {
      return;
    }
    
    // Get phase-specific audio keys
    const phaseAudioKeys = this.getPhaseAudioKeys();
    
    if (phaseAudioKeys.length === 0) {
      console.warn('No dialog audio keys available for current phase');
      return;
    }
    
    // Select random audio from current phase
    const randomKey = phaseAudioKeys[Math.floor(Math.random() * phaseAudioKeys.length)];
    
    // Check if audio exists in cache
    if (!this.scene.cache.audio || !this.scene.cache.audio.exists(randomKey)) {
      console.warn(`Boss dialog audio "${randomKey}" not loaded - placeholder file may be missing`);
      return;
    }
    
    // Play audio with dialog volume
    try {
      const dialogVol = audioManager.getDialogVolume();
      const dialogSound = this.scene.sound.add(randomKey, { 
        volume: dialogVol,
        loop: false 
      });
      dialogSound.play();
      console.log(`Playing boss dialog audio: ${randomKey} (Phase ${this.currentPhase}) at ${Math.round(dialogVol * 100)}% volume`);
    } catch (err) {
      console.warn('Could not play boss dialog audio:', err);
    }
  }
  
  /**
   * Get audio keys for current phase
   */
  getPhaseAudioKeys() {
    const phaseAudioMap = {
      1: ['boss_dialog_phase1_1', 'boss_dialog_phase1_2', 'boss_dialog_phase1_3'],
      2: ['boss_dialog_phase2_1', 'boss_dialog_phase2_2', 'boss_dialog_phase2_3'],
      3: ['boss_dialog_phase3_1', 'boss_dialog_phase3_2', 'boss_dialog_phase3_3']
    };
    
    return phaseAudioMap[this.currentPhase] || [];
  }
  
  /**
   * Get current phase information
   */
  getCurrentPhase() {
    return {
      phase: this.currentPhase,
      phaseData: this.phases[this.currentPhase - 1],
      healthPercent: this.boss.health / this.boss.maxHealth
    };
  }
}

