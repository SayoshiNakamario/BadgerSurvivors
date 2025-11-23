import React, { useState, useEffect } from 'react';
import PowerUpService from '../game/PowerUpService';

const PowerUpsScreen = ({ onClose }) => {
  const [powerUps, setPowerUps] = useState([]);
  const [currency, setCurrency] = useState(0);

  useEffect(() => {
    // Load power-ups and currency
    setPowerUps(PowerUpService.getAllPowerUps());
    setCurrency(PowerUpService.getCurrency());
    
    // For demo purposes, give some starting currency if none exists
    if (currency === 0) {
      PowerUpService.addCurrency(500);
      setCurrency(500);
    }
  }, []);

  const handleUnlock = (powerUpId) => {
    const powerUp = powerUps.find(p => p.id === powerUpId);
    if (!powerUp) return;

    // Check if can afford and not maxed
    if (currency >= powerUp.cost && !powerUp.isMaxLevel) {
      // Spend currency
      const success = PowerUpService.spendCurrency(powerUp.cost);
      if (success) {
        // Unlock the power-up
        const unlocked = PowerUpService.unlockPowerUp(powerUpId);
        if (unlocked) {
          // Update state
          setCurrency(PowerUpService.getCurrency());
          setPowerUps(PowerUpService.getAllPowerUps());
        }
      }
    }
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
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    zIndex: 2000,
  };

  const contentStyle = {
    backgroundColor: '#2c3e50',
    padding: '40px',
    borderRadius: '12px',
    maxWidth: '800px',
    width: '90%',
    maxHeight: '80vh',
    overflowY: 'auto',
  };

  const titleStyle = {
    fontSize: '36px',
    color: '#fff',
    fontFamily: 'Arial, sans-serif',
    marginBottom: '20px',
    textAlign: 'center',
  };

  const currencyStyle = {
    fontSize: '20px',
    color: '#f39c12',
    fontFamily: 'Arial, sans-serif',
    marginBottom: '30px',
    textAlign: 'center',
    fontWeight: 'bold',
  };

  const closeButtonStyle = {
    position: 'absolute',
    top: '20px',
    right: '20px',
    padding: '10px 20px',
    fontSize: '16px',
    fontWeight: 'bold',
    color: '#fff',
    backgroundColor: '#e74c3c',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontFamily: 'Arial, sans-serif',
  };

  const powerUpGridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: '20px',
    marginBottom: '20px',
  };

  const powerUpItemStyle = {
    padding: '20px',
    backgroundColor: '#34495e',
    borderRadius: '8px',
    border: '2px solid #4a90e2',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  };

  const powerUpItemLockedStyle = {
    ...powerUpItemStyle,
    borderColor: '#555',
    opacity: 0.7,
  };

  const powerUpItemMaxedStyle = {
    ...powerUpItemStyle,
    borderColor: '#2ecc71',
    backgroundColor: '#1e3a2e',
  };

  const powerUpTitleStyle = {
    fontSize: '20px',
    color: '#fff',
    fontFamily: 'Arial, sans-serif',
    fontWeight: 'bold',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  };

  const powerUpDescriptionStyle = {
    fontSize: '14px',
    color: '#ecf0f1',
    fontFamily: 'Arial, sans-serif',
    lineHeight: '1.6',
  };

  const powerUpLevelStyle = {
    fontSize: '12px',
    color: '#95a5a6',
    fontFamily: 'Arial, sans-serif',
  };

  const upgradeButtonStyle = {
    padding: '10px 20px',
    fontSize: '14px',
    fontWeight: 'bold',
    color: '#fff',
    backgroundColor: '#4a90e2',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontFamily: 'Arial, sans-serif',
    marginTop: '10px',
  };

  const upgradeButtonDisabledStyle = {
    ...upgradeButtonStyle,
    backgroundColor: '#555',
    cursor: 'not-allowed',
    opacity: 0.5,
  };

  const upgradeButtonMaxedStyle = {
    ...upgradeButtonStyle,
    backgroundColor: '#2ecc71',
    cursor: 'default',
  };

  return (
    <div style={containerStyle}>
      <button style={closeButtonStyle} onClick={onClose}>
        Close
      </button>
      <div style={contentStyle}>
        <h2 style={titleStyle}>Power Ups & Buffs</h2>
        <div style={currencyStyle}>
          Available Currency: {currency}
        </div>
        <div style={powerUpGridStyle}>
          {powerUps.map((powerUp) => {
            const canAfford = currency >= powerUp.cost;
            const isMaxed = powerUp.isMaxLevel;
            const isUnlocked = powerUp.isUnlocked;
            
            let itemStyle = powerUpItemStyle;
            if (!isUnlocked && !canAfford) {
              itemStyle = powerUpItemLockedStyle;
            } else if (isMaxed) {
              itemStyle = powerUpItemMaxedStyle;
            }

            let buttonStyle = upgradeButtonStyle;
            if (isMaxed) {
              buttonStyle = upgradeButtonMaxedStyle;
            } else if (!canAfford) {
              buttonStyle = upgradeButtonDisabledStyle;
            }

            return (
              <div key={powerUp.id} style={itemStyle}>
                <div style={powerUpTitleStyle}>
                  <span>{powerUp.name}</span>
                  {isUnlocked && (
                    <span style={{ color: '#2ecc71', fontSize: '14px' }}>
                      ✓ Level {powerUp.currentLevel}/{powerUp.maxLevel}
                    </span>
                  )}
                </div>
                <div style={powerUpDescriptionStyle}>{powerUp.description}</div>
                {isUnlocked && (
                  <div style={powerUpLevelStyle}>
                    Current Level: {powerUp.currentLevel} / {powerUp.maxLevel}
                  </div>
                )}
                <button
                  style={buttonStyle}
                  onClick={() => handleUnlock(powerUp.id)}
                  disabled={!canAfford || isMaxed}
                >
                  {isMaxed
                    ? 'Max Level'
                    : isUnlocked
                    ? `Upgrade (${powerUp.cost})`
                    : `Unlock (${powerUp.cost})`}
                </button>
              </div>
            );
          })}
        </div>
        <p style={{ color: '#95a5a6', fontSize: '12px', textAlign: 'center', marginTop: '20px' }}>
          Power-ups provide permanent passive upgrades to your gameplay
        </p>
      </div>
    </div>
  );
};

export default PowerUpsScreen;

