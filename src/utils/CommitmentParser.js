/**
 * CommitmentParser - Parses Badger NFT commitment data
 * Extracts hero stats from commitment hex string (40 bytes = 80 hex characters)
 * Converts from little-endian to big-endian format
 */

class CommitmentParser {
  /**
   * Parse commitment data from Badger NFT
   * @param {Object} nft - Badger NFT UTXO object
   * @returns {Object|null} Parsed commitment data or null if invalid
   */
  parseCommitment(nft) {
    if (!nft) {
      console.warn('[CommitmentParser] NFT object is null or undefined');
      return null;
    }

    // Support both 'token' and 'token_data' structures
    const tokenData = nft.token || nft.token_data;
    if (!tokenData) {
      console.warn('[CommitmentParser] NFT missing token data');
      return null;
    }

    const nftData = tokenData.nft;
    if (!nftData || !nftData.commitment) {
      console.warn('[CommitmentParser] NFT missing commitment data');
      return null;
    }

    try {
      const commitment = nftData.commitment;
      console.log('[CommitmentParser] Parsing commitment:', commitment);
      console.log('[CommitmentParser] Commitment type:', typeof commitment);
      console.log('[CommitmentParser] Commitment length:', commitment?.length);
      
      // Convert hex string to byte array
      const bytes = this.hexToBytes(commitment);
      console.log('[CommitmentParser] Converted to bytes:', bytes.length, 'bytes');
      
      // Commitment should be exactly 40 bytes (80 hex characters)
      if (bytes.length !== 40) {
        console.error(`[CommitmentParser] Invalid commitment length: ${bytes.length} bytes (expected 40)`);
        console.error('[CommitmentParser] Commitment hex:', commitment);
        return null;
      }

      // Parse stats from bytes
      // Based on hex string slice positions in the UI code:
      // Each slice extracts 2 hex characters = 1 byte
      // - slice(0,2) = hex chars 0-1 = byte index 0 (ID low byte)
      // - slice(2,4) = hex chars 2-3 = byte index 1 (ID high byte) 
      // - slice(4,6) = hex chars 4-5 = byte index 2 (Level - single byte)
      // - slice(6,8) = hex chars 6-7 = byte index 3 (Strength - single byte)
      // - slice(8,10) = hex chars 8-9 = byte index 4 (Stamina - single byte)
      // - slice(10,12) = hex chars 10-11 = byte index 5 (Agility - single byte)
      // - slice(12,14) = hex chars 12-13 = byte index 6 (Wisdom - single byte)
      // - slice(14,16) = hex chars 14-15 = byte index 7 (Attack - single byte)
      // - slice(16,18) = hex chars 16-17 = byte index 8 (Defence - single byte)
      // ID is 2 bytes (uint16) in little-endian format
      const id = this.bytesToUint16(bytes.slice(0, 2));
      // Stats are single bytes (0-10 range)
      const level = bytes[2]; // byte index 2 from hex slice 4-6
      const strength = bytes[3]; // byte index 3 from hex slice 6-8
      const stamina = bytes[4]; // byte index 4 from hex slice 8-10
      const agility = bytes[5]; // byte index 5 from hex slice 10-12
      const wisdom = bytes[6]; // byte index 6 from hex slice 12-14
      const attack = bytes[7]; // byte index 7 from hex slice 14-16
      const defence = bytes[8]; // byte index 8 from hex slice 16-18
      
      console.log('[CommitmentParser] Parsed raw stats:', {
        id,
        level,
        strength,
        stamina,
        agility,
        wisdom,
        attack,
        defence
      });
      
      // Validate stats (no stat should exceed 10)
      if (
        strength > 10 || 
        stamina > 10 || 
        agility > 10 || 
        wisdom > 10 || 
        attack > 10 || 
        defence > 10
      ) {
        console.error('[CommitmentParser] Invalid stats: some stats exceed maximum value of 10', {
          strength,
          stamina,
          agility,
          wisdom,
          attack,
          defence
        });
        return null;
      }

      // Get token amount (support both structures)
      const tokenAmountStr = tokenData.tokenAmount || tokenData.amount || '0';
      const tokenAmount = BigInt(tokenAmountStr);

      const parsed = {
        id,
        level,
        strength,
        stamina,
        agility,
        wisdom,
        attack,
        defence,
        tokenAmount
      };

      console.log('[CommitmentParser] Successfully parsed commitment:', {
        ...parsed,
        tokenAmount: tokenAmount.toString() // Convert BigInt to string for logging
      });
      console.log('[CommitmentParser] Parsed stats details:', {
        id,
        level,
        strength,
        stamina,
        agility,
        wisdom,
        attack,
        defence,
        tokenAmount: tokenAmount.toString()
      });
      
      return parsed;
    } catch (error) {
      console.error('[CommitmentParser] Failed to parse commitment data:', error);
      console.error('[CommitmentParser] Error stack:', error.stack);
      console.error('[CommitmentParser] NFT structure:', JSON.stringify(nft, null, 2));
      return null;
    }
  }

