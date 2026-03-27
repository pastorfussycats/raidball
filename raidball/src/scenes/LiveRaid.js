import Phaser from 'phaser';
import { DamageSystem } from '../systems/DamageSystem.js';
import { BossSystem } from '../systems/BossSystem.js';

const RAID_DURATION_MS = 45000; // Compress all events into 45 seconds
const EVENT_FEED_MAX = 8;

export default class LiveRaid extends Phaser.Scene {
  constructor() {
    super({ key: 'LiveRaid' });
  }

  init(data) {
    this.loadout = data.loadout;
    this.gameData = data.gameData;
    this.demoMode = data.demoMode || false;
  }

  create() {
    const { width, height } = this.cameras.main;

    this.damageSystem = new DamageSystem();
    this.bossSystem = new BossSystem(this.gameData);

    // Collect and sort all scoring events from equipped weapons
    this.allEvents = [];
    for (const weapon of this.loadout.weapons) {
      for (const event of weapon.scoring_events) {
        this.allEvents.push({ event, player: weapon });
      }
    }
    this.allEvents.sort((a, b) => a.event.time_seconds - b.event.time_seconds);

    // Map event times to real time (compress into RAID_DURATION_MS)
    this.eventTimeline = [];
    if (this.allEvents.length > 0) {
      const minTime = this.allEvents[0].event.time_seconds;
      const maxTime = this.allEvents[this.allEvents.length - 1].event.time_seconds;
      const timeSpan = maxTime - minTime || 1;

      this.allEvents.forEach(({ event, player }) => {
        const progress = (event.time_seconds - minTime) / timeSpan;
        // Leave 2s buffer at start and 5s at end for quest processing
        const realMs = 2000 + progress * (RAID_DURATION_MS - 7000);
        this.eventTimeline.push({ event, player, fireAt: realMs });
      });
    }

    this.currentEventIndex = 0;
    this.raidStartTime = 0;
    this.raidActive = true;
    this.eventFeed = [];
    this.rageTriggered = false;
    this.defeatTriggered = false;

    // --- Draw UI ---
    this.drawBackground(width, height);
    this.drawBoss(width, height);
    this.drawHero(width, height);
    this.drawHPBar(width);
    this.drawEventFeed(width, height);
    this.drawMatchupInfo(width);
    this.drawTimerBar(width, height);

    // Start raid timer
    this.raidStartTime = this.time.now;

    // Entrance animation
    this.cameras.main.fadeIn(800, 0, 0, 0);

    // Dramatic start text
    const startText = this.add.text(width / 2, height / 2, 'RAID BEGINS!', {
      fontFamily: '"Courier New", monospace',
      fontSize: '48px',
      fontStyle: 'bold',
      color: '#FFD700',
      stroke: '#000000',
      strokeThickness: 6,
    }).setOrigin(0.5).setAlpha(0);

    this.tweens.add({
      targets: startText,
      alpha: { from: 0, to: 1 },
      scale: { from: 0.5, to: 1.2 },
      duration: 600,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: startText,
          alpha: 0,
          y: height / 2 - 60,
          duration: 500,
          delay: 400,
          onComplete: () => startText.destroy(),
        });
      },
    });
  }

  drawBackground(width, height) {
    const bg = this.add.graphics();
    // Dark gradient background
    bg.fillStyle(0x0a0a0f, 1);
    bg.fillRect(0, 0, width, height);

    // Arena floor (subtle grid)
    bg.lineStyle(1, 0x1a1a2e, 0.3);
    for (let x = 0; x < width; x += 40) {
      bg.lineBetween(x, height * 0.5, x, height);
    }
    for (let y = Math.floor(height * 0.5); y < height; y += 40) {
      bg.lineBetween(0, y, width * 0.7, y);
    }

    // Torch glow spots
    const torchGlow = this.add.graphics();
    torchGlow.fillStyle(0xffd700, 0.02);
    torchGlow.fillCircle(100, 200, 120);
    torchGlow.fillCircle(width * 0.6, 150, 150);
    torchGlow.fillStyle(0xe8a317, 0.015);
    torchGlow.fillCircle(50, height - 100, 100);
  }

  drawBoss(width, height) {
    const bossX = width * 0.35;
    const bossY = height * 0.35;

    // Boss body
    this.bossGraphics = this.add.graphics();
    this.bossX = bossX;
    this.bossY = bossY;
    this.drawBossSprite(false);

    // Boss name
    this.bossNameText = this.add.text(bossX, bossY - 95, this.bossSystem.name.toUpperCase(), {
      fontFamily: '"Courier New", monospace',
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#FF6B6B',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5);

    // Boss HP numbers
    this.bossHpNumbers = this.add.text(bossX, bossY + 90, '', {
      fontFamily: '"Courier New", monospace',
      fontSize: '14px',
      color: '#FF6B6B',
    }).setOrigin(0.5);
  }

  drawBossSprite(raging) {
    this.bossGraphics.clear();
    const color = Phaser.Display.Color.HexStringToColor(this.bossSystem.color).color;

    // Body
    if (raging) {
      this.bossGraphics.fillStyle(0xff2222, 0.9);
    } else {
      this.bossGraphics.fillStyle(color, 0.8);
    }
    this.bossGraphics.fillRoundedRect(this.bossX - 55, this.bossY - 70, 110, 140, 8);

    // Inner detail
    this.bossGraphics.fillStyle(0x000000, 0.3);
    this.bossGraphics.fillRoundedRect(this.bossX - 40, this.bossY - 50, 80, 80, 4);

    // Eyes
    const eyeColor = raging ? 0xff0000 : 0xffd700;
    this.bossGraphics.fillStyle(eyeColor, 1);
    this.bossGraphics.fillCircle(this.bossX - 18, this.bossY - 30, 8);
    this.bossGraphics.fillCircle(this.bossX + 18, this.bossY - 30, 8);
    this.bossGraphics.fillStyle(0x000000, 1);
    this.bossGraphics.fillCircle(this.bossX - 18, this.bossY - 30, 4);
    this.bossGraphics.fillCircle(this.bossX + 18, this.bossY - 30, 4);

    // Mouth
    this.bossGraphics.lineStyle(2, raging ? 0xff0000 : 0xffd700, 0.8);
    if (raging) {
      // Angry mouth (V shape)
      this.bossGraphics.beginPath();
      this.bossGraphics.moveTo(this.bossX - 15, this.bossY - 5);
      this.bossGraphics.lineTo(this.bossX, this.bossY + 5);
      this.bossGraphics.lineTo(this.bossX + 15, this.bossY - 5);
      this.bossGraphics.strokePath();
    } else {
      this.bossGraphics.lineBetween(this.bossX - 12, this.bossY, this.bossX + 12, this.bossY);
    }

    // Border glow
    if (raging) {
      this.bossGraphics.lineStyle(3, 0xff2222, 0.6);
    } else {
      this.bossGraphics.lineStyle(2, color, 0.4);
    }
    this.bossGraphics.strokeRoundedRect(this.bossX - 55, this.bossY - 70, 110, 140, 8);
  }

  drawHero(width, height) {
    const heroX = width * 0.35;
    const heroY = height * 0.72;
    const hero = this.loadout.hero;
    const heroColor = Phaser.Display.Color.HexStringToColor(hero.color).color;
    const accentColor = Phaser.Display.Color.HexStringToColor(hero.accent).color;

    // Hero body
    const heroGfx = this.add.graphics();
    heroGfx.fillStyle(heroColor, 0.7);
    heroGfx.fillRoundedRect(heroX - 30, heroY - 40, 60, 80, 6);
    heroGfx.lineStyle(2, accentColor, 0.6);
    heroGfx.strokeRoundedRect(heroX - 30, heroY - 40, 60, 80, 6);
    // Eyes
    heroGfx.fillStyle(accentColor, 1);
    heroGfx.fillCircle(heroX - 10, heroY - 18, 4);
    heroGfx.fillCircle(heroX + 10, heroY - 18, 4);

    this.heroSprite = heroGfx;
    this.heroX = heroX;
    this.heroY = heroY;

    // Hero icon
    this.add.text(heroX, heroY - 60, hero.icon, { fontSize: '28px' }).setOrigin(0.5);

    // Hero name + class
    this.add.text(heroX, heroY + 52, `${hero.name.toUpperCase()}`, {
      fontFamily: '"Courier New", monospace',
      fontSize: '14px',
      fontStyle: 'bold',
      color: hero.accent,
    }).setOrigin(0.5);

    // Loadout summary under hero
    const weaponNames = this.loadout.weapons.map(w => w.name).join(', ');
    this.add.text(heroX, heroY + 70, weaponNames || 'No weapons', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '11px',
      color: '#777788',
      wordWrap: { width: 300 },
      align: 'center',
    }).setOrigin(0.5);
  }

  drawHPBar(width) {
    const barX = 30;
    const barY = 16;
    const barW = width * 0.52;
    const barH = 28;

    // Background
    this.hpBarBg = this.add.graphics();
    this.hpBarBg.fillStyle(0x1a1a2e, 1);
    this.hpBarBg.fillRoundedRect(barX, barY, barW, barH, 4);
    this.hpBarBg.lineStyle(1.5, 0x333344, 0.6);
    this.hpBarBg.strokeRoundedRect(barX, barY, barW, barH, 4);

    // Fill
    this.hpBarFill = this.add.graphics();
    this.hpBarX = barX + 2;
    this.hpBarY = barY + 2;
    this.hpBarMaxW = barW - 4;
    this.hpBarH = barH - 4;

    // HP text
    this.hpText = this.add.text(barX + barW / 2, barY + barH / 2, '', {
      fontFamily: '"Courier New", monospace',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#FFFFFF',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5);

    // Label
    this.add.text(barX + 6, barY - 2, 'BOSS HP', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '9px',
      color: '#888899',
    });

    this.updateHPBar();
  }

  updateHPBar() {
    const pct = this.bossSystem.getHpPercent();
    const fillW = Math.max(0, this.hpBarMaxW * pct);

    this.hpBarFill.clear();
    if (pct > 0.5) {
      this.hpBarFill.fillStyle(0x44cc44, 1);
    } else if (pct > 0.3) {
      this.hpBarFill.fillStyle(0xe8a317, 1);
    } else {
      this.hpBarFill.fillStyle(0xff4444, 1);
    }
    this.hpBarFill.fillRoundedRect(this.hpBarX, this.hpBarY, fillW, this.hpBarH, 3);

    const state = this.bossSystem.getState();
    this.hpText.setText(`${state.currentHp} / ${state.maxHp}`);
    this.bossHpNumbers.setText(`HP: ${state.currentHp}`);
  }

  drawEventFeed(width, height) {
    const feedX = width * 0.72;
    const feedY = 60;
    const feedW = width - feedX - 20;

    // Panel background
    const panel = this.add.graphics();
    panel.fillStyle(0x0e0e18, 0.9);
    panel.fillRoundedRect(feedX, feedY, feedW, height - feedY - 80, 6);
    panel.lineStyle(1, 0xffd700, 0.2);
    panel.strokeRoundedRect(feedX, feedY, feedW, height - feedY - 80, 6);

    this.add.text(feedX + feedW / 2, feedY + 16, 'EVENT FEED', {
      fontFamily: '"Courier New", monospace',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#E8A317',
    }).setOrigin(0.5);

    // Separator
    const sep = this.add.graphics();
    sep.lineStyle(1, 0xffd700, 0.15);
    sep.lineBetween(feedX + 10, feedY + 32, feedX + feedW - 10, feedY + 32);

    this.feedX = feedX + 10;
    this.feedY = feedY + 40;
    this.feedW = feedW - 20;
    this.feedTextObjects = [];
  }

  addEventToFeed(logEntry) {
    // Remove oldest if at max
    if (this.feedTextObjects.length >= EVENT_FEED_MAX) {
      const oldest = this.feedTextObjects.shift();
      oldest.forEach(obj => obj.destroy());
    }

    // Shift existing entries down
    this.feedTextObjects.forEach((textArr, i) => {
      textArr.forEach(obj => {
        obj.y += 58;
        // Fade older entries
        const alpha = 1 - (this.feedTextObjects.length - i) * 0.08;
        obj.setAlpha(Math.max(0.3, alpha));
      });
    });

    // Determine color
    let dmgColor = '#44CC44'; // normal hit
    if (logEntry.isCrit) dmgColor = '#FFD700';
    if (logEntry.isCurse) dmgColor = '#FF4444';

    const dmgPrefix = logEntry.isCurse ? 'CURSE' : (logEntry.isCrit ? 'CRIT!' : 'HIT');
    const dmgSign = logEntry.damage >= 0 ? '-' : '+';

    // Player name line
    const nameText = this.add.text(this.feedX, this.feedY, logEntry.playerName, {
      fontFamily: 'Arial, sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#CCCCDD',
    });

    // Damage number
    const dmgText = this.add.text(this.feedX + this.feedW, this.feedY, `${dmgPrefix} ${dmgSign}${Math.abs(logEntry.damage)}`, {
      fontFamily: '"Courier New", monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color: dmgColor,
    }).setOrigin(1, 0);

    // Description
    const descText = this.add.text(this.feedX, this.feedY + 16, logEntry.description, {
      fontFamily: 'Arial, sans-serif',
      fontSize: '10px',
      color: '#888899',
      wordWrap: { width: this.feedW },
    });

    // Separator
    const sep = this.add.graphics();
    sep.lineStyle(1, 0x222233, 0.5);
    sep.lineBetween(this.feedX, this.feedY + 38, this.feedX + this.feedW, this.feedY + 38);

    // Flash in
    [nameText, dmgText, descText].forEach(obj => {
      obj.setAlpha(0);
      this.tweens.add({ targets: obj, alpha: 1, duration: 300 });
    });

    this.feedTextObjects.push([nameText, dmgText, descText, sep]);
  }

  drawMatchupInfo(width) {
    const game = this.gameData;
    this.add.text(width - 20, 20, `${game.away_team} @ ${game.home_team}`, {
      fontFamily: 'Arial, sans-serif',
      fontSize: '11px',
      color: '#555566',
    }).setOrigin(1, 0);

    this.add.text(width - 20, 36, `Final: ${game.final_score}`, {
      fontFamily: 'Arial, sans-serif',
      fontSize: '10px',
      color: '#444455',
    }).setOrigin(1, 0);
  }

  drawTimerBar(width, height) {
    const barY = height - 20;
    const barW = width * 0.5;
    const barX = (width - barW) / 2;

    this.timerBarBg = this.add.graphics();
    this.timerBarBg.fillStyle(0x1a1a2e, 0.8);
    this.timerBarBg.fillRoundedRect(barX, barY - 4, barW, 8, 3);

    this.timerBarFill = this.add.graphics();
    this.timerBarX = barX;
    this.timerBarY = barY - 4;
    this.timerBarW = barW;

    this.timerLabel = this.add.text(width / 2, barY - 16, 'RAID PROGRESS', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '10px',
      color: '#555566',
    }).setOrigin(0.5);
  }

  update(time) {
    if (!this.raidActive) return;

    const elapsed = time - this.raidStartTime;

    // Process events that should have fired
    while (this.currentEventIndex < this.eventTimeline.length) {
      const next = this.eventTimeline[this.currentEventIndex];
      if (elapsed >= next.fireAt) {
        this.fireEvent(next);
        this.currentEventIndex++;
      } else {
        break;
      }
    }

    // Update timer bar
    const totalDuration = RAID_DURATION_MS;
    const progress = Math.min(1, elapsed / totalDuration);
    this.timerBarFill.clear();
    this.timerBarFill.fillStyle(0xffd700, 0.6);
    this.timerBarFill.fillRoundedRect(this.timerBarX, this.timerBarY, this.timerBarW * progress, 8, 3);

    // Check if raid is complete
    if (elapsed >= totalDuration && this.currentEventIndex >= this.eventTimeline.length) {
      this.raidActive = false;
      this.processQuestsAndFinish();
    }
  }

  fireEvent(timelineEntry) {
    const { event, player } = timelineEntry;
    const logEntry = this.damageSystem.processEvent(event, player, this.loadout.hero);

    // Apply damage to boss
    if (logEntry.damage > 0) {
      this.bossSystem.takeDamage(logEntry.damage);
    }

    this.updateHPBar();
    this.addEventToFeed(logEntry);
    this.showDamageNumber(logEntry);

    // Check rage phase
    if (this.bossSystem.isRaging && !this.rageTriggered) {
      this.rageTriggered = true;
      this.triggerRagePhase();
    }

    // Check defeat
    if (this.bossSystem.isDefeated && !this.defeatTriggered) {
      this.defeatTriggered = true;
      this.triggerDefeatAnimation();
    }

    // Hero attack animation
    this.heroAttackAnim();
    // Boss hurt animation
    if (logEntry.damage > 0) {
      this.bossHurtAnim();
    }
  }

  showDamageNumber(logEntry) {
    const offsetX = Phaser.Math.Between(-40, 40);
    let color = '#44CC44';
    let fontSize = '22px';

    if (logEntry.isCrit) {
      color = '#FFD700';
      fontSize = '30px';
    }
    if (logEntry.isCurse) {
      color = '#FF4444';
      fontSize = '26px';
    }
    if (Math.abs(logEntry.damage) >= 6) {
      fontSize = '28px';
    }

    const sign = logEntry.damage >= 0 ? '-' : '+';
    const dmgText = this.add.text(this.bossX + offsetX, this.bossY - 80, `${sign}${Math.abs(logEntry.damage)}`, {
      fontFamily: '"Courier New", monospace',
      fontSize: fontSize,
      fontStyle: 'bold',
      color: color,
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5);

    this.tweens.add({
      targets: dmgText,
      y: dmgText.y - 80,
      alpha: { from: 1, to: 0 },
      duration: 1200,
      ease: 'Cubic.easeOut',
      onComplete: () => dmgText.destroy(),
    });

    // Crit label
    if (logEntry.isCrit) {
      const critLabel = this.add.text(this.bossX + offsetX, this.bossY - 100, 'CRITICAL!', {
        fontFamily: '"Courier New", monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#FFD700',
        stroke: '#000000',
        strokeThickness: 2,
      }).setOrigin(0.5);
      this.tweens.add({
        targets: critLabel,
        y: critLabel.y - 60,
        alpha: 0,
        duration: 1000,
        onComplete: () => critLabel.destroy(),
      });
    }

    if (logEntry.isCurse) {
      const curseLabel = this.add.text(this.bossX + offsetX, this.bossY - 100, 'CURSED!', {
        fontFamily: '"Courier New", monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#FF4444',
        stroke: '#000000',
        strokeThickness: 2,
      }).setOrigin(0.5);
      this.tweens.add({
        targets: curseLabel,
        y: curseLabel.y - 60,
        alpha: 0,
        duration: 1000,
        onComplete: () => curseLabel.destroy(),
      });
    }
  }

  heroAttackAnim() {
    // Quick lunge toward boss
    this.tweens.add({
      targets: this.heroSprite,
      y: -10,
      duration: 100,
      yoyo: true,
      ease: 'Sine.easeInOut',
    });
  }

  bossHurtAnim() {
    // Quick shake
    const originalX = this.bossGraphics.x;
    this.tweens.add({
      targets: this.bossGraphics,
      x: { from: originalX - 5, to: originalX + 5 },
      duration: 50,
      repeat: 3,
      yoyo: true,
      onComplete: () => { this.bossGraphics.x = originalX; },
    });
  }

  triggerRagePhase() {
    // Screen shake
    this.cameras.main.shake(500, 0.01);

    // Flash red
    this.cameras.main.flash(400, 80, 0, 0);

    // Rage text
    const rageText = this.add.text(this.cameras.main.width / 2, this.cameras.main.height / 2 - 30, 'BOSS ENRAGED!', {
      fontFamily: '"Courier New", monospace',
      fontSize: '36px',
      fontStyle: 'bold',
      color: '#FF2222',
      stroke: '#000000',
      strokeThickness: 5,
    }).setOrigin(0.5).setAlpha(0);

    this.tweens.add({
      targets: rageText,
      alpha: 1,
      scale: { from: 0.5, to: 1.3 },
      duration: 500,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: rageText,
          alpha: 0,
          duration: 600,
          delay: 600,
          onComplete: () => rageText.destroy(),
        });
      },
    });

    // Redraw boss in rage mode
    this.drawBossSprite(true);
    this.bossNameText.setColor('#FF2222');
  }

  triggerDefeatAnimation() {
    // Big shake
    this.cameras.main.shake(800, 0.02);

    // Flash white
    this.cameras.main.flash(600, 255, 215, 0);

    // Boss flashes
    this.tweens.add({
      targets: this.bossGraphics,
      alpha: 0,
      duration: 200,
      repeat: 4,
      yoyo: true,
    });

    // Victory text
    const victoryText = this.add.text(this.cameras.main.width / 2, this.cameras.main.height / 2, 'BOSS DEFEATED!', {
      fontFamily: '"Courier New", monospace',
      fontSize: '42px',
      fontStyle: 'bold',
      color: '#FFD700',
      stroke: '#000000',
      strokeThickness: 6,
    }).setOrigin(0.5).setScale(0.3).setAlpha(0);

    this.tweens.add({
      targets: victoryText,
      alpha: 1,
      scale: 1.1,
      duration: 800,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: victoryText,
          alpha: 0.6,
          scale: 1,
          duration: 2000,
        });
      },
    });
  }

  processQuestsAndFinish() {
    const questResults = this.damageSystem.processQuests(this.loadout.quests);

    // Apply quest damage to boss
    for (const qr of questResults) {
      if (qr.bonusDamage > 0) {
        this.bossSystem.takeDamage(qr.bonusDamage);
      }
    }
    this.updateHPBar();

    // Show quest results briefly
    if (questResults.length > 0) {
      const { width, height } = this.cameras.main;
      let questY = height * 0.3;

      const questTitle = this.add.text(width / 2, questY, 'QUEST RESULTS', {
        fontFamily: '"Courier New", monospace',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#E8A317',
        stroke: '#000000',
        strokeThickness: 3,
      }).setOrigin(0.5).setAlpha(0);

      this.tweens.add({ targets: questTitle, alpha: 1, duration: 400 });

      questResults.forEach((qr, i) => {
        const y = questY + 35 + i * 28;
        const hit = qr.hit;
        const statusText = hit ? 'COMPLETE' : 'FAILED';
        const statusColor = hit ? '#44CC44' : '#FF4444';

        const line = this.add.text(width / 2, y,
          `${qr.quest.description} — ${statusText}${hit ? ` (+${qr.bonusDamage} dmg)` : ''}`, {
          fontFamily: 'Arial, sans-serif',
          fontSize: '14px',
          fontStyle: 'bold',
          color: statusColor,
          stroke: '#000000',
          strokeThickness: 2,
        }).setOrigin(0.5).setAlpha(0);

        this.tweens.add({ targets: line, alpha: 1, duration: 400, delay: 200 + i * 150 });
      });
    }

    // Transition to results after a delay
    const delay = 2000 + (questResults.length * 200);
    this.time.delayedCall(delay, () => {
      this.scene.start('RaidResults', {
        loadout: this.loadout,
        gameData: this.gameData,
        totalDamage: this.damageSystem.getTotalDamage(),
        eventLog: this.damageSystem.getEventLog(),
        questResults: this.damageSystem.processQuests([]), // Already processed, pass empty
        bossState: this.bossSystem.getState(),
        demoMode: this.demoMode,
        actualQuestResults: questResults,
      });
    });
  }
}
