/**
 * Input System — captures and normalizes player input.
 *
 * Produces a frame-consistent input state snapshot from keyboard,
 * with support for input contexts (GAMEPLAY/UI/DISABLED).
 * Touch and gamepad support are planned for future sprints.
 *
 * @see design/gdd/input-system.md
 */

/** Active input method */
export enum InputMethod {
  KEYBOARD = 'KEYBOARD',
  TOUCH = 'TOUCH',
  GAMEPAD = 'GAMEPAD',
}

/** Input context determines which inputs are processed */
export enum InputContext {
  GAMEPLAY = 'GAMEPLAY',
  UI = 'UI',
  DISABLED = 'DISABLED',
}

/** Normalized movement vector */
export interface IMovementVector {
  readonly x: number;
  readonly y: number;
}

/** Read-only input state snapshot for other systems */
export interface IInputState {
  /** Normalized movement direction (-1 to 1 per axis, magnitude <= 1) */
  readonly moveDirection: IMovementVector;
  /** Whether the player is providing movement input */
  readonly isMoving: boolean;
  /** Single-frame flag: pause was pressed this frame */
  readonly pausePressed: boolean;
  /** Single-frame flag: confirm was pressed this frame */
  readonly confirmPressed: boolean;
  /** Single-frame flag: cancel was pressed this frame */
  readonly cancelPressed: boolean;
  /** Which input method was most recently used */
  readonly activeMethod: InputMethod;
}

/** Key bindings for movement */
const MOVE_UP_KEYS = new Set(['KeyW', 'ArrowUp']);
const MOVE_DOWN_KEYS = new Set(['KeyS', 'ArrowDown']);
const MOVE_LEFT_KEYS = new Set(['KeyA', 'ArrowLeft']);
const MOVE_RIGHT_KEYS = new Set(['KeyD', 'ArrowRight']);
const PAUSE_KEYS = new Set(['Escape']);
const CONFIRM_KEYS = new Set(['Enter', 'Space']);

/**
 * Handles all player input and provides a clean per-frame snapshot.
 *
 * Registers in the INPUT phase (priority 0) of the game loop.
 * Other systems read the input state — they never modify it.
 */
export class InputSystem {
  private _context: InputContext = InputContext.GAMEPLAY;
  private _activeMethod: InputMethod = InputMethod.KEYBOARD;

  // Raw key state (true = currently held)
  private _keysHeld: Set<string> = new Set();

  // Single-frame press buffers
  private _pauseBuffer = false;
  private _confirmBuffer = false;
  private _cancelBuffer = false;

  // Current frame snapshot
  private _currentState: IInputState = {
    moveDirection: { x: 0, y: 0 },
    isMoving: false,
    pausePressed: false,
    confirmPressed: false,
    cancelPressed: false,
    activeMethod: InputMethod.KEYBOARD,
  };

  // Bound event handlers (for cleanup)
  private _boundKeyDown: (e: KeyboardEvent) => void;
  private _boundKeyUp: (e: KeyboardEvent) => void;
  private _boundBlur: () => void;

  // Touch joystick state
  private _touchActive = false;
  private _touchId: number | null = null;
  private _touchOriginX = 0;
  private _touchOriginY = 0;
  private _touchCurrentX = 0;
  private _touchCurrentY = 0;
  private _touchMoveX = 0;
  private _touchMoveY = 0;
  private static readonly DEAD_ZONE = 15; // pixels
  private static readonly MAX_DISTANCE = 60; // pixels

  // Joystick visual element
  private _joystickBase: HTMLDivElement | null = null;
  private _joystickKnob: HTMLDivElement | null = null;

  constructor() {
    this._boundKeyDown = this._onKeyDown.bind(this);
    this._boundKeyUp = this._onKeyUp.bind(this);
    this._boundBlur = this._onBlur.bind(this);

    window.addEventListener('keydown', this._boundKeyDown);
    window.addEventListener('keyup', this._boundKeyUp);
    window.addEventListener('blur', this._boundBlur);

    // Touch input — virtual joystick appears on touch in lower-left quadrant
    window.addEventListener('touchstart', (e: TouchEvent) => this._onTouchStart(e), { passive: false });
    window.addEventListener('touchmove', (e: TouchEvent) => this._onTouchMove(e), { passive: false });
    window.addEventListener('touchend', (e: TouchEvent) => this._onTouchEnd(e), { passive: false });
    window.addEventListener('touchcancel', (e: TouchEvent) => this._onTouchEnd(e), { passive: false });

    this._createJoystickVisual();
  }

