import React, { createContext, useState, useContext, useEffect, useRef } from 'react';
import { getAppKit } from '../walletconnect';
import { parseUTXO } from '../utils/UTXOParser';
import walletService from '../services/WalletService';
import UTXOService from '../services/UTXOService';
import BadgerNFTService from '../services/BadgerNFTService';
import activeHeroService from '../services/ActiveHeroService';
import statEffectsService from '../services/StatEffectsService';
import spawnRateService from '../services/SpawnRateService';

const BlockchainContext = createContext(undefined);

export const useBlockchainContext = () => {
  const context = useContext(BlockchainContext);
  if (!context) {
    throw new Error('useBlockchainContext must be used within a BlockchainProvider');
  }
  return context;
};

export const BlockchainProvider = ({ children }) => {
  const [appKit, setAppKit] = useState(null);
  const [usersAddress, setUsersAddress] = useState('');
  const [connectedChain, setConnectedChain] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [electrumService, setElectrumService] = useState(null);
  const [electrumServer, setElectrumServer] = useState(null);
  const [electrumConnected, setElectrumConnected] = useState(false);
  const [utxos, setUtxos] = useState([]); // Contract UTXOs
  const [utxosLoading, setUtxosLoading] = useState(false);
  const [utxosError, setUtxosError] = useState(null);
  
  // User wallet UTXOs
  const [userUTXOs, setUserUTXOs] = useState([]);
  const [userUTXOsLoading, setUserUTXOsLoading] = useState(false);
  const [userUTXOsError, setUserUTXOsError] = useState(null);
  const utxoServiceRef = useRef(null);
  
  // Badger NFTs
  const [badgerNFTs, setBadgerNFTs] = useState([]);
  const badgerNFTServiceRef = useRef(null);

  useEffect(() => {
    // Function to fetch UTXOs from contract address
    const fetchContractUTXOs = async (electrumService) => {
      const contractAddress = 'bitcoincash:p03u4v845j4rhzyc63cgm0arksfx5u3atkvz43xzdy0r8pql4qm37j50tje8p';
      
      setUtxosLoading(true);
      setUtxosError(null);
      
      try {
        // Fetch UTXOs using cashscript API
        const rawUtxos = await electrumService.fetchUTXOs(contractAddress);
        console.log('rawUtxos:', rawUtxos);
        
        // Parse UTXOs with commitment data
        const parsedUtxos = await Promise.all(
          rawUtxos.map(async (utxo) => {
            try {
              // Fetch raw transaction hex (commitment parsing from raw tx will be implemented later)
              const txHex = await electrumService.getRawTransaction(utxo.txid);
              // For now, return UTXO without commitment data
              // TODO: Parse raw transaction hex to extract commitment data
              return parseUTXO(utxo);
            } catch (error) {
              console.warn(`Failed to fetch transaction ${utxo.txid}:`, error);
              // Return UTXO without commitment data if transaction fetch fails
              return parseUTXO(utxo);
            }
          })
        );
        
          setUtxos(parsedUtxos);
          console.log(`Fetched ${parsedUtxos.length} UTXOs from contract address`);
          
          // Update Phaser game registry and dispatch event for HighScoreRankingScene
          if (window.phaserGame) {
            window.phaserGame.registry.set('utxos', parsedUtxos);
          }
          window.dispatchEvent(new CustomEvent('utxos-updated', { detail: { utxos: parsedUtxos } }));
      } catch (error) {
        console.error('Failed to fetch contract UTXOs:', error);
        setUtxosError(error.message);
      } finally {
        setUtxosLoading(false);
      }
    };

    const initializeServices = async () => {
      // Lazy-load ElectrumService to avoid blocking app startup
      // This prevents cashscript from being loaded until needed
      let ElectrumServiceInstance = null;
      
      try {
        const { default: ElectrumService } = await import('../services/ElectrumService');
        ElectrumServiceInstance = ElectrumService;
        
        // Initialize Electrum server connection
        // Wrap in try-catch to prevent app from crashing if Electrum fails
        try {
          const electrumInitialized = await ElectrumService.initialize('mainnet');
          setElectrumService(ElectrumService);
          setElectrumServer(ElectrumService.getElectrumServer());
          setElectrumConnected(electrumInitialized);
          if (electrumInitialized) {
            console.log('Electrum server initialized successfully');
            
            // Initialize UTXOService now that ElectrumService is ready
            // This will be called again in the AppKit initialization section, but it's safe to call multiple times
            if (walletService && !utxoServiceRef.current) {
              utxoServiceRef.current = new UTXOService(walletService, ElectrumService);
              console.log('UTXOService initialized after ElectrumService');
              
              // Subscribe to UTXO updates from UTXOService
              utxoServiceRef.current.addUTXOUpdateListener((utxos) => {
                console.log('[BlockchainContext] UTXOs updated from UTXOService:', utxos.length);
                setUserUTXOs(utxos);
                setUserUTXOsLoading(false);
                setUserUTXOsError(null);
              });
              
              // Initialize BadgerNFTService
              if (!badgerNFTServiceRef.current) {
                badgerNFTServiceRef.current = new BadgerNFTService(utxoServiceRef.current);
                console.log('BadgerNFTService initialized after ElectrumService');
                
                // Subscribe to Badger NFT updates
                badgerNFTServiceRef.current.addNFTUpdateListener((nfts) => {
                  console.log('[BlockchainContext] Badger NFTs updated:', nfts.length);
                  setBadgerNFTs(nfts);
                });
                
                // Get initial Badger NFTs if any
                const initialNFTs = badgerNFTServiceRef.current.getBadgerNFTs();
                if (initialNFTs.length > 0) {
                  setBadgerNFTs(initialNFTs);
                }
                
                // Expose BadgerNFTService to window for Phaser scenes
                window.badgerNFTService = badgerNFTServiceRef.current;
                console.log('[BlockchainContext] Exposed BadgerNFTService to window.badgerNFTService (after ElectrumService)');
              }
              
              // Expose ActiveHeroService to window for Phaser scenes
              window.activeHeroService = activeHeroService;
              console.log('[BlockchainContext] Exposed ActiveHeroService to window.activeHeroService (after ElectrumService)');
              
              // Expose StatEffectsService to window for Phaser scenes
              window.statEffectsService = statEffectsService;
              console.log('[BlockchainContext] Exposed StatEffectsService to window.statEffectsService (after ElectrumService)');
              
              // Expose SpawnRateService to window for Phaser scenes
              window.spawnRateService = spawnRateService;
              console.log('[BlockchainContext] Exposed SpawnRateService to window.spawnRateService (after ElectrumService)');
              
              // If wallet is already connected, fetch UTXOs
              if (walletService.isConnected()) {
                const address = walletService.getWalletAddress();
                console.log('[BlockchainContext] Wallet already connected:', address);
                console.log('[BlockchainContext] UTXOService will fetch UTXOs automatically via its listener');
              } else {
                console.log('[BlockchainContext] Wallet not connected, skipping UTXO fetch');
              }
            }
            
            // Fetch UTXOs from contract address after initialization
            // Don't block app startup if UTXO fetch fails
            fetchContractUTXOs(ElectrumService).catch(err => {
              console.warn('Failed to fetch initial UTXOs (non-critical):', err);
            });
          }
        } catch (error) {
          console.warn('Failed to initialize Electrum service (app will continue without it):', error);
          setElectrumConnected(false);
          // App continues without Electrum - this is non-critical for initial load
        }
      } catch (importError) {
        console.warn('Failed to load ElectrumService module (app will continue without it):', importError);
        setElectrumConnected(false);
      }

      // Initialize AppKit (should be done ONCE per the guide)
      try {
        // Initialize AppKit with Bitcoin Cash mainnet
        const appKitInstance = getAppKit("mainnet");
        console.log('AppKit initialized:', appKitInstance);
        setAppKit(appKitInstance);

        // Set AppKit instance in WalletService (don't create a new one)
        walletService.setAppKit(appKitInstance);

        // Function to fetch user UTXOs
        const fetchUserUTXOs = async (utxoService) => {
          if (!utxoService) return;
          
          setUserUTXOsLoading(true);
          setUserUTXOsError(null);
          
          try {
            const utxos = await utxoService.fetchUTXOs();
            setUserUTXOs(utxos);
            console.log(`Fetched ${utxos.length} user UTXOs`);
          } catch (error) {
            console.error('Failed to fetch user UTXOs:', error);
            setUserUTXOsError(error.message);
            setUserUTXOs([]);
          } finally {
            setUserUTXOsLoading(false);
          }
        };
        
        // Subscribe to WalletService connection events for React state updates
        const connectionListener = (connected, address) => {
          console.log('WalletService connection state changed:', { connected, address });
          
          if (connected && address) {
            setUsersAddress(address);
            setIsConnected(true);
            
            // Initialize UTXOService if not already initialized
            if (!utxoServiceRef.current && ElectrumServiceInstance && ElectrumServiceInstance.getConnectionStatus()) {
              utxoServiceRef.current = new UTXOService(walletService, ElectrumServiceInstance);
              console.log('UTXOService initialized on wallet connection');
              
              // Subscribe to UTXO updates from UTXOService
              utxoServiceRef.current.addUTXOUpdateListener((utxos) => {
                console.log('[BlockchainContext] UTXOs updated from UTXOService:', utxos.length);
                setUserUTXOs(utxos);
                setUserUTXOsLoading(false);
                setUserUTXOsError(null);
              });
              
              // Initialize BadgerNFTService if not already initialized
              if (!badgerNFTServiceRef.current) {
                badgerNFTServiceRef.current = new BadgerNFTService(utxoServiceRef.current);
                console.log('BadgerNFTService initialized on wallet connection');
                
                // Subscribe to Badger NFT updates
                badgerNFTServiceRef.current.addNFTUpdateListener((nfts) => {
                  console.log('[BlockchainContext] Badger NFTs updated:', nfts.length);
                  setBadgerNFTs(nfts);
                });
                
                // Get initial Badger NFTs if any
                const initialNFTs = badgerNFTServiceRef.current.getBadgerNFTs();
                if (initialNFTs.length > 0) {
                  setBadgerNFTs(initialNFTs);
                }
                
                // Expose BadgerNFTService to window for Phaser scenes
                window.badgerNFTService = badgerNFTServiceRef.current;
              }
              
              // Expose ActiveHeroService to window for Phaser scenes
              window.activeHeroService = activeHeroService;
              
              // Expose StatEffectsService to window for Phaser scenes
              window.statEffectsService = statEffectsService;
              
              // Expose SpawnRateService to window for Phaser scenes
              window.spawnRateService = spawnRateService;
            }
            
            // UTXOService will automatically fetch UTXOs via its own listener
            // However, if UTXOService already exists, manually trigger a fetch to ensure it happens
            // This handles the case where UTXOService was initialized before wallet connection
            if (utxoServiceRef.current) {
              console.log('[BlockchainContext] UTXOService exists, manually triggering UTXO fetch...');
              // Check if ElectrumService is ready
              if (ElectrumServiceInstance && ElectrumServiceInstance.getConnectionStatus()) {
                utxoServiceRef.current.fetchUTXOs({ forceRefresh: true }).then(utxos => {
                  console.log(`[BlockchainContext] Manually fetched ${utxos.length} UTXOs after wallet connection`);
                  
                  // Ensure BadgerNFTService is initialized and refresh NFTs
                  if (!badgerNFTServiceRef.current && utxoServiceRef.current) {
                    badgerNFTServiceRef.current = new BadgerNFTService(utxoServiceRef.current);
                    console.log('[BlockchainContext] BadgerNFTService initialized after manual UTXO fetch');
                    
                    // Subscribe to Badger NFT updates
                    badgerNFTServiceRef.current.addNFTUpdateListener((nfts) => {
                      console.log('[BlockchainContext] Badger NFTs updated:', nfts.length);
                      setBadgerNFTs(nfts);
                    });
                    
                    // Expose BadgerNFTService to window for Phaser scenes
                    window.badgerNFTService = badgerNFTServiceRef.current;
                    
                    // Expose ActiveHeroService to window for Phaser scenes
                    window.activeHeroService = activeHeroService;
                    
                    // Expose StatEffectsService to window for Phaser scenes
                    window.statEffectsService = statEffectsService;
                    
                    // Expose SpawnRateService to window for Phaser scenes
                    window.spawnRateService = spawnRateService;
                    
                    // Trigger initial filter
                    badgerNFTServiceRef.current.refreshBadgerNFTs();
                  } else if (badgerNFTServiceRef.current) {
                    // BadgerNFTService already exists, refresh it
                    console.log('[BlockchainContext] Refreshing BadgerNFTService after manual UTXO fetch');
                    badgerNFTServiceRef.current.refreshBadgerNFTs();
                  }
                }).catch(error => {
                  console.error('[BlockchainContext] Failed to manually fetch UTXOs:', error);
                });
              } else {
                console.warn('[BlockchainContext] ElectrumService not ready, UTXOService will fetch when ready');
              }
            } else {
              console.warn('[BlockchainContext] UTXOService not initialized, cannot fetch UTXOs');
            }
            
            // Log the current session (only if getSignClient is available)
            try {
              if (appKitInstance && typeof appKitInstance.getSignClient === 'function') {
                const signClient = appKitInstance.getSignClient();
                if (signClient && signClient.session) {
                  const sessions = signClient.session.getAll();
                  if (sessions.length > 0) {
                    console.log('Current session after connection:', sessions[0]);
                    console.log('Session details:', {
                      topic: sessions[0].topic,
                      peer: sessions[0].peer,
                      namespaces: sessions[0].namespaces,
                      expiry: sessions[0].expiry,
                    });
                  } else {
                    console.log('No active sessions found');
                  }
                }
              }
            } catch (error) {
              // Silently ignore - getSignClient might not be available
              console.debug('Session logging skipped:', error.message);
            }
          } else {
            setUsersAddress('');
            setConnectedChain('');
            setIsConnected(false);
            
            // Clear user UTXOs on disconnect
            setUserUTXOs([]);
            setUserUTXOsError(null);
          }
        };
        
        walletService.addConnectionListener(connectionListener);
        
        // Initialize state from WalletService
        if (walletService.isConnected()) {
          const address = walletService.getWalletAddress();
          if (address) {
            setUsersAddress(address);
            setIsConnected(true);
          }
        }
        
        // Initialize UTXOService if ElectrumService is already ready
        // Use electrumService from state if ElectrumServiceInstance is not available
        const electrumServiceToUse = ElectrumServiceInstance || electrumService;
        if (electrumServiceToUse && electrumServiceToUse.getConnectionStatus() && !utxoServiceRef.current) {
          utxoServiceRef.current = new UTXOService(walletService, electrumServiceToUse);
          console.log('UTXOService initialized after AppKit setup');
          
          // Subscribe to UTXO updates from UTXOService
          utxoServiceRef.current.addUTXOUpdateListener((utxos) => {
            console.log('[BlockchainContext] UTXOs updated from UTXOService:', utxos.length);
            setUserUTXOs(utxos);
            setUserUTXOsLoading(false);
            setUserUTXOsError(null);
          });
          
          // Initialize BadgerNFTService if not already initialized
          if (!badgerNFTServiceRef.current) {
            badgerNFTServiceRef.current = new BadgerNFTService(utxoServiceRef.current);
            console.log('BadgerNFTService initialized after AppKit setup');
            
            // Subscribe to Badger NFT updates
            badgerNFTServiceRef.current.addNFTUpdateListener((nfts) => {
              console.log('[BlockchainContext] Badger NFTs updated:', nfts.length);
              setBadgerNFTs(nfts);
            });
            
            // Get initial Badger NFTs if any
            const initialNFTs = badgerNFTServiceRef.current.getBadgerNFTs();
            if (initialNFTs.length > 0) {
              setBadgerNFTs(initialNFTs);
            }
            
            // Expose BadgerNFTService to window for Phaser scenes (always expose, even if no NFTs yet)
            window.badgerNFTService = badgerNFTServiceRef.current;
            console.log('[BlockchainContext] Exposed BadgerNFTService to window.badgerNFTService');
            
            // Expose ActiveHeroService to window for Phaser scenes
            window.activeHeroService = activeHeroService;
            console.log('[BlockchainContext] Exposed ActiveHeroService to window.activeHeroService');
            
            // Expose StatEffectsService to window for Phaser scenes
            window.statEffectsService = statEffectsService;
            console.log('[BlockchainContext] Exposed StatEffectsService to window.statEffectsService');
            
            // Expose SpawnRateService to window for Phaser scenes
            window.spawnRateService = spawnRateService;
            console.log('[BlockchainContext] Exposed SpawnRateService to window.spawnRateService');
          }
          
          // If wallet is already connected, fetch UTXOs
          if (walletService.isConnected()) {
            const address = walletService.getWalletAddress();
                console.log('[BlockchainContext] Wallet already connected after AppKit setup:', address);
                console.log('[BlockchainContext] UTXOService will fetch UTXOs automatically via its listener');
          } else {
            console.log('[BlockchainContext] Wallet not connected after AppKit setup');
          }
        } else {
          console.log('[BlockchainContext] UTXOService initialization skipped:', {
            hasElectrumService: !!electrumServiceToUse,
            electrumConnected: electrumServiceToUse?.getConnectionStatus(),
            utxoServiceExists: !!utxoServiceRef.current
          });
        }
        
        // Cleanup listener on unmount
        return () => {
          walletService.removeConnectionListener(connectionListener);
        };
      } catch (error) {
        console.error('Failed to initialize AppKit:', error);
      }
    };

    initializeServices();

    // Cleanup: disconnect Electrum on unmount
    return () => {
      if (ElectrumService.getConnectionStatus()) {
        ElectrumService.disconnect();
      }
    };
  }, []);

  const setBlockchainData = (data) => {
    if (data.usersAddress !== undefined) {
      setUsersAddress(data.usersAddress);
      setIsConnected(!!data.usersAddress);
    }
    if (data.connectedChain !== undefined) {
      setConnectedChain(data.connectedChain);
    }
  };

  // Function to refresh UTXOs
  const refreshUTXOs = async () => {
    if (!electrumService || !electrumConnected) {
      console.warn('Cannot refresh UTXOs: Electrum service not connected');
      return;
    }

    const contractAddress = 'bitcoincash:p03u4v845j4rhzyc63cgm0arksfx5u3atkvz43xzdy0r8pql4qm37j50tje8p';
    
    setUtxosLoading(true);
    setUtxosError(null);
    
    try {
      const rawUtxos = await electrumService.fetchUTXOs(contractAddress);
      
      const parsedUtxos = await Promise.all(
        rawUtxos.map(async (utxo) => {
          try {
            // Fetch raw transaction hex (commitment parsing from raw tx will be implemented later)
            const txHex = await electrumService.getRawTransaction(utxo.txid);
            // For now, return UTXO without commitment data
            // TODO: Parse raw transaction hex to extract commitment data
            return parseUTXO(utxo);
          } catch (error) {
            console.warn(`Failed to fetch transaction ${utxo.txid}:`, error);
            return parseUTXO(utxo);
          }
        })
      );
      
      setUtxos(parsedUtxos);
      console.log(`Refreshed ${parsedUtxos.length} UTXOs from contract address`);
      
      // Update Phaser game registry and dispatch event for HighScoreRankingScene
      if (window.phaserGame) {
        window.phaserGame.registry.set('utxos', parsedUtxos);
      }
      window.dispatchEvent(new CustomEvent('utxos-updated', { detail: { utxos: parsedUtxos } }));
    } catch (error) {
      console.error('Failed to refresh contract UTXOs:', error);
      setUtxosError(error.message);
    } finally {
      setUtxosLoading(false);
    }
  };

  // Wallet connection methods using WalletService
  const connectWallet = async () => {
    return await walletService.connectWallet();
  };

  const disconnectWallet = async () => {
    // Disconnect wallet
    await walletService.disconnectWallet();
    
    // Clear all blockchain-related data
    console.log('[BlockchainContext] Clearing blockchain data on disconnect...');
    
    // Clear user UTXOs
    setUserUTXOs([]);
    setUserUTXOsLoading(false);
    setUserUTXOsError(null);
    
    // Clear Badger NFTs
    setBadgerNFTs([]);
    
    // Clear UTXOService data
    if (utxoServiceRef.current) {
      utxoServiceRef.current.clearUTXOs();
      console.log('[BlockchainContext] Cleared UTXOService data');
    }
    
    // Clear BadgerNFTService data
    if (badgerNFTServiceRef.current) {
      badgerNFTServiceRef.current.clearBadgerNFTs();
      console.log('[BlockchainContext] Cleared BadgerNFTService data');
    }
    
    console.log('[BlockchainContext] All blockchain data cleared');
  };

  return (
    <BlockchainContext.Provider value={{ 
      // WalletService integration
      walletService,
      connectWallet,
      disconnectWallet,
      // Legacy AppKit access (for backward compatibility)
      appKit,
      usersAddress,
      connectedChain,
      isConnected,
      // Electrum/UTXO services
      electrumService,
      electrumServer,
      electrumConnected,
      utxos, // Contract UTXOs
      utxosLoading,
      utxosError,
      refreshUTXOs, // Contract UTXO refresh
      // User wallet UTXOs
      userUTXOs,
      userUTXOsLoading,
      userUTXOsError,
      utxoService: utxoServiceRef.current,
      refreshUserUTXOs: async () => {
        if (utxoServiceRef.current) {
          setUserUTXOsLoading(true);
          setUserUTXOsError(null);
          try {
            const utxos = await utxoServiceRef.current.refreshUTXOs();
            setUserUTXOs(utxos);
            return utxos;
          } catch (error) {
            setUserUTXOsError(error.message);
            throw error;
          } finally {
            setUserUTXOsLoading(false);
          }
        }
      },
      // Badger NFTs
      badgerNFTs,
      badgerNFTService: badgerNFTServiceRef.current,
      refreshBadgerNFTs: async () => {
        if (badgerNFTServiceRef.current) {
          try {
            const nfts = await badgerNFTServiceRef.current.refreshBadgerNFTs();
            setBadgerNFTs(nfts);
            return nfts;
          } catch (error) {
            console.error('[BlockchainContext] Failed to refresh Badger NFTs:', error);
            throw error;
          }
        }
      },
      // Active Hero Service
      activeHeroService,
      // Stat Effects Service
      statEffectsService,
      // Spawn Rate Service
      spawnRateService,
      setBlockchainData
    }}>
      {children}
    </BlockchainContext.Provider>
  );
};

