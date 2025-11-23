/**
 * WalletService - Handles Bitcoin Cash wallet connection and state management
 * Provides a clean abstraction layer for wallet operations
 * 
 * IMPORTANT: AppKit should be initialized ONCE in the context provider.
 * This service accepts an AppKit instance rather than creating its own.
 */
class WalletService {
  constructor() {
    this.connected = false;
    this.walletAddress = null;
    this.connectionListeners = [];
    this.appKit = null;
    this.unsubscribe = null;
  }

  /**
   * Set AppKit instance (should be called from context provider after AppKit is initialized)
   * @param {Object} appKitInstance - The AppKit instance from context
   */
  setAppKit(appKitInstance) {
    if (this.unsubscribe) {
      // Clean up previous subscription if exists
      this.unsubscribe();
      this.unsubscribe = null;
    }

    this.appKit = appKitInstance;
    
    if (!appKitInstance) {
      console.warn('WalletService: AppKit instance is null');
      return;
    }

    try {
      // Subscribe to AppKit events
      this.unsubscribe = this.appKit.subscribeEvents((event) => {
        this.handleAppKitEvent(event);
      });
      
      // Check if already connected on initialization (session restoration)
      // Use a delayed check to allow AppKit time to restore session
      const checkSession = () => {
        try {
          const isConnectedState = this.appKit?.getIsConnectedState();
          console.log('[WalletService] checkSession called, isConnectedState:', isConnectedState);
          
          if (isConnectedState) {
            const address = this.appKit.getAddress();
            console.log('[WalletService] checkSession found address:', address);
            console.log('[WalletService] Current state:', {
              connected: this.connected,
              walletAddress: this.walletAddress,
              newAddress: address
            });
            
            if (address) {
              // Always update and notify if address exists, even if already connected
              // This ensures listeners are notified when session is restored
              const stateChanged = !this.connected || this.walletAddress !== address;
              
              if (stateChanged) {
                console.log('[WalletService] Session restored, updating state:', address);
                this.walletAddress = address;
                this.connected = true;
                this.notifyListeners();
              } else {
                // Even if state hasn't changed, notify listeners to ensure they're aware of the connection
                console.log('[WalletService] Session already restored, notifying listeners anyway');
                this.notifyListeners();
              }
            } else {
              console.log('[WalletService] checkSession: isConnectedState is true but no address available');
            }
          } else {
            console.log('[WalletService] checkSession: No active session found');
          }
        } catch (error) {
          console.error('[WalletService] Error checking session:', error);
        }
      };
      
      // Check immediately
      checkSession();
      
      // Also check after a delay to catch async session restoration
      setTimeout(() => {
        checkSession();
      }, 500);
      
      // Check again after a longer delay as fallback
      setTimeout(() => {
        checkSession();
      }, 2000);
    } catch (error) {
      console.error('WalletService: Failed to set up AppKit:', error);
      this.appKit = null;
    }
  }

  /**
   * Handle AppKit events
   */
  handleAppKitEvent(event) {
    console.log('WalletService: AppKit event:', event);
    
    if (event.type === 'CONNECT') {
      // Use a small delay to ensure address is available
      // Sometimes AppKit needs a moment to set the address after CONNECT event
      setTimeout(() => {
        if (this.appKit) {
          const address = this.appKit.getAddress();
          if (address) {
            console.log('WalletService: Got address on CONNECT:', address);
            this.walletAddress = address;
            this.connected = true;
            this.notifyListeners();
          } else {
            // Retry once more if address not immediately available
            setTimeout(() => {
              if (this.appKit) {
                const retryAddress = this.appKit.getAddress();
                if (retryAddress) {
                  console.log('WalletService: Got address on retry:', retryAddress);
                  this.walletAddress = retryAddress;
                  this.connected = true;
                  this.notifyListeners();
                }
              }
            }, 100);
          }
        }
      }, 50);
    } else if (event.type === 'DISCONNECT') {
      this.connected = false;
      this.walletAddress = null;
      this.notifyListeners();
    }
  }

  /**
   * Connect wallet using AppKit
   * @returns {Promise<boolean>} True if connection successful
   */
  async connectWallet() {
    try {
      if (!this.appKit) {
        console.error('WalletService: AppKit not initialized');
        return false;
      }

      // Open AppKit modal for wallet connection
      await this.appKit.open();
      
      // Wait a bit for connection to complete
      // Note: Actual connection happens asynchronously via AppKit events
      // The handleAppKitEvent will update our state when connection succeeds
      
      return true;
    } catch (error) {
      console.error('WalletService: Wallet connection failed:', error);
      this.connected = false;
      this.walletAddress = null;
      this.notifyListeners();
      return false;
    }
  }

