import React, { useEffect, useState } from 'react';
import { useBlockchainContext } from '../context/BlockchainContext';

const ConnectButton = ({ onConnect }) => {
  const { 
    walletService,
    connectWallet,
    disconnectWallet,
    appKit, // Keep for backward compatibility
    usersAddress, 
    isConnected, 
    setBlockchainData 
  } = useBlockchainContext();
  
  // Local state to track connection status (checked directly from AppKit)
  const [localIsConnected, setLocalIsConnected] = useState(false);
  const [localAddress, setLocalAddress] = useState('');

  // Function to check AppKit connection state directly
  const checkConnectionState = (forceUpdate = false) => {
    if (!appKit) return;
    
    try {
      const isConnectedState = appKit.getIsConnectedState();
      const address = appKit.getAddress();
      
      // Only update state if there's an actual change or forced update
      if (isConnectedState && address) {
        // Sync WalletService state when we detect a connection
        if (walletService && walletService.checkAndSyncConnectionState) {
          walletService.checkAndSyncConnectionState();
        }
        
        // Only update if state is different
        if (forceUpdate || !localIsConnected || localAddress !== address) {
          setLocalIsConnected(true);
          setLocalAddress(address);
          
          // Also update context state if not already set
          if (!isConnected || usersAddress !== address) {
            setBlockchainData({ usersAddress: address });
            if (onConnect && !isConnected) {
              onConnect(address);
            }
          }
        }
      } else if (localIsConnected && forceUpdate) {
        // Only update to disconnected if we were previously connected AND this is a forced update
        // Don't reset on periodic checks - only on explicit events
        setLocalIsConnected(false);
        setLocalAddress('');
        
        // Only update context if we're sure we're disconnected
        if (isConnected) {
          setBlockchainData({ usersAddress: '' });
        }
      }
    } catch (error) {
      console.error('Error checking connection state:', error);
    }
  };

  // Subscribe to WalletService connection changes and check AppKit state
  useEffect(() => {
    if (!walletService && !appKit) return;
    
    // Check connection state immediately
    checkConnectionState();
    
    // Listener for WalletService connection state changes
    const walletServiceListener = (connected, address) => {
      console.log('ConnectButton: WalletService state changed:', { connected, address });
      
      // Verify with AppKit directly before updating (prevent false negatives)
      if (appKit && !connected) {
        try {
          const appKitConnected = appKit.getIsConnectedState();
          const appKitAddress = appKit.getAddress();
          
          // If AppKit says we're connected but WalletService says we're not, sync WalletService
          if (appKitConnected && appKitAddress) {
            console.log('ConnectButton: AppKit says connected, syncing WalletService state');
            // Trigger WalletService to check and sync its state
            if (walletService && walletService.checkAndSyncConnectionState) {
              walletService.checkAndSyncConnectionState();
            }
            connected = true;
            address = appKitAddress;
          }
        } catch (error) {
          console.error('Error verifying AppKit state:', error);
        }
      }
      
      // Only update if state actually changed
      if (connected !== localIsConnected || address !== localAddress) {
        // Update local state
        setLocalIsConnected(connected);
        setLocalAddress(address || '');
        
        // Update context state immediately when WalletService state changes
        if (connected && address) {
          setBlockchainData({ usersAddress: address });
          if (onConnect && !localIsConnected) {
            onConnect(address);
          }
        } else if (!connected && localIsConnected) {
          // Only clear if we were previously connected
          setBlockchainData({ usersAddress: '' });
        }
      }
    };
    
    // Add listener to WalletService if available
    if (walletService) {
      walletService.addConnectionListener(walletServiceListener);
    }
    
    // Also subscribe to AppKit events directly as backup
    let unsubscribeAppKit = null;
    if (appKit) {
      unsubscribeAppKit = appKit.subscribeEvents((event) => {
        console.log('ConnectButton: AppKit event:', event.type);
        // Re-check connection state after CONNECT or DISCONNECT events only
        if (event.type === 'CONNECT' || event.type === 'DISCONNECT') {
          setTimeout(() => {
            checkConnectionState(true); // Force update on events
          }, 200);
        }
      });
    }
    
    // Don't use periodic polling - rely on events instead
    // Periodic polling was causing state to reset incorrectly
    
    // Cleanup
    return () => {
      if (walletService) {
        walletService.removeConnectionListener(walletServiceListener);
      }
      if (unsubscribeAppKit) {
        unsubscribeAppKit();
      }
      // No interval to clear anymore
    };
  }, [walletService, appKit, setBlockchainData, onConnect, localIsConnected, localAddress]);

  const handleConnect = async () => {
    // First check if already connected - if so, don't open modal
    if (appKit) {
      try {
        const isConnectedState = appKit.getIsConnectedState();
        if (isConnectedState) {
          const address = appKit.getAddress();
          if (address) {
            console.log('Already connected, updating state');
            checkConnectionState();
            return;
          }
        }
      } catch (error) {
        console.error('Error checking connection before connect:', error);
      }
    }
    
    if (connectWallet && walletService) {
      // Use WalletService method if available
      try {
        await connectWallet();
        console.log('WalletService: Connection initiated...');
        
        // Check connection state after a short delay
        setTimeout(() => {
          checkConnectionState();
        }, 500);
      } catch (error) {
        console.error('Connection error:', error);
      }
    } else if (appKit) {
      // Fallback to direct AppKit usage
      try {
        await appKit.open();
        console.log('AppKit modal opened - waiting for connection...');
        
        // Check connection state after modal opens
        setTimeout(() => {
          checkConnectionState();
        }, 500);
      } catch (error) {
        console.error('Connection error:', error);
      }
    } else {
      console.error('Wallet connection not available');
    }
  };

  const handleDisconnect = async () => {
    if (disconnectWallet && walletService) {
      // Use WalletService method if available
      try {
        await disconnectWallet();
        setBlockchainData({ usersAddress: '', connectedChain: '' });
        console.log('WalletService: Wallet disconnected');
      } catch (error) {
        console.error('Disconnect error:', error);
      }
    } else if (appKit) {
      // Fallback to direct AppKit usage
      try {
        await appKit.disconnect();
        setBlockchainData({ usersAddress: '', connectedChain: '' });
        console.log('Wallet disconnected');
      } catch (error) {
        console.error('Disconnect error:', error);
      }
    }
  };

  const formatAddress = (address) => {
    if (!address) return '';
    if (address.length <= 20) return address;
    return `${address.substring(0, 10)}...${address.substring(address.length - 10)}`;
  };

  const buttonStyle = {
    padding: '12px 24px',
    fontSize: '16px',
    fontWeight: 'bold',
    color: '#fff',
    backgroundColor: isConnected ? '#e74c3c' : '#c337ea',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    fontFamily: 'Arial, sans-serif',
    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.3)',
  };

  const containerStyle = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '12px',
  };

  const addressStyle = {
    fontSize: '14px',
    color: '#fff',
    fontFamily: 'Arial, sans-serif',
  };

  // Use local state if available, otherwise fall back to context state
  const displayIsConnected = localIsConnected || isConnected;
  const displayAddress = localAddress || usersAddress;

  return (
    <div style={containerStyle}>
      {!displayIsConnected ? (
        <button onClick={handleConnect} style={buttonStyle}>
          Connect Bitcoin Cash Wallet
        </button>
      ) : (
        <div style={containerStyle}>
          {displayAddress && (
            <p style={addressStyle}>
              Connected: {formatAddress(displayAddress)}
            </p>
          )}
          <button onClick={handleDisconnect} style={buttonStyle}>
            Disconnect Wallet
          </button>
        </div>
      )}
    </div>
  );
};

export default ConnectButton;