  /**
   * Convert hex string to byte array
   * @param {string} hex - Hex string (with or without '0x' prefix)
   * @returns {Uint8Array} Byte array
   */
  hexToBytes(hex) {
    if (!hex || typeof hex !== 'string') {
      throw new Error('Invalid hex string');
    }

    // Remove '0x' prefix if present
    const cleanHex = hex.startsWith('0x') ? hex.slice(2) : hex;
    
    // Validate hex string format
    if (!/^[0-9a-fA-F]+$/.test(cleanHex)) {
      throw new Error('Invalid hex string format');
    }

    // Convert hex string to byte array
    const bytes = new Uint8Array(cleanHex.length / 2);
    for (let i = 0; i < cleanHex.length; i += 2) {
      bytes[i / 2] = parseInt(cleanHex.substring(i, i + 2), 16);
    }
    
    return bytes;
  }

  /**
   * Convert 2 bytes from little-endian to uint16 number
   * @param {Uint8Array} bytes - Byte array (must be at least 2 bytes)
   * @returns {number} uint16 value
   */
  bytesToUint16(bytes) {
    if (!bytes || bytes.length < 2) {
      throw new Error('Invalid bytes array: need at least 2 bytes');
    }

    // Convert 2 bytes from little-endian to number
    // Little-endian: least significant byte first
    // bytes[0] is the low byte, bytes[1] is the high byte
    return bytes[0] + (bytes[1] << 8);
  }

  /**
   * Parse commitment from hex string directly
   * @param {string} commitmentHex - Commitment hex string
   * @returns {Object|null} Parsed commitment data or null if invalid
   */
  parseCommitmentFromHex(commitmentHex) {
    try {
      const bytes = this.hexToBytes(commitmentHex);
      
      if (bytes.length !== 40) {
        console.error(`[CommitmentParser] Invalid commitment length: ${bytes.length} bytes (expected 40)`);
        return null;
      }

      const id = this.bytesToUint16(bytes.slice(0, 2));
      const level = this.bytesToUint16(bytes.slice(2, 4));
      const strength = this.bytesToUint16(bytes.slice(4, 6));
      const stamina = this.bytesToUint16(bytes.slice(6, 8));
      const agility = this.bytesToUint16(bytes.slice(8, 10));
      const wisdom = this.bytesToUint16(bytes.slice(10, 12));
      const attack = this.bytesToUint16(bytes.slice(12, 14));
      const defence = this.bytesToUint16(bytes.slice(14, 16));

      // Validate stats
      if (
        strength > 10 || 
        stamina > 10 || 
        agility > 10 || 
        wisdom > 10 || 
        attack > 10 || 
        defence > 10
      ) {
        console.error('[CommitmentParser] Invalid stats: some stats exceed maximum value of 10');
        return null;
      }

      return {
        id,
        level,
        strength,
        stamina,
        agility,
        wisdom,
        attack,
        defence
      };
    } catch (error) {
      console.error('[CommitmentParser] Failed to parse commitment from hex:', error);
      return null;
    }
  }
}

export default CommitmentParser;