  /** Current input state (read-only snapshot) */
  get state(): IInputState {
    return this._currentState;
  }

  /** Current input context */
  get context(): InputContext {
    return this._context;
  }

  /** Set the input context (called by Scene Manager) */
  setContext(context: InputContext): void {
    this._context = context;
    if (context === InputContext.DISABLED) {
      this._keysHeld.clear();
    }
  }

  /**
   * Update callback — runs in INPUT phase every frame.
   * Computes the input state snapshot from raw buffers.
   */
  update(_dt: number): void {
    if (this._context === InputContext.DISABLED) {
      this._currentState = {
        moveDirection: { x: 0, y: 0 },
        isMoving: false,
        pausePressed: false,
        confirmPressed: false,
        cancelPressed: false,
        activeMethod: this._activeMethod,
      };
      return;
    }

    // Compute movement vector from held keys
    let rawX = 0;
    let rawY = 0;

    if (this._context === InputContext.GAMEPLAY || this._context === InputContext.UI) {
      // Keyboard input
      for (const key of this._keysHeld) {
        if (MOVE_RIGHT_KEYS.has(key)) rawX += 1;
        if (MOVE_LEFT_KEYS.has(key)) rawX -= 1;
        if (MOVE_DOWN_KEYS.has(key)) rawY += 1;
        if (MOVE_UP_KEYS.has(key)) rawY -= 1;
      }

      // Touch joystick input (overrides keyboard if active)
      if (this._touchActive && (this._touchMoveX !== 0 || this._touchMoveY !== 0)) {
        rawX = this._touchMoveX;
        rawY = this._touchMoveY;
      }
    }

    // Normalize diagonal movement
    const magnitude = Math.sqrt(rawX * rawX + rawY * rawY);
    const moveDirection: IMovementVector =
      magnitude > 0
        ? { x: rawX / magnitude, y: rawY / magnitude }
        : { x: 0, y: 0 };

    this._currentState = {
      moveDirection,
      isMoving: magnitude > 0,
      pausePressed: this._pauseBuffer,
      confirmPressed: this._confirmBuffer,
      cancelPressed: this._cancelBuffer,
      activeMethod: this._activeMethod,
    };

    // Reset single-frame buffers
    this._pauseBuffer = false;
    this._confirmBuffer = false;
    this._cancelBuffer = false;
  }

  /** Clean up event listeners */
  destroy(): void {
    window.removeEventListener('keydown', this._boundKeyDown);
    window.removeEventListener('keyup', this._boundKeyUp);
    window.removeEventListener('blur', this._boundBlur);
  }

  private _onKeyDown(e: KeyboardEvent): void {
    if (this._context === InputContext.DISABLED) return;
    if (e.repeat) return; // Ignore key repeat

    this._activeMethod = InputMethod.KEYBOARD;
    this._keysHeld.add(e.code);

    // Buffer single-frame actions
    if (PAUSE_KEYS.has(e.code)) {
      this._pauseBuffer = true;
      e.preventDefault();
    }
    if (CONFIRM_KEYS.has(e.code)) {
      this._confirmBuffer = true;
      e.preventDefault();
    }
    // Cancel uses Escape in UI context
    if (PAUSE_KEYS.has(e.code) && this._context === InputContext.UI) {
      this._cancelBuffer = true;
    }
  }

  private _onKeyUp(e: KeyboardEvent): void {
    this._keysHeld.delete(e.code);
  }

  /** Release all keys on window blur to prevent stuck keys */
  private _onBlur(): void {
    this._keysHeld.clear();
  }

  // --- Touch / Virtual Joystick ---

