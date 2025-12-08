# Sprite Graphics Guide

This guide explains all sprites, images, and sprite sheets used in Badger Survivors, and how to replace them with your own graphics.

## Overview

The game uses Phaser 3's sprite system with support for both single images and sprite sheets (for animations). The game includes a fallback system that uses placeholder graphics if sprite files are not found, allowing you to add sprites incrementally.

## Supported Image Formats

Phaser 3 supports the following image formats:
- **PNG** (`.png`) - Recommended (supports transparency)
- **JPEG** (`.jpg`, `.jpeg`) - Good for photos (no transparency)
- **GIF** (`.gif`) - Supports animation (not used for sprite sheets)

**Recommendation**: Use PNG format for all sprites to support transparency and alpha channels.

## Directory Structure

Create the following directory structure in your project root:

```
public/
  assets/
    sprites/
      characters/
        badger.png
        badger-spritesheet.png
      monsters/
        monster_basic.png
        monster_basic-spritesheet.png
        monster_fast.png
        monster_fast-spritesheet.png
        monster_tank.png
        monster_tank-spritesheet.png
        monster_boss.png
        monster_boss-spritesheet.png
      weapons/
        projectile.png
        projectile-spritesheet.png
        orbital-projectile.png
        orbital-projectile-spritesheet.png
        pulse-effect.png
        pulse-effect-spritesheet.png
        beam-effect.png
        beam-effect-spritesheet.png
        claw-effect.png
        claw-effect-spritesheet.png
        weapon.png (fallback)
      items/
        coin.png
        red_exp_coin.png
      ui/
        _locked.png
```

## Sprite Sheets vs Single Images

### Single Images
- Used for static sprites that don't animate
- Example: `coin.png`, `weapon.png`
- Loaded with: `this.load.image('key', 'path/to/image.png')`

### Sprite Sheets
- Used for animated sprites
- Multiple frames arranged in a grid
- Example: `badger-spritesheet.png` with frames arranged horizontally
- Loaded with: `this.load.spritesheet('key', 'path/to/spritesheet.png', { frameWidth: 64, frameHeight: 64 })`

**Sprite Sheet Layout**: Frames are arranged left-to-right, top-to-bottom. The game automatically extracts frames based on the frame width and height you specify.

## Sprite Reference

### Player Sprites

#### 1. Badger Player (`badger`)
- **File Location**: `public/assets/sprites/characters/badger.png`
- **Asset Key**: `badger`
- **Usage**: Player character sprite (fallback if spritesheet not found)
- **Size**: 32x32 pixels (recommended)
- **Code Reference**: `src/game/Player.js` line 8
- **When Used**: As fallback texture if `badger-spritesheet` is not loaded

#### 2. Badger Sprite Sheet (`badger-spritesheet`)
- **File Location**: `public/assets/sprites/characters/badger-spritesheet.png`
- **Asset Key**: `badger-spritesheet`
- **Usage**: Animated player character sprite sheet
- **Frame Size**: 64x64 pixels (recommended)
- **Frame Layout**:
  - Frames 0-3: Idle animation (4 frames)
  - Frames 4-9: Walk right animation (6 frames)
  - Frames 10-15: Walk left animation (6 frames, or use walk right flipped)
- **Code Reference**: `src/game/Player.js` line 62-127
- **Animations Created**:
  - `badger-idle`: Frames 0-3, 8 FPS, loops
  - `badger-walk-right`: Frames 4-9, 10 FPS, loops
  - `badger-walk-left`: Uses walk-right frames flipped horizontally

### Monster Sprites

#### 3. Basic Monster (`monster_basic`)
- **File Location**: `public/assets/sprites/monsters/monster_basic.png`
- **Asset Key**: `monster_basic`
- **Usage**: Basic enemy monster sprite (fallback)
- **Size**: 24x24 pixels (recommended)
- **Code Reference**: `src/game/MonsterSpriteFactory.js` line 21

