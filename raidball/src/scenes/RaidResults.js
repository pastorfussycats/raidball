import Phaser from 'phaser';
import { RewardSystem } from '../systems/RewardSystem.js';
import { SimulatedRaiders } from '../systems/SimulatedRaiders.js';

export default class RaidResults extends Phaser.Scene {
  constructor() {
    super({ key: 'RaidResults' });
  }

  init(data) {
    this.loadout = data.loadout;
    this.gameData = data.gameData;
    this.totalDamage = data.totalDamage;
    this.eventLog = data.eventLog;
    this.bossState = data.bossState;
    this.demoMode = data.demoMode || false;
    this.actualQuestResults = data.actualQuestResults || [];
  }

  create() {
    const { width, height } = this.cameras.main;

    // --- Generate simulated raiders and compute rankings ---
    const aiRaiders = SimulatedRaiders.generate(this.gameData, 10);

    // Insert player into rankings
    const allRaiders = [...aiRaiders];
    const playerEntry = {
      name: 'YOU',
      hero: this.loadout.hero,
      damage: this.totalDamage,
      isPlayer: true,
    };
    allRaiders.push(playerEntry);
    allRaiders.sort((a, b) => b.damage - a.damage);

    const playerRank = allRaiders.findIndex(r => r.isPlayer) + 1;
    const totalRaiders = allRaiders.length;

    // Boss defeated = combined damage of all raiders exceeds boss HP
    const combinedDamage = allRaiders.reduce((sum, r) => sum + r.damage, 0);
    const bossDefeated = combinedDamage >= this.gameData.boss_hp;

    // Calculate rewards
    const rewards = RewardSystem.calculate({
      bossDefeated,
      questResults: this.actualQuestResults,
      playerRank,
      totalRaiders,
      hero: this.loadout.hero,
    });

    // --- Background ---
    const bg = this.add.graphics();
    bg.fillStyle(0x0a0a0f, 1);
    bg.fillRect(0, 0, width, height);

    // Victory/Defeat glow
    const glowColor = bossDefeated ? 0xffd700 : 0xff4444;
    const glow = this.add.graphics();
    glow.fillStyle(glowColor, 0.04);
    glow.fillCircle(width / 2, 140, 200);

    // --- Top bar ---
    const topBar = this.add.graphics();
    topBar.fillStyle(0x111122, 1);
    topBar.fillRect(0, 0, width, 56);
    topBar.lineStyle(1, 0xffd700, 0.3);
    topBar.lineBetween(0, 56, width, 56);

    this.add.text(width / 2, 28, 'RAID RESULTS', {
      fontFamily: '"Courier New", monospace',
      fontSize: '24px',
      fontStyle: 'bold',
      color: '#FFD700',
    }).setOrigin(0.5);

    // --- Boss Status ---
    const statusY = 90;
    const statusText = bossDefeated ? 'BOSS DEFEATED!' : 'BOSS SURVIVED';
    const statusColor = bossDefeated ? '#FFD700' : '#FF4444';

    this.add.text(width / 2, statusY, statusText, {
      fontFamily: '"Courier New", monospace',
      fontSize: '32px',
      fontStyle: 'bold',
      color: statusColor,
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5);

    this.add.text(width / 2, statusY + 36, `${this.gameData.boss_name}  |  Combined Damage: ${combinedDamage} / ${this.gameData.boss_hp} HP`, {
      fontFamily: 'Arial, sans-serif',
      fontSize: '13px',
      color: '#888899',
    }).setOrigin(0.5);

    // --- Layout: Left panel (Ranking), Center (XP + Gear), Right (Breakdown) ---

    // === LEFT: RANKING TABLE ===
    const leftX = 40;
    const panelTop = 160;

    this.drawPanel(leftX, panelTop, 360, 380, 'RAID RANKINGS');

    const rankStartY = panelTop + 40;
    const visibleRaiders = allRaiders.slice(0, 11); // Show top 11

    visibleRaiders.forEach((raider, i) => {
      const y = rankStartY + i * 30;
      const isPlayer = raider.isPlayer;
      const rank = i + 1;

      // Rank medal for top 3
      let rankColor = '#888899';
      let rankLabel = `#${rank}`;
      if (rank === 1) { rankColor = '#FFD700'; rankLabel = '1st'; }
      else if (rank === 2) { rankColor = '#C0C0C0'; rankLabel = '2nd'; }
      else if (rank === 3) { rankColor = '#CD7F32'; rankLabel = '3rd'; }

      // Highlight player row
      if (isPlayer) {
        const highlight = this.add.graphics();
        highlight.fillStyle(0xffd700, 0.08);
        highlight.fillRoundedRect(leftX + 8, y - 4, 344, 26, 3);
      }

      // Rank
      this.add.text(leftX + 18, y + 8, rankLabel, {
        fontFamily: '"Courier New", monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: rankColor,
      }).setOrigin(0, 0.5);

      // Name
      const nameColor = isPlayer ? '#FFD700' : '#AAAABC';
      const nameStyle = isPlayer ? 'bold' : 'normal';
      this.add.text(leftX + 60, y + 8, isPlayer ? '>> YOU <<' : raider.name, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '12px',
        fontStyle: nameStyle,
        color: nameColor,
      }).setOrigin(0, 0.5);

      // Hero class
      this.add.text(leftX + 210, y + 8, raider.hero.name, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '11px',
        color: raider.hero.accent || '#777788',
      }).setOrigin(0, 0.5);

      // Damage
      this.add.text(leftX + 320, y + 8, `${raider.damage} dmg`, {
        fontFamily: '"Courier New", monospace',
        fontSize: '11px',
        color: isPlayer ? '#FFD700' : '#888899',
      }).setOrigin(1, 0.5);
    });

