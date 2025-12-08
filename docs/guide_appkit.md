# WalletConnect v2 (AppKit) Implementation Guide

This guide explains how to implement and use WalletConnect v2 (AppKit) for Bitcoin Cash wallet connections in a React application. This implementation allows users to connect their wallets and sign transactions.

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Installation](#installation)
3. [Project Setup](#project-setup)
4. [Context Provider Setup](#context-provider-setup)
5. [UI Integration](#ui-integration)
6. [Connecting Wallets](#connecting-wallets)
7. [Getting Connection State](#getting-connection-state)
8. [Signing Transactions](#signing-transactions)
9. [Disconnecting Wallets](#disconnecting-wallets)
10. [Event Handling](#event-handling)
11. [Complete Example](#complete-example)

---

## Prerequisites

- React application (TypeScript recommended)
- WalletConnect Project ID (get one from [WalletConnect Cloud](https://cloud.walletconnect.com/))
- Understanding of React Context API and hooks

---

## Installation

Install the required packages:

```bash
npm install @reown/appkit @walletconnect/sign-client
```

---

## Project Setup

### Step 1: Create AppKit Configuration File

Create a file `walletconnect.tsx` (or `.ts`) in your components directory:

```typescript
import type { InferredCaipNetwork } from "@reown/appkit-common"
import { createAppKit } from "@reown/appkit"

// Your WalletConnect Project ID from cloud.walletconnect.com
const PROJECT_ID = "your-project-id-here"

// Define Bitcoin Cash Mainnet network
const bchMainnet = {
  id: "bitcoincash",
  name: "Bitcoin Cash Mainnet",
  caipNetworkId: "bch:mainnet" as any,
  chainNamespace: "bch" as any,
  nativeCurrency: {
    name: "Bitcoin Cash",
    symbol: "BCH",
    decimals: 8,
  },
  blockExplorers: {
    default: {
      name: "Bitcoin Cash Explorer",
      url: "https://explorer.bch.ninja/",
    },
  },
  rpcUrls: {
    default: {
      http: [],
    },
  },
} satisfies InferredCaipNetwork

// Define Bitcoin Cash Testnet (Chipnet) network
const bchChipnet = {
  id: 1323526,
  name: "Bitcoin Cash Testnet",
  caipNetworkId: "bch:bchtest:chipnet" as any,
  chainNamespace: "bch" as any,
  nativeCurrency: {
    name: "Bitcoin Cash",
    symbol: "BCH",
    decimals: 8,
  },
  blockExplorers: {
    default: {
      name: "Bitcoin Cash Explorer",
      url: "https://chipnet.bch.ninja/",
    },
  },
  rpcUrls: {
    default: {
      http: [],
    },
  },
  testnet: true,
} satisfies InferredCaipNetwork

/**
 * Creates and returns an AppKit instance
 * @param network - "mainnet" or "chipnet"
 * @returns AppKit instance
 */
export function getAppKit(network: "mainnet" | "chipnet" = "mainnet") {
  return createAppKit({
    projectId: PROJECT_ID,
    networks: network === "mainnet" ? [bchMainnet] : [bchChipnet],
    themeMode: "dark", // or "light"
    themeVariables: {
      "--w3m-accent": "#c337ea", // Your brand color
    },
    // Optional: Custom wallet configurations
    // customWallets: [...],
    // allWallets: "HIDE", // Hide wallet list, show only QR code
  })
}
```

---

## Context Provider Setup

### Step 2: Create Blockchain Context

Create a context provider to manage AppKit state globally:

```typescript
// BlockchainContext.tsx
import React, { createContext, useState, useContext, ReactNode, useEffect } from 'react';
import { getAppKit } from './WalletConnect/walletconnect';

interface BlockchainContextType {
  appKit: any; // AppKit instance
  usersAddress: string; // Connected wallet address
  connectedChain: string; // Connected chain ID
  isConnected: boolean; // Connection status
  
  setBlockchainData: (data: { 
    usersAddress?: string;
    connectedChain?: string;
  }) => void;
}

const BlockchainContext = createContext<BlockchainContextType | undefined>(undefined);

export const useBlockchainContext = () => {
  const context = useContext(BlockchainContext);
  if (!context) {
    throw new Error('useBlockchainContext must be used within a BlockchainProvider');
  }
  return context;
};

interface BlockchainProviderProps {
  children: ReactNode;
}

export const BlockchainProvider: React.FC<BlockchainProviderProps> = ({ children }) => {
  const [appKit, setAppKit] = useState<any>(null);
  const [usersAddress, setUsersAddress] = useState<string>('');
  const [connectedChain, setConnectedChain] = useState<string>('');
  
  useEffect(() => {
    const initializeAppKit = async () => {
      try {
        // Initialize AppKit with your desired network
        const appKitInstance = getAppKit("mainnet"); // or "chipnet"
        console.log('AppKit initialized:', appKitInstance);
        setAppKit(appKitInstance);

        // Subscribe to AppKit events
        const unsubscribe = appKitInstance.subscribeEvents((event) => {
          console.log('AppKit event:', event);
          
          // Handle connection events
          if (event.type === 'CONNECT') {
            const address = appKitInstance.getAddress();
            if (address) {
              setUsersAddress(address);
              // You can also get the chain from the event if needed
            }
          }
          
          // Handle disconnection events
          if (event.type === 'DISCONNECT') {
            setUsersAddress('');
            setConnectedChain('');
          }
        });
        
        // Check if already connected on initialization
        const isConnected = appKitInstance.getIsConnectedState();
        if (isConnected) {
          const address = appKitInstance.getAddress();
          if (address) {
            setUsersAddress(address);
          }
        }
        
        // Cleanup subscription on unmount
        return () => {
          unsubscribe();
        };
      } catch (error) {
        console.error('Failed to initialize AppKit:', error);
      }
    };

    initializeAppKit();
  }, []);

  const setBlockchainData = (data: { 
    usersAddress?: string;
    connectedChain?: string;
  }) => {
    if (data.usersAddress !== undefined) {
      setUsersAddress(data.usersAddress);
    }
    if (data.connectedChain !== undefined) {
      setConnectedChain(data.connectedChain);
    }
  };
  
  const isConnected = !!usersAddress;
  
  return (
    <BlockchainContext.Provider value={{ 
      appKit,
      usersAddress,
      connectedChain,
      isConnected,
      setBlockchainData
    }}>
      {children}
    </BlockchainContext.Provider>
  );
};
```

### Step 3: Wrap Your App with the Provider

```typescript
// App.tsx or index.tsx
import { BlockchainProvider } from './components/Context/BlockchainContext';

function App() {
  return (
    <BlockchainProvider>
      {/* Your app components */}
    </BlockchainProvider>
  );
}
```

---

## UI Integration

### Step 4: Create Connect/Disconnect UI

```typescript
// Header.tsx or your component
import React from 'react';
import { useBlockchainContext } from './Context/BlockchainContext';

const Header: React.FC = () => {
  const { appKit, usersAddress, isConnected, setBlockchainData } = useBlockchainContext();

  // Connect wallet function
  const handleConnect = async () => {
    if (!appKit) {
      console.error('AppKit instance not available');
      return;
    }

    try {
      // Open the AppKit modal with QR code
      await appKit.open();
      console.log('AppKit modal opened - waiting for connection...');
      
      // The connection will be handled by the event subscription in the context
    } catch (error) {
      console.error('Connection error:', error);
    }
  };

  // Disconnect wallet function
  const handleDisconnect = async () => {
    if (!appKit) {
      return;
    }

    try {
      await appKit.disconnect();
      setBlockchainData({ usersAddress: '', connectedChain: '' });
      console.log('Wallet disconnected');
    } catch (error) {
      console.error('Disconnect error:', error);
    }
  };

  return (
    <div>
      {!isConnected ? (
        <button onClick={handleConnect}>
          Connect Wallet
        </button>
      ) : (
        <div>
          <p>Connected: {usersAddress.substring(0, 10)}...{usersAddress.substring(usersAddress.length - 10)}</p>
          <button onClick={handleDisconnect}>
            Disconnect
          </button>
        </div>
      )}
    </div>
  );
};
```

---

## Connecting Wallets

### Method 1: Using AppKit.open() (Recommended)

```typescript
const connectWallet = async () => {
  if (!appKit) {
    console.error('AppKit not initialized');
    return;
  }
  
  try {
    // Opens the AppKit modal with QR code and wallet list
    await appKit.open();
    
    // Connection is handled automatically via event subscription
    // Check connection status with: appKit.getIsConnectedState()
  } catch (error) {
    console.error('Failed to open AppKit:', error);
  }
};
```

### Method 2: Manual Connection (Advanced)

If you need more control, you can use the underlying SignClient:

```typescript
import { getSignClient } from './WalletConnect/walletconnect';

const connectManually = async () => {
  const signClient = await getSignClient();
  
  const { uri, approval } = await signClient.connect({
    requiredNamespaces: {
      bch: {
        chains: ['bch:mainnet'],
        methods: ['bch_getAddresses', 'bch_signTransaction', 'bch_signMessage'],
        events: ['addressesChanged']
      }
    }
  });
  
  // Display URI as QR code
  // Wait for user approval
  const session = await approval();
  
  return session;
};
```

---

## Getting Connection State

### Check if Connected

```typescript
const { appKit } = useBlockchainContext();

const isConnected = appKit?.getIsConnectedState() ?? false;
```

### Get Connected Address

```typescript
const { appKit } = useBlockchainContext();

const address = appKit?.getAddress();
```

### Get Session Information

```typescript
const { appKit } = useBlockchainContext();

// Get the underlying SignClient session
const session = appKit?.getSignClient()?.session;
```

---

## Signing Transactions

### Basic Transaction Signing

To sign transactions, you need access to the underlying SignClient. Here's how to set it up:

```typescript
// In your context or component
import { getSignClient } from './WalletConnect/walletconnect';

const signTransaction = async (transactionOptions: any) => {
  if (!appKit) {
    throw new Error('AppKit not initialized');
  }
  
  const signClient = appKit.getSignClient();
  const session = signClient.session.getAll()[0]; // Get first active session
  
  if (!session) {
    throw new Error('No active session');
  }
  
  try {
    const result = await signClient.request({
      chainId: 'bch:mainnet', // or your connected chain
      topic: session.topic,
      request: {
        method: 'bch_signTransaction',
        params: transactionOptions,
      },
    });
    
    return result;
  } catch (error) {
    console.error('Transaction signing error:', error);
    throw error;
  }
};
```

### Transaction Options Format

The transaction options should match what your wallet expects. Example:

```typescript
const transactionOptions = {
  inputs: [
    {
      txid: "previous-tx-id",
      vout: 0,
      satoshis: 100000,
      // ... other input properties
    }
  ],
  outputs: [
    {
      to: "bitcoincash:recipient-address",
      satoshis: 50000,
      // ... other output properties
    }
  ],
  // ... other transaction properties
};

const signedTx = await signTransaction(transactionOptions);
```

### Signing Messages

```typescript
const signMessage = async (message: string) => {
  if (!appKit) {
    throw new Error('AppKit not initialized');
  }
  
  const signClient = appKit.getSignClient();
  const session = signClient.session.getAll()[0];
  
  if (!session) {
    throw new Error('No active session');
  }
  
  try {
    const result = await signClient.request({
      chainId: 'bch:mainnet',
      topic: session.topic,
      request: {
        method: 'bch_signMessage',
        params: {
          message: message,
          // ... other message parameters
        },
      },
    });
    
    return result;
  } catch (error) {
    console.error('Message signing error:', error);
    throw error;
  }
};
```

---

## Disconnecting Wallets

### Method 1: Using AppKit.disconnect() (Recommended)

```typescript
const disconnectWallet = async () => {
  if (!appKit) {
    return;
  }
  
  try {
    await appKit.disconnect();
    // Clear local state
    setBlockchainData({ usersAddress: '', connectedChain: '' });
  } catch (error) {
    console.error('Disconnect error:', error);
  }
};
```

### Method 2: Manual Disconnect

```typescript
const disconnectManually = async () => {
  const signClient = appKit.getSignClient();
  const sessions = signClient.session.getAll();
  
  for (const session of sessions) {
    await signClient.disconnect({
      topic: session.topic,
      reason: {
        code: 6000,
        message: "User Disconnected",
      },
    });
  }
  
  setBlockchainData({ usersAddress: '', connectedChain: '' });
};
```

---

## Event Handling

### Subscribe to AppKit Events

```typescript
useEffect(() => {
  if (!appKit) return;
  
  const unsubscribe = appKit.subscribeEvents((event) => {
    console.log('AppKit event:', event);
    
    switch (event.type) {
      case 'CONNECT':
        const address = appKit.getAddress();
        if (address) {
          setUsersAddress(address);
        }
        break;
        
      case 'DISCONNECT':
        setUsersAddress('');
        setConnectedChain('');
        break;
        
      case 'MODAL_CLOSE':
        // Modal was closed
        break;
        
      default:
        console.log('Unhandled event type:', event.type);
    }
  });
  
  return () => {
    unsubscribe();
  };
}, [appKit]);
```

### Available Event Types

- `CONNECT` - Wallet connected
- `DISCONNECT` - Wallet disconnected
- `MODAL_CLOSE` - AppKit modal closed
- `MODAL_OPEN` - AppKit modal opened

---

## Complete Example

Here's a complete example combining all the pieces:

```typescript
// CompleteHeaderExample.tsx
import React, { useEffect } from 'react';
import { useBlockchainContext } from './Context/BlockchainContext';

const CompleteHeaderExample: React.FC = () => {
  const { 
    appKit, 
    usersAddress, 
    isConnected, 
    setBlockchainData 
  } = useBlockchainContext();

  // Subscribe to connection changes
  useEffect(() => {
    if (!appKit) return;
    
    const unsubscribe = appKit.subscribeEvents((event) => {
      if (event.type === 'CONNECT') {
        const address = appKit.getAddress();
        if (address) {
          setBlockchainData({ usersAddress: address });
        }
      } else if (event.type === 'DISCONNECT') {
        setBlockchainData({ usersAddress: '' });
      }
    });
    
    return unsubscribe;
  }, [appKit, setBlockchainData]);

  const handleConnect = async () => {
    if (!appKit) {
      console.error('AppKit not available');
      return;
    }
    
    try {
      await appKit.open();
    } catch (error) {
      console.error('Connection error:', error);
    }
  };

  const handleDisconnect = async () => {
    if (!appKit) return;
    
    try {
      await appKit.disconnect();
      setBlockchainData({ usersAddress: '' });
    } catch (error) {
      console.error('Disconnect error:', error);
    }
  };

  const handleSignTransaction = async () => {
    if (!appKit || !isConnected) {
      alert('Please connect your wallet first');
      return;
    }
    
    try {
      const signClient = appKit.getSignClient();
      const session = signClient.session.getAll()[0];
      
      if (!session) {
        throw new Error('No active session');
      }
      
      const transactionOptions = {
        // Your transaction data here
      };
      
      const result = await signClient.request({
        chainId: 'bch:mainnet',
        topic: session.topic,
        request: {
          method: 'bch_signTransaction',
          params: transactionOptions,
        },
      });
      
      console.log('Signed transaction:', result);
    } catch (error) {
      console.error('Signing error:', error);
    }
  };

  return (
    <header>
      <div>
        {!isConnected ? (
          <button onClick={handleConnect}>
            Connect Wallet
          </button>
        ) : (
          <div>
            <p>Address: {usersAddress}</p>
            <button onClick={handleSignTransaction}>
              Sign Transaction
            </button>
            <button onClick={handleDisconnect}>
              Disconnect
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

export default CompleteHeaderExample;
```

---

## Important Notes

1. **Project ID**: Always use your own WalletConnect Project ID from [WalletConnect Cloud](https://cloud.walletconnect.com/). Never commit production project IDs to public repositories.

2. **Network Configuration**: The network configuration (`bchMainnet`, `bchChipnet`) must match what your target wallets support. Some wallets may use different CAIP network IDs.

3. **Session Management**: AppKit automatically manages sessions. You typically don't need to manually handle session storage, but you can access sessions via `appKit.getSignClient().session.getAll()`.

4. **Error Handling**: Always wrap AppKit calls in try-catch blocks, as wallet connections can fail for various reasons (user rejection, network issues, etc.).

5. **Event Cleanup**: Always unsubscribe from AppKit events in your useEffect cleanup functions to prevent memory leaks.

6. **TypeScript Types**: Consider creating proper TypeScript interfaces for AppKit types instead of using `any`. Check the `@reown/appkit` package for exported types.

---

## Troubleshooting

### AppKit modal doesn't open
- Check that AppKit is initialized before calling `appKit.open()`
- Verify your Project ID is correct
- Check browser console for errors

### Connection events not firing
- Ensure you've subscribed to events in your context provider
- Check that the subscription is set up before attempting to connect

### Transaction signing fails
- Verify you have an active session: `appKit.getSignClient().session.getAll().length > 0`
- Check that the transaction parameters match what your wallet expects
- Ensure the chainId matches your connected network

### Address format issues
- Bitcoin Cash addresses may come in different formats from different wallets
- Some wallets return addresses with namespace prefixes (e.g., `bch:bitcoincash:...`)
- You may need to parse the address format depending on your use case

---

## Additional Resources

- [AppKit Documentation](https://docs.reown.com/appkit)
- [WalletConnect v2 Documentation](https://docs.walletconnect.com/)
- [CAIP Network IDs](https://github.com/ChainAgnostic/CAIPs)

---

## Summary

This implementation provides:
1. ✅ Global AppKit instance via React Context
2. ✅ Automatic connection state management
3. ✅ Event-driven connection/disconnection handling
4. ✅ Simple UI integration for connect/disconnect buttons
5. ✅ Transaction and message signing capabilities
6. ✅ Proper cleanup and error handling

The key pattern is:
- Initialize AppKit once in a context provider
- Subscribe to events to track connection state
- Use `appKit.open()` to connect
- Use `appKit.disconnect()` to disconnect
- Use the underlying SignClient for transaction signing

