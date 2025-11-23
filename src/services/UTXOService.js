/**
 * UTXOService - Manages UTXO retrieval and processing for connected Bitcoin Cash wallets
 * Fetches UTXOs from the user's connected wallet address using ElectrumService
 */

class UTXOService {
  constructor(walletService, electrumService) {
    console.log('[UTXOService] Constructor called', {
      hasWalletService: !!walletService,
      hasElectrumService: !!electrumService,
      walletConnected: walletService?.isConnected(),
      walletAddress: walletService?.getWalletAddress(),
      electrumConnected: electrumService?.getConnectionStatus()
    });
    
    this.walletService = walletService;
    this.electrumService = electrumService;
    this.usersUTXOs = [];
    this.isLoading = false;
    this.lastFetchTime = null;
    this.utxoUpdateListeners = []; // Listeners for UTXO updates
    
    // Retry configuration
    this.retryConfig = {
      maxRetries: 3,
      retryDelay: 1000, // 1 second
      backoffMultiplier: 2 // Double delay on each retry
    };
    
    // Subscribe to wallet connection changes
    if (this.walletService) {
      const connectionListener = (connected, address) => {
        console.log('[UTXOService] Wallet connection state changed:', { 
          connected, 
          address,
          hasElectrumService: !!this.electrumService,
          electrumConnected: this.electrumService?.getConnectionStatus(),
          listenerCalled: true
        });
        
        if (connected && address) {
          // Automatically fetch UTXOs when wallet connects
          console.log('[UTXOService] Fetching UTXOs due to wallet connection...');
          console.log('[UTXOService] Address received:', address);
          
          // Check if ElectrumService is ready before fetching
          if (!this.electrumService || !this.electrumService.getConnectionStatus()) {
            console.warn('[UTXOService] ElectrumService not ready, will retry when ready');
            console.warn('[UTXOService] ElectrumService state:', {
              exists: !!this.electrumService,
              connected: this.electrumService?.getConnectionStatus()
            });
            // Store that we need to fetch when ElectrumService is ready
            this.pendingFetch = true;
            return;
          }
          
          console.log('[UTXOService] ElectrumService is ready, calling fetchUTXOs...');
          this.fetchUTXOs().then(utxos => {
            console.log(`[UTXOService] Successfully fetched ${utxos.length} UTXOs on wallet connection`);
            console.log('[UTXOService] UTXOs data:', utxos);
            this.pendingFetch = false;
            // Notify any UTXO update listeners
            if (this.utxoUpdateListeners && this.utxoUpdateListeners.length > 0) {
              this.utxoUpdateListeners.forEach(listener => {
                try {
                  listener(utxos);
                } catch (error) {
                  console.error('[UTXOService] Error in UTXO update listener:', error);
                }
              });
            }
          }).catch(error => {
            console.error('[UTXOService] Failed to fetch UTXOs on wallet connection:', error);
            console.error('[UTXOService] Error details:', {
              message: error.message,
              stack: error.stack,
              name: error.name
            });
            this.pendingFetch = false;
          });
        } else {
          // Clear UTXOs when wallet disconnects
          console.log('[UTXOService] Clearing UTXOs due to wallet disconnect');
          this.usersUTXOs = [];
          this.pendingFetch = false;
        }
      };
      
      console.log('[UTXOService] Registering connection listener with WalletService...');
      this.walletService.addConnectionListener(connectionListener);
      console.log('[UTXOService] Connection listener registered with WalletService');
      console.log('[UTXOService] Current wallet state:', {
        connected: this.walletService.isConnected(),
        address: this.walletService.getWalletAddress()
      });
      
      // If wallet is already connected when UTXOService is created, fetch UTXOs immediately
      if (this.walletService.isConnected()) {
        const address = this.walletService.getWalletAddress();
        if (address && this.electrumService && this.electrumService.getConnectionStatus()) {
          console.log('[UTXOService] Wallet already connected on initialization, fetching UTXOs...');
          this.fetchUTXOs().then(utxos => {
            console.log(`[UTXOService] Successfully fetched ${utxos.length} UTXOs on initialization`);
          }).catch(error => {
            console.error('[UTXOService] Failed to fetch UTXOs on initialization:', error);
          });
        } else {
          console.log('[UTXOService] Wallet connected but missing address or ElectrumService not ready:', {
            hasAddress: !!address,
            electrumReady: this.electrumService?.getConnectionStatus()
          });
        }
      }
    }
  }

