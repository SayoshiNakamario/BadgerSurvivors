import Phaser from 'phaser';

/**
 * High Score Ranking Scene
 * Displays top scores from UTXOs, ranked by high score
 */
export default class HighScoreRankingScene extends Phaser.Scene {
  constructor() {
    super({ key: 'HighScoreRankingScene' });
    this.rankingData = [];
    this.refreshButton = null;
    this.backButton = null;
  }

  init(data) {
    // Receive UTXO data from React/previous scene
    // Data format: { utxos: [...] }
    if (data && data.utxos) {
      this.rankingData = this.prepareRankingData(data.utxos);
    } else {
      // Try to get from game registry (set by React)
      const storedUtxos = this.game.registry.get('utxos');
      if (storedUtxos) {
        this.rankingData = this.prepareRankingData(storedUtxos);
      }
    }
  }

  create() {
    const { width, height } = this.cameras.main;

    // Background
    this.add.rectangle(width / 2, height / 2, width, height, 0x1a1a2e);
    
    // Title
    const titleText = this.add.text(width / 2, 50, 'HIGH SCORES', {
      fontSize: '48px',
      fill: '#fff',
      fontFamily: 'Arial',
      fontWeight: 'bold'
    }).setOrigin(0.5);
    titleText.setStroke('#000', 4);

    // Subtitle
    this.add.text(width / 2, 100, 'Top Players', {
      fontSize: '24px',
      fill: '#ccc',
      fontFamily: 'Arial'
    }).setOrigin(0.5);

    // Display rankings
    this.displayRankings();

    // Refresh button
    this.refreshButton = this.add.text(width / 2, height - 120, 'REFRESH', {
      fontSize: '24px',
      fill: '#4a90e2',
      fontFamily: 'Arial',
      fontWeight: 'bold'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    this.refreshButton.on('pointerdown', () => {
      this.refreshRankings();
    });

    this.refreshButton.on('pointerover', () => {
      this.refreshButton.setStyle({ fill: '#5ba0f2' });
    });

    this.refreshButton.on('pointerout', () => {
      this.refreshButton.setStyle({ fill: '#4a90e2' });
    });

    // Back button
    this.backButton = this.add.text(width / 2, height - 60, 'BACK TO MENU', {
      fontSize: '24px',
      fill: '#fff',
      fontFamily: 'Arial',
      fontWeight: 'bold'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    this.backButton.on('pointerdown', () => {
      // Dispatch event to React to return to menu
      window.dispatchEvent(new CustomEvent('return-to-menu'));
    });

    this.backButton.on('pointerover', () => {
      this.backButton.setStyle({ fill: '#ccc' });
    });

    this.backButton.on('pointerout', () => {
      this.backButton.setStyle({ fill: '#fff' });
    });

    // Listen for UTXO updates from React
    window.addEventListener('utxos-updated', this.handleUtxosUpdate.bind(this));
  }

  shutdown() {
    // Cleanup event listener
    window.removeEventListener('utxos-updated', this.handleUtxosUpdate.bind(this));
  }

  /**
   * Prepare ranking data from UTXOs
   * Extracts commitment data and sorts by high score
   */
  prepareRankingData(utxos) {
    if (!utxos || !Array.isArray(utxos)) {
      return [];
    }

    // Extract entries with commitment data
    const entries = utxos
      .filter(utxo => utxo.commitment && utxo.commitment.highScore !== undefined)
      .map(utxo => ({
        ownerAddress: utxo.commitment.ownerAddress || 'Unknown',
        highScore: utxo.commitment.highScore || 0,
        gamesPlayed: utxo.commitment.gamesPlayed || 0,
        nftID: utxo.commitment.nftID || 0
      }));

    // Sort by high score (descending)
    entries.sort((a, b) => b.highScore - a.highScore);

    return entries;
  }

  /**
   * Display rankings on screen
   */
  displayRankings() {
    const { width, height } = this.cameras.main;

    // Clear previous ranking display
    if (this.rankingContainer) {
      this.rankingContainer.destroy(true);
    }

    // Create container for rankings
    this.rankingContainer = this.add.container(width / 2, 200);

    if (this.rankingData.length === 0) {
      // No data message
      const noDataText = this.add.text(0, 0, 'No ranking data available.\nConnect wallet and play games to see scores!', {
        fontSize: '24px',
        fill: '#888',
        fontFamily: 'Arial',
        align: 'center'
      }).setOrigin(0.5);
      this.rankingContainer.add(noDataText);
      return;
    }

    // Header row
    const headerY = -150;
    this.add.text(-550, headerY, 'Rank', {
      fontSize: '20px',
      fill: '#4a90e2',
      fontFamily: 'Arial',
      fontWeight: 'bold'
    }).setOrigin(0, 0.5);
    
    this.add.text(-400, headerY, 'Address', {
      fontSize: '20px',
      fill: '#4a90e2',
      fontFamily: 'Arial',
      fontWeight: 'bold'
    }).setOrigin(0, 0.5);
    
    this.add.text(0, headerY, 'High Score', {
      fontSize: '20px',
      fill: '#4a90e2',
      fontFamily: 'Arial',
      fontWeight: 'bold'
    }).setOrigin(0.5, 0.5);
    
    this.add.text(200, headerY, 'Games', {
      fontSize: '20px',
      fill: '#4a90e2',
      fontFamily: 'Arial',
      fontWeight: 'bold'
    }).setOrigin(0, 0.5);
    
    this.add.text(350, headerY, 'NFT ID', {
      fontSize: '20px',
      fill: '#4a90e2',
      fontFamily: 'Arial',
      fontWeight: 'bold'
    }).setOrigin(0, 0.5);

    // Display top 10 entries
    const topEntries = this.rankingData.slice(0, 10);
    const startY = -100;
    const spacing = 45;

    topEntries.forEach((entry, index) => {
      const y = startY + (index * spacing);
      const rank = index + 1;

      // Rank number
      const rankColor = rank === 1 ? '#ffd700' : rank === 2 ? '#c0c0c0' : rank === 3 ? '#cd7f32' : '#fff';
      this.add.text(-550, y, `${rank}.`, {
        fontSize: '22px',
        fill: rankColor,
        fontFamily: 'Arial',
        fontWeight: 'bold'
      }).setOrigin(0, 0.5);

      // Owner address (truncated)
      const address = entry.ownerAddress;
      const truncatedAddress = address.length > 20 
        ? `${address.substring(0, 8)}...${address.substring(address.length - 6)}`
        : address;
      
      this.add.text(-400, y, truncatedAddress, {
        fontSize: '18px',
        fill: '#fff',
        fontFamily: 'Arial'
      }).setOrigin(0, 0.5);

      // High score
      this.add.text(0, y, entry.highScore.toLocaleString(), {
        fontSize: '20px',
        fill: rankColor,
        fontFamily: 'Arial',
        fontWeight: 'bold'
      }).setOrigin(0.5, 0.5);

      // Games played
      this.add.text(200, y, entry.gamesPlayed.toString(), {
        fontSize: '18px',
        fill: '#ccc',
        fontFamily: 'Arial'
      }).setOrigin(0, 0.5);

      // NFT ID
      this.add.text(350, y, entry.nftID.toString(), {
        fontSize: '18px',
        fill: '#ccc',
        fontFamily: 'Arial'
      }).setOrigin(0, 0.5);
    });

    // Show total entries count
    if (this.rankingData.length > 10) {
      this.add.text(0, startY + (10 * spacing) + 20, `Showing top 10 of ${this.rankingData.length} entries`, {
        fontSize: '16px',
        fill: '#888',
        fontFamily: 'Arial'
      }).setOrigin(0.5, 0.5);
    }
  }

  /**
   * Handle UTXO updates from React
   */
  handleUtxosUpdate(event) {
    if (event.detail && event.detail.utxos) {
      this.rankingData = this.prepareRankingData(event.detail.utxos);
      this.displayRankings();
    }
  }

  /**
   * Refresh rankings by requesting update from React
   */
  refreshRankings() {
    // Dispatch event to React to refresh UTXOs
    window.dispatchEvent(new CustomEvent('refresh-utxos'));
    
    // Show loading message
    if (this.refreshButton) {
      const originalText = this.refreshButton.text;
      this.refreshButton.setText('REFRESHING...');
      this.refreshButton.setStyle({ fill: '#888' });
      
      // Reset after 2 seconds
      this.time.delayedCall(2000, () => {
        if (this.refreshButton) {
          this.refreshButton.setText(originalText);
          this.refreshButton.setStyle({ fill: '#4a90e2' });
        }
      });
    }
  }
}

