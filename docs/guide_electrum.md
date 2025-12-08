# ElectrumServer Implementation Guide

This guide explains how to set up and use ElectrumServer (ElectrumClient) for Bitcoin Cash blockchain interactions in a React application. ElectrumClient provides a connection to the Bitcoin Cash network for reading blockchain data, fetching UTXOs, and interacting with smart contracts.

**Official Documentation:** [@electrum-cash/network](https://electrum-cash.gitlab.io/network/)

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Installation](#installation)
3. [Overview](#overview)
4. [Basic Setup](#basic-setup)
5. [Context Provider Setup](#context-provider-setup)
6. [Network Configuration](#network-configuration)
7. [Common Operations](#common-operations)
8. [Error Handling and Retry Logic](#error-handling-and-retry-logic)
9. [Complete Example](#complete-example)
10. [Troubleshooting](#troubleshooting)

---

## Prerequisites

- React application (TypeScript recommended)
- Understanding of Bitcoin Cash and UTXOs
- Basic knowledge of Electrum protocol

---

## Installation

Install the required packages:

```bash
npm install @electrum-cash/network
```

**Note:** `@electrum-cash/network` is a lightweight JavaScript library that provides direct access to Electrum servers without requiring `cashscript` or other heavy dependencies.

---

## Overview

ElectrumClient provides:
- **Blockchain data access**: Read transaction data, block information, and UTXOs
- **Encrypted connections**: Uses TLS/SSL by default for secure communication
- **Protocol version negotiation**: Automatically handles version negotiation with servers
- **Keep-alive functionality**: Automatically maintains connection (protocol 1.2+)
- **Subscription support**: Subscribe to blockchain events and notifications

The implementation uses:
- `ElectrumClient`: High-level client for connecting to Electrum servers
- Direct RPC calls: Uses `request()` method for all Electrum protocol methods

---

## Basic Setup

### Step 1: Import Required Modules

```javascript
// Dynamic import to avoid loading at module level
const { ElectrumClient } = await import('@electrum-cash/network');
```

### Step 2: Create and Connect ElectrumClient

Create an `ElectrumClient` instance with your application name, protocol version, and server hostname:

```javascript
// For Mainnet
const electrumClient = new ElectrumClient(
  'BadgerSurvivors',  // Application name
  '1.5.1',            // Protocol version
  'electrum.imaginary.cash'  // Server hostname
);

// Connect to server
await electrumClient.connect();
```

### Step 3: Test Connection

Test the connection by making a simple request:

```javascript
// Get current block header
const blockHeader = await electrumClient.request('blockchain.headers.subscribe');
console.log('Connected! Current block:', blockHeader);
```

### Complete Basic Setup Function

```javascript
async function setupElectrum(network = 'mainnet') {
  const { ElectrumClient } = await import('@electrum-cash/network');
  
  // Default server: electrum.imaginary.cash (Bitcoin Cash mainnet)
  const hostname = network === 'chipnet' 
    ? 'chipnet.imaginary.cash' 
    : 'electrum.imaginary.cash';
  
  const electrumClient = new ElectrumClient(
    'BadgerSurvivors',
    '1.5.1',
    hostname
  );
  
  await electrumClient.connect();
  
  // Test connection
  const blockHeader = await electrumClient.request('blockchain.headers.subscribe');
  console.log('Electrum Cash connected to:', hostname);
  console.log('Current block height:', blockHeader?.height);
  
  return electrumClient;
}
```

---

## Context Provider Setup

### ElectrumService Implementation

Create a service class to manage the Electrum connection:

```javascript
// src/services/ElectrumService.js
class ElectrumService {
  constructor() {
    this.electrumServer = null;
    this.network = 'mainnet';
    this.isConnected = false;
  }

  async initialize(network = 'mainnet', options = {}) {
    try {
      this.network = network;
      
      // Dynamically import @electrum-cash/network
      const { ElectrumClient } = await import('@electrum-cash/network');
      
      // Default server: electrum.imaginary.cash
      const defaultHostname = 'electrum.imaginary.cash';
      const hostname = options.hostname || defaultHostname;
      
      // Create ElectrumClient
      this.electrumServer = new ElectrumClient(
        'BadgerSurvivors',
        '1.5.1',
        hostname
      );
      
      // Connect to server
      await this.electrumServer.connect();
      
      // Test connection
      const blockHeader = await this.electrumServer.request('blockchain.headers.subscribe');
      
      this.isConnected = true;
      console.log(`✅ Electrum Cash connected to ${network}`);
      
      return true;
    } catch (error) {
      console.error('Failed to connect to Electrum server:', error);
      this.isConnected = false;
      this.electrumServer = null;
      return false;
    }
  }

  getElectrumServer() {
    return this.electrumServer;
  }

  getConnectionStatus() {
    return this.isConnected;
  }

  async fetchUTXOs(address) {
    if (!this.isConnected || !this.electrumServer) {
      throw new Error('Electrum server not connected');
    }
    
    // Note: You may need to convert address to script hash first
    // For now, using blockchain.scripthash.listunspent
    const utxos = await this.electrumServer.request('blockchain.scripthash.listunspent', address);
    return utxos || [];
  }

  async getRawTransaction(txid) {
    if (!this.isConnected || !this.electrumServer) {
      throw new Error('Electrum server not connected');
    }
    
    const txHex = await this.electrumServer.request('blockchain.transaction.get', txid);
    return txHex;
  }

  async getBlockHeight() {
    if (!this.isConnected || !this.electrumServer) {
      throw new Error('Electrum server not connected');
    }
    
    const header = await this.electrumServer.request('blockchain.headers.subscribe');
    return header?.height || header;
  }
}

export default new ElectrumService();
```

### React Context Integration

```javascript
// src/context/BlockchainContext.jsx
import { useState, useEffect } from 'react';

export const BlockchainProvider = ({ children }) => {
  const [electrumService, setElectrumService] = useState(null);
  const [electrumServer, setElectrumServer] = useState(null);
  const [electrumConnected, setElectrumConnected] = useState(false);

  useEffect(() => {
    const initializeServices = async () => {
      // Function to fetch UTXOs from contract address
      const fetchContractUTXOs = async (electrumService) => {
        const contractAddress = 'bitcoincash:...';
        setUtxosLoading(true);
        
        try {
          const rawUtxos = await electrumService.fetchUTXOs(contractAddress);
          // Process UTXOs...
        } catch (error) {
          console.error('Failed to fetch contract UTXOs:', error);
        } finally {
          setUtxosLoading(false);
        }
      };

      // Lazy-load ElectrumService
      try {
        const { default: ElectrumService } = await import('../services/ElectrumService');
        
        const electrumInitialized = await ElectrumService.initialize('mainnet');
        setElectrumService(ElectrumService);
        setElectrumServer(ElectrumService.getElectrumServer());
        setElectrumConnected(electrumInitialized);
        
        if (electrumInitialized) {
          // Fetch UTXOs after initialization
          fetchContractUTXOs(ElectrumService).catch(err => {
            console.warn('Failed to fetch initial UTXOs:', err);
          });
        }
      } catch (error) {
        console.warn('Failed to initialize Electrum service:', error);
        setElectrumConnected(false);
      }
    };

    initializeServices();
  }, []);

  return (
    <BlockchainContext.Provider value={{
      electrumService,
      electrumServer,
      electrumConnected,
      // ... other values
    }}>
      {children}
    </BlockchainContext.Provider>
  );
};
```

---

## Network Configuration

### Mainnet Configuration

```javascript
const electrumClient = new ElectrumClient(
  'YourAppName',
  '1.5.1',
  'electrum.imaginary.cash'  // Mainnet server
);
```

### Chipnet (Testnet) Configuration

```javascript
const electrumClient = new ElectrumClient(
  'YourAppName',
  '1.5.1',
  'chipnet.imaginary.cash'  // Chipnet server
);
```

### Custom Server Configuration

```javascript
const electrumClient = new ElectrumClient(
  'YourAppName',
  '1.5.1',
  'your-custom-server.com',  // Custom hostname
  {
    // Optional: ElectrumNetworkOptions
    useBigInt: false,
    sendKeepAliveIntervalInMilliSeconds: 30000,
    reconnectAfterMilliSeconds: 5000,
    verifyConnectionTimeoutInMilliSeconds: 10000,
    disableBrowserVisibilityHandling: false,
    disableBrowserConnectivityHandling: false
  }
);
```

---

## Common Operations

### Fetching UTXOs

```javascript
// Note: Electrum protocol uses script hashes, not addresses directly
// You may need to convert the address to a script hash first
const scriptHash = 'your_script_hash_here';
const utxos = await electrumClient.request('blockchain.scripthash.listunspent', scriptHash);
```

### Fetching Transaction Data

```javascript
const txid = '4db095f34d632a4daf942142c291f1f2abb5ba2e1ccac919d85bdc2f671fb251';
const txHex = await electrumClient.request('blockchain.transaction.get', txid);
```

### Getting Block Height

```javascript
const header = await electrumClient.request('blockchain.headers.subscribe');
const blockHeight = header?.height;
```

### Getting Block Header

```javascript
const blockHeight = 797111;
const header = await electrumClient.request('blockchain.block.header', blockHeight);
```

### Subscribing to Block Headers

```javascript
// Set up notification handler
electrumClient.on('notification', (data) => {
  if (data.method === 'blockchain.headers.subscribe') {
    console.log('New block:', data.params[0]);
  }
});

// Subscribe
await electrumClient.subscribe('blockchain.headers.subscribe');
```

### Getting Server Features

```javascript
const features = await electrumClient.request('server.features');
console.log('Server features:', features);
```

---

## Error Handling and Retry Logic

### Basic Error Handling

```javascript
try {
  const electrumClient = new ElectrumClient('App', '1.5.1', 'electrum.imaginary.cash');
  await electrumClient.connect();
  
  const result = await electrumClient.request('blockchain.headers.subscribe');
} catch (error) {
  console.error('Electrum error:', error);
  // Handle error appropriately
}
```

### Connection Status Monitoring

```javascript
// Check connection status
const status = electrumClient.status;
// Status values: DISCONNECTED (0), CONNECTED (1), DISCONNECTING (2), CONNECTING (3), RECONNECTING (4)

// Listen for connection events
electrumClient.on('connected', () => {
  console.log('Connected to Electrum server');
});

electrumClient.on('disconnected', () => {
  console.log('Disconnected from Electrum server');
});

electrumClient.on('error', (error) => {
  console.error('Electrum connection error:', error);
});
```

### Retry Logic Example

```javascript
async function connectWithRetry(maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const client = new ElectrumClient('App', '1.5.1', 'electrum.imaginary.cash');
      await client.connect();
      return client;
    } catch (error) {
      console.warn(`Connection attempt ${i + 1} failed:`, error);
      if (i === maxRetries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
    }
  }
}
```

---

## Complete Example

```javascript
import { ElectrumClient } from '@electrum-cash/network';

async function completeExample() {
  try {
    // Initialize client
    const client = new ElectrumClient(
      'BadgerSurvivors',
      '1.5.1',
      'electrum.imaginary.cash'
    );
    
    // Connect
    await client.connect();
    console.log('Connected to Electrum server');
    
    // Set up notifications
    client.on('notification', (data) => {
      if (data.method === 'blockchain.headers.subscribe') {
        console.log('New block:', data.params[0]);
      }
    });
    
    // Subscribe to block headers
    await client.subscribe('blockchain.headers.subscribe');
    
    // Get current block height
    const header = await client.request('blockchain.headers.subscribe');
    console.log('Current block height:', header?.height);
    
    // Get server features
    const features = await client.request('server.features');
    console.log('Server features:', features);
    
    // Fetch transaction
    const txid = '4db095f34d632a4daf942142c291f1f2abb5ba2e1ccac919d85bdc2f671fb251';
    const txHex = await client.request('blockchain.transaction.get', txid);
    console.log('Transaction hex:', txHex);
    
    // Disconnect when done
    await client.disconnect();
    console.log('Disconnected');
    
  } catch (error) {
    console.error('Error:', error);
  }
}
```

---

## Troubleshooting

### Connection Issues

**Problem:** Cannot connect to Electrum server

**Solutions:**
- Verify the server hostname is correct (`electrum.imaginary.cash` for mainnet)
- Check network connectivity
- Ensure protocol version is compatible (1.5.1 recommended)
- Check browser console for CORS or SSL errors

### Module Loading Issues

**Problem:** `semver` or other dependency errors when loading `cashscript`

**Solution:** Use `@electrum-cash/network` directly instead of going through `cashscript`. This avoids dependency conflicts:

```javascript
// ✅ Good - Direct import
const { ElectrumClient } = await import('@electrum-cash/network');

// ❌ Avoid - Goes through cashscript dependencies
const { ElectrumNetworkProvider } = await import('cashscript');
```

### Vite Configuration

If using Vite, configure it to handle `@electrum-cash/network` properly:

```javascript
// vite.config.js
export default defineConfig({
  optimizeDeps: {
    include: ['@electrum-cash/network'],
    exclude: ['cashscript', '@bitauth/libauth']
  },
  build: {
    target: 'esnext' // Support top-level await
  }
});
```

### Address to Script Hash Conversion

**Problem:** `blockchain.scripthash.listunspent` requires a script hash, not an address

**Solution:** Convert Bitcoin Cash address to script hash first. You may need to use a library like `@cashscript/utils` or `@bitauth/libauth` for address encoding:

```javascript
import { encodeAddress } from '@cashscript/utils';

// Convert address to script hash
const scriptHash = encodeAddress(address);
const utxos = await client.request('blockchain.scripthash.listunspent', scriptHash);
```

### Keep-Alive Not Working

**Problem:** Connection drops after inactivity

**Solution:** Ensure protocol version is 1.2 or higher (1.5.1 recommended). Keep-alive functionality only works with protocol 1.2+.

---

## Additional Resources

- **Official Documentation:** [@electrum-cash/network](https://electrum-cash.gitlab.io/network/)
- **Electrum Protocol Documentation:** [Electrum Cash Protocol](https://electrum-cash.gitlab.io/network/)
- **Bitcoin Cash:** [bitcoincash.org](https://bitcoincash.org/)

---

## Notes

- The keep-alive functionality only works when the protocol version is 1.2 or higher
- Default connections use TLS/SSL encryption
- The library automatically handles protocol version negotiation
- Dynamic imports are recommended to avoid loading the library until needed
- Always handle connection errors gracefully to prevent app crashes
