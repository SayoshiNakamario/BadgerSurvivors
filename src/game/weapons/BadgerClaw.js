import ManualTargetWeapon from './ManualTargetWeapon';
import { WeaponUpgradeTypes } from '../WeaponUpgradeTypes';

/**
 * Badger Claw - Melee attack weapon with electricity/shock effects
 */
export default class BadgerClaw extends ManualTargetWeapon {
  constructor(scene, x, y) {
    super(scene, x, y, 'badger-claw', {
      range: 80, // Close range
      upgradeableProperties: ['damage', 'cooldown', 'range']
    });
    
    // PRD3: Initialize weapon leveling system
    this.level = 1;
    this.maxLevel = 10;
    this.upgrades = new Map();
    this.isEvolved = false;
    
    // Badger Claw specific properties
    this.baseDamage = 25;
    this.baseCooldown = 500; // Base attack cooldown
    this.baseRange = 60; // Base attack area radius
    
    this.damage = this.baseDamage;
    this.cooldown = this.baseCooldown;
    this.range = this.baseRange;
    
    // Attack properties
    this.attackArea = 60; // Base attack area radius
    this.attackCooldown = 500; // Base attack cooldown
    this.shockChance = 0; // Base shock chance (increased with upgrades)
    
    // Evolution properties
    this.enableTripleAttack = false;
    
    // PRD3: Define upgrade paths
    this.defineUpgradePaths();
  }
  
  /**
   * PRD3: Define upgrade paths for Badger Claws
   */
  defineUpgradePaths() {
    return [
      WeaponUpgradeTypes.DAMAGE,
      WeaponUpgradeTypes.ATTACK_AREA,
      WeaponUpgradeTypes.ATTACK_COOLDOWN,
      WeaponUpgradeTypes.SHOCK_CHANCE
    ];
  }
  
  /**
   * PRD3: Get maximum upgrade level for a specific upgrade type
   */
  getMaxUpgradeLevel(upgradeType) {
    // Shock chance has max 6 upgrades (90%), others can go to 10
    if (upgradeType === WeaponUpgradeTypes.SHOCK_CHANCE) {
      return 6;
    }
    return 10;
  }
  
  /**
   * PRD3: Apply weapon-specific upgrade effects
   */
  applyWeaponSpecificUpgrade(upgradeType) {
    const level = this.getUpgradeLevel(upgradeType);
    
    switch(upgradeType) {
      case WeaponUpgradeTypes.DAMAGE:
        // More damage: base 25 + (level * 5)
        this.baseDamage = 25 + (level * 5);
        this.damage = this.baseDamage;
        break;
        
      case WeaponUpgradeTypes.ATTACK_AREA:
        // Increased attack area: base 60 + (level * 10)
        this.attackArea = 60 + (level * 10);
        break;
        
      case WeaponUpgradeTypes.ATTACK_COOLDOWN:
        // Reduced attack cooldown: reduce by 25ms per level
        this.attackCooldown = Math.max(200, 500 - (level * 25));
        this.cooldown = this.attackCooldown;
        break;
        
      case WeaponUpgradeTypes.SHOCK_CHANCE:
        // Shock effect chance: 15% per upgrade, max 90% (6 upgrades)
        this.shockChance = Math.min(90, level * 15);
        break;
    }
  }

  /**
   * Fire in direction (melee attack)
   */
  fireInDirection(playerX, playerY, direction) {
    if (this.isEvolved && this.enableTripleAttack) {
      // Frenzy Claws: Triple attack
      this.tripleAttack(playerX, playerY, direction);
    } else {
      // Normal attack
      this.singleAttack(playerX, playerY, direction);
    }
  }
  
  /**
   * Single melee attack
   */
  singleAttack(playerX, playerY, direction) {
    // Find monsters in attack area (circular area in front of player)
    const monstersInArea = this.findMonstersInArea(playerX, playerY, direction, this.attackArea);
    
    // Apply damage and effects
    monstersInArea.forEach(monster => {
      monster.takeDamage(this.damage);
      
      // Apply shock effect if chance succeeds
      if (this.shockChance > 0 && Math.random() * 100 < this.shockChance) {
        this.applyShockEffect(monster);
      }
    });
    
    // Visual effect
    this.createMeleeAttackEffect(playerX, playerY, direction);
  }
  
