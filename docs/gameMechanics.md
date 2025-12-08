# Badger Survivors Game Mechanics

This document provides a comprehensive reference for all game mechanics, stats, effects, and abilities in Badger Survivors.

---

## Table of Contents

1. [Projectile Mechanics](#projectile-mechanics)
2. [Pierce System](#pierce-system)
3. [Core Stats](#core-stats)
4. [Knockback Mechanics](#knockback-mechanics)
5. [Stun Mechanics](#stun-mechanics)
6. [Damage Calculation](#damage-calculation)
7. [Weapon System](#weapon-system)
8. [Item System](#item-system)
9. [Upgrade System](#upgrade-system)

---

## Projectile Mechanics

### Definition
A **projectile** is an object that travels from its point of creation in a target direction.

### Behavior
- **Damage on Contact**: Projectiles deal damage to enemies upon contact
- **Disappearance Conditions**: A projectile disappears when:
  - It hits a valid target (unless it has pierce)
  - It times out (reaches max travel distance/time)
  - It reaches its maximum lifespan

### Properties
- **Speed**: Travel velocity in pixels per second
- **Range**: Maximum travel distance before timing out
- **Lifespan**: Maximum time (in milliseconds) before timing out
- **Damage**: Base damage value dealt on hit
- **Direction**: Travel direction vector (normalized)

### Implementation Notes
- Projectiles are physics-enabled sprites that move independently
- Collision detection occurs via Phaser's physics system
- Projectiles can be affected by game world boundaries

---

## Pierce System

### Definition
**Pierce** is a projectile property that allows it to hit multiple targets before disappearing.

### Mechanics
1. Projectile hits a valid target and deals damage
2. Instead of disappearing, the projectile continues traveling in its original direction
3. The projectile can hit additional targets until:
   - It reaches its maximum pierce count
   - It times out (reaches max travel distance/time)
   - It hits a non-pierceable target

### Pierce Levels
- **0 pierce** = can damage 1 target total (standard projectile)
- **1 pierce** = can damage 2 targets total
- **2 pierce** = can damage 3 targets total
- **N pierce** = can damage (N+1) targets total

### Formula
```
Max Targets Hit = Pierce Count + 1
```

### Implementation
- Each projectile tracks its current pierce count
- When a target is hit, the pierce count is decremented
- Projectile only disappears when pierce count reaches 0 or times out

### Upgrade Options
- Pierce can be added to weapons through upgrades
- Each pierce upgrade adds +1 pierce to the projectile
- Multiple pierce upgrades stack additively

---

## Core Stats

### Overview
Core stats affect various aspects of player performance and gameplay. Stats can be modified by:
- Hero selection (base stats)
- Power-ups (permanent passive upgrades)
- Items (passive effects)
- Temporary buffs/debuffs

### Stat Definitions

#### Strength
- **Effect**: Affects physical damage output
- **Formula**: `Damage Multiplier = 1 + (Strength × StrengthMultiplier)`
- **Default Multiplier**: Each point increases damage by 1-2% (TBD based on balance)
- **Application**: Multiplies all weapon damage

#### Agility
- **Effect**: Affects movement speed and attack speed
- **Movement Speed Formula**: `Final Speed = Base Speed × (1 + Agility × AgilitySpeedMultiplier)`
- **Attack Speed Formula**: `Cooldown Reduction = Base Cooldown × (1 - Agility × AgilityAttackMultiplier)`
- **Default Multipliers**: 
  - Movement speed: +1-2% per point
  - Attack speed: -0.5-1% cooldown per point
- **Application**: 
  - Increases player movement speed
  - Reduces weapon cooldown times

#### Stamina
- **Effect**: Affects health and endurance
- **Formula**: `Max Health = Base Health + (Stamina × StaminaMultiplier)`
- **Default Multiplier**: Each point increases max health by 5-10 points
- **Application**: Increases player's maximum health pool

#### Wisdom
- **Effect**: Affects special abilities and cooldowns
- **Formula**: `Cooldown Reduction = Base Cooldown × (1 - Wisdom × WisdomMultiplier)`
- **Default Multiplier**: Each point decreases cooldowns by 0.5-1%
- **Application**: 
  - Reduces weapon cooldown times
  - Reduces special ability cooldowns
  - May affect experience gain (future implementation)

#### Attack
- **Effect**: Overall damage modifier (multiplicative)
- **Formula**: `Final Damage = Base Damage × (1 + Attack / 100)`
- **Example**: 
  - Attack = 50 → 1.5x damage multiplier
  - Attack = 100 → 2.0x damage multiplier
- **Application**: Multiplies all damage output (weapons, abilities, etc.)

#### Defence
- **Effect**: Damage reduction and resistance
- **Formula**: `Damage Taken = Incoming Damage × (1 - Defence / 100)`
- **Example**:
  - Defence = 25 → 25% damage reduction
  - Defence = 50 → 50% damage reduction
- **Application**: Reduces all incoming damage from monsters
- **Cap**: Maximum defence typically capped at 75-90% to prevent invincibility

---

## Knockback Mechanics

### Definition
**Knockback** is an effect that causes the target to be pushed back from the point of impact.

### Mechanics
1. **Trigger**: Knockback occurs when:
   - A weapon/ability has knockback chance
   - The knockback chance roll succeeds (percentage-based)
   - A monster is hit by the attack

2. **Direction**: Target is pushed back in the direction of the received hit
   - Direction vector: From attacker position to target position
   - Normalized to ensure consistent force application

3. **Distance**: Push distance is determined by knockback force/strength
   - Base knockback distance (weapon-dependent)
   - Knockback force multiplier (upgrade-dependent)

4. **Interruption**: Knockback can interrupt:
   - Enemy attacks (cancels attack animation)
   - Enemy movement (overrides movement AI temporarily)

### Formula
```
Knockback Distance = Base Knockback × Knockback Force Multiplier
```

### Implementation Details
- Knockback is applied as a physics impulse or forced movement
- Duration: Typically instantaneous (one-frame push)
- Can stack with other movement effects (e.g., stun)
- Visual feedback: Monster sprite moves backward, may show impact effect

### Upgrade Options
- **Knockback Chance**: Increases probability of knockback occurring
  - Base: 25% (for melee weapons)
  - Upgrade: +5% per upgrade level
- **Knockback Force**: Increases distance of knockback
  - Base: 100 pixels
  - Upgrade: +10% distance per upgrade level

### Weapon Examples
- **Badger Claw** (Melee): 25% base knockback chance
- **Heavy Weapons**: Higher base knockback force
- **Ranged Weapons**: Typically no knockback (or reduced)

---

## Stun Mechanics

### Definition
**Stun** is an effect that stops target movement and actions for a duration.

### Mechanics
1. **Trigger**: Stun occurs when:
   - A weapon/ability has stun chance
   - The stun chance roll succeeds (percentage-based)
   - A monster is hit by the attack

2. **Duration**: Default stun duration is 2 seconds
   - Can be modified by upgrades or abilities
   - Duration is measured in milliseconds

3. **Effects**: While stunned, enemies:
   - Cannot move (movement AI disabled)
   - Cannot attack (attack cooldowns paused)
   - Cannot use abilities
   - Are vulnerable to all damage types

4. **Visual/Audio Feedback**:
   - Visual: Stunned enemies may show:
     - Stars/sparkles above head
     - Color tint change (e.g., yellow/white)
     - Animation pause/freeze
   - Audio: Stun sound effect plays on application

### Stacking Rules
- **Multiple Stuns**: Do not stack duration
- **Refresh Behavior**: New stun refreshes the timer (does not add to existing duration)
- **Example**: 
  - Monster stunned for 2 seconds
  - After 1 second, another stun hits
  - Result: Stun duration resets to 2 seconds (not 3 seconds)

### Formula
```
Stun Duration = Base Duration × (1 + Duration Multiplier)
```

### Implementation Details
- Stun status tracked per monster instance
- Stun timer counts down independently
- Movement and attack systems check stun status before executing
- Stun can be cleared early by certain effects (future implementation)

### Upgrade Options
- **Stun Chance**: Increases probability of stun occurring
  - Base: 5% (for certain weapons)
  - Upgrade: +3-5% per upgrade level
- **Stun Duration**: Increases duration of stun effect
  - Base: 2000ms (2 seconds)
  - Upgrade: +200-500ms per upgrade level

### Weapon Examples
- **Badger Beam**: 5% base stun chance
- **Orbital Objects**: Can add stun chance through upgrades (+5% base, +3% per upgrade)
- **Stun-focused Weapons**: Higher base stun chance (10-15%)

---

## Damage Calculation

### Base Damage Formula
```
Base Damage = Weapon Base Damage × Hero Damage Multiplier
```

### Final Damage Formula
```
Final Damage = Base Damage × (1 + Strength × StrengthMultiplier) × (1 + Attack / 100) × Power-Up Multipliers × Item Multipliers
```

### Damage Reduction Formula
```
Damage Taken = Final Damage × (1 - Defence / 100)
```

### Example Calculation
Given:
- Weapon Base Damage: 20
- Hero Damage Multiplier: 1.0
- Strength: 10 (1% per point)
- Attack: 50
- Defence: 25

Calculation:
1. Base Damage = 20 × 1.0 = 20
2. Strength Modifier = 20 × (1 + 10 × 0.01) = 20 × 1.1 = 22
3. Attack Modifier = 22 × (1 + 50/100) = 22 × 1.5 = 33
4. Final Damage = 33
5. After Defence = 33 × (1 - 25/100) = 33 × 0.75 = 24.75

---

## Weapon System

### Weapon Categories

#### 1. AOE (Area of Effect) - Centered Around Player
Weapons that create area effects centered on the player.

**Available Weapons:**
- **Badger Pulse** (`pulse-circle`): Pulses every second, damaging monsters in radius around player
  - Base Damage: 15
  - Cooldown: 1000ms (1 second)
  - Radius: 100 pixels
  - Upgradeable: Damage, Cooldown, Radius, Slow Effect
  - Special: Can apply slow effect to enemies

- **Badger Orbit** (`orbital-objects`): Objects that orbit around player, damaging on contact
  - Base Damage: 20
  - Cooldown: 0 (continuous rotation)
  - Orbit Radius: 80 pixels
  - Upgradeable: Damage, Object Count, Rotation Speed, Stun Chance
  - Special: Can stun enemies on hit

#### 2. Auto-Target Damage
Weapons that automatically target the closest enemy.

**Available Weapons:**
- **Badger Bolt** (`badger-bolt`): Auto-targeting projectile weapon with burst fire and pierce
  - Base Damage: 15
  - Cooldown: 1000ms (1 second)
  - Range: 300 pixels
  - Projectile Speed: 250 pixels/second
  - Upgradeable: Damage, Cooldown, Range, Burst Fire, Pierce
  - Special: Can fire multiple projectiles in burst, projectiles can pierce through enemies

- **Badger Grenade** (`badger-grenade`): Throws grenades at nearest monster, explodes in AOE
  - Base Damage: 30
  - Cooldown: 4000ms (4 seconds)
  - Targeting Range: 400 pixels
  - Explosion Radius: 80 pixels
  - Upgradeable: Damage, Cooldown, Range, AOE Radius
  - Special: Parabolic arc trajectory, damages all enemies in explosion radius, applies knockback

#### 3. Manual Target Damage (Mouse Direction)
Weapons that fire in the direction of the mouse cursor.

**Available Weapons:**
- **Badger Claw** (`badger-claw`): Close-range melee attack with knockback
  - Base Damage: 30
  - Cooldown: 800ms (0.8 seconds)
  - Range: 80 pixels
  - Attack Arc: 15 degrees
  - Knockback Chance: 25%
  - Knockback Force: 100 pixels
  - Upgradeable: Damage, Cooldown, Attack Arc, Knockback Chance, Knockback Force
  - Special: High damage melee attack with reliable knockback

- **Badger Beam** (`badger-beam`): Long-range beam attack in mouse direction with stun
  - Base Damage: 10
  - Cooldown: 500ms (0.5 seconds)
  - Range: 500 pixels
  - Stun Chance: 5%
  - Upgradeable: Damage, Cooldown, Range, Split Projectiles
  - Special: Can split into multiple beams, stuns enemies on hit

#### 4. AOE Areas (Spawned Zones)
Weapons that spawn damage zones on the map.

**Available Weapons:**
- **Badger Den** (`badger-den`): Spawns damage zones that deal continuous damage
  - Base Damage: 10 per tick
  - Spawn Cooldown: 10000ms (10 seconds)
  - Zone Radius: 100 pixels
  - Zone Duration: 5000ms (5 seconds)
  - Damage Frequency: 750ms (0.75 seconds between ticks)
  - Max Active Zones: 1
  - Upgradeable: Damage, Area Count, Radius, Spawn Cooldown, Damage Frequency
  - Special: Creates persistent damage zones on the map

#### 5. Returning Projectile Weapons
Weapons that fire projectiles that return to the player.

**Available Weapons:**
- **Badger Boomerang** (`badger-boomerang`): Boomerang that curves away then returns, hitting enemies along the path
  - Base Damage: 20
  - Cooldown: 2000ms (2 seconds)
  - Max Range: 300 pixels
  - Travel Speed: 400 pixels/second
  - Upgradeable: Damage, Cooldown, Range, Speed
  - Special: Curved path trajectory, hits enemies on both outward and return paths, tracks hit monsters to prevent double-hits

### Weapon Properties

#### Base Properties
- **Damage**: Base damage per hit
- **Cooldown**: Time between attacks (in milliseconds)
- **Range**: Maximum effective range
- **Speed**: Projectile/travel speed (if applicable)

#### Upgradeable Properties
- **Damage**: Can be increased
- **Cooldown**: Can be reduced
- **Range**: Can be increased
- **Pierce**: Can be added/increased
- **Knockback**: Chance and force can be increased
- **Stun**: Chance and duration can be increased
- **Special Effects**: Weapon-specific upgrades

### Weapon Leveling
- Each weapon has a level (starts at 1)
- Upgrading a weapon increases its level by 1
- Higher levels have higher base damage
- Maximum level: 10 (or as defined by game balance)

---

## Item System

### Item Slots
- **Maximum Items**: Player can hold up to 6 items simultaneously
- **Item Types**: Items provide passive effects, buffs, or special abilities
- **Item Upgrades**: Items follow the same upgrade system as weapons (max 10 upgrades)

### Available Items

#### Badger Vitality (`health-regen`)
- **Effect**: Passively regenerate health over time
- **Upgradeable Properties**: Regen Rate, Regen Amount
- **Upgrade Effects**:
  - Regen Rate: Reduces regen cooldown by 10% per upgrade level
  - Regen Amount: Increases regen amount by 20% per upgrade level

#### Badger Strength (`damage-boost`)
- **Effect**: Increase damage dealt by all weapons
- **Base Effect Value**: 1.1x multiplier
- **Upgradeable Properties**: Damage Multiplier
- **Upgrade Effects**: Increases damage multiplier by 5% per upgrade level

#### Badger Swiftness (`speed-boost`)
- **Effect**: Increase movement speed
- **Base Effect Value**: 1.1x multiplier
- **Upgradeable Properties**: Speed Multiplier
- **Upgrade Effects**: Increases speed multiplier by 5% per upgrade level

#### Badger Quickness (`cooldown-reduction`)
- **Effect**: Reduce weapon cooldown times
- **Base Effect Value**: 0.9x multiplier (10% reduction)
- **Upgradeable Properties**: Cooldown Reduction
- **Upgrade Effects**: Reduces cooldowns by 5% per upgrade level

### Item Effects
Items can provide various effects:
- **Stat Bonuses**: Increase core stats (Strength, Agility, Stamina, Wisdom, Attack, Defence)
- **Special Abilities**: Unique effects (e.g., life steal, critical hits, etc.)
- **Passive Effects**: Continuous benefits (e.g., health regeneration, experience bonus)

### Item Integration
- Items are integrated into the upgrade selection pool
- Items have clear descriptions of their effects
- Item upgrades are meaningful and noticeable
- Items persist across game sessions (if applicable)

---

## Upgrade System

### Level-Up Upgrades
When a player levels up, they select from **4 upgrade options**.

### Upgrade Selection Logic
1. **Guaranteed New Weapon**: 
   - If player has at least 1 free weapon slot (max 6 weapon slots)
   - 1 upgrade option is guaranteed to be a new weapon

2. **Guaranteed New Item**: 
   - If player has at least 1 free item slot (max 6 items)
   - 1 upgrade option is guaranteed to be a new item

3. **Random Selection**: 
   - Other upgrade options are randomly selected with distribution:
     - New weapons: 20% chance
     - New items: 20% chance
     - Upgrades to existing weapons/items: 60% chance

### Upgrade Pool
- Once a player obtains a weapon/item, all of its upgradeable properties are added to the available upgrade options pool
- Each property can be upgraded multiple times
- Maximum upgrades per weapon/item: 10 total upgrades

### Upgrade Types

#### Weapon Upgrades
- **Damage Increase**: +X% damage per upgrade
- **Cooldown Reduction**: -X% cooldown per upgrade
- **Range Increase**: +X% range per upgrade
- **Pierce Addition**: +1 pierce per upgrade
- **Special Effects**: Weapon-specific upgrades (knockback, stun, etc.)

#### Item Upgrades
- **Stat Bonuses**: Increase stat values
- **Effect Amplification**: Increase effect strength
- **Cooldown Reduction**: Reduce ability cooldowns (if applicable)

#### Stat Upgrades
- **Direct Stat Increases**: Add points to Strength, Agility, Stamina, Wisdom, Attack, or Defence
- **Percentage Increases**: Increase stats by percentage

---

## Additional Mechanics

### Experience and Leveling
- **Experience Gain**: Players gain XP by collecting coins dropped by monsters
- **Level Curve**: Experience requirements increase exponentially
- **Level Cap**: Maximum level determined by game balance (typically 50-100)

### Experience Coin System
- **Coin Persistence**: Experience coins do NOT timeout or disappear automatically
- **Coin Limit**: Maximum of 1000 coins can exist simultaneously
- **Overflow Handling**: When coin limit is reached:
  - Removes the oldest 100 coins
  - Creates a single red experience coin near the edge of player's visible area
  - Red coin contains the accumulated XP value of all removed coins
  - Red coins are visually distinct (red tint, larger scale)
- **Coin Value**: Standard coins provide 10 XP, red coins provide accumulated value

### Damage Numbers System
- **Visual Feedback**: Floating damage numbers appear when monsters take damage
- **Behavior**:
  - Numbers rise slowly (50 pixels upward)
  - Start fully opaque
  - Fade to 0% opacity over 2 seconds
  - Automatically removed after fade completes
- **Critical Hits**: Critical hits display in red with larger font size and scale animation
- **Random Offset**: Numbers have slight random offset to prevent overlap

### UI Display System

#### Weapon/Item Display
- **Location**: Bottom right of screen
- **Layout**: Two rows with titles above icons
  - Row 1: "Weapons:" title with weapon icons below
  - Row 2: "Items:" title with item icons below
- **Icons**: Each weapon/item displays as an icon with level indicator
- **Tooltips**: Hovering over icons shows:
  - Name
  - Description
  - Current level
  - Stats and properties
- **Update Frequency**: Updates immediately when weapons/items are added or upgraded, with periodic refresh every 2 seconds

#### Score and Timer Display
- **Location**: Top center of screen
- **Score Display**: Shows current score (32px font, white with black stroke)
- **Timer Display**: Shows remaining game time in MM:SS format (24px font, white with black stroke)
- **Timer Color**: Changes to red when less than 1 minute remaining

#### Wallet Button Visibility
- **Behavior**: Wallet connection button is hidden during active gameplay
- **Visibility**: Only visible in menu screens, not during game scene

### Sound System
- **Music Tracks**:
  - **Game Music**: Plays continuously during gameplay (looped, 70% volume)
  - **Death Music**: Plays when player dies (looped, 70% volume)
- **Sound Effects**:
  - **Level Up**: Plays when player levels up (100% volume)
  - **Monster Hit**: Plays when monster takes damage (50% volume)
  - **Monster Death**: Plays when monster dies (70% volume)
- **Volume Management**: Game music volume reduces to 50% during level-up upgrade selection, restores when upgrade window closes

### Monster System
- **Monster Types**: Different types with varied stats (speed, health, damage)
- **Spawning**: Continuous trickle spawns with periodic wave/burst events
- **Difficulty Scaling**: Monster stats scale with game time/progression
- **Damage Cooldown**: Each monster can only damage the player once every 0.5 seconds

### Power-Up System
- **Permanent Upgrades**: Power-ups provide permanent passive bonuses
- **Categories**: Damage, Health, Cooldown, Speed, Range
- **Persistence**: Power-up levels persist across game sessions

---

## Future Enhancements

The following mechanics are planned for future implementation:

1. **Critical Hits**: Chance-based damage multipliers
2. **Status Effects**: Poison, burn, freeze effects
3. **Combo System**: Damage multipliers for consecutive hits
4. **Elemental Damage**: Fire, ice, lightning damage types
5. **Shield System**: Temporary damage absorption
6. **Life Steal**: Health regeneration on damage dealt
7. **Experience Multipliers**: Items/effects that increase XP gain

---

## Version History

- **v1.1** (Current): Updated with current weapon/item implementations
  - Added all 8 available weapons with detailed stats
  - Added all 4 available items with upgrade properties
  - Documented damage numbers system
  - Documented experience coin overflow system
  - Documented UI display system (weapons/items, score/timer)
  - Documented sound system
  - Updated weapon categories with specific examples

- **v1.0**: Initial documentation
  - Core mechanics defined
  - Stats system outlined
  - Weapon/item systems documented
  - Upgrade system explained

---

## Notes

- All formulas and values are subject to balance adjustments
- Implementation details may vary from documentation during development
- Some mechanics may be simplified or enhanced based on gameplay testing
- This document should be updated as new mechanics are added or existing ones are modified