  /**
   * Fetch UTXOs from the connected wallet address
   * @param {Object} options - Optional configuration
   * @param {boolean} options.forceRefresh - Force refresh even if recently fetched
   * @param {number} options.maxAge - Maximum age of cached data in milliseconds
   * @returns {Promise<Array>} Array of UTXO objects
   */
  async fetchUTXOs(options = {}) {
    console.log('fetchUTXOs called');
    const { forceRefresh = false, maxAge = 30000 } = options; // Default 30 second cache
    
    // Check if wallet is connected
    if (!this.walletService || !this.walletService.isConnected()) {
      throw new Error('Wallet not connected');
    }

    const address = this.walletService.getWalletAddress();
    if (!address) {
      throw new Error('Wallet address not available');
    }

    // Check if we have recent data and don't need to refresh
    if (!forceRefresh && this.lastFetchTime) {
      const age = Date.now() - this.lastFetchTime;
      if (age < maxAge && this.usersUTXOs.length > 0) {
        console.log('UTXOService: Using cached UTXOs');
        return this.usersUTXOs;
      }
    }

    // Check if ElectrumService is available and connected
    if (!this.electrumService || !this.electrumService.getConnectionStatus()) {
      throw new Error('Electrum server not connected');
    }

    console.log(`[UTXOService] Fetching UTXOs for address: ${address}`);
    console.log('[UTXOService] ElectrumService details:', {
      hasElectrumService: !!this.electrumService,
      isConnected: this.electrumService?.getConnectionStatus(),
      hasElectrumServer: !!this.electrumService?.getElectrumServer()
    });
    
    this.isLoading = true;

    try {
      console.log('[UTXOService] Calling fetchUTXOsWithRetry...');
      const utxos = await this.fetchUTXOsWithRetry(address);
      console.log('[UTXOService] fetchUTXOsWithRetry returned:', utxos?.length || 0, 'UTXOs');
      
      this.usersUTXOs = utxos || [];
      this.lastFetchTime = Date.now();
      console.log(`[UTXOService] Successfully fetched ${this.usersUTXOs.length} UTXOs for address ${address}`);
      
      // Log full UTXO data
      console.log('[UTXOService] Full UTXO data:', JSON.stringify(this.usersUTXOs, null, 2));
      
      if (this.usersUTXOs.length > 0) {
        console.log('[UTXOService] UTXO summary:');
        this.usersUTXOs.forEach((utxo, index) => {
          console.log(`  UTXO ${index + 1}:`, {
            txid: utxo.txid || utxo.txHash,
            vout: utxo.vout || utxo.txPos,
            satoshis: utxo.satoshis || utxo.value,
            height: utxo.height,
            fullData: utxo
          });
        });
        
        const totalSatoshis = this.usersUTXOs.reduce((sum, u) => sum + (Number(u.satoshis || u.value || 0)), 0);
        console.log(`[UTXOService] Total balance: ${totalSatoshis} satoshis (${(totalSatoshis / 100000000).toFixed(8)} BCH)`);
      } else {
        console.log('[UTXOService] No UTXOs found for this address');
      }
      
      // Notify UTXO update listeners
      if (this.utxoUpdateListeners && this.utxoUpdateListeners.length > 0) {
        console.log(`[UTXOService] Notifying ${this.utxoUpdateListeners.length} UTXO update listeners`);
        this.utxoUpdateListeners.forEach((listener, index) => {
          try {
            listener(this.usersUTXOs);
            console.log(`[UTXOService] UTXO update listener ${index + 1} notified`);
          } catch (error) {
            console.error(`[UTXOService] Error in UTXO update listener ${index + 1}:`, error);
          }
        });
      }
      
      return this.usersUTXOs;
    } catch (error) {
      console.error('[UTXOService] Failed to fetch UTXOs:', error);
      console.error('[UTXOService] Error stack:', error.stack);
      console.error('[UTXOService] Error details:', {
        message: error.message,
        name: error.name,
        electrumService: !!this.electrumService,
        electrumConnected: this.electrumService?.getConnectionStatus()
      });
      throw error;
    } finally {
      this.isLoading = false;
    }
  }

  /**
   * Fetch UTXOs with retry logic for transient network errors
   * @param {string} address - Bitcoin Cash address
   * @param {number} attempt - Current retry attempt
   * @returns {Promise<Array>} Array of UTXO objects
   */
  async fetchUTXOsWithRetry(address, attempt = 1) {
    console.log(`[UTXOService] fetchUTXOsWithRetry attempt ${attempt}/${this.retryConfig.maxRetries} for address: ${address}`);
    console.log('[UTXOService] ElectrumService check:', {
      hasElectrumService: !!this.electrumService,
      isConnected: this.electrumService?.getConnectionStatus(),
      hasElectrumServer: !!this.electrumService?.getElectrumServer(),
      electrumServiceType: typeof this.electrumService
    });
    
    if (!this.electrumService) {
      throw new Error('ElectrumService is null');
    }
    
    if (!this.electrumService.getConnectionStatus()) {
      throw new Error('ElectrumService is not connected');
    }
    
    try {
      console.log('[UTXOService] Calling electrumService.fetchUTXOs with address:', address);
      const utxos = await this.electrumService.fetchUTXOs(address);
      console.log(`[UTXOService] ElectrumService.fetchUTXOs returned:`, utxos);
      console.log(`[UTXOService] ElectrumService returned ${utxos?.length || 0} UTXOs`);
      return utxos || [];
    } catch (error) {
      console.error(`[UTXOService] fetchUTXOsWithRetry attempt ${attempt} failed:`, error);
      console.error(`[UTXOService] Error message:`, error.message);
      console.error(`[UTXOService] Error stack:`, error.stack);
      
      // Check if this is a retryable error
      const isRetryable = this.isRetryableError(error);
      console.log(`[UTXOService] Is retryable error:`, isRetryable);
      
      if (isRetryable && attempt < this.retryConfig.maxRetries) {
        const delay = this.retryConfig.retryDelay * Math.pow(this.retryConfig.backoffMultiplier, attempt - 1);
        console.warn(`[UTXOService] Retry attempt ${attempt}/${this.retryConfig.maxRetries} after ${delay}ms`);
        
        await this.delay(delay);
        return this.fetchUTXOsWithRetry(address, attempt + 1);
      }
      
      // Not retryable or max retries reached
      console.error(`[UTXOService] Failed to fetch UTXOs after ${attempt} attempts`);
      throw error;
    }
  }

