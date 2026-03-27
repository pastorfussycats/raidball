import Phaser from 'phaser';
import heroesData from '../data/heroes.json';

export default class MainMenu extends Phaser.Scene {
  constructor() {
    super({ key: 'MainMenu' });
  }

  create() {
    const { width, height } = this.cameras.main;
    this.heroPopup = null;

    // --- Background gradient panels ---
    const bg = this.add.graphics();
    bg.fillStyle(0x0a0a0f, 1);
    bg.fillRect(0, 0, width, height);

    // Subtle radial glow behind logo
    const glow = this.add.graphics();
    glow.fillStyle(0xffd700, 0.03);
    glow.fillCircle(width / 2, 220, 280);

    // --- Decorative top/bottom bars ---
    const barTop = this.add.graphics();
    barTop.fillStyle(0xffd700, 0.15);
    barTop.fillRect(0, 0, width, 3);
    const barBot = this.add.graphics();
    barBot.fillStyle(0xffd700, 0.15);
    barBot.fillRect(0, height - 3, width, 3);

    // --- Logo ---
    this.add.text(width / 2, 120, 'RAIDBALL', {
      fontFamily: '"Courier New", monospace',
      fontSize: '72px',
      fontStyle: 'bold',
      color: '#FFD700',
      stroke: '#000000',
      strokeThickness: 6,
    }).setOrigin(0.5);

    // Subtitle
    this.add.text(width / 2, 185, 'The Esport of Betting', {
      fontFamily: '"Courier New", monospace',
      fontSize: '18px',
      color: '#E8A317',
    }).setOrigin(0.5);

    // Decorative separator line
    const sep = this.add.graphics();
    sep.lineStyle(1, 0xffd700, 0.3);
    sep.lineBetween(width / 2 - 160, 215, width / 2 + 160, 215);

    // --- Version tag ---
    this.add.text(width / 2, 240, 'PRE-ALPHA  v0.1', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '12px',
      color: '#555566',
    }).setOrigin(0.5);

    // --- Buttons ---
    const btnY = 360;
    const btnSpacing = 80;
    const buttons = [
      { label: 'ENTER RAID', action: () => this.scene.start('RaidLobby', { demoMode: false }) },
      { label: 'WEEK 1 DEMO', action: () => this.scene.start('RaidLobby', { demoMode: true }) },
      { label: 'MY HEROES', action: () => this.showHeroPopup() },
    ];

    buttons.forEach((btn, i) => {
      this.createButton(width / 2, btnY + i * btnSpacing, 280, 54, btn.label, btn.action);
    });

