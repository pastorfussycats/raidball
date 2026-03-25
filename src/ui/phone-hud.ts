/**
 * Phone HUD — themed device combining clock, minimap, and text messages.
 *
 * Layout:
 * ┌────────────────────────────────────────────────────┐
 * │  ROTARY MEMO                        0:13 / 15:00  │  clock strip (solid)
 * ├──────────────────────────────┬─────────────────────┤
 * │ 👴 Hank                      │                     │
 * │ There you go! Took you long  │     MINIMAP         │
 * │ enough. I was starting to... │     (canvas)        │
 * │──────────────────────────────│                     │
 * │ 👴 Another day in the sub... │                     │
 * │──────────────────────────────│                     │
 * │ 👮 Donut spotted on the m... │                     │
 * └──────────────────────────────┴─────────────────────┘
 *        ↑ fades to transparent at bottom
 */

export type PhoneTheme = 'boomer' | 'gen-x' | 'millennial' | 'gen-z';

const THEME_CONFIG: Record<PhoneTheme, {
  frameBg: string;
  frameBorder: string;
  accent: string;
  clockBg: string;
  label: string;
  mapBg: string;
  textBg: string;
  bubbleBg: string;
  nameColor: string;
  avatar: string;
  hostName: string;
}> = {
  'boomer': {
    frameBg: '#141822',
    frameBorder: '#2a3444',
    accent: '#cc9944',
    clockBg: '#1a2030',
    label: 'ROTARY MEMO',
    mapBg: '#101620',
    textBg: '#101620',
    bubbleBg: '#182030',
    nameColor: '#cc9944',
    avatar: '👴',
    hostName: 'Hank',
  },
  'gen-x': {
    frameBg: '#141822',
    frameBorder: '#2a3a4a',
    accent: '#5588bb',
    clockBg: '#1a2030',
    label: 'PAGER',
    mapBg: '#101620',
    textBg: '#101620',
    bubbleBg: '#182838',
    nameColor: '#5588bb',
    avatar: '👩',
    hostName: 'Lisa',
  },
  'millennial': {
    frameBg: '#181422',
    frameBorder: '#3a2a44',
    accent: '#dd6699',
    clockBg: '#1e1830',
    label: 'iMessage',
    mapBg: '#141020',
    textBg: '#141020',
    bubbleBg: '#201830',
    nameColor: '#dd6699',
    avatar: '🧔',
    hostName: 'Jordan',
  },
  'gen-z': {
    frameBg: '#161428',
    frameBorder: '#332a50',
    accent: '#9966dd',
    clockBg: '#1a1832',
    label: 'DMs',
    mapBg: '#12102a',
    textBg: '#12102a',
    bubbleBg: '#1c1838',
    nameColor: '#9966dd',
    avatar: '🧑‍🦱',
    hostName: 'Kai',
  },
};

// Shared text colors (white/aqua on dark blue — consistent across all themes)
const TEXT_PRIMARY = '#e0f0ff';    // Bright white-blue for current message
const TEXT_SECONDARY = '#7090aa';  // Dimmed for older messages
const CLOCK_COLOR = '#c0e0ff';     // Clock digits

const MINIMAP_SIZE = 130;
const TEXT_WIDTH = 280;
const TOTAL_WIDTH = MINIMAP_SIZE + TEXT_WIDTH + 3;
const MAX_MESSAGES = 3;
const RUN_TIME_LIMIT = 15 * 60;

interface IPhoneMessage {
  text: string;
  avatar: string;
  name: string;
  nameColor: string;
}

export class PhoneHUD {
  private _container: HTMLDivElement;
  private _minimapCanvas: HTMLCanvasElement;
  private _minimapCtx: CanvasRenderingContext2D;
  private _clockTimeEl: HTMLSpanElement;
  private _textArea: HTMLDivElement;
  private _messages: IPhoneMessage[] = [];
  private _theme: PhoneTheme = 'boomer';
  private _mapWidth: number;
  private _mapHeight: number;
  private _minimapScale: number;
  private _flashTimer = 0;

  private _frameEl: HTMLDivElement;
  private _clockStrip: HTMLDivElement;
  private _labelEl: HTMLSpanElement;
  private _clockLimitEl: HTMLSpanElement;
  private _mapPanel: HTMLDivElement;
  private _textPanel: HTMLDivElement;

