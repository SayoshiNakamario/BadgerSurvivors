import Weapon from '../Weapon';
import { WeaponUpgradeTypes } from '../WeaponUpgradeTypes';

/**
 * Burrow Burst - Player tunnels underground and creates shockwave, activated with 'E' key
 */
export default class BurrowBurst extends Weapon {
  constructor(scene, x, y) {
    super(scene, x, y, 'burrow-burst');
    
    // PRD3: Initialize weapon leveling system
    this.level = 1;
    this.maxLevel = 10;
    this.upgrades = new Map();
    this.isEvolved = false;
    
    // Burrow Burst specific properties
    this.baseDamage = 40;
    this.baseCooldown = 20000; // 20 seconds cooldown
    this.baseRange = 0; // Not applicable
    
    this.damage = this.baseDamage;
    this.cooldown = this.baseCooldown;
    
    // Burrow properties
    this.damageRadius = 100; // Base damage radius
    this.maxTunnelDistance = 300; // Base max tunnel distance
    this.tunnelDuration = 500; // 0.5 seconds tunneling
    this.shockwaveRadius = 120; // Shockwave radius
    
    // State tracking
    this.isTunneling = false;
    this.tunnelStartTime = 0;
    this.tunnelStartPos = null;
    this.tunnelEndPos = null;
    this.lastActivationTime = 0;
    this.cooldownRemaining = 0;
    
    // Evolution properties
    this.enableBoulderSpawn = false;
    
    // PRD3: Define upgrade paths
    this.defineUpgradePaths();
    
    // Setup input handling
    this.setupInputHandling();
    
    // Visual appearance
    this.setVisible(false); // Weapon sprite is invisible
  }
  
  /**
   * PRD3: Define upgrade paths for Burrow Burst
   */
  defineUpgradePaths() {
    return [
      WeaponUpgradeTypes.DAMAGE_RADIUS,
      WeaponUpgradeTypes.TUNNEL_DISTANCE,
      WeaponUpgradeTypes.BURST_COOLDOWN
    ];
  }
  
  /**
   * PRD3: Get maximum upgrade level for a specific upgrade type
   */
  getMaxUpgradeLevel(upgradeType) {
    // Cooldown has max 3 upgrades, others can go to 10
    if (upgradeType === WeaponUpgradeTypes.BURST_COOLDOWN) {
      return 3;
    }
    return 10;
  }
  
  /**
   * PRD3: Apply weapon-specific upgrade effects
   */
  applyWeaponSpecificUpgrade(upgradeType) {
    const level = this.getUpgradeLevel(upgradeType);
    
    switch(upgradeType) {
      case WeaponUpgradeTypes.DAMAGE_RADIUS:
        // Bigger damage radius: base 100 + (level * 20)
        this.damageRadius = 100 + (level * 20);
        this.shockwaveRadius = this.damageRadius * 1.2; // Shockwave slightly larger
        break;
        
      case WeaponUpgradeTypes.TUNNEL_DISTANCE:
        // Longer max tunnel distance: base 300 + (level * 50)
        this.maxTunnelDistance = 300 + (level * 50);
        break;
        
      case WeaponUpgradeTypes.BURST_COOLDOWN:
        // Faster cooldown: reduce by 3 seconds per level, max 3 upgrades
        if (level <= 3) {
          this.cooldown = Math.max(11000, this.baseCooldown - (level * 3000)); // Minimum 11 seconds
        }
        break;
    }
  }
  
  /**
   * Setup input handling for 'E' key
   */
  setupInputHandling() {
    if (!this.scene || !this.scene.input) return;
    
    // Listen for 'E' key press
    this.scene.input.keyboard.on('keydown-E', () => {
      this.handleActivation();
    });
  }
  
