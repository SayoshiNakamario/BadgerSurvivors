# Dialog System Guide

This guide explains the dialog system used in Badger Survivors, including both visual dialog boxes and boss dialog audio, and how to customize them.

## Overview

Sound files created with elevenlabs.io:
Game character | voice style
badger: 
boss: Callum

The game features two dialog systems:

1. **Visual Dialog System** - StarFox64-style dialog boxes that display text with speaker images
2. **Boss Dialog Audio System** - Contextual audio clips that play during boss fights based on boss health/phase

Both systems work together to create an immersive boss fight experience.

## Visual Dialog System

### How It Works

The visual dialog system (`DialogSystem`) displays text boxes with speaker images in various positions on screen. It's used primarily during boss fights to show character dialogue.

**File Location**: `src/game/DialogSystem.js`

### Dialog Box Features

- **Speaker Image**: 80x80 pixel image on the left side (or colored placeholder rectangle)
- **Text Display**: Dialog text displayed beside the speaker image
- **Positioning**: Configurable positions (bottom-left, top-right, top-left, bottom-right)
- **Auto-close**: Can be set to automatically close after a duration
- **Fixed to Camera**: Dialog boxes stay on screen regardless of camera movement

### Usage Example

```javascript
// In GameScene.js
this.dialogSystem = new DialogSystem(this);

// Show player dialog
this.dialogSystem.showDialog('player', 'Now what?', 'bottom-left', 3000);

// Show boss dialog
this.dialogSystem.showDialog('boss', 'Die!', 'top-right', 3000);
```

### Parameters

- `speaker` (string): Speaker identifier ('player' or 'boss')
- `text` (string): Dialog text to display
- `position` (string): Position on screen ('bottom-left', 'top-right', 'top-left', 'bottom-right')
- `duration` (number): Duration in milliseconds (0 = until manually closed)
- `speakerImageKey` (string, optional): Sprite key for speaker image (if not provided, uses colored placeholder)

### Customizing Visual Dialogs

#### Adding Speaker Images

To use custom speaker images instead of placeholder rectangles:

1. Load your speaker image in `LoadingScene.js`:
```javascript
this.load.image('player_portrait', 'assets/sprites/dialog/player_portrait.png');
this.load.image('boss_portrait', 'assets/sprites/dialog/boss_portrait.png');
```

2. Pass the image key when showing dialog:
```javascript
this.dialogSystem.showDialog('player', 'Now what?', 'bottom-left', 3000, 'player_portrait');
this.dialogSystem.showDialog('boss', 'Die!', 'top-right', 3000, 'boss_portrait');
```

#### Modifying Dialog Appearance

To change dialog box appearance, edit `src/game/DialogSystem.js`:

- **Dialog Size**: Modify `dialogWidth` and `dialogHeight` (default: 500x120)
- **Speaker Image Size**: Modify `imageSize` (default: 80)
- **Colors**: Modify background color (`0x000000, 0.8`) and stroke color (`0xffffff`)
- **Text Style**: Modify font size, color, and family in the `dialogText` creation

## Boss Dialog Audio System

### How It Works

The boss dialog audio system automatically plays contextual audio clips during boss fights. Audio files are selected based on the boss's current health phase and play every 10 seconds (or immediately on phase transitions).

**File Location**: `src/game/BossCombatSystem.js`

### Boss Phases

The boss has 3 phases based on health percentage:

- **Phase 1** (100-66% health): "Aggressive" phase
- **Phase 2** (66-33% health): "Enraged" phase  
- **Phase 3** (33-0% health): "Desperate" phase

Each phase has 3 different audio files that are randomly selected when dialog audio plays.

### Audio File Structure

Boss dialog audio files are located in:
```
public/assets/audio/dialog/
```

### Required Audio Files

You need **9 audio files** total (3 per phase):

#### Phase 1 Audio Files (100-66% health)
- `boss_phase1_1.wav`
- `boss_phase1_2.wav`
- `boss_phase1_3.wav`

#### Phase 2 Audio Files (66-33% health)
- `boss_phase2_1.wav`
- `boss_phase2_2.wav`
- `boss_phase2_3.wav`

#### Phase 3 Audio Files (33-0% health)
- `boss_phase3_1.wav`
- `boss_phase3_2.wav`
- `boss_phase3_3.wav`