#### 4. Basic Monster Sprite Sheet (`monster_basic-spritesheet`)
- **File Location**: `public/assets/sprites/monsters/monster_basic-spritesheet.png`
- **Asset Key**: `monster_basic-spritesheet`
- **Usage**: Animated basic monster sprite sheet
- **Frame Size**: 32x32 pixels (recommended)
- **Frame Layout**:
  - Frames 0-3: Idle animation (4 frames)
  - Frames 4-7: Move animation (4 frames)
  - Frames 8-11: Attack animation (4 frames, optional)
- **Code Reference**: `src/game/MonsterSpriteFactory.js` line 18-86
- **Animations Created**:
  - `basic-idle`: Frames 0-3, 8 FPS, loops
  - `basic-move`: Frames 4-7, 12 FPS, loops
  - `basic-attack`: Frames 8-11, 10 FPS, plays once

#### 5. Fast Monster (`monster_fast`)
- **File Location**: `public/assets/sprites/monsters/monster_fast.png`
- **Asset Key**: `monster_fast`
- **Usage**: Fast enemy monster sprite (fallback)
- **Size**: 24x24 pixels (recommended)
- **Code Reference**: `src/game/MonsterSpriteFactory.js` line 21

#### 6. Fast Monster Sprite Sheet (`monster_fast-spritesheet`)
- **File Location**: `public/assets/sprites/monsters/monster_fast-spritesheet.png`
- **Asset Key**: `monster_fast-spritesheet`
- **Usage**: Animated fast monster sprite sheet
- **Frame Size**: 32x32 pixels (recommended)
- **Frame Layout**: Same as basic monster (idle, move, attack)
- **Animations Created**: `fast-idle`, `fast-move`, `fast-attack`

#### 7. Tank Monster (`monster_tank`)
- **File Location**: `public/assets/sprites/monsters/monster_tank.png`
- **Asset Key**: `monster_tank`
- **Usage**: Tank enemy monster sprite (fallback)
- **Size**: 24x24 pixels (recommended)
- **Code Reference**: `src/game/MonsterSpriteFactory.js` line 21

#### 8. Tank Monster Sprite Sheet (`monster_tank-spritesheet`)
- **File Location**: `public/assets/sprites/monsters/monster_tank-spritesheet.png`
- **Asset Key**: `monster_tank-spritesheet`
- **Usage**: Animated tank monster sprite sheet
- **Frame Size**: 32x32 pixels (recommended)
- **Frame Layout**: Same as basic monster (idle, move, attack)
- **Animations Created**: `tank-idle`, `tank-move`, `tank-attack`

#### 9. Boss Monster (`monster_boss`)
- **File Location**: `public/assets/sprites/monsters/monster_boss.png`
- **Asset Key**: `monster_boss`
- **Usage**: Boss enemy monster sprite (fallback)
- **Size**: 48x48 pixels (recommended, larger than regular monsters)
- **Code Reference**: `src/game/MonsterSpriteFactory.js` line 21

#### 10. Boss Monster Sprite Sheet (`monster_boss-spritesheet`)
- **File Location**: `public/assets/sprites/monsters/monster_boss-spritesheet.png`
- **Asset Key**: `monster_boss-spritesheet`
- **Usage**: Animated boss monster sprite sheet
- **Frame Size**: 64x64 pixels (recommended, larger than regular monsters)
- **Frame Layout**: Same as basic monster (idle, move, attack)
- **Animations Created**: `boss-idle`, `boss-move`, `boss-attack`

### Weapon Sprites

#### 11. Projectile (`projectile`)
- **File Location**: `public/assets/sprites/weapons/projectile.png`
- **Asset Key**: `projectile`
- **Usage**: Generic projectile sprite (fallback)
- **Size**: 16x16 pixels (recommended)
- **Code Reference**: `src/game/WeaponSpriteFactory.js` line 19

