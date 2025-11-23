/**
 * BadgerNFTService - Filters and manages Badger NFTs from user UTXOs
 * Filters UTXOs based on the Badger token category
 */

import CommitmentParser from '../utils/CommitmentParser';

class BadgerNFTService {
  constructor(utxoService) {
    this.utxoService = utxoService;
    this.badgerNFTs = [];
    this.BADGER_TOKEN_CATEGORY = '242f6ecedb404c743477e35b09733a56cacae34f3109d5cee1cbc1d5630affd7';
    this.nftUpdateListeners = []; // Listeners for NFT updates
    this.commitmentParser = new CommitmentParser();
    
    // Subscribe to UTXO updates to automatically refresh Badger NFTs
    if (this.utxoService) {
      this.utxoService.addUTXOUpdateListener((utxos) => {
        console.log('[BadgerNFTService] UTXOs updated, filtering Badger NFTs...');
        const previousCount = this.badgerNFTs.length;
        this.filterBadgerNFTs();
        
        // Notify listeners if NFT count changed
        if (this.badgerNFTs.length !== previousCount) {
          this.notifyNFTUpdateListeners();
        }
      });
      
      // Filter initial NFTs if UTXOs are already available
      const initialUTXOs = this.utxoService.getUsersUTXOs();
      if (initialUTXOs && initialUTXOs.length > 0) {
        console.log('[BadgerNFTService] Initial UTXOs found, filtering Badger NFTs...');
        this.filterBadgerNFTs();
      }
    }
  }

  /**
   * Filter Badger NFTs from user UTXOs
   * @returns {Array} Array of Badger NFT UTXOs
   */
  filterBadgerNFTs() {
    if (!this.utxoService) {
      console.warn('[BadgerNFTService] UTXOService not available');
      this.badgerNFTs = [];
      return this.badgerNFTs;
    }

    const utxos = this.utxoService.getUsersUTXOs();
    console.log(`[BadgerNFTService] Filtering ${utxos.length} UTXOs for Badger NFTs...`);
    
    if (!utxos || utxos.length === 0) {
      console.log('[BadgerNFTService] No UTXOs available to filter');
      this.badgerNFTs = [];
      return this.badgerNFTs;
    }

    // Filter UTXOs that have Badger token category
    this.badgerNFTs = utxos.filter(utxo => {
      try {
        // Check if UTXO has token data (support both 'token' and 'token_data' structures)
        const tokenData = utxo.token || utxo.token_data;
        if (!tokenData) {
          return false;
        }

        // Check if token has category matching Badger token category
        // Support multiple possible field names: category, tokenCategory
        const tokenCategory = tokenData.category || tokenData.tokenCategory;
        if (!tokenCategory) {
          return false;
        }

        // Compare token category (case-insensitive)
        const categoryMatches = tokenCategory.toLowerCase() === this.BADGER_TOKEN_CATEGORY.toLowerCase();
        if (!categoryMatches) {
          return false;
        }

        // Check if NFT has commitment and it's 40 bytes (80 hex characters)
        const nftData = tokenData.nft;
        if (!nftData || !nftData.commitment) {
          console.log('[BadgerNFTService] Badger token category matches but missing NFT commitment:', {
            txid: utxo.txid || utxo.txHash || utxo.tx_hash,
            vout: utxo.vout || utxo.txPos || utxo.tx_pos
          });
          return false;
        }

        const commitment = nftData.commitment;
        // Commitment should be a hex string, 40 bytes = 80 hex characters
        // Remove '0x' prefix if present
        const commitmentHex = commitment.startsWith('0x') ? commitment.slice(2) : commitment;
        
        // Check if commitment is exactly 80 hex characters (40 bytes)
        const isValidCommitmentLength = /^[0-9a-fA-F]{80}$/.test(commitmentHex);
        
        if (!isValidCommitmentLength) {
          console.log('[BadgerNFTService] Badger token category matches but commitment length is invalid:', {
            txid: utxo.txid || utxo.txHash || utxo.tx_hash,
            vout: utxo.vout || utxo.txPos || utxo.tx_pos,
            commitmentLength: commitmentHex.length,
            expectedLength: 80,
            commitment: commitment
          });
          return false;
        }

        // All checks passed - this is a valid Badger NFT
        // Parse commitment data
        console.log('[BadgerNFTService] Attempting to parse commitment:', commitment);
        const parsedCommitment = this.commitmentParser.parseCommitment(utxo);
        console.log('[BadgerNFTService] Parsed commitment result:', parsedCommitment);
        
        console.log('[BadgerNFTService] Found Badger NFT:', {
          txid: utxo.txid || utxo.txHash || utxo.tx_hash,
          vout: utxo.vout || utxo.txPos || utxo.tx_pos,
          tokenCategory: tokenCategory,
          tokenAmount: tokenData.tokenAmount || tokenData.amount,
          nft: tokenData.nft,
          commitment: commitment,
          commitmentLength: commitmentHex.length,
          parsedStats: parsedCommitment,
          value: utxo.value || utxo.satoshis,
          height: utxo.height
        });
        
        return true;
      } catch (error) {
        console.warn('[BadgerNFTService] Error filtering UTXO:', error);
        console.warn('[BadgerNFTService] UTXO structure:', utxo);
        return false;
      }
    });

    console.log(`[BadgerNFTService] Filtered ${this.badgerNFTs.length} Badger NFTs from ${utxos.length} UTXOs`);
    
    if (this.badgerNFTs.length > 0) {
      console.log('[BadgerNFTService] Badger NFT summary:');
      this.badgerNFTs.forEach((nft, index) => {
        // Support both 'token' and 'token_data' structures
        const tokenData = nft.token || nft.token_data;
        const nftData = tokenData?.nft;
        
        // Parse commitment data
        const parsedCommitment = this.commitmentParser.parseCommitment(nft);
        
        console.log(`  NFT ${index + 1}:`, {
          txid: nft.txid || nft.txHash || nft.tx_hash,
          vout: nft.vout || nft.txPos || nft.tx_pos,
          tokenAmount: tokenData?.tokenAmount || tokenData?.amount,
          commitment: nftData?.commitment,
          capability: nftData?.capability,
          parsedStats: parsedCommitment,
          value: nft.value || nft.satoshis,
          height: nft.height
        });
      });
    }

    return this.badgerNFTs;
  }