### How to Add/Replace Boss Dialog Audio Files

#### Step 1: Prepare Your Audio Files

1. Create or obtain 9 audio files (one for each slot)
2. Name them exactly as listed above
3. Recommended format: **WAV** or **OGG** (WAV for best quality, OGG for smaller file size)
4. Recommended length: 1-3 seconds per clip
5. Recommended sample rate: 44.1kHz

#### Step 2: Place Files in Correct Location

Place all 9 files in:
```
public/assets/audio/dialog/
```

Your directory structure should look like:
```
public/
  assets/
    audio/
      dialog/
        boss_phase1_1.wav
        boss_phase1_2.wav
        boss_phase1_3.wav
        boss_phase2_1.wav
        boss_phase2_2.wav
        boss_phase2_3.wav
        boss_phase3_1.wav
        boss_phase3_2.wav
        boss_phase3_3.wav
```

#### Step 3: Verify Loading

The audio files are automatically loaded in `src/scenes/LoadingScene.js`. No code changes are needed if you use the exact filenames listed above.

#### Step 4: Test

1. Start the game and reach the boss phase (timer reaches 0)
2. Boss dialog audio should play:
   - Immediately when boss spawns (Phase 1)
   - Every 10 seconds during the fight
   - Immediately when boss transitions to Phase 2 (at 66% health)
   - Immediately when boss transitions to Phase 3 (at 33% health)

### Audio File Loading

Audio files are loaded in `src/scenes/LoadingScene.js`:

```javascript
// Phase 1 (100-66% health) dialog sounds
this.load.audio('boss_dialog_phase1_1', 'assets/audio/dialog/boss_phase1_1.wav');
this.load.audio('boss_dialog_phase1_2', 'assets/audio/dialog/boss_phase1_2.wav');
this.load.audio('boss_dialog_phase1_3', 'assets/audio/dialog/boss_phase1_3.wav');

// Phase 2 (66-33% health) dialog sounds
this.load.audio('boss_dialog_phase2_1', 'assets/audio/dialog/boss_phase2_2.wav');
this.load.audio('boss_dialog_phase2_2', 'assets/audio/dialog/boss_phase2_2.wav');
this.load.audio('boss_dialog_phase2_3', 'assets/audio/dialog/boss_phase2_3.wav');

// Phase 3 (33-0% health) dialog sounds
this.load.audio('boss_dialog_phase3_1', 'assets/audio/dialog/boss_phase3_1.wav');
this.load.audio('boss_dialog_phase3_2', 'assets/audio/dialog/boss_phase3_2.wav');
this.load.audio('boss_dialog_phase3_3', 'assets/audio/dialog/boss_phase3_3.wav');
```

### Customizing Audio Behavior

#### Changing Dialog Interval

To change how often dialog audio plays (default: 10 seconds), edit `src/game/BossCombatSystem.js`:

```javascript
// In constructor
this.dialogInterval = 10000; // Change to desired milliseconds (e.g., 15000 for 15 seconds)
```

#### Adding More Audio Files Per Phase

To add more variety (e.g., 5 files per phase instead of 3):

1. Add more audio files:
   - `boss_phase1_4.wav`, `boss_phase1_5.wav`, etc.

2. Load them in `LoadingScene.js`:
```javascript
this.load.audio('boss_dialog_phase1_4', 'assets/audio/dialog/boss_phase1_4.wav');
this.load.audio('boss_dialog_phase1_5', 'assets/audio/dialog/boss_phase1_5.wav');
```

3. Update `getPhaseAudioKeys()` in `BossCombatSystem.js`:
```javascript
getPhaseAudioKeys() {
  const phaseAudioMap = {
    1: ['boss_dialog_phase1_1', 'boss_dialog_phase1_2', 'boss_dialog_phase1_3', 
        'boss_dialog_phase1_4', 'boss_dialog_phase1_5'],
    2: ['boss_dialog_phase2_1', 'boss_dialog_phase2_2', 'boss_dialog_phase2_3',
        'boss_dialog_phase2_4', 'boss_dialog_phase2_5'],
    3: ['boss_dialog_phase3_1', 'boss_dialog_phase3_2', 'boss_dialog_phase3_3',
        'boss_dialog_phase3_4', 'boss_dialog_phase3_5']
  };
  
  return phaseAudioMap[this.currentPhase] || [];
}
```