#### 12. Projectile Sprite Sheet (`projectile-spritesheet`)
- **File Location**: `public/assets/sprites/weapons/projectile-spritesheet.png`
- **Asset Key**: `projectile-spritesheet`
- **Usage**: Animated projectile sprite sheet
- **Frame Size**: 16x16 pixels (recommended)
- **Frame Layout**: Frames 0-3: Flying animation (4 frames)
- **Code Reference**: `src/game/WeaponSpriteFactory.js` line 17-39
- **Animations Created**: `projectile-fly`: Frames 0-3, 10 FPS, loops
- **Used By**: Badger Bolt, Badger Boomerang, Stick Javelin

#### 13. Orbital Projectile (`orbital-projectile`)
- **File Location**: `public/assets/sprites/weapons/orbital-projectile.png`
- **Asset Key**: `orbital-projectile`
- **Usage**: Orbital weapon projectile sprite (fallback)
- **Size**: 16x16 pixels (recommended)
- **Code Reference**: `src/game/WeaponSpriteFactory.js` line 42

#### 14. Orbital Projectile Sprite Sheet (`orbital-projectile-spritesheet`)
- **File Location**: `public/assets/sprites/weapons/orbital-projectile-spritesheet.png`
- **Asset Key**: `orbital-projectile-spritesheet`
- **Usage**: Animated orbital projectile sprite sheet
- **Frame Size**: 16x16 pixels (recommended)
- **Frame Layout**: Frames 0-3: Orbiting animation (4 frames)
- **Animations Created**: `orbital-projectile`: Frames 0-3, 10 FPS, loops
- **Used By**: Berry Swarm

#### 15. Pulse Effect (`pulse-effect`)
- **File Location**: `public/assets/sprites/weapons/pulse-effect.png`
- **Asset Key**: `pulse-effect`
- **Usage**: Pulse/area effect sprite (fallback)
- **Size**: 32x32 pixels (recommended)
- **Code Reference**: `src/game/WeaponSpriteFactory.js` line 65

#### 16. Pulse Effect Sprite Sheet (`pulse-effect-spritesheet`)
- **File Location**: `public/assets/sprites/weapons/pulse-effect-spritesheet.png`
- **Asset Key**: `pulse-effect-spritesheet`
- **Usage**: Animated pulse effect sprite sheet
- **Frame Size**: 64x64 pixels (recommended)
- **Frame Layout**: Frames 0-5: Pulse animation (6 frames)
- **Animations Created**: `pulse-effect`: Frames 0-5, 12 FPS, plays once
- **Used By**: Badger Roar, Badger Den, Mushroom Mines

#### 17. Beam Effect (`beam-effect`)
- **File Location**: `public/assets/sprites/weapons/beam-effect.png`
- **Asset Key**: `beam-effect`
- **Usage**: Beam weapon effect sprite (fallback)
- **Size**: 32x32 pixels (recommended)
- **Code Reference**: `src/game/WeaponSpriteFactory.js` line 88

#### 18. Beam Effect Sprite Sheet (`beam-effect-spritesheet`)
- **File Location**: `public/assets/sprites/weapons/beam-effect-spritesheet.png`
- **Asset Key**: `beam-effect-spritesheet`
- **Usage**: Animated beam effect sprite sheet
- **Frame Size**: 32x32 pixels (recommended)
- **Frame Layout**: Frames 0-3: Beam animation (4 frames)
- **Animations Created**: `beam-effect`: Frames 0-3, 15 FPS, plays once
- **Used By**: Badger Beam

#### 19. Claw Effect (`claw-effect`)
- **File Location**: `public/assets/sprites/weapons/claw-effect.png`
- **Asset Key**: `claw-effect`
- **Usage**: Claw weapon effect sprite (fallback)
- **Size**: 32x32 pixels (recommended)
- **Code Reference**: `src/game/WeaponSpriteFactory.js` line 111

#### 20. Claw Effect Sprite Sheet (`claw-effect-spritesheet`)
- **File Location**: `public/assets/sprites/weapons/claw-effect-spritesheet.png`
- **Asset Key**: `claw-effect-spritesheet`
- **Usage**: Animated claw effect sprite sheet
- **Frame Size**: 32x32 pixels (recommended)
- **Frame Layout**: Frames 0-4: Claw swipe animation (5 frames)
- **Animations Created**: `claw-effect`: Frames 0-4, 12 FPS, plays once
- **Used By**: Badger Claw

