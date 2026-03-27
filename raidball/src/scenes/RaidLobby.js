import Phaser from 'phaser';
import heroesData from '../data/heroes.json';
import nflData from '../data/nfl_week1_2024.json';
import { LoadoutSystem } from '../systems/LoadoutSystem.js';

export default class RaidLobby extends Phaser.Scene {
  constructor() {
    super({ key: 'RaidLobby' });
  }

  init(data) {
    this.demoMode = data?.demoMode || false;
    this.loadout = new LoadoutSystem();
    this.selectedGameIndex = 0;
    this.scrollOffsetWeapons = 0;
    this.scrollOffsetQuests = 0;
  }

  create() {
    const { width, height } = this.cameras.main;
    this.games = nflData.games;
    this.uiElements = {};

    // --- Background ---
    const bg = this.add.graphics();
    bg.fillStyle(0x0a0a0f, 1);
    bg.fillRect(0, 0, width, height);

    // --- Top bar ---
    const topBar = this.add.graphics();
    topBar.fillStyle(0x111122, 1);
    topBar.fillRect(0, 0, width, 56);
    topBar.lineStyle(1, 0xffd700, 0.3);
    topBar.lineBetween(0, 56, width, 56);

    // Back button
    this.createSmallButton(60, 28, 90, 34, '< BACK', () => this.scene.start('MainMenu'));

    // Title
    const titleLabel = this.demoMode ? 'WEEK 1 DEMO - RAID LOBBY' : 'RAID LOBBY';
    this.add.text(width / 2, 28, titleLabel, {
      fontFamily: '"Courier New", monospace',
      fontSize: '22px',
      fontStyle: 'bold',
      color: '#FFD700',
    }).setOrigin(0.5);

    // --- Raid Points display (top right) ---
    this.rpBg = this.add.graphics();
    this.rpText = this.add.text(width - 30, 28, '', {
      fontFamily: '"Courier New", monospace',
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#FFD700',
    }).setOrigin(1, 0.5);

    // --- Layout: Left column (game + heroes), Center (weapons), Right (quests) ---
    // GAME SELECTOR - top left area
    this.add.text(30, 74, 'SELECT GAME', {
      fontFamily: '"Courier New", monospace',
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#E8A317',
    });

    this.gameButtons = [];
    this.games.forEach((game, i) => {
      const y = 100 + i * 52;
      this.createGameCard(30, y, 320, 44, game, i);
    });

    // HERO SELECTOR - below game selector
    const heroStartY = 100 + this.games.length * 52 + 20;
    this.add.text(30, heroStartY, 'SELECT HERO', {
      fontFamily: '"Courier New", monospace',
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#E8A317',
    });

    this.heroCards = [];
    const heroes = heroesData.heroes;
    heroes.forEach((hero, i) => {
      const cardW = 76;
      const x = 30 + i * (cardW + 6);
      const y = heroStartY + 24;
      this.createHeroCard(x, y, cardW, 110, hero);
    });

    // WEAPONS PANEL - center
    const weaponPanelX = 370;
    const panelTop = 74;
    this.add.text(weaponPanelX, panelTop, 'WEAPONS (NFL Players)', {
      fontFamily: '"Courier New", monospace',
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#E8A317',
    });

    this.weaponListContainer = this.add.container(weaponPanelX, panelTop + 24);

    // Weapon slots indicator
    this.weaponSlotsText = this.add.text(weaponPanelX + 260, panelTop, '', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '12px',
      color: '#888899',
    });

    // QUESTS PANEL - right
    const questPanelX = 850;
    this.add.text(questPanelX, panelTop, 'QUESTS (Prop Bets)', {
      fontFamily: '"Courier New", monospace',
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#E8A317',
    });

    this.questListContainer = this.add.container(questPanelX, panelTop + 24);