    // --- Footer ---
    this.add.text(width / 2, height - 40, 'illi.gg', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '14px',
      color: '#444455',
    }).setOrigin(0.5);
  }

  createButton(x, y, w, h, label, callback) {
    const container = this.add.container(x, y);

    // Button background
    const bg = this.add.graphics();
    bg.fillStyle(0x14141f, 1);
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, 6);
    bg.lineStyle(1.5, 0xffd700, 0.6);
    bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 6);

    // Label
    const text = this.add.text(0, 0, label, {
      fontFamily: '"Courier New", monospace',
      fontSize: '20px',
      fontStyle: 'bold',
      color: '#FFD700',
    }).setOrigin(0.5);

    container.add([bg, text]);

    // Interactive zone
    const zone = this.add.zone(x, y, w, h).setInteractive({ useHandCursor: true });

    zone.on('pointerover', () => {
      bg.clear();
      bg.fillStyle(0x1f1f30, 1);
      bg.fillRoundedRect(-w / 2, -h / 2, w, h, 6);
      bg.lineStyle(2, 0xffd700, 1);
      bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 6);
      text.setColor('#FFFFFF');
    });

    zone.on('pointerout', () => {
      bg.clear();
      bg.fillStyle(0x14141f, 1);
      bg.fillRoundedRect(-w / 2, -h / 2, w, h, 6);
      bg.lineStyle(1.5, 0xffd700, 0.6);
      bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 6);
      text.setColor('#FFD700');
    });

    zone.on('pointerdown', callback);

    return container;
  }

  showHeroPopup() {
    if (this.heroPopup) {
      this.heroPopup.destroy();
      this.heroPopup = null;
      return;
    }

    const { width, height } = this.cameras.main;
    this.heroPopup = this.add.container(width / 2, height / 2);

    // Dim overlay
    const overlay = this.add.graphics();
    overlay.fillStyle(0x000000, 0.7);
    overlay.fillRect(-width / 2, -height / 2, width, height);
    overlay.setInteractive(new Phaser.Geom.Rectangle(-width / 2, -height / 2, width, height), Phaser.Geom.Rectangle.Contains);
    overlay.on('pointerdown', () => {
      this.heroPopup.destroy();
      this.heroPopup = null;
    });

    // Panel
    const panelW = 700;
    const panelH = 420;
    const panel = this.add.graphics();
    panel.fillStyle(0x12121e, 1);
    panel.fillRoundedRect(-panelW / 2, -panelH / 2, panelW, panelH, 10);
    panel.lineStyle(2, 0xffd700, 0.7);
    panel.strokeRoundedRect(-panelW / 2, -panelH / 2, panelW, panelH, 10);

    this.heroPopup.add([overlay, panel]);

    // Title
    const title = this.add.text(0, -panelH / 2 + 28, 'HERO ROSTER', {
      fontFamily: '"Courier New", monospace',
      fontSize: '24px',
      fontStyle: 'bold',
      color: '#FFD700',
    }).setOrigin(0.5);
    this.heroPopup.add(title);

    // Hero cards
    const heroes = heroesData.heroes;
    const cardW = 150;
    const startX = -((heroes.length - 1) * (cardW + 12)) / 2;

    heroes.forEach((hero, i) => {
      const cx = startX + i * (cardW + 12);
      const cy = 20;

      const card = this.add.graphics();
      card.fillStyle(Phaser.Display.Color.HexStringToColor(hero.color).color, 0.2);
      card.fillRoundedRect(cx - cardW / 2, cy - 130, cardW, 260, 6);
      card.lineStyle(1, Phaser.Display.Color.HexStringToColor(hero.accent).color, 0.6);
      card.strokeRoundedRect(cx - cardW / 2, cy - 130, cardW, 260, 6);
      this.heroPopup.add(card);

      // Icon
      const icon = this.add.text(cx, cy - 100, hero.icon, { fontSize: '36px' }).setOrigin(0.5);
      this.heroPopup.add(icon);

      // Name
      const name = this.add.text(cx, cy - 55, hero.name.toUpperCase(), {
        fontFamily: '"Courier New", monospace',
        fontSize: '16px',
        fontStyle: 'bold',
        color: hero.accent,
      }).setOrigin(0.5);
      this.heroPopup.add(name);

      // Type
      const type = this.add.text(cx, cy - 33, hero.type, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '12px',
        color: '#888899',
      }).setOrigin(0.5);
      this.heroPopup.add(type);

      // Cost
      const cost = this.add.text(cx, cy - 10, `Cost: ${hero.point_cost} RP`, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '13px',
        color: '#CCCCDD',
      }).setOrigin(0.5);
      this.heroPopup.add(cost);

      // Slots
      const slots = this.add.text(cx, cy + 10, `Slots: ${hero.slots}`, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '13px',
        color: '#CCCCDD',
      }).setOrigin(0.5);
      this.heroPopup.add(slots);

      // Special (wrapped)
      const special = this.add.text(cx, cy + 40, hero.special, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '11px',
        color: '#FFD700',
        wordWrap: { width: cardW - 16 },
        align: 'center',
      }).setOrigin(0.5, 0);
      this.heroPopup.add(special);

      // Description
      const desc = this.add.text(cx, cy + 85, hero.description, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '10px',
        color: '#777788',
        wordWrap: { width: cardW - 16 },
        align: 'center',
      }).setOrigin(0.5, 0);
      this.heroPopup.add(desc);
    });
  }
}