  /**
   * Handle activation (E key press)
   */
  handleActivation() {
    if (!this.scene || !this.scene.player || this.scene.player.isDead) return;
    if (this.isTunneling) return; // Already tunneling
    
    // Check cooldown
    const currentTime = this.scene.time.now;
    if (currentTime - this.lastActivationTime < this.cooldown) {
      // Still on cooldown
      return;
    }
    
    // Update last activation time for cooldown tracking
    this.lastActivationTime = currentTime;
    
    // Get mouse position for tunnel direction
    const pointer = this.scene.input.activePointer;
    let mouseX, mouseY;
    
    if (pointer && this.scene.cameras && this.scene.cameras.main) {
      // Use camera to convert screen to world coordinates
      const worldPoint = this.scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
      mouseX = worldPoint.x;
      mouseY = worldPoint.y;
    } else {
      // Fallback
      mouseX = pointer?.worldX || this.scene.player.x;
      mouseY = pointer?.worldY || this.scene.player.y;
    }
    
    this.activateBurrow(mouseX, mouseY);
  }
  
  /**
   * Activate burrow ability
   */
  activateBurrow(mouseX, mouseY) {
    if (!this.scene || !this.scene.player || this.scene.player.isDead) return;
    
    const playerX = this.scene.player.x;
    const playerY = this.scene.player.y;
    
    // Calculate tunnel direction
    const dx = mouseX - playerX;
    const dy = mouseY - playerY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance === 0) return;
    
    // Normalize direction
    const directionX = dx / distance;
    const directionY = dy / distance;
    
    // Calculate tunnel destination (limited by maxTunnelDistance)
    const tunnelDistance = Math.min(distance, this.maxTunnelDistance);
    const tunnelEndX = playerX + directionX * tunnelDistance;
    const tunnelEndY = playerY + directionY * tunnelDistance;
    
    // Store tunnel positions
    this.tunnelStartPos = { x: playerX, y: playerY };
    this.tunnelEndPos = { x: tunnelEndX, y: tunnelEndY };
    this.tunnelStartTime = this.scene.time.now;
    this.isTunneling = true;
    
    // Make player invulnerable during tunneling
    if (this.scene.player) {
      this.scene.player.isInvulnerable = true;
      this.scene.player.setAlpha(0.3); // Make player semi-transparent during tunnel
    }
    
    // Create tunneling visual effect
    this.createTunnelingEffect(playerX, playerY);
    