  /**
   * Get filtered Badger NFTs
   * @returns {Array} Array of Badger NFT UTXOs
   */
  getBadgerNFTs() {
    return this.badgerNFTs;
  }

  /**
   * Get count of Badger NFTs
   * @returns {number} Number of Badger NFTs
   */
  getBadgerNFTCount() {
    return this.badgerNFTs.length;
  }

  /**
   * Refresh Badger NFTs by refreshing UTXOs and re-filtering
   * @returns {Promise<Array>} Array of Badger NFT UTXOs
   */
  async refreshBadgerNFTs() {
    if (!this.utxoService) {
      throw new Error('UTXOService not available');
    }

    console.log('[BadgerNFTService] Refreshing Badger NFTs...');
    
    try {
      // Refresh UTXOs first
      await this.utxoService.refreshUTXOs();
      
      // Filter Badger NFTs from refreshed UTXOs
      return this.filterBadgerNFTs();
    } catch (error) {
      console.error('[BadgerNFTService] Failed to refresh Badger NFTs:', error);
      throw error;
    }
  }

  /**
   * Get Badger NFT by index
   * @param {number} index - Index of the NFT
   * @returns {Object|null} Badger NFT UTXO or null if not found
   */
  getBadgerNFTByIndex(index) {
    if (index >= 0 && index < this.badgerNFTs.length) {
      return this.badgerNFTs[index];
    }
    return null;
  }

  /**
   * Get Badger NFT with parsed commitment data by index
   * @param {number} index - Index of the NFT
   * @returns {Object|null} Badger NFT with parsed commitment or null if not found
   */
  getBadgerNFTWithStats(index) {
    const nft = this.getBadgerNFTByIndex(index);
    if (!nft) {
      return null;
    }

    const parsedCommitment = this.commitmentParser.parseCommitment(nft);
    return {
      ...nft,
      stats: parsedCommitment
    };
  }

