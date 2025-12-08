# Sound and Music Guide

This guide explains all sounds, music, and sound effects used in Badger Survivors, and how to replace them with your own audio files.

## Overview

The game uses Phaser 3's built-in sound system. Currently, the sound system is set up but audio files are not yet loaded. This guide shows you how to add your own audio files and integrate them into the game.

## Supported Audio Formats

Phaser 3 supports the following audio formats:
- **MP3** (`.mp3`) - Recommended for music (good compression)
- **OGG** (`.ogg`) - Recommended for sound effects (good compression, open format)
- **WAV** (`.wav`) - Uncompressed (larger file sizes, best quality)

**Recommendation**: Use MP3 for music tracks and OGG for sound effects to balance quality and file size.

## Directory Structure

Create the following directory structure in your project root:

```
public/
  assets/
    audio/
      music/
        game_music.mp3
        death_music.mp3
      sfx/
        level_up.ogg
        monster_hit.ogg
        monster_death.ogg
```

## Sound Files Reference

### Music Tracks

#### 1. Game Music (`game_music`)
- **File Location**: `public/assets/audio/music/game_music.mp3`
- **Asset Key**: `game_music`
- **Usage**: Background music that plays during gameplay
- **Properties**:
  - Loops: Yes
  - Default Volume: 0.7 (70%)
  - Fades out when player dies
- **Code Reference**: `src/scenes/GameScene.js` line 382
- **When It Plays**: Starts when the game scene begins, stops when player dies

#### 2. Death Music (`death_music`)
- **File Location**: `public/assets/audio/music/death_music.mp3`
- **Asset Key**: `death_music`
- **Usage**: Background music that plays when the player dies
- **Properties**:
  - Loops: Yes
  - Default Volume: 0.7 (70%)
  - Fades in when player dies
- **Code Reference**: `src/scenes/GameScene.js` line 383
- **When It Plays**: Starts after game music fades out, stops when player clicks "Return to Menu"

### Sound Effects

#### 3. Level Up Sound (`level_up`)
- **File Location**: `public/assets/audio/sfx/level_up.ogg`
- **Asset Key**: `level_up`
- **Usage**: Plays when the level-up upgrade selection screen appears
- **Properties**:
  - Loops: No
  - Default Volume: 1.0 (100%)
- **Code Reference**: `src/scenes/GameScene.js` line 384
- **When It Plays**: When `handleLevelUp()` is called (when player gains enough XP)
- **Note**: Game music volume reduces to 50% while upgrade window is open

#### 4. Monster Hit Sound (`monster_hit`)
- **File Location**: `public/assets/audio/sfx/monster_hit.ogg`
- **Asset Key**: `monster_hit`
- **Usage**: Plays when a monster takes damage
- **Properties**:
  - Loops: No
  - Default Volume: 0.5 (50%)
- **Code Reference**: `src/scenes/GameScene.js` line 385
- **When It Plays**: When `handleMonsterHit()` is called (every time a monster takes damage)

#### 5. Monster Death Sound (`monster_death`)
- **File Location**: `public/assets/audio/sfx/monster_death.ogg`
- **Asset Key**: `monster_death`
- **Usage**: Plays when a monster dies
- **Properties**:
  - Loops: No
  - Default Volume: 0.7 (70%)
- **Code Reference**: `src/scenes/GameScene.js` line 386
- **When It Plays**: When a monster dies (via `monsterDied` event handler)

## How to Add/Replace Audio Files

### Step 1: Create Directory Structure

Create the audio directories in your project:

```bash
mkdir -p public/assets/audio/music
mkdir -p public/assets/audio/sfx
```

### Step 2: Add Your Audio Files

Place your audio files in the appropriate directories with the exact filenames listed above:

- `public/assets/audio/music/game_music.mp3`
- `public/assets/audio/music/death_music.mp3`
- `public/assets/audio/sfx/level_up.ogg`
- `public/assets/audio/sfx/monster_hit.ogg`
- `public/assets/audio/sfx/monster_death.ogg`

### Step 3: Load Audio Files in LoadingScene

Edit `src/scenes/LoadingScene.js` and add audio loading in the `loadAssets()` method:

```javascript
loadAssets() {
  // Load music tracks
  this.load.audio('game_music', 'assets/audio/music/game_music.mp3');
  this.load.audio('death_music', 'assets/audio/music/death_music.mp3');
  
  // Load sound effects
  this.load.audio('level_up', 'assets/audio/sfx/level_up.ogg');
  this.load.audio('monster_hit', 'assets/audio/sfx/monster_hit.ogg');
  this.load.audio('monster_death', 'assets/audio/sfx/monster_death.ogg');
  
  // ... rest of your asset loading code
}
```

### Step 4: Initialize Sounds in GameScene

Edit `src/scenes/GameScene.js` and update the `initializeSoundSystem()` method (around line 379):

**Replace this:**
```javascript
initializeSoundSystem() {
  // For now, create null references (will be initialized when audio files are added)
  this.gameMusic = null;
  this.deathMusic = null;
  this.levelUpSound = null;
  this.monsterHitSound = null;
  this.monsterDeathSound = null;
}
```