  /**
   * PRD3: Triple attack (Frenzy Claws evolution)
   */
  tripleAttack(playerX, playerY, direction) {
    // Calculate angles for three attacks
    const baseAngle = Math.atan2(direction.y, direction.x);
    const angles = [
      baseAngle, // Main attack
      baseAngle - Math.PI / 6, // Left attack (30 degrees)
      baseAngle + Math.PI / 6  // Right attack (30 degrees)
    ];
    
    angles.forEach((angle, index) => {
      const attackDirection = {
        x: Math.cos(angle),
        y: Math.sin(angle)
      };
      
      // Find monsters in area for this attack
      const monstersInArea = this.findMonstersInArea(playerX, playerY, attackDirection, this.attackArea);
      
      // Apply damage and effects
      monstersInArea.forEach(monster => {
        monster.takeDamage(this.damage);
        
        // Each attack has its own chance to trigger shock effect
        if (this.shockChance > 0 && Math.random() * 100 < this.shockChance) {
          this.applyShockEffect(monster);
        }
      });
      
      // Visual effect for each attack
      this.createMeleeAttackEffect(playerX, playerY, attackDirection);
    });
  }

  /**
   * Find monsters in 180-degree arc area in front of player
   */
  findMonstersInArea(centerX, centerY, direction, radius) {
    const monsterSpawner = this.scene.monsterSpawner;
    if (!monsterSpawner) return [];
    
    const monsters = monsterSpawner.getMonsters();
    const monstersInArea = [];
    
    // TWEAK: Adjust this multiplier (currently 0.25) to move attack area closer/farther from player
    // Lower value = closer to player, higher value = farther from player
    const attackDistanceMultiplier = 0.25;
    
    // Calculate attack center (positioned in front of player)
    const attackCenterX = centerX + direction.x * (radius * attackDistanceMultiplier);
    const attackCenterY = centerY + direction.y * (radius * attackDistanceMultiplier);
    
    // Calculate the angle of the attack direction
    const attackAngle = Math.atan2(direction.y, direction.x);
    
    monsters.children.entries.forEach(monster => {
      if (monster && !monster.isDead) {
        const dx = monster.x - attackCenterX;
        const dy = monster.y - attackCenterY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        // Check if within radius
        if (distance <= radius) {
          // Calculate angle from attack center to monster
          const monsterAngle = Math.atan2(dy, dx);
          
          // Calculate angle difference (normalized to -PI to PI)
          let angleDiff = monsterAngle - attackAngle;
          
          // Normalize angle difference to -PI to PI range
          while (angleDiff > Math.PI) angleDiff -= 2 * Math.PI;
          while (angleDiff < -Math.PI) angleDiff += 2 * Math.PI;
          
          // Check if monster is within 180-degree arc (90 degrees on each side)
          // 180 degrees = Math.PI radians, so ±90 degrees = ±Math.PI/2
          if (Math.abs(angleDiff) <= Math.PI / 2) {
            monstersInArea.push(monster);
          }
        }
      }
    });
    
    return monstersInArea;
  }

  /**
   * PRD3: Apply shock effect to monster
   */
  applyShockEffect(target) {
    if (!target || target.isDead || !this.scene) return;
    
    // Mark target as shocked
    target.isShocked = true;
    target.shockDamageMultiplier = 2; // Double damage
    target.shockEndTime = this.scene.time.now + 3000; // 3 seconds
    
    // Visual feedback - electric blue tint
    target.setTint(0x00ffff); // Cyan/electric blue
    
    // Create electric effect visual
    this.createElectricEffect(target.x, target.y);
    
    // Check for shock propagation to touching monsters
    this.propagateShock(target);
    
    // Remove shock effect after duration
    this.scene.time.delayedCall(3000, () => {
      if (target && !target.isDead) {
        target.isShocked = false;
        target.shockDamageMultiplier = 1;
        target.clearTint();
      }
    });
  }
  
