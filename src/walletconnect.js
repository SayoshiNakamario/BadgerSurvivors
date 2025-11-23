import { createAppKit } from "@reown/appkit";

// Your WalletConnect Project ID from cloud.walletconnect.com
// Get one from https://cloud.walletconnect.com/
// You can set this via environment variable VITE_WALLETCONNECT_PROJECT_ID
// or replace the default value below
const PROJECT_ID = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID || "423bfeef86a795e9525d6013df14db7d"; //badgers

// Define Bitcoin Cash Mainnet network
const bchMainnet = {
  id: "bitcoincash",
  name: "Bitcoin Cash Mainnet",
  caipNetworkId: "bch:mainnet",
  chainNamespace: "bch",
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
};

/**
 * Creates and returns an AppKit instance
 * @param {string} network - "mainnet" or "chipnet"
 * @returns AppKit instance
 */
export function getAppKit(network = "mainnet") {
  return createAppKit({
    projectId: PROJECT_ID,
    networks: network === "mainnet" ? [bchMainnet] : [],
    themeMode: "dark",
    themeVariables: {
      "--w3m-accent": "#c337ea",
    },
  });
}

