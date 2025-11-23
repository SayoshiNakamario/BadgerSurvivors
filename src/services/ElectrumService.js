/**
 * ElectrumService - Manages connection to Bitcoin Cash Electrum server using @electrum-cash/network
 * Uses dynamic imports to avoid loading dependencies until needed
 */

class ElectrumService {
  constructor() {
    this.electrumServer = null;
    this.network = 'mainnet';
    this.isConnected = false;
  }

  /**
   * Initialize connection to Electrum server
   * @param {string} network - Network type ('mainnet' or 'chipnet')
   * @param {Object} options - Optional configuration (hostname for custom server)
   * @returns {Promise<boolean>} True if successful
   */
  async initialize(network = 'mainnet', options = {}) {
    try {
      this.network = network;
      
      console.log('[ElectrumService] Starting initialization...', { network, options });
      
      // Dynamically import @electrum-cash/network to avoid loading it at module level
      console.log('[ElectrumService] Loading @electrum-cash/network module...');
      const { ElectrumClient } = await import('@electrum-cash/network');
      console.log('[ElectrumService] @electrum-cash/network module loaded successfully');
      
      // Default server: electrum.imaginary.cash (Bitcoin Cash mainnet)
      const defaultHostname = 'electrum.imaginary.cash';
      const hostname = options.hostname || defaultHostname;
      
      if (options.hostname) {
        console.log('[ElectrumService] Using custom hostname:', options.hostname);
      } else {
        console.log('[ElectrumService] Using default server:', defaultHostname);
      }
      
      // Create ElectrumClient
      console.log('[ElectrumService] Creating ElectrumClient...', { 
        appName: 'BadgerSurvivors',
        protocolVersion: '1.5.1',
        hostname 
      });
      this.electrumServer = new ElectrumClient(
        'BadgerSurvivors',  // Application name
        '1.5.1',            // Protocol version
        hostname            // Server hostname
      );
      console.log('[ElectrumService] ElectrumClient created successfully:', this.electrumServer);
      
      // Connect to server
      console.log('[ElectrumService] Connecting to Electrum server...');
      await this.electrumServer.connect();
      console.log('[ElectrumService] Connected to Electrum server');
      
      // Test connection by getting block height
      console.log('[ElectrumService] Testing connection by fetching block height...');
      const blockHeight = await this.electrumServer.request('blockchain.headers.subscribe');
      console.log('[ElectrumService] Connection test successful. Block header:', blockHeight);
      
      this.isConnected = true;
      console.log(`[ElectrumService] ✅ Electrum Cash fully initialized and connected to ${network}`);
      
      return true;
    } catch (error) {
      console.error('[ElectrumService] Failed to connect to Electrum server:', error);
      this.isConnected = false;
      this.electrumServer = null;
      return false;
    }
  }

  /**
   * Get connection status
   */
  getConnectionStatus() {
    return this.isConnected;
  }

  /**
   * Get ElectrumNetworkProvider instance
   */
  getElectrumServer() {
    return this.electrumServer;
  }

  /**
   * Fetch UTXOs from a Bitcoin Cash address
   * @param {string} address - Bitcoin Cash address
   * @returns {Promise<Array>} Array of Utxo objects
   */
  async fetchUTXOs(address) {
    if (!this.isConnected || !this.electrumServer) {
      throw new Error('Electrum server not connected');
    }

    try {
      const utxos = await this.electrumServer.request('blockchain.address.listunspent', address);
      return utxos || [];
    } catch (error) {
      console.error('Error fetching UTXOs:', error);
      throw error;
    }
  }

  /**
   * Fetch raw transaction hex
   * @param {string} txid - Transaction ID
   * @returns {Promise<string>} Raw transaction hex string
   */
  async getRawTransaction(txid) {
    if (!this.isConnected || !this.electrumServer) {
      throw new Error('Electrum server not connected');
    }

    try {
      const txHex = await this.electrumServer.request('blockchain.transaction.get', txid);
      return txHex;
    } catch (error) {
      console.error('Error fetching transaction:', error);
      throw error;
    }
  }

  /**
   * Get current block height
   * @returns {Promise<number>} Block height
   */
  async getBlockHeight() {
    if (!this.isConnected || !this.electrumServer) {
      throw new Error('Electrum server not connected');
    }

    try {
      const header = await this.electrumServer.request('blockchain.headers.subscribe');
      // Block height is typically in the header response
      // The exact format may vary, but it's usually header.height or similar
      return header?.height || header;
    } catch (error) {
      console.error('Error fetching block height:', error);
      throw error;
    }
  }
}

// Export singleton instance
export default new ElectrumService();