  constructor(mapWidth: number, mapHeight: number) {
    this._mapWidth = mapWidth;
    this._mapHeight = mapHeight;
    this._minimapScale = MINIMAP_SIZE / Math.max(mapWidth, mapHeight);

    // Outer container
    this._container = document.createElement('div');
    this._container.id = 'phone-hud';
    this._container.style.cssText = `
      position: fixed; top: 6px; right: 6px;
      width: ${TOTAL_WIDTH}px;
      z-index: 100; pointer-events: none;
      font-family: 'Courier New', monospace;
    `;

    // Phone frame — gradient fade: solid top → transparent bottom
    this._frameEl = document.createElement('div');
    this._frameEl.style.cssText = `
      border-radius: 4px; overflow: hidden;
      display: flex; flex-direction: column;
      box-shadow: 0 4px 16px rgba(0,0,0,0.4);
      -webkit-mask-image: linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 25%, rgba(0,0,0,0.9) 50%, rgba(0,0,0,0.55) 80%, rgba(0,0,0,0.15) 100%);
      mask-image: linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 25%, rgba(0,0,0,0.9) 50%, rgba(0,0,0,0.55) 80%, rgba(0,0,0,0.15) 100%);
    `;
    this._container.appendChild(this._frameEl);

    // === CLOCK STRIP (always solid — at the very top) ===
    this._clockStrip = document.createElement('div');
    this._clockStrip.style.cssText = `
      display: flex; align-items: center;
      padding: 3px 10px;
    `;

    this._labelEl = document.createElement('span');
    this._labelEl.style.cssText = `font-size: 8px; letter-spacing: 2px; opacity: 0.4; flex: 1; color: ${CLOCK_COLOR};`;
    this._clockStrip.appendChild(this._labelEl);

    this._clockTimeEl = document.createElement('span');
    this._clockTimeEl.style.cssText = `font-size: 20px; font-weight: bold; letter-spacing: 2px; color: ${CLOCK_COLOR};`;
    this._clockTimeEl.textContent = '0:00';
    this._clockStrip.appendChild(this._clockTimeEl);

    this._clockLimitEl = document.createElement('span');
    this._clockLimitEl.style.cssText = `font-size: 11px; opacity: 0.35; margin-left: 3px; color: ${CLOCK_COLOR};`;
    this._clockLimitEl.textContent = '/ 15:00';
    this._clockStrip.appendChild(this._clockLimitEl);

    this._frameEl.appendChild(this._clockStrip);

    // === BODY: texts (left) + minimap (right) ===
    const body = document.createElement('div');
    body.style.cssText = `
      display: flex; border-top: 1px solid rgba(255,255,255,0.06);
      height: ${MINIMAP_SIZE}px;
    `;

    // Text panel (left) — fixed width
    this._textPanel = document.createElement('div');
    this._textPanel.style.cssText = `
      width: ${TEXT_WIDTH}px; flex-shrink: 0; flex-grow: 0;
      display: flex; flex-direction: column;
      border-right: 1px solid rgba(255,255,255,0.06);
      overflow: hidden;
    `;

    this._textArea = document.createElement('div');
    this._textArea.style.cssText = `
      flex: 1; padding: 5px 8px;
      display: flex; flex-direction: column;
      gap: 2px; overflow: hidden;
    `;
    this._textPanel.appendChild(this._textArea);
    body.appendChild(this._textPanel);

    // Map panel (right) — fixed size
    this._mapPanel = document.createElement('div');
    this._mapPanel.style.cssText = `
      width: ${MINIMAP_SIZE}px; height: ${MINIMAP_SIZE}px;
      flex-shrink: 0; flex-grow: 0;
    `;

    this._minimapCanvas = document.createElement('canvas');
    this._minimapCanvas.width = MINIMAP_SIZE;
    this._minimapCanvas.height = MINIMAP_SIZE;
    this._minimapCanvas.style.cssText = `
      width: ${MINIMAP_SIZE}px; height: ${MINIMAP_SIZE}px;
      display: block; image-rendering: pixelated;
    `;
    this._minimapCtx = this._minimapCanvas.getContext('2d')!;
    this._mapPanel.appendChild(this._minimapCanvas);
    body.appendChild(this._mapPanel);

    this._frameEl.appendChild(body);
    document.body.appendChild(this._container);
    this._applyTheme();
  }

  setTheme(theme: PhoneTheme): void {
    this._theme = theme;
    this._applyTheme();
  }

  addMessage(text: string): void {
    const tc = THEME_CONFIG[this._theme];
    this._messages.unshift({
      text, avatar: tc.avatar, name: tc.hostName, nameColor: tc.nameColor,
    });
    while (this._messages.length > MAX_MESSAGES) this._messages.pop();
    this._renderMessages();
  }

  showCopMessage(text: string): void {
    this._messages.unshift({
      text, avatar: '👮', name: 'Officer', nameColor: '#4466cc',
    });
    while (this._messages.length > MAX_MESSAGES) this._messages.pop();
    this._renderMessages();
  }

  updateClock(elapsedSeconds: number): void {
    const mins = Math.floor(elapsedSeconds / 60);
    const secs = Math.floor(elapsedSeconds % 60);
    this._clockTimeEl.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
    const remaining = RUN_TIME_LIMIT - elapsedSeconds;
    this._clockTimeEl.style.color = remaining < 120 ? '#ff6644' : CLOCK_COLOR;
  }