  /**
   * PRD3: Propagate shock to monsters touching the shocked target
   */
  propagateShock(shockedMonster) {
    if (!shockedMonster || !this.scene) return;
    
    const monsterSpawner = this.scene.monsterSpawner;
    if (!monsterSpawner) return;
    
    const monsters = monsterSpawner.getMonsters();
    const propagationRadius = 40; // Monsters within this distance get shocked
    
    monsters.children.entries.forEach(monster => {
      if (monster && !monster.isDead && monster !== shockedMonster && !monster.isShocked) {
        const dx = monster.x - shockedMonster.x;
        const dy = monster.y - shockedMonster.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance <= propagationRadius) {
          // Apply shock to touching monster
          this.applyShockEffect(monster);
        }
      }
    });
  }
  
  /**
   * Create electric effect visual
   */
  createElectricEffect(x, y) {
    if (!this.scene) return;
    
    // Create electric spark effect
    const graphics = this.scene.add.graphics();
    graphics.lineStyle(2, 0x00ffff, 1); // Cyan color
    
    // Draw electric sparks
    for (let i = 0; i < 5; i++) {
      const angle = (Math.PI * 2 * i) / 5;
      const length = 10 + Math.random() * 10;
      const endX = x + Math.cos(angle) * length;
      const endY = y + Math.sin(angle) * length;
      graphics.lineBetween(x, y, endX, endY);
    }
    
    graphics.setDepth(8);
    
    // Fade out quickly
    this.scene.tweens.add({
      targets: graphics,
      alpha: 0,
      duration: 200,
      onComplete: () => {
        graphics.destroy();
      }
    });
  }

  /**
   * Create visual melee attack effect (180-degree arc)
   */
  createMeleeAttackEffect(playerX, playerY, direction) {
    // Create 180-degree arc attack area visual
    const graphics = this.scene.add.graphics();
    const color = this.isEvolved ? 0xff00ff : 0xff6600; // Purple for evolved, orange for normal
    graphics.lineStyle(3, color, 1);
    
    // TWEAK: Adjust this multiplier (currently 0.25) to move attack area closer/farther from player
    // Lower value = closer to player, higher value = farther from player
    // Must match the multiplier in findMonstersInArea() for visual to match actual attack area
    const attackDistanceMultiplier = 0.25;
    
    // Calculate attack center
    const attackCenterX = playerX + direction.x * (this.attackArea * attackDistanceMultiplier);
    const attackCenterY = playerY + direction.y * (this.attackArea * attackDistanceMultiplier);
    
    // Calculate the angle of the attack direction
    const attackAngle = Math.atan2(direction.y, direction.x);
    
    // Draw 180-degree arc (90 degrees on each side of the direction)
    // Start angle: attackAngle - 90 degrees (Math.PI/2)
    // End angle: attackAngle + 90 degrees (Math.PI/2)
    const startAngle = attackAngle - Math.PI / 2;
    const endAngle = attackAngle + Math.PI / 2;
    
    graphics.arc(attackCenterX, attackCenterY, this.attackArea, startAngle, endAngle, false);
    graphics.strokePath();
    
    // Draw the two radial lines to complete the arc shape
    const radius = this.attackArea;
    const startX = attackCenterX + Math.cos(startAngle) * radius;
    const startY = attackCenterY + Math.sin(startAngle) * radius;
    const endX = attackCenterX + Math.cos(endAngle) * radius;
    const endY = attackCenterY + Math.sin(endAngle) * radius;
    
    graphics.lineBetween(attackCenterX, attackCenterY, startX, startY);
    graphics.lineBetween(attackCenterX, attackCenterY, endX, endY);
    
    graphics.setDepth(7);
    
    // Fade out
    this.scene.tweens.add({
      targets: graphics,
      alpha: 0,
      duration: 200,
      onComplete: () => {
        graphics.destroy();
      }
    });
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
   * PRD3: Apply evolution effects - transform into Frenzy Claws
   */
  applyEvolutionEffects() {
    // Transform into Frenzy Claws
    this.enableTripleAttack = true; // Enable three simultaneous attacks
  }
  
  /**
   * PRD3: Get evolution name
   */
  getEvolutionName() {
    return 'Frenzy Claws';
  }
  
  /**
   * Get upgrade description for weapon-specific upgrades
   */
  getUpgradeDescription(upgradeType) {
    const currentLevel = this.getUpgradeLevel(upgradeType);
    
    switch(upgradeType) {
      case WeaponUpgradeTypes.DAMAGE:
        return `More damage (Level ${currentLevel + 1})`;
      case WeaponUpgradeTypes.ATTACK_AREA:
        return `Increased attack area (Level ${currentLevel + 1})`;
      case WeaponUpgradeTypes.ATTACK_COOLDOWN:
        return `Reduced attack cooldown (Level ${currentLevel + 1})`;
      case WeaponUpgradeTypes.SHOCK_CHANCE:
        return `Shock effect chance: ${(currentLevel + 1) * 15}% (Level ${currentLevel + 1})`;
      default:
        return super.getUpgradeDescription ? super.getUpgradeDescription(upgradeType) : `Upgrade ${upgradeType}`;
    }
  }
}