    // --- Enter Raid button ---
    this.enterRaidContainer = this.add.container(width / 2, height - 50);
    this.enterRaidBg = this.add.graphics();
    this.enterRaidLabel = this.add.text(0, 0, 'ENTER RAID', {
      fontFamily: '"Courier New", monospace',
      fontSize: '22px',
      fontStyle: 'bold',
      color: '#FFD700',
    }).setOrigin(0.5);
    this.enterRaidContainer.add([this.enterRaidBg, this.enterRaidLabel]);

    this.enterRaidZone = this.add.zone(width / 2, height - 50, 240, 52).setInteractive({ useHandCursor: true });
    this.enterRaidZone.on('pointerdown', () => this.enterRaid());

    // --- Loadout summary bar ---
    this.summaryText = this.add.text(30, height - 50, '', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '12px',
      color: '#888899',
    }).setOrigin(0, 0.5);

    // Initial render
    this.selectGame(0);
    this.refreshUI();
  }

  createSmallButton(x, y, w, h, label, callback) {
    const bg = this.add.graphics();
    bg.fillStyle(0x1a1a2e, 1);
    bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 4);
    bg.lineStyle(1, 0xffd700, 0.4);
    bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 4);

    const text = this.add.text(x, y, label, {
      fontFamily: '"Courier New", monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#FFD700',
    }).setOrigin(0.5);

    const zone = this.add.zone(x, y, w, h).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', callback);
    zone.on('pointerover', () => text.setColor('#FFFFFF'));
    zone.on('pointerout', () => text.setColor('#FFD700'));
  }

  createGameCard(x, y, w, h, game, index) {
    const container = this.add.container(0, 0);
    const bg = this.add.graphics();
    const label = `${game.away_team} @ ${game.home_team}`;
    const scoreLabel = `Final: ${game.final_score}`;

    const text = this.add.text(x + 10, y + h / 2 - 8, label, {
      fontFamily: 'Arial, sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#CCCCDD',
      wordWrap: { width: w - 20 },
    });
    const scoreText = this.add.text(x + 10, y + h / 2 + 10, scoreLabel, {
      fontFamily: 'Arial, sans-serif',
      fontSize: '11px',
      color: '#888899',
    });

    const zone = this.add.zone(x + w / 2, y + h / 2, w, h).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => this.selectGame(index));

    this.gameButtons.push({ bg, text, scoreText, zone, index });
    this.drawGameCard(index, false);
  }

  drawGameCard(index, selected) {
    const btn = this.gameButtons[index];
    if (!btn) return;
    const game = this.games[index];
    const x = 30, w = 320, h = 44;
    const y = 100 + index * 52;

    btn.bg.clear();
    if (selected) {
      btn.bg.fillStyle(0x1a1a2e, 1);
      btn.bg.fillRoundedRect(x, y, w, h, 4);
      btn.bg.lineStyle(2, 0xffd700, 0.8);
      btn.bg.strokeRoundedRect(x, y, w, h, 4);
      btn.text.setColor('#FFD700');
    } else {
      btn.bg.fillStyle(0x111118, 1);
      btn.bg.fillRoundedRect(x, y, w, h, 4);
      btn.bg.lineStyle(1, 0x333344, 0.5);
      btn.bg.strokeRoundedRect(x, y, w, h, 4);
      btn.text.setColor('#CCCCDD');
    }
  }

  selectGame(index) {
    this.selectedGameIndex = index;
    // Re-draw game cards
    this.gameButtons.forEach((_, i) => this.drawGameCard(i, i === index));
    // Reset weapons/quests when game changes
    this.loadout.weapons = [];
    this.loadout.quests = [];
    this.refreshWeaponList();
    this.refreshQuestList();
    this.refreshUI();
  }

  createHeroCard(x, y, w, h, hero) {
    const bg = this.add.graphics();
    const heroColor = Phaser.Display.Color.HexStringToColor(hero.color).color;
    const accentColor = Phaser.Display.Color.HexStringToColor(hero.accent).color;

    bg.fillStyle(heroColor, 0.15);
    bg.fillRoundedRect(x, y, w, h, 4);
    bg.lineStyle(1, 0x333344, 0.5);
    bg.strokeRoundedRect(x, y, w, h, 4);

    const icon = this.add.text(x + w / 2, y + 16, hero.icon, { fontSize: '22px' }).setOrigin(0.5);
    const name = this.add.text(x + w / 2, y + 38, hero.name, {
      fontFamily: '"Courier New", monospace',
      fontSize: '11px',
      fontStyle: 'bold',
      color: hero.accent,
    }).setOrigin(0.5);
    const cost = this.add.text(x + w / 2, y + 54, `${hero.point_cost} RP`, {
      fontFamily: 'Arial, sans-serif',
      fontSize: '10px',
      color: '#AAAABC',
    }).setOrigin(0.5);
    const slots = this.add.text(x + w / 2, y + 68, `${hero.slots} slots`, {
      fontFamily: 'Arial, sans-serif',
      fontSize: '10px',
      color: '#888899',
    }).setOrigin(0.5);
    const specialText = this.add.text(x + w / 2, y + 82, hero.special.split(' ').slice(0, 4).join(' '), {
      fontFamily: 'Arial, sans-serif',
      fontSize: '8px',
      color: '#FFD700',
      wordWrap: { width: w - 8 },
      align: 'center',
    }).setOrigin(0.5);

    const zone = this.add.zone(x + w / 2, y + h / 2, w, h).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => {
      this.loadout.selectHero(hero);
      this.refreshHeroCards();
      this.refreshWeaponList();
      this.refreshQuestList();
      this.refreshUI();
    });

    this.heroCards.push({ bg, zone, hero, accentColor });
  }

  refreshHeroCards() {
    this.heroCards.forEach(card => {
      const heroColor = Phaser.Display.Color.HexStringToColor(card.hero.color).color;
      const selected = this.loadout.hero && this.loadout.hero.id === card.hero.id;

      card.bg.clear();
      const x = card.zone.x - card.zone.width / 2;
      const y = card.zone.y - card.zone.height / 2;
      const w = card.zone.width;
      const h = card.zone.height;

      if (selected) {
        card.bg.fillStyle(heroColor, 0.35);
        card.bg.fillRoundedRect(x, y, w, h, 4);
        card.bg.lineStyle(2, 0xffd700, 0.9);
        card.bg.strokeRoundedRect(x, y, w, h, 4);
      } else {
        card.bg.fillStyle(heroColor, 0.15);
        card.bg.fillRoundedRect(x, y, w, h, 4);
        card.bg.lineStyle(1, 0x333344, 0.5);
        card.bg.strokeRoundedRect(x, y, w, h, 4);
      }
    });
  }

  refreshWeaponList() {
    this.weaponListContainer.removeAll(true);
    const game = this.games[this.selectedGameIndex];
    if (!game) return;

    const players = game.players;
    const remaining = this.loadout.getRemainingPoints();
    const maxSlots = this.loadout.getMaxWeaponSlots();
    const currentWeapons = this.loadout.weapons;

    this.weaponSlotsText.setText(this.loadout.hero
      ? `Slots: ${currentWeapons.length}/${maxSlots}`
      : 'Select a hero first');

    players.forEach((player, i) => {
      const y = i * 46;
      const w = 440;
      const h = 40;
      const isEquipped = currentWeapons.find(wp => wp.id === player.id);
      const canAdd = this.loadout.canAddWeapon(player);

      const bg = this.add.graphics();
      if (isEquipped) {
        bg.fillStyle(0x1a3a1a, 1);
        bg.fillRoundedRect(0, y, w, h, 4);
        bg.lineStyle(1.5, 0x44cc44, 0.7);
        bg.strokeRoundedRect(0, y, w, h, 4);
      } else {
        bg.fillStyle(0x111118, canAdd ? 1 : 0.5);
        bg.fillRoundedRect(0, y, w, h, 4);
        bg.lineStyle(1, 0x333344, 0.4);
        bg.strokeRoundedRect(0, y, w, h, 4);
      }

      // Position badge
      const posColors = { QB: '#FF6B6B', RB: '#6BCB77', WR: '#4ECDC4', TE: '#A78BFA', K: '#FFD93D' };
      const posBg = this.add.graphics();
      const posColor = Phaser.Display.Color.HexStringToColor(posColors[player.position] || '#888888').color;
      posBg.fillStyle(posColor, 0.3);
      posBg.fillRoundedRect(6, y + 6, 32, 18, 3);
      const posText = this.add.text(22, y + 15, player.position, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: posColors[player.position] || '#888888',
      }).setOrigin(0.5);

      // Player name
      const nameColor = isEquipped ? '#44CC44' : (canAdd ? '#CCCCDD' : '#555566');
      const nameText = this.add.text(44, y + 8, player.name, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: nameColor,
      });

      // Team
      const teamText = this.add.text(44, y + 24, player.team, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '10px',
        color: '#666677',
      });

      // Cost
      const costText = this.add.text(w - 80, y + 8, `${player.raid_point_cost} RP`, {
        fontFamily: '"Courier New", monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#E8A317',
      });

      // Events count
      const eventsText = this.add.text(w - 80, y + 24, `${player.scoring_events.length} events`, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '10px',
        color: '#666677',
      });

      // Action label
      const actionLabel = isEquipped ? 'REMOVE' : (canAdd ? 'ADD' : '---');
      const actionColor = isEquipped ? '#FF6B6B' : (canAdd ? '#44CC44' : '#333344');
      const actionText = this.add.text(w - 10, y + h / 2, actionLabel, {
        fontFamily: '"Courier New", monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: actionColor,
      }).setOrigin(1, 0.5);

      this.weaponListContainer.add([bg, posBg, posText, nameText, teamText, costText, eventsText, actionText]);

      // Interactive zone
      const zone = this.add.zone(w / 2, y + h / 2, w, h).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => {
        if (isEquipped) {
          this.loadout.removeWeapon(player.id);
        } else if (canAdd) {
          this.loadout.addWeapon(player);
        }
        this.refreshWeaponList();
        this.refreshQuestList();
        this.refreshUI();
      });
      this.weaponListContainer.add(zone);
    });
  }

  refreshQuestList() {
    this.questListContainer.removeAll(true);
    const game = this.games[this.selectedGameIndex];
    if (!game) return;

    const quests = game.quests;
    const currentQuests = this.loadout.quests;

    quests.forEach((quest, i) => {
      const y = i * 50;
      const w = 400;
      const h = 44;
      const isEquipped = currentQuests.find(q => q.id === quest.id);
      const canAdd = this.loadout.canAddQuest(quest);

      const bg = this.add.graphics();
      if (isEquipped) {
        bg.fillStyle(0x1a1a3a, 1);
        bg.fillRoundedRect(0, y, w, h, 4);
        bg.lineStyle(1.5, 0x6B6BFF, 0.7);
        bg.strokeRoundedRect(0, y, w, h, 4);
      } else {
        bg.fillStyle(0x111118, canAdd ? 1 : 0.5);
        bg.fillRoundedRect(0, y, w, h, 4);
        bg.lineStyle(1, 0x333344, 0.4);
        bg.strokeRoundedRect(0, y, w, h, 4);
      }

      // Quest description
      const descColor = isEquipped ? '#9B9BFF' : (canAdd ? '#CCCCDD' : '#555566');
      const descText = this.add.text(10, y + 8, quest.description, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: descColor,
        wordWrap: { width: w - 120 },
      });

      // Cost
      const costText = this.add.text(w - 90, y + 8, `${quest.raid_point_cost} RP`, {
        fontFamily: '"Courier New", monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#E8A317',
      });

      // Reward info
      const rewardText = this.add.text(10, y + 26, `+${quest.bonus_damage} dmg / +${quest.bonus_xp} XP`, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '10px',
        color: '#666677',
      });

      // Action label
      const actionLabel = isEquipped ? 'REMOVE' : (canAdd ? 'ADD' : '---');
      const actionColor = isEquipped ? '#FF6B6B' : (canAdd ? '#6B6BFF' : '#333344');
      const actionText = this.add.text(w - 10, y + h / 2, actionLabel, {
        fontFamily: '"Courier New", monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: actionColor,
      }).setOrigin(1, 0.5);

      this.questListContainer.add([bg, descText, costText, rewardText, actionText]);

      const zone = this.add.zone(w / 2, y + h / 2, w, h).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => {
        if (isEquipped) {
          this.loadout.removeQuest(quest.id);
        } else if (canAdd) {
          this.loadout.addQuest(quest);
        }
        this.refreshWeaponList();
        this.refreshQuestList();
        this.refreshUI();
      });
      this.questListContainer.add(zone);
    });
  }

  refreshUI() {
    const remaining = this.loadout.getRemainingPoints();
    const spent = this.loadout.getSpentPoints();

    // Raid Points display
    this.rpBg.clear();
    const rpBoxW = 200;
    const rpBoxH = 36;
    const rpX = this.cameras.main.width - 30 - rpBoxW;
    const rpY = 28 - rpBoxH / 2;
    this.rpBg.fillStyle(0x14141f, 1);
    this.rpBg.fillRoundedRect(rpX, rpY, rpBoxW, rpBoxH, 4);
    this.rpBg.lineStyle(1.5, remaining > 0 ? 0xffd700 : 0xff4444, 0.7);
    this.rpBg.strokeRoundedRect(rpX, rpY, rpBoxW, rpBoxH, 4);
    this.rpText.setText(`RAID POINTS: ${remaining} / 20`);
    this.rpText.setColor(remaining > 0 ? '#FFD700' : '#FF4444');

    // Enter Raid button state
    const valid = this.loadout.isValid();
    this.enterRaidBg.clear();
    const btnW = 240, btnH = 52;
    if (valid) {
      this.enterRaidBg.fillStyle(0x1a3a1a, 1);
      this.enterRaidBg.fillRoundedRect(-btnW / 2, -btnH / 2, btnW, btnH, 6);
      this.enterRaidBg.lineStyle(2, 0xffd700, 0.9);
      this.enterRaidBg.strokeRoundedRect(-btnW / 2, -btnH / 2, btnW, btnH, 6);
      this.enterRaidLabel.setColor('#FFD700');
      this.enterRaidLabel.setAlpha(1);
    } else {
      this.enterRaidBg.fillStyle(0x111118, 1);
      this.enterRaidBg.fillRoundedRect(-btnW / 2, -btnH / 2, btnW, btnH, 6);
      this.enterRaidBg.lineStyle(1, 0x333344, 0.5);
      this.enterRaidBg.strokeRoundedRect(-btnW / 2, -btnH / 2, btnW, btnH, 6);
      this.enterRaidLabel.setColor('#555566');
      this.enterRaidLabel.setAlpha(0.5);
    }

    // Summary
    const heroName = this.loadout.hero ? this.loadout.hero.name : 'None';
    const wCount = this.loadout.weapons.length;
    const qCount = this.loadout.quests.length;
    this.summaryText.setText(`Hero: ${heroName}  |  Weapons: ${wCount}  |  Quests: ${qCount}  |  Spent: ${spent} RP`);

    this.refreshHeroCards();
  }

  enterRaid() {
    if (!this.loadout.isValid()) return;

    const gameData = this.games[this.selectedGameIndex];
    const loadoutExport = this.loadout.export();

    this.scene.start('LiveRaid', {
      loadout: loadoutExport,
      gameData: gameData,
      demoMode: this.demoMode,
    });
  }
}
