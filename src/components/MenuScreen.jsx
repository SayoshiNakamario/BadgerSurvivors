import React, { useEffect, useRef } from 'react';
import { useBlockchainContext } from '../context/BlockchainContext';
import ConnectButton from './ConnectButton';
import { audioManager } from '../utils/AudioManager';

const MenuScreen = ({ onStartGame, onPowerUps, onHighScores, onSettings }) => {
  const { isConnected } = useBlockchainContext();
  const buttonPressSoundRef = useRef(null);

  useEffect(() => {
    // Create audio context for button press sound
    // We'll use Phaser's sound system if available, otherwise use Web Audio API
    const playButtonSound = () => {
      // Try to use Phaser sound if available
      if (window.phaserGame && window.phaserGame.scene && window.phaserGame.scene.scenes) {
        const menuScene = window.phaserGame.scene.scenes.find(s => s.scene.key === 'MenuScene');
        if (menuScene && menuScene.sound && menuScene.sound.get('button_press')) {
          const sound = menuScene.sound.add('button_press', { 
            volume: audioManager.getSFXVolume() 
          });
          sound.play();
          return;
        }
      }
      
      // Fallback: Use Web Audio API
      if (!buttonPressSoundRef.current) {
        const audio = new Audio('assets/audio/sfx/buttonPress.wav');
        audio.volume = audioManager.getSFXVolume();
        buttonPressSoundRef.current = audio;
      }
      
      // Clone and play to allow overlapping sounds
      const audio = buttonPressSoundRef.current.cloneNode();
      audio.volume = audioManager.getSFXVolume();
      audio.play().catch(err => {
        // Ignore autoplay errors
        console.warn('Could not play button sound:', err);
      });
    };

    // Store function globally for button clicks
    window.playButtonSound = playButtonSound;

    return () => {
      delete window.playButtonSound;
    };
  }, []);

  const handleButtonClick = (callback) => {
    // Play button sound
    if (window.playButtonSound) {
      window.playButtonSound();
    }
    // Call the original callback
    callback();
  };

  const containerStyle = {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#2c3e50',
    zIndex: 1000,
  };

  const titleStyle = {
    fontSize: '64px',
    color: '#fff',
    fontFamily: 'Arial, sans-serif',
    marginBottom: '20px',
    textAlign: 'center',
    textShadow: '3px 3px 6px rgba(0, 0, 0, 0.7)',
    fontWeight: 'bold',
  };

  const subtitleStyle = {
    fontSize: '20px',
    color: '#ecf0f1',
    fontFamily: 'Arial, sans-serif',
    marginBottom: '60px',
    textAlign: 'center',
  };

  const buttonContainerStyle = {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
    alignItems: 'center',
  };

  const buttonStyle = {
    padding: '16px 32px',
    fontSize: '20px',
    fontWeight: 'bold',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    fontFamily: 'Arial, sans-serif',
    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.3)',
    minWidth: '250px',
    textTransform: 'uppercase',
    letterSpacing: '1px',
  };

  const startButtonStyle = {
    ...buttonStyle,
    backgroundColor: '#4a90e2',
  };

  const powerUpsButtonStyle = {
    ...buttonStyle,
    backgroundColor: '#2ecc71',
  };

  const walletButtonContainerStyle = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '12px',
  };

  return (
    <div style={containerStyle}>
      <h1 style={titleStyle}>Badger Survivors</h1>
      <p style={subtitleStyle}>
        {isConnected ? 'Welcome back! Ready to play?' : 'Connect your wallet or start playing'}
      </p>
      
      <div style={buttonContainerStyle}>
        <button
          style={startButtonStyle}
          onClick={() => handleButtonClick(onStartGame)}
          onMouseEnter={(e) => {
            e.target.style.backgroundColor = '#5ba0f2';
            e.target.style.transform = 'scale(1.05)';
          }}
          onMouseLeave={(e) => {
            e.target.style.backgroundColor = '#4a90e2';
            e.target.style.transform = 'scale(1)';
          }}
        >
          Start Game
        </button>

        <div style={walletButtonContainerStyle}>
          <ConnectButton />
        </div>

        <button
          style={powerUpsButtonStyle}
          onClick={() => handleButtonClick(onPowerUps)}
          onMouseEnter={(e) => {
            e.target.style.backgroundColor = '#3fdd84';
            e.target.style.transform = 'scale(1.05)';
          }}
          onMouseLeave={(e) => {
            e.target.style.backgroundColor = '#2ecc71';
            e.target.style.transform = 'scale(1)';
          }}
        >
          Power Ups
        </button>

        <button
          style={{
            ...buttonStyle,
            backgroundColor: '#9b59b6',
          }}
          onClick={() => handleButtonClick(onHighScores)}
          onMouseEnter={(e) => {
            e.target.style.backgroundColor = '#ab69c6';
            e.target.style.transform = 'scale(1.05)';
          }}
          onMouseLeave={(e) => {
            e.target.style.backgroundColor = '#9b59b6';
            e.target.style.transform = 'scale(1)';
          }}
        >
          High Scores
        </button>

        <button
          style={{
            ...buttonStyle,
            backgroundColor: '#e67e22',
          }}
          onClick={() => handleButtonClick(onSettings)}
          onMouseEnter={(e) => {
            e.target.style.backgroundColor = '#f39c12';
            e.target.style.transform = 'scale(1.05)';
          }}
          onMouseLeave={(e) => {
            e.target.style.backgroundColor = '#e67e22';
            e.target.style.transform = 'scale(1)';
          }}
        >
          Settings
        </button>
      </div>
    </div>
  );
};

export default MenuScreen;