  /**
   * Disconnect wallet
   */
  async disconnectWallet() {
    try {
      if (this.appKit) {
        await this.appKit.disconnect();
      }
      
      this.connected = false;
      this.walletAddress = null;
      this.notifyListeners();
    } catch (error) {
      console.error('WalletService: Wallet disconnection failed:', error);
      // Still update state even if disconnect call fails
      this.connected = false;
      this.walletAddress = null;
      this.notifyListeners();
    }
  }

  /**
   * Check if wallet is connected
   * @returns {boolean} True if connected
   */
  isConnected() {
    // If we have AppKit, check its state to ensure we're in sync
    if (this.appKit) {
      try {
        const appKitConnected = this.appKit.getIsConnectedState();
        const appKitAddress = this.appKit.getAddress();
        
        // If AppKit says connected but we don't, update and notify
        if (appKitConnected && appKitAddress && (!this.connected || this.walletAddress !== appKitAddress)) {
          console.log('[WalletService] isConnected() detected state mismatch, updating:', appKitAddress);
          this.connected = true;
          this.walletAddress = appKitAddress;
          this.notifyListeners();
        }
      } catch (error) {
        // Ignore errors, just return current state
      }
    }
    
    return this.connected;
  }

  /**
   * Get wallet address
   * @returns {string|null} Wallet address or null if not connected
   */
  getWalletAddress() {
    // If we have AppKit, check its state to ensure we're in sync
    if (this.appKit) {
      try {
        const appKitConnected = this.appKit.getIsConnectedState();
        const appKitAddress = this.appKit.getAddress();
        
        // If AppKit says connected but we don't have an address, update and notify
        if (appKitConnected && appKitAddress && (!this.connected || this.walletAddress !== appKitAddress)) {
          console.log('[WalletService] getWalletAddress() detected state mismatch, updating:', appKitAddress);
          this.connected = true;
          this.walletAddress = appKitAddress;
          this.notifyListeners();
        }
      } catch (error) {
        // Ignore errors, just return current address
      }
    }
    
    return this.walletAddress;
  }
  
  /**
   * Manually check and sync connection state from AppKit
   * Useful when external code detects a connection change
   */
  checkAndSyncConnectionState() {
    if (!this.appKit) return;
    
    try {
      const isConnectedState = this.appKit.getIsConnectedState();
      if (isConnectedState) {
        const address = this.appKit.getAddress();
        if (address && (!this.connected || this.walletAddress !== address)) {
          console.log('[WalletService] checkAndSyncConnectionState: Syncing state:', address);
          this.walletAddress = address;
          this.connected = true;
          this.notifyListeners();
        }
      }
    } catch (error) {
      console.error('[WalletService] Error in checkAndSyncConnectionState:', error);
    }
  }

  /**
   * Get AppKit instance
   * @returns {Object|null} AppKit instance or null
   */
  getAppKit() {
    return this.appKit;
  }

  /**
   * Add connection state listener
   * @param {Function} listener - Callback function(connected, address)
   */
  addConnectionListener(listener) {
    if (typeof listener === 'function') {
      this.connectionListeners.push(listener);
      
      // Check AppKit state before notifying (in case internal state is stale)
      if (this.appKit) {
        try {
          const isConnectedState = this.appKit.getIsConnectedState();
          const address = this.appKit.getAddress();
          
          // Update internal state if AppKit says we're connected
          if (isConnectedState && address) {
            this.connected = true;
            this.walletAddress = address;
          }
        } catch (error) {
          console.error('WalletService: Error checking AppKit state:', error);
        }
      }
      
      // Immediately notify new listener of current state
      listener(this.connected, this.walletAddress);
    }
  }

  /**
   * Remove connection state listener
   * @param {Function} listener - Callback function to remove
   */
  removeConnectionListener(listener) {
    this.connectionListeners = this.connectionListeners.filter(l => l !== listener);
  }

  /**
   * Notify all listeners of connection state change
   */
  notifyListeners() {
    console.log(`[WalletService] notifyListeners called with ${this.connectionListeners.length} listeners`, {
      connected: this.connected,
      address: this.walletAddress
    });
    
    if (this.connectionListeners.length === 0) {
      console.warn('[WalletService] No listeners registered!');
    }
    
    this.connectionListeners.forEach((listener, index) => {
      try {
        console.log(`[WalletService] Notifying listener ${index + 1}/${this.connectionListeners.length}`);
        listener(this.connected, this.walletAddress);
        console.log(`[WalletService] Listener ${index + 1} completed successfully`);
      } catch (error) {
        console.error(`[WalletService] Error in listener ${index + 1}:`, error);
        console.error(`[WalletService] Error stack:`, error.stack);
      }
    });
    
    console.log(`[WalletService] Finished notifying all ${this.connectionListeners.length} listeners`);
  }

  /**
   * Cleanup resources
   */
  destroy() {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
    this.connectionListeners = [];
    this.appKit = null;
    this.connected = false;
    this.walletAddress = null;
  }
}

// Export singleton instance
const walletService = new WalletService();
export default walletService;

