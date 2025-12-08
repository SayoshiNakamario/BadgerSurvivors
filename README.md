# Badger Survivors

A Phaser3 engine clone of Vampire Survivors.

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

Dependencies are already installed. If you need to reinstall:

```bash
npm install
```

### Development

Start the development server:

```bash
npm run dev
```

The game will open in your browser at `http://localhost:3000`

### Build

Build for production:

```bash
npm run build
```

The built files will be in the `dist/` directory.

## WalletConnect Setup

Before running the game, you need to set up WalletConnect:

1. Get a WalletConnect Project ID from [WalletConnect Cloud](https://cloud.walletconnect.com/)
2. Create a `.env` file in the root directory:
   ```
   VITE_WALLETCONNECT_PROJECT_ID=your-project-id-here
   ```
3. Replace `your-project-id-here` with your actual project ID

Alternatively, you can directly edit `src/walletconnect.js` and replace the default PROJECT_ID value.

## Project Structure

```
BadgerSurvivors/
├── src/
│   ├── main.js              # React entry point
│   ├── App.jsx              # Main React app component
│   ├── PhaserGame.jsx       # Phaser game wrapper component
│   ├── walletconnect.js     # WalletConnect AppKit configuration
│   ├── context/
│   │   └── BlockchainContext.jsx  # Blockchain context provider
│   └── components/
│       ├── ConnectButton.jsx      # Wallet connect button
│       └── InitialScreen.jsx      # Initial screen with connect button
├── index.html               # HTML entry point
├── package.json             # Project dependencies
└── vite.config.js           # Vite configuration
```

## Technologies

- **Phaser 3**: Game framework
- **React**: UI framework for wallet connection
- **WalletConnect AppKit**: Bitcoin Cash wallet connection
- **Vite**: Development server and build tool