#### 21. Weapon Fallback (`weapon`)
- **File Location**: `public/assets/sprites/weapons/weapon.png`
- **Asset Key**: `weapon`
- **Usage**: Generic fallback sprite for weapons
- **Size**: 16x16 pixels (recommended)
- **Code Reference**: `src/game/WeaponSpriteFactory.js` line 161, 209
- **When Used**: If specific weapon sprite is not found

### Item Sprites

#### 22. Experience Coin (`coin`)
- **File Location**: `public/assets/sprites/items/coin.png`
- **Asset Key**: `coin`
- **Usage**: Experience coin collectible sprite
- **Size**: 16x16 pixels (recommended)
- **Code Reference**: `src/game/Coin.js` line 10
- **When Used**: Standard experience coins dropped by monsters

#### 23. Red Experience Coin (`red_exp_coin`)
- **File Location**: `public/assets/sprites/items/red_exp_coin.png`
- **Asset Key**: `red_exp_coin`
- **Usage**: Red experience coin (overflow coins with accumulated XP)
- **Size**: 16x16 pixels (recommended)
- **Code Reference**: `src/game/Coin.js` line 10
- **When Used**: When coin limit is reached, oldest coins are replaced with red coins containing accumulated XP

### UI Sprites

#### 24. Locked Hero Icon (`_locked`)
- **File Location**: `public/assets/sprites/ui/_locked.png`
- **Asset Key**: `_locked`
- **Usage**: Icon shown for locked heroes in hero selection screen
- **Size**: 80x80 pixels (recommended)
- **Code Reference**: `src/scenes/HeroSelectScene.js` line 27, 77
- **When Used**: Displayed for heroes that haven't been unlocked yet

## How to Add/Replace Sprites

### Step 1: Create Directory Structure

Create the sprite directories in your project:

```bash
mkdir -p public/assets/sprites/characters
mkdir -p public/assets/sprites/monsters
mkdir -p public/assets/sprites/weapons
mkdir -p public/assets/sprites/items
mkdir -p public/assets/sprites/ui
```

### Step 2: Add Your Sprite Files

Place your sprite files in the appropriate directories with the exact filenames listed above.

### Step 3: Load Sprites in LoadingScene

Edit `src/scenes/LoadingScene.js` and add sprite loading in the `loadAssets()` method:

