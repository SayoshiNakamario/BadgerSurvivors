/**
 * UTXOParser - Utility for parsing UTXO commitment data
 */

/**
 * Helper function to convert hex string to Uint8Array
 */
function hexToBytes(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substr(i, 2), 16);
  }
  return bytes;
}

/**
 * Helper function to convert bytes to hex string
 */
function bytesToHex(bytes) {
  return Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Helper function to read big-endian uint64 from bytes
 */
function readUInt64BE(bytes, offset) {
  let value = 0n;
  for (let i = 0; i < 8; i++) {
    value = (value << 8n) | BigInt(bytes[offset + i]);
  }
  return Number(value);
}

/**
 * Helper function to read big-endian uint32 from bytes
 */
function readUInt32BE(bytes, offset) {
  return (bytes[offset] << 24) | 
         (bytes[offset + 1] << 16) | 
         (bytes[offset + 2] << 8) | 
         bytes[offset + 3];
}

/**
 * Helper function to read big-endian uint16 from bytes
 */
function readUInt16BE(bytes, offset) {
  return (bytes[offset] << 8) | bytes[offset + 1];
}

/**
 * Parse commitment byte layout from transaction output script
 * Commitment layout: ownerAddress (20 bytes), high score (8 bytes), games played (4 bytes), nftID (2 bytes), unused (6 bytes)
 * @param {string} scriptHex - Hex string of the output script
 * @returns {Object|null} Parsed commitment data or null if invalid
 */
export function parseCommitmentData(scriptHex) {
  try {
    // Convert hex string to bytes
    const scriptBytes = hexToBytes(scriptHex);
    
    // Commitment data is typically in OP_RETURN or in a specific script pattern
    // For now, we'll look for the commitment data pattern
    // This may need adjustment based on actual script structure
    
    // Minimum size check: 20 + 8 + 4 + 2 + 6 = 40 bytes
    if (scriptBytes.length < 40) {
      return null;
    }

    // Extract commitment data (assuming it's at the end or in a specific position)
    // This is a simplified parser - actual implementation may need to handle different script formats
    const commitmentStart = Math.max(0, scriptBytes.length - 40);
    const commitmentData = scriptBytes.slice(commitmentStart, commitmentStart + 40);

    // Parse according to byte layout
    const ownerAddressBytes = commitmentData.slice(0, 20);
    const highScoreBytes = commitmentData.slice(20, 28);
    const gamesPlayedBytes = commitmentData.slice(28, 32);
    const nftIDBytes = commitmentData.slice(32, 34);
    // Unused 6 bytes: commitmentData.slice(34, 40)

    // Convert bytes to numbers (big-endian)
    const highScore = readUInt64BE(highScoreBytes, 0);
    const gamesPlayed = readUInt32BE(gamesPlayedBytes, 0);
    const nftID = readUInt16BE(nftIDBytes, 0);

    // Convert owner address to hex string (20 bytes = 40 hex chars)
    const ownerAddressHex = bytesToHex(ownerAddressBytes);

    return {
      ownerAddress: ownerAddressHex,
      highScore: Number(highScore),
      gamesPlayed: Number(gamesPlayed),
      nftID: Number(nftID)
    };
  } catch (error) {
    console.error('Error parsing commitment data:', error);
    return null;
  }
}

/**
 * Parse UTXO with commitment data
 * @param {Object} utxo - Utxo object from cashscript (has txid, vout, satoshis, token)
 * @param {Object} tx - Transaction object (optional, for extracting commitment)
 * @returns {Object} Parsed UTXO with commitment data
 */
export function parseUTXO(utxo, tx = null) {
  const parsed = {
    txHash: utxo.txid,
    txPos: utxo.vout,
    value: utxo.satoshis ? Number(utxo.satoshis) : 0, // tokenAmount (in satoshis)
    height: utxo.height || 0,
    commitment: null,
    token: utxo.token || null // Preserve token data if present
  };

  // Try to extract commitment data from transaction if provided
  if (tx && tx.vout && tx.vout[parsed.txPos]) {
    const output = tx.vout[parsed.txPos];
    if (output.scriptPubKey && output.scriptPubKey.hex) {
      parsed.commitment = parseCommitmentData(output.scriptPubKey.hex);
    }
  }

  return parsed;
}

