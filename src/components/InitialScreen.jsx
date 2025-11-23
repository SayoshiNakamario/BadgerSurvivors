import React from 'react';
import ConnectButton from './ConnectButton';

const InitialScreen = ({ onWalletConnected }) => {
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
    textShadow: '2px 2px 4px rgba(0, 0, 0, 0.5)',
  };

  const subtitleStyle = {
    fontSize: '18px',
    color: '#ecf0f1',
    fontFamily: 'Arial, sans-serif',
    marginBottom: '60px',
    textAlign: 'center',
  };

  return (
    <div style={containerStyle}>
      <h1 style={titleStyle}>Badger Survivors</h1>
      <p style={subtitleStyle}>Connect your Bitcoin Cash wallet to begin</p>
      <ConnectButton onConnect={onWalletConnected} />
    </div>
  );
};

export default InitialScreen;

