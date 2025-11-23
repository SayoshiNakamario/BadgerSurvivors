/**
 * MonsterBalancer - Balances monster damage to prevent excessive damage values
 */
export default class MonsterBalancer {
  constructor() {
    this.maxAllowedDamage = 50; // Maximum allowed damage per hit
  }
  
  /**
   * Balance monster damage - cap at maxAllowedDamage
   * @param {Array<Monster>} monsters - Array of monsters to balance
   */
  balanceMonsterDamage(monsters) {
    if (!monsters || !monsters.length) return;
    
    monsters.forEach(monster => {
      if (!monster || monster.isDead) return;
      
      // Cap base damage
      if (monster.damage && monster.damage > this.maxAllowedDamage) {
        console.log(`[MonsterBalancer] Adjusting monster ${monster.type} damage from ${monster.damage} to ${this.maxAllowedDamage}`);
        monster.damage = this.maxAllowedDamage;
      }
      
      // Check special attack damage if applicable
      if (monster.specialAttackDamage && monster.specialAttackDamage > this.maxAllowedDamage) {
        console.log(`[MonsterBalancer] Adjusting monster ${monster.type} special attack damage from ${monster.specialAttackDamage} to ${this.maxAllowedDamage}`);
        monster.specialAttackDamage = this.maxAllowedDamage;
      }
      
      // Check behavior-specific damage (like charge attacks)
      if (monster.behaviorState && monster.behaviorState.chargeDamage && monster.behaviorState.chargeDamage > this.maxAllowedDamage) {
        console.log(`[MonsterBalancer] Adjusting monster ${monster.type} charge damage from ${monster.behaviorState.chargeDamage} to ${this.maxAllowedDamage}`);
        monster.behaviorState.chargeDamage = this.maxAllowedDamage;
      }
    });
  }
  
  /**
   * Balance boss monster damage
   * @param {Monster} boss - Boss monster to balance
   */
  balanceBossDamage(boss) {
    if (!boss || boss.isDead) return;
    
    // Cap base damage
    if (boss.damage && boss.damage > this.maxAllowedDamage) {
      console.log(`[MonsterBalancer] Adjusting boss ${boss.type} damage from ${boss.damage} to ${this.maxAllowedDamage}`);
      boss.damage = this.maxAllowedDamage;
    }
    
    // Check all attack types if boss has an attacks object
    if (boss.attacks && typeof boss.attacks === 'object') {
      for (const attackType in boss.attacks) {
        const attack = boss.attacks[attackType];
        if (attack && attack.damage && attack.damage > this.maxAllowedDamage) {
          console.log(`[MonsterBalancer] Adjusting boss ${boss.type} ${attackType} damage from ${attack.damage} to ${this.maxAllowedDamage}`);
          attack.damage = this.maxAllowedDamage;
        }
      }
    }
    
    // Check special attack damage
    if (boss.specialAttackDamage && boss.specialAttackDamage > this.maxAllowedDamage) {
      console.log(`[MonsterBalancer] Adjusting boss ${boss.type} special attack damage from ${boss.specialAttackDamage} to ${this.maxAllowedDamage}`);
      boss.specialAttackDamage = this.maxAllowedDamage;
    }
  }
  
  /**
   * Balance a single monster's damage (convenience method)
   * @param {Monster} monster - Monster to balance
   */
  balanceMonster(monster) {
    if (!monster) return;
    
    // Check if it's a boss
    if (monster.type === 'boss') {
      this.balanceBossDamage(monster);
    } else {
      this.balanceMonsterDamage([monster]);
    }
  }
}