```javascript
loadAssets() {
  // Load player sprites
  this.load.image('badger', 'assets/sprites/characters/badger.png');
  this.load.spritesheet('badger-spritesheet', 'assets/sprites/characters/badger-spritesheet.png', {
    frameWidth: 64,
    frameHeight: 64
  });
  
  // Load monster sprites
  this.load.image('monster_basic', 'assets/sprites/monsters/monster_basic.png');
  this.load.spritesheet('monster_basic-spritesheet', 'assets/sprites/monsters/monster_basic-spritesheet.png', {
    frameWidth: 32,
    frameHeight: 32
  });
  
  this.load.image('monster_fast', 'assets/sprites/monsters/monster_fast.png');
  this.load.spritesheet('monster_fast-spritesheet', 'assets/sprites/monsters/monster_fast-spritesheet.png', {
    frameWidth: 32,
    frameHeight: 32
  });
  
  this.load.image('monster_tank', 'assets/sprites/monsters/monster_tank.png');
  this.load.spritesheet('monster_tank-spritesheet', 'assets/sprites/monsters/monster_tank-spritesheet.png', {
    frameWidth: 32,
    frameHeight: 32
  });
  
  this.load.image('monster_boss', 'assets/sprites/monsters/monster_boss.png');
  this.load.spritesheet('monster_boss-spritesheet', 'assets/sprites/monsters/monster_boss-spritesheet.png', {
    frameWidth: 64,
    frameHeight: 64
  });
  
  // Load weapon sprites
  this.load.image('projectile', 'assets/sprites/weapons/projectile.png');
  this.load.spritesheet('projectile-spritesheet', 'assets/sprites/weapons/projectile-spritesheet.png', {
    frameWidth: 16,
    frameHeight: 16
  });
  
  this.load.image('orbital-projectile', 'assets/sprites/weapons/orbital-projectile.png');
  this.load.spritesheet('orbital-projectile-spritesheet', 'assets/sprites/weapons/orbital-projectile-spritesheet.png', {
    frameWidth: 16,
    frameHeight: 16
  });
  
  this.load.image('pulse-effect', 'assets/sprites/weapons/pulse-effect.png');
  this.load.spritesheet('pulse-effect-spritesheet', 'assets/sprites/weapons/pulse-effect-spritesheet.png', {
    frameWidth: 64,
    frameHeight: 64
  });
  
  this.load.image('beam-effect', 'assets/sprites/weapons/beam-effect.png');
  this.load.spritesheet('beam-effect-spritesheet', 'assets/sprites/weapons/beam-effect-spritesheet.png', {
    frameWidth: 32,
    frameHeight: 32
  });
  
  this.load.image('claw-effect', 'assets/sprites/weapons/claw-effect.png');
  this.load.spritesheet('claw-effect-spritesheet', 'assets/sprites/weapons/claw-effect-spritesheet.png', {
    frameWidth: 32,
    frameHeight: 32
  });
  
  this.load.image('weapon', 'assets/sprites/weapons/weapon.png'); // Fallback
  
  // Load item sprites
  this.load.image('coin', 'assets/sprites/items/coin.png');
  this.load.image('red_exp_coin', 'assets/sprites/items/red_exp_coin.png');
  
  // Load UI sprites
  this.load.image('_locked', 'assets/sprites/ui/_locked.png');
  
  // ... rest of your asset loading code
}
```

### Step 4: Remove Placeholder Generation (Optional)

Once you've added real sprites, you can remove the placeholder generation code from `src/scenes/GameScene.js` (lines 47-148). The game will automatically use your loaded sprites instead.

## Sprite Sheet Specifications

### Frame Layout Guidelines

**Horizontal Layout (Recommended)**:
- Arrange frames left-to-right in a single row
- Example: `[Frame0][Frame1][Frame2][Frame3]`

**Grid Layout**:
- If using multiple rows, frames are read left-to-right, top-to-bottom
- Example:
  ```
  [Frame0][Frame1][Frame2][Frame3]
  [Frame4][Frame5][Frame6][Frame7]
  ```

### Frame Size Guidelines

- **Player**: 64x64 pixels per frame
- **Monsters**: 32x32 pixels per frame (boss: 64x64)
- **Projectiles**: 16x16 pixels per frame
- **Effects**: 32x64 pixels per frame (varies by effect)
- **Items**: 16x16 pixels per frame
- **UI**: 80x80 pixels (or as needed)

### Animation Frame Counts

- **Idle**: 4 frames (looping)
- **Move/Walk**: 4-6 frames (looping)
- **Attack**: 4-5 frames (plays once)
- **Projectile Fly**: 4 frames (looping)
- **Effects**: 4-6 frames (varies)

## Color Coding (Current Placeholders)

The game currently uses colored rectangles as placeholders. You can use these colors as reference:

- **Player (Badger)**: Brown (`0x8B4513`)
- **Basic Monster**: Red (`0xff0000`)
- **Fast Monster**: Orange (`0xffaa00`)
- **Tank Monster**: Blue (`0x4444ff`)
- **Boss Monster**: Purple (`0x8800ff`)
- **Coins**: Yellow/Gold (`0xffd700`)
- **Red Coins**: Red (`0xff0000`)

## Animation System

The game uses Phaser 3's animation system. Animations are automatically created by:

- **Player**: `src/game/Player.js` - `createAnimations()` method
- **Monsters**: `src/game/MonsterSpriteFactory.js` - `setupAnimations()` method
- **Weapons**: `src/game/WeaponSpriteFactory.js` - `setupAnimations()` method

