import React, { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { useBlockchainContext } from './context/BlockchainContext';
import ConnectButton from './components/ConnectButton';
import MenuScene from './scenes/MenuScene';
import HeroSelectScene from './scenes/HeroSelectScene';
import GameScene from './scenes/GameScene';
import LoadingScene from './scenes/LoadingScene';
import HighScoreRankingScene from './scenes/HighScoreRankingScene';

const PhaserGame = () => {
  const gameRef = useRef(null);
  const phaserGameRef = useRef(null);
  const { usersAddress, isConnected } = useBlockchainContext();

  useEffect(() => {
    if (!gameRef.current || phaserGameRef.current) return;

    const config = {
      type: Phaser.AUTO,
      width: 1280,
      height: 720,
      parent: gameRef.current,
      backgroundColor: '#2c3e50',
      physics: {
        default: 'arcade',
        arcade: {
          gravity: { y: 0 },
          debug: false
        }
      },
      scene: [LoadingScene, MenuScene, HeroSelectScene, GameScene, HighScoreRankingScene],
      pixelArt: true,
      roundPixels: true,
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: 1280,
        height: 720,
        // Remove min/max constraints to allow full window scaling
        // The game will scale proportionally to fill the container
      }
    };

    phaserGameRef.current = new Phaser.Game(config);
    
    // Store reference globally for audio access
    window.phaserGame = phaserGameRef.current;
    
    // Handle window resize to scale the game
    const handleResize = () => {
      if (phaserGameRef.current && phaserGameRef.current.scale) {
        phaserGameRef.current.scale.refresh();
      }
    };
    
    window.addEventListener('resize', handleResize);
    
    // Store handler for cleanup
    phaserGameRef.current.resizeHandler = handleResize;

    // Listen for scene change events from React
    const handleSceneChange = (event) => {
      if (!phaserGameRef.current) return;
      
      const sceneName = event.detail?.scene;
      if (!sceneName) return;
      
      // Wait for game to be ready
      const trySceneChange = () => {
        if (phaserGameRef.current && phaserGameRef.current.scene) {
          const scene = phaserGameRef.current.scene.getScene(sceneName);
          if (scene) {
            console.log('Transitioning to scene:', sceneName);
            phaserGameRef.current.scene.start(sceneName, event.detail.data);
          } else {
            console.warn('Scene not found:', sceneName, 'Available scenes:', phaserGameRef.current.scene.scenes.map(s => s.scene.key));
            // Retry after a short delay
            setTimeout(trySceneChange, 100);
          }
        } else {
          // Game not ready yet, retry
          setTimeout(trySceneChange, 100);
        }
      };
      
      trySceneChange();
    };

    window.addEventListener('phaser-scene-change', handleSceneChange);

    // Store handler for cleanup
    phaserGameRef.current.sceneChangeHandler = handleSceneChange;

    return () => {
      window.removeEventListener('phaser-scene-change', handleSceneChange);
      if (phaserGameRef.current) {
        if (phaserGameRef.current.resizeHandler) {
          window.removeEventListener('resize', phaserGameRef.current.resizeHandler);
        }
        phaserGameRef.current.destroy(true);
        phaserGameRef.current = null;
      }
    };
  }, []);

  const walletInfoStyle = {
    position: 'absolute',
    top: '20px',
    right: '20px',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    padding: '12px 16px',
    borderRadius: '8px',
    color: '#fff',
    fontFamily: 'Arial, sans-serif',
    fontSize: '14px',
    zIndex: 1000,
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    // Hide wallet button during gameplay (GameScene)
    visibility: phaserGameRef.current && phaserGameRef.current.scene ? 
      (phaserGameRef.current.scene.getScene('GameScene')?.scene.isActive() ? 'hidden' : 'visible') : 
      'visible'
  };

  const addressTextStyle = {
    margin: 0,
    wordBreak: 'break-all',
    maxWidth: '300px',
  };

  const formatAddress = (address) => {
    if (!address) return '';
    if (address.length <= 20) return address;
    return `${address.substring(0, 10)}...${address.substring(address.length - 10)}`;
  };

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden', margin: 0, padding: 0 }}>
      <div ref={gameRef} id="game-container" style={{ width: '100%', height: '100%' }}></div>
      <div style={walletInfoStyle}>
        <ConnectButton />
        {isConnected && usersAddress && (
          <p style={addressTextStyle}>
            <strong>Connected Address:</strong><br />
            {formatAddress(usersAddress)}
          </p>
        )}
      </div>
    </div>
  );
};

export default PhaserGame;

