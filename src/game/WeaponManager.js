import Phaser from 'phaser';
import Weapon from './Weapon';
import PowerUpService from './PowerUpService';
import BadgerBolt from './weapons/BadgerBolt';
import BadgerClaw from './weapons/BadgerClaw';
import BadgerBeam from './weapons/BadgerBeam';
import BadgerDen from './weapons/BadgerDen';
import BadgerBoomerang from './weapons/BadgerBoomerang';
import BadgerGrenade from './weapons/BadgerGrenade';
import DirtBlaster from './weapons/DirtBlaster';
import BerrySwarm from './weapons/BerrySwarm';
import HoneySplash from './weapons/HoneySplash';
import BeetleBrigade from './weapons/BeetleBrigade';
import BoulderRoll from './weapons/BoulderRoll';
import BurrowBurst from './weapons/BurrowBurst';
import MushroomMines from './weapons/MushroomMines';
import BadgerRoar from './weapons/BadgerRoar';
import StickJavelin from './weapons/StickJavelin';
import EvolutionManager from './EvolutionManager';

export default class WeaponManager {
  constructor(scene, player) {
    this.scene = scene;
    this.player = player;
    this.weapons = [];
    this.weaponGroup = scene.physics.add.group();
    this.availableWeaponTypes = ['basic']; // Start with basic weapon
    this.maxWeapons = 6; // Maximum number of weapons player can have
    this.paused = false; // PRD3: Pause flag for upgrade UI
    
    // PRD3: Initialize evolution manager
    this.evolutionManager = new EvolutionManager(scene);
  }

  addWeapon(weaponType) {
    if (this.weapons.length >= this.maxWeapons) {
      console.log('Maximum weapons reached');
      return false;
    }

    // Check if player already has this weapon type
    const existingWeapon = this.weapons.find(w => w.weaponType === weaponType);
    if (existingWeapon) {
      // Upgrade existing weapon instead
      this.upgradeWeapon(existingWeapon);
      return true;
    }

    // Create new weapon based on type
    let weapon;
    switch(weaponType) {
      case 'badger-bolt':
        weapon = new BadgerBolt(this.scene, -1000, -1000);
        break;
      case 'badger-claw':
        weapon = new BadgerClaw(this.scene, -1000, -1000);
        break;
      case 'badger-beam':
        weapon = new BadgerBeam(this.scene, -1000, -1000);
        break;
      case 'badger-den':
        weapon = new BadgerDen(this.scene, -1000, -1000);
        break;
      case 'badger-boomerang':
        weapon = new BadgerBoomerang(this.scene, -1000, -1000);
        break;
      case 'badger-grenade':
        weapon = new BadgerGrenade(this.scene, -1000, -1000);
        break;
      case 'dirt-blaster':
        weapon = new DirtBlaster(this.scene, -1000, -1000);
        break;
      case 'berry-swarm':
        weapon = new BerrySwarm(this.scene, -1000, -1000);
        break;
      case 'honey-splash':
        weapon = new HoneySplash(this.scene, -1000, -1000);
        break;
      case 'beetle-brigade':
        weapon = new BeetleBrigade(this.scene, -1000, -1000);
        // Set summon manager reference if available
        if (this.scene.summonManager) {
          weapon.setSummonManager(this.scene.summonManager);
        }
        break;
      case 'boulder-roll':
        weapon = new BoulderRoll(this.scene, -1000, -1000);
        break;
      case 'burrow-burst':
        weapon = new BurrowBurst(this.scene, -1000, -1000);
        break;
      case 'mushroom-mines':
        weapon = new MushroomMines(this.scene, -1000, -1000);
        break;
      case 'badger-roar':
        weapon = new BadgerRoar(this.scene, -1000, -1000);
        break;
      case 'stick-javelin':
        weapon = new StickJavelin(this.scene, -1000, -1000);
        break;
      default:
        weapon = new Weapon(this.scene, -1000, -1000, weaponType);
    }
    
    weapon.setOwner(this.player);
    weapon.weaponType = weaponType; // Ensure weaponType is set
    
    // PRD3: Set summon manager reference if weapon needs it
    if (weapon.setSummonManager && this.scene.summonManager) {
      weapon.setSummonManager(this.scene.summonManager);
    }
    
    // PRD3: Register weapon with evolution manager
    if (this.evolutionManager) {
      this.evolutionManager.registerWeapon(weapon);
    }
    
    this.weapons.push(weapon);
    
    // Only add to physics group if it's not an AOE weapon
    // AOE weapons don't need physics and shouldn't be in the physics group
    if (!weapon.radius) {
      this.weaponGroup.add(weapon);
    }
    
    // Apply power-ups to new weapon
    this.applyPowerUps();
    
    // Trigger UI update immediately
    if (this.scene && this.scene.updateWeaponItemDisplay) {
      this.scene.updateWeaponItemDisplay();
    }
    
    console.log('Added weapon:', weaponType);
    return true;
  }