    // === CENTER: XP + GEAR ===
    const centerX = 420;

    // Your Damage
    this.drawPanel(centerX, panelTop, 260, 120, 'YOUR DAMAGE');

    this.add.text(centerX + 130, panelTop + 55, `${this.totalDamage}`, {
      fontFamily: '"Courier New", monospace',
      fontSize: '36px',
      fontStyle: 'bold',
      color: '#FFD700',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5);

    this.add.text(centerX + 130, panelTop + 85, `Rank #${playerRank} of ${totalRaiders}`, {
      fontFamily: 'Arial, sans-serif',
      fontSize: '13px',
      color: playerRank <= 3 ? '#FFD700' : '#888899',
    }).setOrigin(0.5);

    // XP Earned
    this.drawPanel(centerX, panelTop + 135, 260, 110, 'XP EARNED');

    const xpText = this.add.text(centerX + 130, panelTop + 175, `+${rewards.xp} XP`, {
      fontFamily: '"Courier New", monospace',
      fontSize: '28px',
      fontStyle: 'bold',
      color: '#44CC44',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5).setScale(0.5);

    // Animate XP counter
    this.tweens.add({
      targets: xpText,
      scale: 1,
      duration: 600,
      ease: 'Back.easeOut',
      delay: 300,
    });

    // XP breakdown
    let xpBreakY = panelTop + 195;
    rewards.breakdown.forEach(item => {
      if (item.value.includes('XP') || item.label === 'Participation' || item.label.includes('Quest') || item.label.includes('Boss')) {
        this.add.text(centerX + 10, xpBreakY, `${item.label}: ${item.value}`, {
          fontFamily: 'Arial, sans-serif',
          fontSize: '10px',
          color: '#888899',
        });
        xpBreakY += 16;
      }
    });

    // Gear Drop
    this.drawPanel(centerX, panelTop + 260, 260, 120, 'GEAR DROP');

    if (rewards.gearDrop) {
      const gear = rewards.gearDrop;
      const rarityColors = {
        common: '#8B7355',
        uncommon: '#2E8B57',
        rare: '#4169E1',
        epic: '#9932CC',
        legendary: '#FFD700',
      };

      // Glow effect behind gear
      const gearGlow = this.add.graphics();
      const gearColor = Phaser.Display.Color.HexStringToColor(rarityColors[gear.rarity] || '#888888').color;
      gearGlow.fillStyle(gearColor, 0.15);
      gearGlow.fillCircle(centerX + 130, panelTop + 310, 40);

      const gearName = this.add.text(centerX + 130, panelTop + 295, gear.name, {
        fontFamily: '"Courier New", monospace',
        fontSize: '16px',
        fontStyle: 'bold',
        color: rarityColors[gear.rarity] || '#CCCCDD',
        stroke: '#000000',
        strokeThickness: 2,
      }).setOrigin(0.5).setAlpha(0);

      const rarityLabel = this.add.text(centerX + 130, panelTop + 315, gear.rarity.toUpperCase(), {
        fontFamily: '"Courier New", monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: rarityColors[gear.rarity] || '#888888',
      }).setOrigin(0.5).setAlpha(0);

      const gearDesc = this.add.text(centerX + 130, panelTop + 335, gear.description, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '11px',
        color: '#888899',
        fontStyle: 'italic',
      }).setOrigin(0.5).setAlpha(0);

      // Reveal animation
      this.time.delayedCall(800, () => {
        this.cameras.main.flash(200,
          (gearColor >> 16) & 0xff,
          (gearColor >> 8) & 0xff,
          gearColor & 0xff
        );
        this.tweens.add({ targets: [gearName, rarityLabel, gearDesc], alpha: 1, duration: 500 });
      });
    } else {
      this.add.text(centerX + 130, panelTop + 310, 'No drop this time', {
        fontFamily: 'Arial, sans-serif',
        fontSize: '13px',
        color: '#555566',
        fontStyle: 'italic',
      }).setOrigin(0.5);

      this.add.text(centerX + 130, panelTop + 330, '(20% chance per raid)', {
        fontFamily: 'Arial, sans-serif',
        fontSize: '10px',
        color: '#444455',
      }).setOrigin(0.5);
    }

    // === RIGHT: POT + QUESTS ===
    const rightX = 700;

    // Pot Payout
    this.drawPanel(rightX, panelTop, 260, 100, 'POT PAYOUT');

    if (rewards.potPayout > 0) {
      this.add.text(rightX + 130, panelTop + 52, `${rewards.potPayout} GOLD`, {
        fontFamily: '"Courier New", monospace',
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#FFD700',
        stroke: '#000000',
        strokeThickness: 2,
      }).setOrigin(0.5);

      this.add.text(rightX + 130, panelTop + 78, `Rank #${playerRank} payout`, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '11px',
        color: '#E8A317',
      }).setOrigin(0.5);
    } else {
      this.add.text(rightX + 130, panelTop + 58, 'Top 3 earn gold', {
        fontFamily: 'Arial, sans-serif',
        fontSize: '13px',
        color: '#555566',
        fontStyle: 'italic',
      }).setOrigin(0.5);

      this.add.text(rightX + 130, panelTop + 78, `You placed #${playerRank}`, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '11px',
        color: '#444455',
      }).setOrigin(0.5);
    }

    // Quest Results
    const questPanelH = Math.max(140, 40 + this.actualQuestResults.length * 28);
    this.drawPanel(rightX, panelTop + 115, 260, questPanelH, 'QUEST RESULTS');

    if (this.actualQuestResults.length > 0) {
      this.actualQuestResults.forEach((qr, i) => {
        const y = panelTop + 155 + i * 28;
        const hit = qr.hit;
        const icon = hit ? 'OK' : 'X';
        const color = hit ? '#44CC44' : '#FF4444';

        this.add.text(rightX + 12, y, `[${icon}]`, {
          fontFamily: '"Courier New", monospace',
          fontSize: '12px',
          fontStyle: 'bold',
          color: color,
        });

        this.add.text(rightX + 42, y, qr.quest.description, {
          fontFamily: 'Arial, sans-serif',
          fontSize: '11px',
          color: hit ? '#AAAABC' : '#666677',
          wordWrap: { width: 200 },
        });
      });
    } else {
      this.add.text(rightX + 130, panelTop + 160, 'No quests selected', {
        fontFamily: 'Arial, sans-serif',
        fontSize: '12px',
        color: '#555566',
        fontStyle: 'italic',
      }).setOrigin(0.5);
    }

    // === BOTTOM BUTTONS ===
    const btnY = height - 50;
    this.createButton(width / 2 - 150, btnY, 220, 48, 'PLAY AGAIN', () => {
      this.scene.start('RaidLobby', { demoMode: this.demoMode });
    });

    this.createButton(width / 2 + 150, btnY, 220, 48, 'MAIN MENU', () => {
      this.scene.start('MainMenu');
    });

    // Fade in
    this.cameras.main.fadeIn(600, 0, 0, 0);
  }

  drawPanel(x, y, w, h, title) {
    const panel = this.add.graphics();
    panel.fillStyle(0x0e0e18, 0.9);
    panel.fillRoundedRect(x, y, w, h, 6);
    panel.lineStyle(1, 0xffd700, 0.2);
    panel.strokeRoundedRect(x, y, w, h, 6);

    if (title) {
      this.add.text(x + w / 2, y + 16, title, {
        fontFamily: '"Courier New", monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#E8A317',
      }).setOrigin(0.5);

      // Separator
      const sep = this.add.graphics();
      sep.lineStyle(1, 0xffd700, 0.1);
      sep.lineBetween(x + 10, y + 30, x + w - 10, y + 30);
    }

    return panel;
  }

  createButton(x, y, w, h, label, callback) {
    const bg = this.add.graphics();
    bg.fillStyle(0x14141f, 1);
    bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 6);
    bg.lineStyle(1.5, 0xffd700, 0.6);
    bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 6);

    const text = this.add.text(x, y, label, {
      fontFamily: '"Courier New", monospace',
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#FFD700',
    }).setOrigin(0.5);

    const zone = this.add.zone(x, y, w, h).setInteractive({ useHandCursor: true });

    zone.on('pointerover', () => {
      bg.clear();
      bg.fillStyle(0x1f1f30, 1);
      bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 6);
      bg.lineStyle(2, 0xffd700, 1);
      bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 6);
      text.setColor('#FFFFFF');
    });

    zone.on('pointerout', () => {
      bg.clear();
      bg.fillStyle(0x14141f, 1);
      bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 6);
      bg.lineStyle(1.5, 0xffd700, 0.6);
      bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 6);
      text.setColor('#FFD700');
    });

    zone.on('pointerdown', callback);
  }
}