  /**
   * Check if an error is retryable (transient network error)
   * @param {Error} error - Error object
   * @returns {boolean} True if error is retryable
   */
  isRetryableError(error) {
    if (!error) return false;
    
    const errorMessage = error.message || error.toString();
    const retryablePatterns = [
      /network/i,
      /timeout/i,
      /connection/i,
      /ECONNREFUSED/i,
      /ETIMEDOUT/i,
      /ENOTFOUND/i,
      /temporary/i,
      /unavailable/i
    ];
    
    return retryablePatterns.some(pattern => pattern.test(errorMessage));
  }

  /**
   * Delay helper for retry logic
   * @param {number} ms - Milliseconds to delay
   * @returns {Promise<void>}
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get stored UTXOs
   * @returns {Array} Array of UTXO objects
   */
  getUsersUTXOs() {
    return this.usersUTXOs;
  }

  /**
   * Refresh UTXOs (force fetch)
   * @returns {Promise<Array>} Array of UTXO objects
   */
  async refreshUTXOs() {
    return this.fetchUTXOs({ forceRefresh: true });
  }

  /**
   * Get total balance from UTXOs
   * @returns {number} Total balance in satoshis
   */
  getTotalBalance() {
    return this.usersUTXOs.reduce((total, utxo) => {
      const value = utxo.satoshis || utxo.value || 0;
      return total + Number(value);
    }, 0);
  }

  /**
   * Filter UTXOs by criteria
   * @param {Object} criteria - Filter criteria
   * @param {number} criteria.minValue - Minimum value in satoshis
   * @param {number} criteria.maxValue - Maximum value in satoshis
   * @param {number} criteria.minConfirmations - Minimum confirmations
   * @param {boolean} criteria.confirmedOnly - Only return confirmed UTXOs
   * @returns {Array} Filtered UTXO array
   */
  filterUTXOs(criteria = {}) {
    const {
      minValue,
      maxValue,
      minConfirmations = 0,
      confirmedOnly = false
    } = criteria;

    return this.usersUTXOs.filter(utxo => {
      const value = utxo.satoshis || utxo.value || 0;
      const confirmations = utxo.height ? (utxo.height > 0 ? 1 : 0) : 0; // Simplified confirmation check
      
      // Value filters
      if (minValue !== undefined && value < minValue) return false;
      if (maxValue !== undefined && value > maxValue) return false;
      
      // Confirmation filters
      if (confirmedOnly && confirmations === 0) return false;
      if (confirmations < minConfirmations) return false;
      
      return true;
    });
  }

  /**
   * Get loading state
   * @returns {boolean} True if currently loading
   */
  getLoadingState() {
    return this.isLoading;
  }

  /**
   * Get last fetch time
   * @returns {Date|null} Last fetch timestamp or null
   */
  getLastFetchTime() {
    return this.lastFetchTime ? new Date(this.lastFetchTime) : null;
  }

  /**
   * Clear stored UTXOs
   */
  clearUTXOs() {
    this.usersUTXOs = [];
    this.lastFetchTime = null;
  }

  /**
   * Add listener for UTXO updates
   * @param {Function} listener - Callback function(utxos)
   */
  addUTXOUpdateListener(listener) {
    if (typeof listener === 'function') {
      this.utxoUpdateListeners.push(listener);
      console.log(`[UTXOService] Added UTXO update listener, total: ${this.utxoUpdateListeners.length}`);
    }
  }

  /**
   * Remove listener for UTXO updates
   * @param {Function} listener - Callback function to remove
   */
  removeUTXOUpdateListener(listener) {
    this.utxoUpdateListeners = this.utxoUpdateListeners.filter(l => l !== listener);
    console.log(`[UTXOService] Removed UTXO update listener, remaining: ${this.utxoUpdateListeners.length}`);
  }
}

export default UTXOService;