    // Schedule tunnel completion
    this.scene.time.delayedCall(this.tunnelDuration, () => {
      this.completeTunnel();
    });
  }
  
  /**
   * Complete tunnel and create shockwave
   */
  completeTunnel() {
    if (!this.scene || !this.scene.player) return;
    
    this.isTunneling = false;
    
    // Calculate halfway point for shockwave
    const halfwayX = (this.tunnelStartPos.x + this.tunnelEndPos.x) / 2;
    const halfwayY = (this.tunnelStartPos.y + this.tunnelEndPos.y) / 2;
    
    // Move player to destination (both sprite and physics body)
    this.scene.player.x = this.tunnelEndPos.x;
    this.scene.player.y = this.tunnelEndPos.y;
    if (this.scene.player.body) {
      this.scene.player.body.x = this.tunnelEndPos.x;
      this.scene.player.body.y = this.tunnelEndPos.y;
    }
    
    // Restore player visibility and invulnerability
    if (this.scene.player) {
      this.scene.player.setAlpha(1.0);
      this.scene.player.isInvulnerable = false;
    }
    
    // Create shockwave at halfway point
    this.createShockwave(halfwayX, halfwayY);
    
    // PRD3: Spawn boulders if evolved (Tunnel Tyrant)
    if (this.isEvolved && this.enableBoulderSpawn) {
      this.spawnBoulders(this.tunnelEndPos.x, this.tunnelEndPos.y);
    }
    
    // Start cooldown
    this.lastActivationTime = this.scene.time.now;
  }
  
  /**
   * Create shockwave effect
   */
  createShockwave(x, y) {
    if (!this.scene) return;
    
    // Find monsters in shockwave radius
    const monsterSpawner = this.scene.monsterSpawner;
    if (!monsterSpawner) return;
    
    const monsters = monsterSpawner.getMonsters();
    if (!monsters || !monsters.children) return;
    
    monsters.children.entries.forEach(monster => {
      if (monster && !monster.isDead) {
        const dx = monster.x - x;
        const dy = monster.y - y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance <= this.shockwaveRadius) {
          monster.takeDamage(this.damage);
        }
      }
    });
    
    // Create visual shockwave effect
    const shockwave = this.scene.add.circle(x, y, 0, 0x654321, 0.5);
    shockwave.setDepth(6);
    shockwave.setStrokeStyle(3, 0x8B4513);
    
    // Animate shockwave expanding
    this.scene.tweens.add({
      targets: shockwave,
      radius: this.shockwaveRadius,
      alpha: 0,
      duration: 400,
      ease: 'Power2',
      onComplete: () => {
        shockwave.destroy();
      }
    });
  }
  
  /**
   * Create tunneling visual effect
   */
  createTunnelingEffect(x, y) {
    if (!this.scene) return;
    
    // Create dust cloud effect at start position
    for (let i = 0; i < 10; i++) {
      const angle = (Math.PI * 2 * i) / 10;
      const distance = 20 + Math.random() * 20;
      const particle = this.scene.add.circle(x, y, 3, 0x8B4513, 0.8);
      particle.setDepth(5);
      
      this.scene.tweens.add({
        targets: particle,
        x: x + Math.cos(angle) * distance,
        y: y + Math.sin(angle) * distance,
        alpha: 0,
        scale: 0,
        duration: 300,
        ease: 'Power2',
        onComplete: () => {
          particle.destroy();
        }
      });
    }
    
    // Create tunnel path visual (line from start to end)
    const graphics = this.scene.add.graphics();
    graphics.lineStyle(2, 0x654321, 0.5);
    graphics.lineBetween(
      this.tunnelStartPos.x,
      this.tunnelStartPos.y,
      this.tunnelEndPos.x,
      this.tunnelEndPos.y
    );
    graphics.setDepth(4);
    
    // Fade out tunnel path
    this.scene.tweens.add({
      targets: graphics,
      alpha: 0,
      duration: this.tunnelDuration,
      onComplete: () => {
        graphics.destroy();
      }
    });
  }
  
  /**
   * PRD3: Spawn boulders on emergence (Tunnel Tyrant evolution)
   */
  spawnBoulders(x, y) {
    if (!this.scene) return;
    
    // Spawn 12 boulders in all clock-hour directions
    const boulderCount = 12;
    
    for (let i = 0; i < boulderCount; i++) {
      // Calculate angle for each boulder (12 o'clock = 0°, 1 o'clock = 30°, etc.)
      const angle = (i / boulderCount) * Math.PI * 2 - Math.PI / 2; // Start at 12 o'clock
      const direction = {
        x: Math.cos(angle),
        y: Math.sin(angle)
      };
      
      // Create boulder projectile
      const boulder = this.scene.add.circle(x, y, 15, 0x8B4513, 1);
      boulder.setDepth(7);
      
      // Add physics
      this.scene.physics.add.existing(boulder);
      boulder.body.setCircle(15);
      
      // Set velocity
      const boulderSpeed = 250;
      boulder.body.setVelocity(
        direction.x * boulderSpeed,
        direction.y * boulderSpeed
      );
      
      // Store boulder state
      boulder.damage = this.damage * 0.5; // 50% of burrow damage
      boulder.pierce = 2;
      boulder.hitMonsters = new Set();
      boulder.lifespan = 3000; // 3 seconds
      boulder.spawnTime = this.scene.time.now;
      boulder.direction = direction;
      boulder.speed = boulderSpeed;
      
      // Track and update boulder
      this.scene.time.addEvent({
        delay: 16, // ~60fps
        callback: () => {
          if (!boulder || !boulder.active) return;
          
          // Check collisions with monsters
          const monsterSpawner = this.scene.monsterSpawner;
          if (monsterSpawner) {
            const monsters = monsterSpawner.getMonsters();
            if (monsters && monsters.children) {
              monsters.children.entries.forEach(monster => {
                if (monster && !monster.isDead && !boulder.hitMonsters.has(monster)) {
                  if (this.scene.physics.overlap(boulder, monster)) {
                    monster.takeDamage(boulder.damage);
                    boulder.hitMonsters.add(monster);
                    
                    if (boulder.hitMonsters.size > boulder.pierce) {
                      boulder.destroy();
                      return;
                    }
                  }
                }
              });
            }
          }
          
          // Check lifespan
          if (this.scene.time.now - boulder.spawnTime > boulder.lifespan) {
            boulder.destroy();
          }
        },
        repeat: Math.floor(boulder.lifespan / 16)
      });
    }
  }
  
  /**
   * Update burrow burst weapon
   */
  update(time, delta) {
    // Update cooldown display if needed
    const timeSinceActivation = time - this.lastActivationTime;
    this.cooldownRemaining = Math.max(0, this.cooldown - timeSinceActivation);
    
    // Update tunneling animation if active
    if (this.isTunneling && this.scene && this.scene.player) {
      const elapsed = time - this.tunnelStartTime;
      const progress = Math.min(1, elapsed / this.tunnelDuration);
      
      // Interpolate player position during tunnel (visual only, actual movement happens at end)
      if (this.tunnelStartPos && this.tunnelEndPos) {
        const currentX = this.tunnelStartPos.x + (this.tunnelEndPos.x - this.tunnelStartPos.x) * progress;
        const currentY = this.tunnelStartPos.y + (this.tunnelEndPos.y - this.tunnelStartPos.y) * progress;
        
        // Update player visual position (but keep physics body at start until tunnel completes)
        // This creates a smooth visual tunneling effect
      }
    }
  }
  
  /**
   * PRD3: Apply upgrade effects (includes PRD3 level-based damage)
   */
  applyUpgradeEffects(upgradeType = null) {
    // Call parent to apply level-based damage
    super.applyUpgradeEffects(upgradeType);
    
    // Apply weapon-specific upgrades
    if (upgradeType) {
      this.applyWeaponSpecificUpgrade(upgradeType);
    } else {
      // Apply all upgrades
      this.defineUpgradePaths().forEach(path => {
        if (this.getUpgradeLevel(path) > 0) {
          this.applyWeaponSpecificUpgrade(path);
        }
      });
    }
  }
  
  /**
   * PRD3: Apply evolution effects - transform into Tunnel Tyrant
   */
  applyEvolutionEffects() {
    // Transform into Tunnel Tyrant
    this.enableBoulderSpawn = true; // Enable boulder spawning on emergence
  }
  
  /**
   * PRD3: Get evolution name
   */
  getEvolutionName() {
    return 'Tunnel Tyrant';
  }
  
  /**
   * Get upgrade description for weapon-specific upgrades
   */
  getUpgradeDescription(upgradeType) {
    const currentLevel = this.getUpgradeLevel(upgradeType);
    
    switch(upgradeType) {
      case WeaponUpgradeTypes.DAMAGE_RADIUS:
        return `Bigger damage radius (+20 per upgrade) (Level ${currentLevel + 1})`;
      case WeaponUpgradeTypes.TUNNEL_DISTANCE:
        return `Longer tunnel distance (+50 per upgrade) (Level ${currentLevel + 1})`;
      case WeaponUpgradeTypes.BURST_COOLDOWN:
        return `Faster cooldown (-3s per upgrade, max 3 upgrades) (Level ${currentLevel + 1})`;
      default:
        return super.getUpgradeDescription ? super.getUpgradeDescription(upgradeType) : `Upgrade ${upgradeType}`;
    }
  }
  
  /**
   * Cleanup when weapon is destroyed
   */
  destroy() {
    // Restore player state if tunneling
    if (this.isTunneling && this.scene && this.scene.player) {
      this.scene.player.setAlpha(1.0);
      this.scene.player.isInvulnerable = false;
    }
    
    // Remove input listener
    if (this.scene && this.scene.input && this.scene.input.keyboard) {
      this.scene.input.keyboard.off('keydown-E');
    }
    
    super.destroy();
  }
}