  updateMinimap(
    heroX: number, heroY: number,
    enemies: Array<{ worldX: number; worldY: number }>,
    viewBounds: { left: number; top: number; right: number; bottom: number },
    markers: Array<{ worldX: number; worldY: number; type: string }>
  ): void {
    const ctx = this._minimapCtx;
    const s = this._minimapScale;
    this._flashTimer += 0.05;
    const tc = THEME_CONFIG[this._theme];

    ctx.clearRect(0, 0, MINIMAP_SIZE, MINIMAP_SIZE);
    ctx.fillStyle = tc.mapBg;
    ctx.fillRect(0, 0, MINIMAP_SIZE, MINIMAP_SIZE);

    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1;
    ctx.strokeRect(
      viewBounds.left * s, viewBounds.top * s,
      (viewBounds.right - viewBounds.left) * s,
      (viewBounds.bottom - viewBounds.top) * s
    );

    ctx.fillStyle = '#cc4444';
    for (const e of enemies) {
      ctx.beginPath();
      ctx.arc(e.worldX * s, e.worldY * s, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const m of markers) {
      if (m.type === 'cop') {
        ctx.fillStyle = Math.sin(this._flashTimer * 8) > 0 ? '#4488ff' : '#ff4444';
        ctx.beginPath();
        ctx.arc(m.worldX * s, m.worldY * s, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (m.type === 'donut') {
        ctx.fillStyle = '#ffcc44';
        ctx.beginPath();
        ctx.arc(m.worldX * s, m.worldY * s, 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (m.type === 'cap-point') {
        const blink = Math.sin(this._flashTimer * 6) > 0;
        const ring = 1 + Math.sin(this._flashTimer * 3) * 0.5;
        ctx.strokeStyle = blink ? 'rgba(255,255,255,0.5)' : 'rgba(255,220,0,0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(m.worldX * s, m.worldY * s, 5 * ring + 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = blink ? '#ffffff' : '#ffdd00';
        ctx.beginPath();
        ctx.arc(m.worldX * s, m.worldY * s, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Hero — always solid and on top
    ctx.fillStyle = '#4488ff';
    ctx.beginPath();
    ctx.arc(heroX * s, heroY * s, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  private _applyTheme(): void {
    const tc = THEME_CONFIG[this._theme];
    this._frameEl.style.background = tc.frameBg;
    this._frameEl.style.border = `2px solid ${tc.frameBorder}`;
    this._clockStrip.style.background = tc.clockBg;
    this._labelEl.textContent = tc.label;
    this._mapPanel.style.background = `${tc.mapBg}aa`;
    this._textPanel.style.background = `${tc.textBg}cc`;
    this._renderMessages();
  }

  private _renderMessages(): void {
    const tc = THEME_CONFIG[this._theme];
    this._textArea.innerHTML = '';

    if (this._messages.length === 0) {
      const empty = document.createElement('div');
      empty.style.cssText = `color: ${TEXT_SECONDARY}55; font-size: 9px; font-style: italic; text-align: center; padding: 20px 4px;`;
      empty.textContent = 'Waiting for signal...';
      this._textArea.appendChild(empty);
      return;
    }

    // Newest message at top (index 0) — gets 2 lines, prominent
    // Older messages below — single line, truncated, fading
    for (let i = 0; i < this._messages.length; i++) {
      const msg = this._messages[i]!;
      const isPrimary = i === 0;

      const row = document.createElement('div');
      row.style.cssText = `
        display: flex; gap: 6px; align-items: flex-start;
        padding: ${isPrimary ? '5px 6px' : '3px 6px'};
        background: ${isPrimary ? tc.bubbleBg : 'transparent'};
        border-radius: 3px;
        ${isPrimary ? `border-left: 2px solid ${msg.nameColor};` : ''}
        ${!isPrimary ? `opacity: ${Math.max(0.3, 0.6 - (i - 1) * 0.2)};` : ''}
      `;

      // Avatar
      const av = document.createElement('div');
      const avSize = isPrimary ? 24 : 18;
      av.style.cssText = `
        width: ${avSize}px; height: ${avSize}px; border-radius: 50%;
        flex-shrink: 0; display: flex; align-items: center; justify-content: center;
        font-size: ${isPrimary ? 14 : 10}px;
        background: rgba(255,255,255,0.05);
      `;
      av.textContent = msg.avatar;
      row.appendChild(av);

      // Text content
      const content = document.createElement('div');
      content.style.cssText = `flex: 1; min-width: 0; overflow: hidden;`;

      // Name (only on primary)
      if (isPrimary) {
        const nameEl = document.createElement('div');
        nameEl.style.cssText = `font-size: 9px; color: ${msg.nameColor}; font-weight: bold; margin-bottom: 2px;`;
        nameEl.textContent = msg.name;
        content.appendChild(nameEl);
      }

      // Message text
      const textEl = document.createElement('div');
      if (isPrimary) {
        // PRIMARY: 2 lines allowed, word wrap, prominent
        textEl.style.cssText = `
          font-size: 11px; color: ${TEXT_PRIMARY}; line-height: 1.35;
          display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
          overflow: hidden;
        `;
      } else {
        // SECONDARY: single line, truncated, dimmed
        textEl.style.cssText = `
          font-size: 9px; color: ${TEXT_SECONDARY}; line-height: 1.2;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        `;
      }
      textEl.textContent = msg.text;
      content.appendChild(textEl);

      row.appendChild(content);
      this._textArea.appendChild(row);
    }
  }

  destroy(): void {
    this._container.remove();
  }
}