Animations check if spritesheets exist and fall back to single-frame animations if not found.

## Code Locations

### Sprite Loading
- **File**: `src/scenes/LoadingScene.js`
- **Method**: `loadAssets()` (line 50)
- **Called**: Automatically when LoadingScene starts

### Placeholder Generation
- **File**: `src/scenes/GameScene.js`
- **Method**: `preload()` (line 35)
- **Lines**: 47-148 (can be removed once real sprites are added)

### Animation Creation
- **Player**: `src/game/Player.js` - `createAnimations()` (line 60)
- **Monsters**: `src/game/MonsterSpriteFactory.js` - `setupAnimations()` (line 17)
- **Weapons**: `src/game/WeaponSpriteFactory.js` - `setupAnimations()` (line 17)

### Sprite Usage
- **Player**: `src/game/Player.js` - Constructor (line 8)
- **Monsters**: `src/game/Monster.js` - Constructor (line 18-24)
- **Weapons**: `src/game/WeaponSpriteFactory.js` - `createProjectile()` and `createEffect()` methods
- **Coins**: `src/game/Coin.js` - Constructor (line 10)

## Testing Sprites

1. **Check Browser Console**: Look for any sprite loading errors
2. **Verify Animations**: Play the game and check that animations play correctly
3. **Test Fallbacks**: Remove a sprite file and verify the fallback system works
4. **Check Frame Counts**: Ensure sprite sheets have the correct number of frames

## Troubleshooting

### Sprites Not Loading

1. **Check File Paths**: Ensure paths in `LoadingScene.js` match your file locations
2. **Check File Format**: Verify sprites are in supported formats (PNG recommended)
3. **Check Vite Config**: Verify `public` directory is configured correctly
4. **Network Tab**: Check browser Network tab to see if files are being requested

### Animations Not Playing

1. **Verify Sprite Sheet**: Ensure sprite sheet is loaded correctly
2. **Check Frame Count**: Verify sprite sheet has enough frames for the animation
3. **Check Frame Size**: Ensure `frameWidth` and `frameHeight` match your sprite sheet
4. **Check Animation Keys**: Verify animation keys match what the code expects

### Sprites Appear Distorted

1. **Check Frame Size**: Ensure frame dimensions match sprite sheet layout
2. **Check Scale**: Verify sprite scale settings in code
3. **Check Aspect Ratio**: Ensure sprites maintain correct aspect ratio

### Fallback System Not Working

- The game automatically falls back to placeholder graphics if sprites aren't found
- Check browser console for loading errors
- Verify sprite keys match exactly (case-sensitive)

## Future Sprite Additions

The following sprites are planned but not yet implemented:

- **Hero Sprites**: Individual sprites for each hero type
- **Weapon-Specific Sprites**: Unique sprites for each weapon type
- **Item Sprites**: Sprites for power-up items
- **UI Elements**: Button sprites, menu backgrounds
- **Particle Effects**: Sprite sheets for particle effects

To add these sprites in the future:
1. Add sprite files to appropriate directories
2. Load them in `LoadingScene.js`
3. Reference them in the appropriate game objects

## Sprite Asset Credits

If you're using royalty-free sprites, document your sources here:

- Player Sprites: [Source/License]
- Monster Sprites: [Source/License]
- Weapon Sprites: [Source/License]
- Item Sprites: [Source/License]
- UI Sprites: [Source/License]

## Summary

To add sprites to Badger Survivors:

1. **Create directories**: `public/assets/sprites/` with subdirectories
2. **Add sprite files** with exact filenames listed above
3. **Load sprites** in `LoadingScene.js` `loadAssets()` method
4. **Load sprite sheets** with correct frame dimensions
5. **Test** that all sprites display correctly

The sprite system includes automatic fallbacks, so you can add sprites incrementally without breaking the game. Start with the most important sprites (player, monsters) and add others as needed!