**With this:**
```javascript
initializeSoundSystem() {
  // Create sound objects from loaded audio
  this.gameMusic = this.sound.add('game_music', { loop: true, volume: 0.7 });
  this.deathMusic = this.sound.add('death_music', { loop: true, volume: 0.7 });
  this.levelUpSound = this.sound.add('level_up', { loop: false, volume: 1.0 });
  this.monsterHitSound = this.sound.add('monster_hit', { loop: false, volume: 0.5 });
  this.monsterDeathSound = this.sound.add('monster_death', { loop: false, volume: 0.7 });
  
  // Start game music if available
  if (this.gameMusic) {
    this.gameMusic.play();
  }
}
```

### Step 5: Verify Vite Configuration

Ensure your `vite.config.js` includes the `public` directory in the build. The default Vite configuration should handle this automatically, but verify that your `public` folder is at the project root.

## Audio File Specifications

### Recommended Settings

**Music Tracks:**
- **Format**: MP3
- **Bitrate**: 128-192 kbps
- **Sample Rate**: 44.1 kHz
- **Channels**: Stereo
- **Duration**: 2-5 minutes (will loop)

**Sound Effects:**
- **Format**: OGG Vorbis
- **Bitrate**: 64-128 kbps
- **Sample Rate**: 44.1 kHz
- **Channels**: Mono (for smaller file size) or Stereo
- **Duration**: 0.1-2 seconds

### File Size Guidelines

Keep file sizes reasonable for web delivery:
- **Music tracks**: Under 5 MB each
- **Sound effects**: Under 200 KB each

## Code Locations

### Sound System Initialization
- **File**: `src/scenes/GameScene.js`
- **Method**: `initializeSoundSystem()` (line 379)
- **Called**: In `create()` method when GameScene starts

### Music Playback
- **Game Music Start**: `initializeSoundSystem()` (line 396-398)
- **Game Music Fade Out**: `handleGameOver()` (line 358-366)
- **Death Music Start**: `handleGameOver()` (line 366-367)

### Sound Effect Triggers
- **Level Up**: `handleLevelUp()` (line 404-422)
- **Monster Hit**: `handleMonsterHit()` (line 427-434)
- **Monster Death**: `onMonsterDied()` event handler (line 263-266)

## Customizing Volume Levels

You can adjust volume levels by modifying the volume values in `initializeSoundSystem()`:

```javascript
this.gameMusic = this.sound.add('game_music', { loop: true, volume: 0.5 }); // 50% volume
this.levelUpSound = this.sound.add('level_up', { loop: false, volume: 0.8 }); // 80% volume
```

Volume values range from `0.0` (silent) to `1.0` (full volume).

## Testing Audio

1. **Check Browser Console**: Look for any audio loading errors
2. **Test Each Sound**: Play the game and trigger each sound effect
3. **Verify Music Looping**: Ensure game music loops correctly
4. **Test Volume Fade**: Verify game music fades out on death and death music fades in

## Troubleshooting

### Audio Not Playing

1. **Check File Paths**: Ensure paths in `LoadingScene.js` match your file locations
2. **Check File Format**: Verify audio files are in supported formats (MP3, OGG, WAV)
3. **Browser Autoplay Policy**: Some browsers require user interaction before playing audio
4. **Check Console**: Look for loading errors in browser console

### Audio Files Not Loading

1. **Verify Public Directory**: Ensure files are in `public/assets/audio/` directory
2. **Check Vite Config**: Verify `public` directory is configured correctly
3. **File Permissions**: Ensure audio files are readable
4. **Network Tab**: Check browser Network tab to see if files are being requested

### Music Not Looping

- Verify `loop: true` is set in `initializeSoundSystem()`
- Check that the audio file itself doesn't have issues

### Volume Issues

- Check volume values in `initializeSoundSystem()` (should be 0.0-1.0)
- Verify `setVolume()` calls are working correctly
- Check browser/system volume settings

## Future Sound Additions

The following sounds are planned but not yet implemented:

- **Weapon Attack Sounds**: Different sounds for each weapon type
- **Coin Pickup Sound**: When player collects experience coins
- **UI Button Clicks**: Sound effects for menu interactions
- **Boss Spawn Sound**: When boss monsters appear
- **Evolution Sound**: When weapons evolve

To add these sounds in the future:
1. Add audio files to `public/assets/audio/sfx/`
2. Load them in `LoadingScene.js`
3. Initialize them in `GameScene.initializeSoundSystem()`
4. Call `.play()` at the appropriate trigger points

## Audio Asset Credits

If you're using royalty-free audio, document your sources here:

- Game Music: [Source/License]
- Death Music: [Source/License]
- Sound Effects: [Source/License]

## Summary

To add sounds to Badger Survivors:

1. **Create directories**: `public/assets/audio/music/` and `public/assets/audio/sfx/`
2. **Add audio files** with exact filenames listed above
3. **Load audio** in `LoadingScene.js` `loadAssets()` method
4. **Initialize sounds** in `GameScene.js` `initializeSoundSystem()` method
5. **Test** that all sounds play correctly

The sound system is already integrated into the game code - you just need to add the audio files and uncomment the initialization code!


