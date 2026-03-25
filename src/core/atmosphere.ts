/**
 * Atmosphere System — per-level visual identity.
 *
 * Controls ambient tinting, drop shadow color/opacity, and parallax
 * background layers. Each level defines an AtmosphereProfile that
 * transforms the visual mood.
 *
 * @see design/gdd/isometric-renderer.md (Atmosphere section)
 */
import { Container, Graphics } from 'pixi.js';

/** Parallax background layer configuration */
export interface IParallaxLayerConfig {
  /** Parallax scroll factor (0 = static, 1 = moves with camera) */
  readonly factor: number;
  /** Background fill color */
  readonly color: number;
}

/** Per-level atmosphere profile */
export interface IAtmosphereProfile {
  /** Tint applied to all ground tiles */
  readonly ambientColor: number;
  /** Subtle tint on entities */
  readonly entityTint: number;
  /** Drop shadow color */
  readonly shadowColor: number;
  /** Drop shadow alpha (0-1) */
  readonly shadowOpacity: number;
  /** Light direction for shadow offset */
  readonly lightDirection: { x: number; y: number };
  /** Overall light intensity (0-1) */
  readonly lightIntensity: number;
  /** Vignette strength (0 = none, 0.5 = heavy) */
  readonly vignetteStrength: number;
  /** Parallax background layers */
  readonly parallaxLayers: IParallaxLayerConfig[];
}

/** Shadow offset scale in pixels */
const SHADOW_OFFSET_SCALE = 6;

/** Boomer level atmosphere profile — warm afternoon suburb */
export const BOOMER_ATMOSPHERE: IAtmosphereProfile = {
  ambientColor: 0xfff5e0,
  entityTint: 0xfffaf0,
  shadowColor: 0x8b7355,
  shadowOpacity: 0.25,
  lightDirection: { x: -0.5, y: 0.3 },
  lightIntensity: 0.85,
  vignetteStrength: 0.15,
  parallaxLayers: [
    { factor: 0.1, color: 0x87ceeb }, // Sky — soft blue
    { factor: 0.3, color: 0x5a8b3a }, // Mid-ground — distant trees
  ],
};

/** Gen X — desaturated, grey, melancholic */
export const GENX_ATMOSPHERE: IAtmosphereProfile = {
  ambientColor: 0xd4c5b0,
  entityTint: 0xe8e0d8,
  shadowColor: 0x4a4a4a,
  shadowOpacity: 0.35,
  lightDirection: { x: -0.4, y: 0.5 },
  lightIntensity: 0.70,
  vignetteStrength: 0.25,
  parallaxLayers: [
    { factor: 0.1, color: 0x8899aa },
    { factor: 0.3, color: 0x667766 },
  ],
};

/** Millennial — pink wash, bright, artificial */
export const MILLENNIAL_ATMOSPHERE: IAtmosphereProfile = {
  ambientColor: 0xfff0e8,
  entityTint: 0xfff5f0,
  shadowColor: 0x6b5b73,
  shadowOpacity: 0.20,
  lightDirection: { x: 0, y: 0.8 },
  lightIntensity: 0.90,
  vignetteStrength: 0.10,
  parallaxLayers: [
    { factor: 0.1, color: 0xeeddcc },
    { factor: 0.3, color: 0xccbbaa },
  ],
};

/** Gen Z — electric purple, neon, digital */
export const GENZ_ATMOSPHERE: IAtmosphereProfile = {
  ambientColor: 0xe0d0ff,
  entityTint: 0xf0e8ff,
  shadowColor: 0x200040,
  shadowOpacity: 0.40,
  lightDirection: { x: -0.3, y: 0.6 },
  lightIntensity: 0.75,
  vignetteStrength: 0.35,
  parallaxLayers: [
    { factor: 0.1, color: 0x100020 },
    { factor: 0.3, color: 0x2a1840 },
  ],
};

/** Get atmosphere by level ID */
export function getAtmosphereForLevel(levelId: string): IAtmosphereProfile {
  switch (levelId) {
    case 'boomer-suburb': return BOOMER_ATMOSPHERE;
    case 'genx-stripmall': return GENX_ATMOSPHERE;
    case 'millennial-office': return MILLENNIAL_ATMOSPHERE;
    case 'genz-feed': return GENZ_ATMOSPHERE;
    default: return BOOMER_ATMOSPHERE;
  }
}

/**
 * Atmosphere system manages per-level visual effects.
 */
export class AtmosphereSystem {
  private _profile: IAtmosphereProfile;
  private _parallaxContainers: Container[] = [];
  private _parallaxGraphics: Graphics[] = [];
  private _skyContainer: Container;
  private _screenWidth: number;
  private _screenHeight: number;

  constructor(
    skyContainer: Container,
    screenWidth: number,
    screenHeight: number,
    profile: IAtmosphereProfile = BOOMER_ATMOSPHERE
  ) {
    this._profile = profile;
    this._skyContainer = skyContainer;
    this._screenWidth = screenWidth;
    this._screenHeight = screenHeight;
    this._buildParallaxLayers();
  }

  /** Current atmosphere profile */
  get profile(): IAtmosphereProfile {
    return this._profile;
  }

  /** Get shadow offset based on light direction */
  getShadowOffset(): { x: number; y: number } {
    return {
      x: this._profile.lightDirection.x * SHADOW_OFFSET_SCALE,
      y: this._profile.lightDirection.y * SHADOW_OFFSET_SCALE,
    };
  }

  /**
   * Update parallax positions based on camera world position.
   */
  updateParallax(cameraScreenX: number, cameraScreenY: number): void {
    for (let i = 0; i < this._parallaxGraphics.length; i++) {
      const layer = this._profile.parallaxLayers[i];
      if (!layer) continue;
      const g = this._parallaxGraphics[i];
      if (!g) continue;

      g.position.set(
        -cameraScreenX * layer.factor,
        -cameraScreenY * layer.factor
      );
    }
  }

  /** Set a new atmosphere profile */
  setProfile(profile: IAtmosphereProfile): void {
    this._profile = profile;
    this._clearParallax();
    this._buildParallaxLayers();
  }

  /** Set screen dimensions */
  setScreenSize(width: number, height: number): void {
    this._screenWidth = width;
    this._screenHeight = height;
    this._clearParallax();
    this._buildParallaxLayers();
  }

  /** Build parallax background layers */
  private _buildParallaxLayers(): void {
    for (const layerConfig of this._profile.parallaxLayers) {
      const g = new Graphics();
      // Draw a large colored rect for the parallax background
      const w = this._screenWidth * 3;
      const h = this._screenHeight * 3;
      g.rect(-w / 2, -h / 2, w, h);
      g.fill({ color: layerConfig.color, alpha: 1 });
      g.position.set(this._screenWidth / 2, this._screenHeight / 2);

      this._skyContainer.addChild(g);
      this._parallaxGraphics.push(g);
    }
  }

  /** Clear parallax layers */
  private _clearParallax(): void {
    for (const g of this._parallaxGraphics) {
      this._skyContainer.removeChild(g);
      g.destroy();
    }
    this._parallaxGraphics = [];
  }
}
