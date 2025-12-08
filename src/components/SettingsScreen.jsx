import React, { useState, useEffect } from 'react';
import { audioManager } from '../utils/AudioManager';

const SettingsScreen = ({ onBack }) => {
  const [musicVolume, setMusicVolume] = useState(audioManager.getMusicVolume());
  const [sfxVolume, setSfxVolume] = useState(audioManager.getSFXVolume());
  const [dialogVolume, setDialogVolume] = useState(audioManager.getDialogVolume());

  useEffect(() => {
    // Update local state when volume changes externally
    const handleMusicVolumeChange = (e) => {
      setMusicVolume(e.detail.volume);
    };
    const handleSFXVolumeChange = (e) => {
      setSfxVolume(e.detail.volume);
    };
    const handleDialogVolumeChange = (e) => {
      setDialogVolume(e.detail.volume);
    };

    window.addEventListener('musicVolumeChanged', handleMusicVolumeChange);
    window.addEventListener('sfxVolumeChanged', handleSFXVolumeChange);
    window.addEventListener('dialogVolumeChanged', handleDialogVolumeChange);

    return () => {
      window.removeEventListener('musicVolumeChanged', handleMusicVolumeChange);
      window.removeEventListener('sfxVolumeChanged', handleSFXVolumeChange);
      window.removeEventListener('dialogVolumeChanged', handleDialogVolumeChange);
    };
  }, []);

  const handleMusicVolumeChange = (e) => {
    const volume = parseFloat(e.target.value);
    setMusicVolume(volume);
    audioManager.setMusicVolume(volume);
  };

  const handleSFXVolumeChange = (e) => {
    const volume = parseFloat(e.target.value);
    setSfxVolume(volume);
    audioManager.setSFXVolume(volume);
  };

  const handleDialogVolumeChange = (e) => {
    const volume = parseFloat(e.target.value);
    setDialogVolume(volume);
    audioManager.setDialogVolume(volume);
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
    fontSize: '48px',
    color: '#fff',
    fontFamily: 'Arial, sans-serif',
    marginBottom: '40px',
    textAlign: 'center',
    textShadow: '3px 3px 6px rgba(0, 0, 0, 0.7)',
    fontWeight: 'bold',
  };

  const settingsContainerStyle = {
    backgroundColor: '#34495e',
    padding: '40px',
    borderRadius: '12px',
    minWidth: '400px',
    maxWidth: '600px',
    boxShadow: '0 8px 16px rgba(0, 0, 0, 0.3)',
  };

  const sliderContainerStyle = {
    marginBottom: '30px',
  };

  const labelStyle = {
    fontSize: '18px',
    color: '#ecf0f1',
    fontFamily: 'Arial, sans-serif',
    marginBottom: '10px',
    display: 'block',
  };

  const sliderStyle = {
    width: '100%',
    height: '8px',
    borderRadius: '4px',
    outline: 'none',
    backgroundColor: '#2c3e50',
    cursor: 'pointer',
  };

  const valueStyle = {
    fontSize: '16px',
    color: '#95a5a6',
    fontFamily: 'Arial, sans-serif',
    marginTop: '5px',
    textAlign: 'right',
  };

  const buttonStyle = {
    padding: '12px 24px',
    fontSize: '18px',
    fontWeight: 'bold',
    color: '#fff',
    backgroundColor: '#4a90e2',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    fontFamily: 'Arial, sans-serif',
    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.3)',
    marginTop: '20px',
    width: '100%',
  };

  return (
    <div style={containerStyle}>
      <h1 style={titleStyle}>Settings</h1>
      
      <div style={settingsContainerStyle}>
        <div style={sliderContainerStyle}>
          <label style={labelStyle}>Music Volume</label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={musicVolume}
            onChange={handleMusicVolumeChange}
            style={sliderStyle}
          />
          <div style={valueStyle}>{Math.round(musicVolume * 100)}%</div>
        </div>

        <div style={sliderContainerStyle}>
          <label style={labelStyle}>Sound Effects Volume</label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={sfxVolume}
            onChange={handleSFXVolumeChange}
            style={sliderStyle}
          />
          <div style={valueStyle}>{Math.round(sfxVolume * 100)}%</div>
        </div>

        <div style={sliderContainerStyle}>
          <label style={labelStyle}>Dialog Volume</label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={dialogVolume}
            onChange={handleDialogVolumeChange}
            style={sliderStyle}
          />
          <div style={valueStyle}>{Math.round(dialogVolume * 100)}%</div>
        </div>

        <button
          style={buttonStyle}
          onClick={() => {
            console.log('Settings screen back button clicked, dispatching close-settings event');
            // Dispatch event to Phaser to resume game
            window.dispatchEvent(new CustomEvent('close-settings'));
            onBack();
          }}
          onMouseEnter={(e) => {
            e.target.style.backgroundColor = '#5ba0f2';
            e.target.style.transform = 'scale(1.02)';
          }}
          onMouseLeave={(e) => {
            e.target.style.backgroundColor = '#4a90e2';
            e.target.style.transform = 'scale(1)';
          }}
        >
          Back
        </button>
      </div>
    </div>
  );
};

export default SettingsScreen;