  upgradeWeapon(weapon) {
    // Upgrade base values so power-ups are applied correctly
    if (weapon.baseDamage !== undefined) {
      weapon.baseDamage = Math.floor(weapon.baseDamage * 1.2);
    } else {
      weapon.baseDamage = Math.floor(weapon.damage * 1.2);
    }
    
    if (weapon.baseRange !== undefined) {
      weapon.baseRange = Math.floor(weapon.baseRange * 1.1);
    } else {
      weapon.baseRange = Math.floor(weapon.range * 1.1);
    }
    
    if (weapon.baseCooldown !== undefined) {
      weapon.baseCooldown = Math.max(200, Math.floor(weapon.baseCooldown * 0.9));
    } else {
      weapon.baseCooldown = Math.max(200, Math.floor(weapon.cooldown * 0.9));
    }
    
    // Reapply power-ups to update current values
    this.applyPowerUps();
    
    // Trigger UI update immediately
    if (this.scene && this.scene.updateWeaponItemDisplay) {
      this.scene.updateWeaponItemDisplay();
    }
    
    console.log('Upgraded weapon:', weapon.weaponType, 'New base damage:', weapon.baseDamage);
  }

  update(time, delta) {
    // PRD3: Update evolution manager (even when paused, to check evolution conditions)
    if (this.evolutionManager) {
      this.evolutionManager.update(time);
    }
    
    // PRD3: Don't update weapons if paused (during upgrade UI)
    if (this.paused) {
      return;
    }
    
    if (!this.player || this.player.isDead) return;

    const playerX = this.player.x;
    const playerY = this.player.y;

    // Update each weapon
    this.weapons.forEach(weapon => {
      // For AOE weapons, keep them centered on the player (even though sprite is invisible)
      if (weapon.radius !== undefined) {
        // Use setPosition to ensure physics body is also updated
        weapon.setPosition(playerX, playerY);
        // Ensure velocity is always zero for AOE weapons
        if (weapon.body) {
          weapon.body.setVelocity(0, 0);
        }
      }
      
      weapon.update(time, delta);
      
      // For traditional weapons (not AOE, AutoTarget, ManualTarget, Boomerang, or Grenade), handle attack pattern
      // Check if weapon handles its own attacks (has fireInDirection, fireAtTarget, activeAreas, radius, boomerangProjectile, or grenades)
      const handlesOwnAttacks = weapon.fireInDirection || weapon.fireAtTarget || weapon.radius || 
                                weapon.activeAreas || weapon.boomerangProjectile || weapon.grenades;
      
      if (!handlesOwnAttacks && weapon.canAttack && weapon.canAttack(time)) {
        weapon.attack(time, playerX, playerY);
        
        // Check collisions with monsters
        const monsterSpawner = this.scene.monsterSpawner || this.scene.data?.get('monsterSpawner');
        if (monsterSpawner) {
          const monsters = monsterSpawner.getMonsters();
          if (weapon.checkMonsterCollisions) {
            weapon.checkMonsterCollisions(monsters);
          }
        }
      }
      // AOE, AutoTarget, and ManualTarget weapons handle their own collision detection in their update method
    });
  }

  // Apply power-up effects to all weapons
  applyPowerUps() {
    const effects = PowerUpService.getActiveEffects();
    
    // Get item effects
    const itemEffects = this.scene.itemManager ? this.scene.itemManager.getItemEffects() : {
      damageMultiplier: 1,
      speedMultiplier: 1,
      cooldownMultiplier: 1
    };
    
    this.weapons.forEach(weapon => {
      // Apply damage multiplier (power-ups + items)
      if (weapon.baseDamage !== undefined) {
        weapon.damage = weapon.baseDamage * effects.damageMultiplier * itemEffects.damageMultiplier;
      }
      
      // Apply cooldown reduction (power-ups + items)
      if (weapon.baseCooldown !== undefined) {
        weapon.cooldown = weapon.baseCooldown * effects.cooldownMultiplier * itemEffects.cooldownMultiplier;
      }
      
      // Apply range multiplier
      if (weapon.baseRange !== undefined) {
        weapon.range = weapon.baseRange * effects.rangeMultiplier;
      }
    });
  }

  getWeapons() {
    return this.weapons;
  }
  
  // Call this when power-ups are unlocked/upgraded
  refreshPowerUps() {
    this.applyPowerUps();
  }

  clearAll() {
    // Unregister weapons from evolution manager
    if (this.evolutionManager) {
      this.weapons.forEach(weapon => {
        this.evolutionManager.unregisterWeapon(weapon);
      });
    }
    
    // Destroy all weapons
    this.weapons.forEach(weapon => {
      if (weapon && weapon.destroy) {
        try {
          weapon.destroy();
        } catch (error) {
          console.warn('[WeaponManager] Error destroying weapon:', error);
        }
      }
    });
    this.weapons = [];
    
    // Clear weapon group if it exists and is valid
    if (this.weaponGroup && this.weaponGroup.children && typeof this.weaponGroup.clear === 'function') {
      try {
        this.weaponGroup.clear(true, true);
      } catch (error) {
        console.warn('[WeaponManager] Error clearing weapon group:', error);
        // If clear fails, try to manually remove children
        if (this.weaponGroup.children && this.weaponGroup.children.entries) {
          this.weaponGroup.children.entries.forEach(child => {
            if (child && child.destroy) {
              try {
                child.destroy();
              } catch (e) {
                // Ignore errors during cleanup
              }
            }
          });
        }
      }
    }
  }
}