  /**
   * Get all Badger NFTs with parsed commitment data
   * @returns {Array} Array of Badger NFTs with parsed stats
   */
  getBadgerNFTsWithStats() {
    return this.badgerNFTs.map(nft => {
      const parsedCommitment = this.commitmentParser.parseCommitment(nft);
      return {
        ...nft,
        stats: parsedCommitment
      };
    });
  }

  /**
   * Get Badger NFT by transaction ID and output index
   * @param {string} txid - Transaction ID
   * @param {number} vout - Output index
   * @returns {Object|null} Badger NFT UTXO or null if not found
   */
  getBadgerNFTByTxid(txid, vout) {
    return this.badgerNFTs.find(nft => {
      const nftTxid = nft.txid || nft.txHash;
      const nftVout = nft.vout || nft.txPos;
      return nftTxid === txid && nftVout === vout;
    }) || null;
  }

  /**
   * Check if a UTXO is a Badger NFT
   * @param {Object} utxo - UTXO object
   * @returns {boolean} True if UTXO is a Badger NFT
   */
  isBadgerNFT(utxo) {
    if (!utxo) {
      return false;
    }

    // Support both 'token' and 'token_data' structures
    const tokenData = utxo.token || utxo.token_data;
    if (!tokenData) {
      return false;
    }

    // Support multiple possible field names: category, tokenCategory
    const tokenCategory = tokenData.category || tokenData.tokenCategory;
    if (!tokenCategory) {
      return false;
    }

    // Check token category matches
    const categoryMatches = tokenCategory.toLowerCase() === this.BADGER_TOKEN_CATEGORY.toLowerCase();
    if (!categoryMatches) {
      return false;
    }

    // Check if NFT has commitment and it's 40 bytes (80 hex characters)
    const nftData = tokenData.nft;
    if (!nftData || !nftData.commitment) {
      return false;
    }

    const commitment = nftData.commitment;
    // Remove '0x' prefix if present
    const commitmentHex = commitment.startsWith('0x') ? commitment.slice(2) : commitment;
    
    // Check if commitment is exactly 80 hex characters (40 bytes)
    return /^[0-9a-fA-F]{80}$/.test(commitmentHex);
  }

  /**
   * Add listener for NFT updates
   * @param {Function} listener - Callback function(nfts)
   */
  addNFTUpdateListener(listener) {
    if (typeof listener === 'function') {
      this.nftUpdateListeners.push(listener);
      console.log(`[BadgerNFTService] Added NFT update listener, total: ${this.nftUpdateListeners.length}`);
    }
  }

  /**
   * Remove listener for NFT updates
   * @param {Function} listener - Callback function to remove
   */
  removeNFTUpdateListener(listener) {
    this.nftUpdateListeners = this.nftUpdateListeners.filter(l => l !== listener);
    console.log(`[BadgerNFTService] Removed NFT update listener, remaining: ${this.nftUpdateListeners.length}`);
  }

  /**
   * Notify all NFT update listeners
   */
  notifyNFTUpdateListeners() {
    if (this.nftUpdateListeners && this.nftUpdateListeners.length > 0) {
      console.log(`[BadgerNFTService] Notifying ${this.nftUpdateListeners.length} NFT update listeners`);
      this.nftUpdateListeners.forEach((listener, index) => {
        try {
          listener(this.badgerNFTs);
          console.log(`[BadgerNFTService] NFT update listener ${index + 1} notified`);
        } catch (error) {
          console.error(`[BadgerNFTService] Error in NFT update listener ${index + 1}:`, error);
        }
      });
    }
  }

  /**
   * Clear all Badger NFTs
   */
  clearBadgerNFTs() {
    console.log('[BadgerNFTService] Clearing all Badger NFTs');
    this.badgerNFTs = [];
    this.notifyNFTUpdateListeners();
  }
}

export default BadgerNFTService;