#### Changing Audio Volume

Boss dialog audio uses the SFX volume setting. Players can adjust this in the Settings menu. The volume is controlled by `AudioManager` and respects the global SFX volume setting.

## Technical Details

### Dialog Audio Timing

- **Initial Play**: When boss spawns (Phase 1)
- **Regular Interval**: Every 10 seconds while boss is alive
- **Phase Transitions**: Immediately when boss transitions to a new phase
- **Cooldown**: Prevents overlapping audio clips

### Audio Selection Logic

1. System checks current boss phase (based on health percentage)
2. Retrieves list of audio keys for that phase
3. Randomly selects one audio key from the list
4. Checks if audio file exists in cache
5. Plays audio with SFX volume setting
6. Logs to console for debugging

### Error Handling

If an audio file is missing:
- System logs a warning to console
- Game continues without crashing
- Next dialog attempt will try again

### Code References

- **Dialog System**: `src/game/DialogSystem.js`
- **Boss Combat System**: `src/game/BossCombatSystem.js`
- **Audio Loading**: `src/scenes/LoadingScene.js`
- **Dialog Usage**: `src/scenes/GameScene.js` (lines ~2345, ~2527)

## Troubleshooting

### Dialog Audio Not Playing

1. **Check File Names**: Ensure filenames match exactly (case-sensitive)
2. **Check File Location**: Files must be in `public/assets/audio/dialog/`
3. **Check Console**: Look for warnings about missing audio files
4. **Check Audio Format**: Ensure files are WAV, OGG, or MP3 format
5. **Check Volume**: Ensure SFX volume is not muted in settings

### Dialog Boxes Not Appearing

1. **Check DialogSystem Initialization**: Ensure `this.dialogSystem = new DialogSystem(this)` is called in `GameScene.create()`
2. **Check Dialog Calls**: Verify `showDialog()` is being called with correct parameters
3. **Check Duration**: If duration is 0, dialog won't auto-close (must be manually closed)

### Audio Files Not Loading

1. **Check LoadingScene**: Verify audio files are listed in `loadAssets()` method
2. **Check File Paths**: Ensure paths in `load.audio()` match actual file locations
3. **Check Browser Console**: Look for 404 errors indicating missing files

## Best Practices

### Audio File Recommendations

- **Format**: Use WAV for best quality, OGG for smaller file size
- **Length**: Keep clips short (1-3 seconds) to avoid interrupting gameplay
- **Volume**: Normalize audio levels so all clips play at similar volumes
- **Content**: Match audio tone to boss phase (confident → angry → desperate)

### Dialog Text Recommendations

- **Length**: Keep text short (1-2 lines) for readability
- **Tone**: Match text to boss phase and visual dialog audio
- **Timing**: Coordinate visual dialog with audio for best effect

## Example: Complete Dialog Sequence

Here's how dialogs are used during the boss fight:

```javascript
// In GameScene.startBossPhase()

// 1. Screen shake starts
this.startScreenShake(5000);

// 2. Player dialog after 1 second
this.time.delayedCall(1000, () => {
  this.dialogSystem.showDialog('player', 'Now what?', 'bottom-left', 3000);
});

// 3. Boss spawns after 4.5 seconds
this.time.delayedCall(4500, () => {
  this.spawnBoss();
  // Boss dialog audio plays automatically via BossCombatSystem
  // Visual dialog shows after boss appearance animation
  this.dialogSystem.showDialog('boss', 'Die!', 'top-right', 3000);
});

// 4. Boss dialog audio continues every 10 seconds automatically
// 5. Phase transitions trigger immediate dialog audio
```

## Summary

- **Visual Dialogs**: Use `DialogSystem.showDialog()` to display text boxes
- **Boss Audio**: Place 9 audio files in `public/assets/audio/dialog/` with exact names
- **No Code Changes**: Audio files are auto-loaded if named correctly
- **Customization**: Edit `BossCombatSystem.js` to change timing or add more files
- **Volume Control**: Uses SFX volume setting from Settings menu

For questions or issues, check the console for error messages and verify file paths match exactly.

