import React, { useState, useEffect } from 'react';
import { BlockchainProvider, useBlockchainContext } from './context/BlockchainContext';
import MenuScreen from './components/MenuScreen';
import PowerUpsScreen from './components/PowerUpsScreen';
import SettingsScreen from './components/SettingsScreen';
import PhaserGame from './PhaserGame';

// Inner component to access BlockchainContext
const AppContent = () => {
  const { refreshUTXOs } = useBlockchainContext();
  const [gameStarted, setGameStarted] = useState(false);
  const [showPowerUps, setShowPowerUps] = useState(false);
  const [showHighScores, setShowHighScores] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [currentScene, setCurrentScene] = useState('menu'); // 'menu', 'heroSelect', 'game', 'highScores'

  useEffect(() => {
    // Expose refreshUTXOs to window for HighScoreRankingScene
    window.refreshUTXOs = refreshUTXOs;

    return () => {
      delete window.refreshUTXOs;
    };
  }, [refreshUTXOs]);

  useEffect(() => {
    // Listen for return-to-menu event from Phaser (including HighScoreRankingScene)
    const handleReturnToMenu = () => {
      setGameStarted(false);
      setCurrentScene('menu');
      setShowHighScores(false);
    };

    window.addEventListener('return-to-menu', handleReturnToMenu);

    return () => {
      window.removeEventListener('return-to-menu', handleReturnToMenu);
    };
  }, []);

  useEffect(() => {
    // Listen for refresh-utxos event from HighScoreRankingScene
    const handleRefreshUtxos = () => {
      // This will trigger a refresh in BlockchainContext
      // The context will dispatch utxos-updated event which HighScoreRankingScene listens to
      if (window.refreshUTXOs) {
        window.refreshUTXOs();
      }
    };

    window.addEventListener('refresh-utxos', handleRefreshUtxos);

    return () => {
      window.removeEventListener('refresh-utxos', handleRefreshUtxos);
    };
  }, []);

  const handleStartGame = () => {
    setCurrentScene('heroSelect');
    // Start the Phaser game if it hasn't started
    if (!gameStarted) {
      setGameStarted(true);
      // Wait a bit longer for Phaser to fully initialize, then trigger scene change
      setTimeout(() => {
        console.log('Dispatching scene change to HeroSelectScene');
        window.dispatchEvent(new CustomEvent('phaser-scene-change', { 
          detail: { scene: 'HeroSelectScene' } 
        }));
      }, 500); // Increased delay to ensure Phaser is ready
    } else {
      // Phaser is already initialized, trigger scene change immediately
      console.log('Dispatching scene change to HeroSelectScene (game already started)');
      window.dispatchEvent(new CustomEvent('phaser-scene-change', { 
        detail: { scene: 'HeroSelectScene' } 
      }));
    }
  };

  const handlePowerUps = () => {
    setShowPowerUps(true);
  };

  const handleClosePowerUps = () => {
    setShowPowerUps(false);
  };

  const handleHighScores = () => {
    setShowHighScores(true);
    setGameStarted(true);
    // Wait for Phaser to initialize, then trigger scene change
    setTimeout(() => {
      console.log('Dispatching scene change to HighScoreRankingScene');
      window.dispatchEvent(new CustomEvent('phaser-scene-change', { 
        detail: { 
          scene: 'HighScoreRankingScene',
          data: { utxos: [] } // Will be updated via event system
        } 
      }));
    }, 500);
  };

  const handleSettings = () => {
    setShowSettings(true);
  };

  const handleCloseSettings = () => {
    setShowSettings(false);
  };

  useEffect(() => {
    // Listen for return-to-menu event from Phaser (including HighScoreRankingScene)
    const handleReturnToMenu = () => {
      setGameStarted(false);
      setCurrentScene('menu');
      setShowHighScores(false);
    };

    window.addEventListener('return-to-menu', handleReturnToMenu);

    return () => {
      window.removeEventListener('return-to-menu', handleReturnToMenu);
    };
  }, []);

  useEffect(() => {
    // Listen for refresh-utxos event from HighScoreRankingScene
    const handleRefreshUtxos = () => {
      // This will trigger a refresh in BlockchainContext
      // The context will dispatch utxos-updated event which HighScoreRankingScene listens to
      if (window.refreshUTXOs) {
        window.refreshUTXOs();
      }
    };

    window.addEventListener('refresh-utxos', handleRefreshUtxos);

    return () => {
      window.removeEventListener('refresh-utxos', handleRefreshUtxos);
    };
  }, []);

  useEffect(() => {
    // Listen for open-settings event from GameScene
    const handleOpenSettings = () => {
      setShowSettings(true);
    };

    window.addEventListener('open-settings', handleOpenSettings);

    return () => {
      window.removeEventListener('open-settings', handleOpenSettings);
    };
  }, []);

  return (
    <>
      {/* Always render PhaserGame so LoadingScene runs and audio loads */}
      <PhaserGame />
      {showSettings ? (
        <SettingsScreen onBack={handleCloseSettings} />
      ) : (
        <>
          {!gameStarted && (
            <MenuScreen 
              onStartGame={handleStartGame}
              onPowerUps={handlePowerUps}
              onHighScores={handleHighScores}
              onSettings={handleSettings}
            />
          )}
          {showPowerUps && <PowerUpsScreen onClose={handleClosePowerUps} />}
        </>
      )}
    </>
  );
};

function App() {
  return (
    <BlockchainProvider>
      <AppContent />
    </BlockchainProvider>
  );
}

export default App;