  private _createJoystickVisual(): void {
    // Base ring (appears on touch)
    this._joystickBase = document.createElement('div');
    this._joystickBase.style.cssText = `
      position: fixed; display: none;
      width: 120px; height: 120px; border-radius: 50%;
      background: rgba(255, 255, 255, 0.08);
      border: 2px solid rgba(255, 255, 255, 0.2);
      pointer-events: none; z-index: 900;
      transform: translate(-50%, -50%);
    `;
    document.body.appendChild(this._joystickBase);

    // Knob (follows finger)
    this._joystickKnob = document.createElement('div');
    this._joystickKnob.style.cssText = `
      position: fixed; display: none;
      width: 48px; height: 48px; border-radius: 50%;
      background: rgba(255, 255, 255, 0.25);
      border: 2px solid rgba(255, 255, 255, 0.4);
      pointer-events: none; z-index: 901;
      transform: translate(-50%, -50%);
    `;
    document.body.appendChild(this._joystickKnob);
  }

  private _onTouchStart(e: TouchEvent): void {
    if (this._context !== InputContext.GAMEPLAY) return;
    if (this._touchActive) return; // Only track one touch for joystick

    // Only activate in the lower-left 50% of screen (reserve right side for future buttons)
    const touch = e.changedTouches[0];
    if (!touch) return;
    if (touch.clientX > window.innerWidth * 0.6) return;

    e.preventDefault();
    this._touchActive = true;
    this._touchId = touch.identifier;
    this._touchOriginX = touch.clientX;
    this._touchOriginY = touch.clientY;
    this._touchCurrentX = touch.clientX;
    this._touchCurrentY = touch.clientY;
    this._touchMoveX = 0;
    this._touchMoveY = 0;
    this._activeMethod = InputMethod.TOUCH;

    // Show joystick visual
    if (this._joystickBase && this._joystickKnob) {
      this._joystickBase.style.display = 'block';
      this._joystickBase.style.left = `${touch.clientX}px`;
      this._joystickBase.style.top = `${touch.clientY}px`;
      this._joystickKnob.style.display = 'block';
      this._joystickKnob.style.left = `${touch.clientX}px`;
      this._joystickKnob.style.top = `${touch.clientY}px`;
    }
  }

  private _onTouchMove(e: TouchEvent): void {
    if (!this._touchActive || this._touchId === null) return;

    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i]!;
      if (touch.identifier !== this._touchId) continue;

      e.preventDefault();
      this._touchCurrentX = touch.clientX;
      this._touchCurrentY = touch.clientY;

      const dx = this._touchCurrentX - this._touchOriginX;
      const dy = this._touchCurrentY - this._touchOriginY;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < InputSystem.DEAD_ZONE) {
        this._touchMoveX = 0;
        this._touchMoveY = 0;
      } else {
        // Normalize with max distance clamping
        const clampedDist = Math.min(dist, InputSystem.MAX_DISTANCE);
        const scale = clampedDist / InputSystem.MAX_DISTANCE;
        this._touchMoveX = (dx / dist) * scale;
        this._touchMoveY = (dy / dist) * scale;
      }

      // Update knob position (clamped to max distance)
      if (this._joystickKnob) {
        const clampedDist = Math.min(dist, InputSystem.MAX_DISTANCE);
        const knobX = this._touchOriginX + (dx / (dist || 1)) * clampedDist;
        const knobY = this._touchOriginY + (dy / (dist || 1)) * clampedDist;
        this._joystickKnob.style.left = `${knobX}px`;
        this._joystickKnob.style.top = `${knobY}px`;
      }
      break;
    }
  }

  private _onTouchEnd(e: TouchEvent): void {
    if (!this._touchActive || this._touchId === null) return;

    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i]!;
      if (touch.identifier !== this._touchId) continue;

      this._touchActive = false;
      this._touchId = null;
      this._touchMoveX = 0;
      this._touchMoveY = 0;

      // Hide joystick visual
      if (this._joystickBase) this._joystickBase.style.display = 'none';
      if (this._joystickKnob) this._joystickKnob.style.display = 'none';
      break;
    }
  }
}

