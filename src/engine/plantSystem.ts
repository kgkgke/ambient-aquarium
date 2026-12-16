import { clamp, createSeededRng, lerp } from './math';
import {
  getAquascapeStage,
  getRootedPlantMaxHeight,
  getSubstrateY,
  remapCoordinateX,
} from './layoutSystem';
import type { FluidSystem } from './fluidSystem';
import type {
  AquascapeTheme,
  FishEntity,
  FloatingPlant,
  PlantBlade,
  PlantKind,
  RootedPlant,
  WorldBounds,
} from '../types/aquarium';

interface PlantSpec {
  u: number;
  kind: PlantKind;
  layer: 'back' | 'front';
  height: number;
  blades: number;
  elevationRatio?: number;
  tintColor?: string;
  accentColor?: string;
}

/**
 * 바닥 수초(및 산호 말미잘)와 수면 부상 수초(개구리밥/프로그빗) 생성 및 수류/기포/물고기 흔들림 시뮬레이션.
 */
export class PlantSystem {
  public readonly rootedPlants: RootedPlant[] = [];
  public readonly floatingPlants: FloatingPlant[] = [];

  private nextId = 1;
  private readonly rng = createSeededRng(42071);

  public init(bounds: WorldBounds, theme: AquascapeTheme = 'classic'): void {
    this.rootedPlants.length = 0;
    this.floatingPlants.length = 0;

    let specList: PlantSpec[];
    let floatingCount = 18;

    if (theme === 'planted') {
      floatingCount = 12;
      specList = [
        { u: 0.05, kind: 'redRotala', layer: 'back', height: 0.50, blades: 6, tintColor: '#8c3040', accentColor: '#e07b72' },
        { u: 0.11, kind: 'redRotala', layer: 'back', height: 0.42, blades: 6, tintColor: '#9e1d52', accentColor: '#ef498c' },
        { u: 0.17, kind: 'rotala', layer: 'back', height: 0.44, blades: 5 },
        { u: 0.25, kind: 'lotus', layer: 'front', height: 0.28, blades: 5, tintColor: '#6b2f2a', accentColor: '#b25b42' },
        { u: 0.31, kind: 'lotus', layer: 'front', height: 0.22, blades: 4, tintColor: '#6b2f2a', accentColor: '#b25b42' },
        { u: 0.38, kind: 'javaFern', layer: 'front', height: 0.22, blades: 5 },
        { u: 0.44, kind: 'rotala', layer: 'back', height: 0.35, blades: 5 },
        { u: 0.51, kind: 'redRotala', layer: 'back', height: 0.32, blades: 6, tintColor: '#9e1d52', accentColor: '#ef498c' },
        { u: 0.59, kind: 'rotala', layer: 'back', height: 0.46, blades: 6 },
        { u: 0.67, kind: 'vallisneria', layer: 'back', height: 0.52, blades: 6 },
        { u: 0.76, kind: 'rotala', layer: 'back', height: 0.48, blades: 6 },
        { u: 0.85, kind: 'vallisneria', layer: 'back', height: 0.56, blades: 6 },
        { u: 0.93, kind: 'rotala', layer: 'back', height: 0.44, blades: 5 },
        { u: 0.15, kind: 'sword', layer: 'front', height: 0.26, blades: 5 },
        { u: 0.64, kind: 'redRotala', layer: 'front', height: 0.25, blades: 5, tintColor: '#8c3040', accentColor: '#e07b72' },
        { u: 0.80, kind: 'javaFern', layer: 'front', height: 0.20, blades: 5 },
        { u: 0.07, kind: 'hairgrass', layer: 'front', height: 0.22, blades: 7 },
        { u: 0.47, kind: 'hairgrass', layer: 'front', height: 0.16, blades: 6 },
      ];
    } else if (theme === 'wood') {
      floatingCount = 8;
      specList = [
        { u: 0.07, kind: 'redRotala', layer: 'back', height: 0.50, blades: 6, tintColor: '#8a3548', accentColor: '#e58ba0' },
        { u: 0.14, kind: 'redRotala', layer: 'back', height: 0.40, blades: 5, tintColor: '#8a3548', accentColor: '#e58ba0' },
        { u: 0.86, kind: 'redRotala', layer: 'back', height: 0.42, blades: 5, tintColor: '#8a3548', accentColor: '#e58ba0' },
        { u: 0.93, kind: 'redRotala', layer: 'back', height: 0.52, blades: 6, tintColor: '#8a3548', accentColor: '#e58ba0' },
        { u: 0.44, kind: 'javaFern', layer: 'front', height: 0.22, blades: 5, elevationRatio: 0.24 },
        { u: 0.56, kind: 'javaFern', layer: 'front', height: 0.20, blades: 5, elevationRatio: 0.30 },
        { u: 0.08, kind: 'hairgrass', layer: 'front', height: 0.30, blades: 7 },
        { u: 0.13, kind: 'hairgrass', layer: 'front', height: 0.26, blades: 6 },
        { u: 0.74, kind: 'hairgrass', layer: 'front', height: 0.34, blades: 8 },
        { u: 0.81, kind: 'hairgrass', layer: 'front', height: 0.31, blades: 7 },
        { u: 0.22, kind: 'sword', layer: 'front', height: 0.22, blades: 5 },
        { u: 0.31, kind: 'rotala', layer: 'back', height: 0.32, blades: 5 },
        { u: 0.50, kind: 'rotala', layer: 'front', height: 0.18, blades: 4 },
        { u: 0.66, kind: 'sword', layer: 'front', height: 0.21, blades: 5 },
      ];
    } else if (theme === 'rock') {
      floatingCount = 6;
      specList = [
        { u: 0.18, kind: 'redRotala', layer: 'back', height: 0.22, blades: 5, elevationRatio: 0.42, tintColor: '#94304c', accentColor: '#ea7590' },
        { u: 0.32, kind: 'rotala', layer: 'back', height: 0.22, blades: 5, elevationRatio: 0.36 },
        { u: 0.67, kind: 'redRotala', layer: 'back', height: 0.24, blades: 5, elevationRatio: 0.40, tintColor: '#94304c', accentColor: '#ea7590' },
        { u: 0.78, kind: 'rotala', layer: 'back', height: 0.22, blades: 5, elevationRatio: 0.46 },
        { u: 0.12, kind: 'javaFern', layer: 'front', height: 0.16, blades: 4, elevationRatio: 0.20 },
        { u: 0.24, kind: 'javaFern', layer: 'front', height: 0.15, blades: 4, elevationRatio: 0.12 },
        { u: 0.76, kind: 'javaFern', layer: 'front', height: 0.16, blades: 5, elevationRatio: 0.22 },
        { u: 0.86, kind: 'javaFern', layer: 'front', height: 0.15, blades: 4, elevationRatio: 0.26 },
        { u: 0.07, kind: 'hairgrass', layer: 'front', height: 0.16, blades: 6 },
        { u: 0.19, kind: 'hairgrass', layer: 'front', height: 0.13, blades: 5 },
        { u: 0.63, kind: 'hairgrass', layer: 'front', height: 0.14, blades: 5 },
        { u: 0.84, kind: 'hairgrass', layer: 'front', height: 0.16, blades: 6 },
        { u: 0.93, kind: 'hairgrass', layer: 'front', height: 0.18, blades: 6 },
      ];
    } else if (theme === 'coral') {
      floatingCount = 0;
      specList = [
        { u: 0.12, kind: 'anemone', layer: 'front', height: 0.16, blades: 7, elevationRatio: 0.16, tintColor: '#9c3b56', accentColor: '#ff889e' },
        { u: 0.24, kind: 'anemone', layer: 'front', height: 0.15, blades: 7, elevationRatio: 0.22, tintColor: '#2f7d42', accentColor: '#9bf056' },
        { u: 0.34, kind: 'anemone', layer: 'back', height: 0.18, blades: 8, elevationRatio: 0.28, tintColor: '#61458c', accentColor: '#d6a8ff' },
        { u: 0.44, kind: 'anemone', layer: 'front', height: 0.17, blades: 8, elevationRatio: 0.18, tintColor: '#2f7d42', accentColor: '#9bf056' },
        { u: 0.55, kind: 'anemone', layer: 'back', height: 0.19, blades: 8, elevationRatio: 0.24, tintColor: '#9c3b56', accentColor: '#ff889e' },
        { u: 0.65, kind: 'anemone', layer: 'front', height: 0.15, blades: 7, elevationRatio: 0.06, tintColor: '#8e5c1f', accentColor: '#ffd166' },
        { u: 0.72, kind: 'anemone', layer: 'back', height: 0.17, blades: 7, elevationRatio: 0.36, tintColor: '#61458c', accentColor: '#d6a8ff' },
        { u: 0.83, kind: 'anemone', layer: 'front', height: 0.16, blades: 7, elevationRatio: 0.26, tintColor: '#1f6e78', accentColor: '#6cf0eb' },
        { u: 0.91, kind: 'anemone', layer: 'front', height: 0.14, blades: 6, elevationRatio: 0.10, tintColor: '#8e5c1f', accentColor: '#ffd166' },
      ];
    } else if (theme === 'dutch') {
      floatingCount = 4;
      specList = [
        { u: 0.09, kind: 'rotala', layer: 'back', height: 0.58, blades: 6, tintColor: '#529818', accentColor: '#b8ee48' },
        { u: 0.21, kind: 'rotala', layer: 'back', height: 0.52, blades: 6, tintColor: '#628a1c', accentColor: '#d0e24e' },
        { u: 0.32, kind: 'redRotala', layer: 'back', height: 0.56, blades: 7, tintColor: '#8c1222', accentColor: '#f64256' },
        { u: 0.43, kind: 'redRotala', layer: 'back', height: 0.5, blades: 6, tintColor: '#9c1628', accentColor: '#ff6474' },
        { u: 0.57, kind: 'redRotala', layer: 'back', height: 0.48, blades: 6, tintColor: '#a84c14', accentColor: '#f4a234' },
        { u: 0.69, kind: 'redRotala', layer: 'back', height: 0.52, blades: 6, tintColor: '#b65c1a', accentColor: '#ffd058' },
        { u: 0.82, kind: 'redRotala', layer: 'back', height: 0.5, blades: 6, tintColor: '#8e2038', accentColor: '#ee6a84' },
        { u: 0.91, kind: 'rotala', layer: 'back', height: 0.46, blades: 5, tintColor: '#4c9418', accentColor: '#a8e442' },
        { u: 0.28, kind: 'lotus', layer: 'front', height: 0.26, blades: 5, tintColor: '#6c1420', accentColor: '#c43444' },
        { u: 0.52, kind: 'sword', layer: 'front', height: 0.25, blades: 5, tintColor: '#287822', accentColor: '#6cd448' },
        { u: 0.67, kind: 'lotus', layer: 'front', height: 0.19, blades: 4, tintColor: '#7a1624', accentColor: '#d8384a' },
        { u: 0.16, kind: 'hairgrass', layer: 'front', height: 0.15, blades: 6 },
        { u: 0.41, kind: 'hairgrass', layer: 'front', height: 0.14, blades: 6 },
      ];
    } else if (theme === 'moonStone') {
      floatingCount = 0;
      specList = [
        { u: 0.24, kind: 'rotala', layer: 'back', height: 0.54, blades: 6, tintColor: '#204e18', accentColor: '#468a28' },
        { u: 0.34, kind: 'rotala', layer: 'back', height: 0.64, blades: 6, tintColor: '#2e6c1c', accentColor: '#76c436' },
        { u: 0.46, kind: 'rotala', layer: 'back', height: 0.7, blades: 7, tintColor: '#3a841c', accentColor: '#a2e046' },
        { u: 0.57, kind: 'rotala', layer: 'back', height: 0.62, blades: 6, tintColor: '#32721a', accentColor: '#8cd43e' },
        { u: 0.68, kind: 'rotala', layer: 'back', height: 0.52, blades: 6, tintColor: '#225418', accentColor: '#529a2c' },
        { u: 0.48, kind: 'javaFern', layer: 'front', height: 0.18, blades: 5, elevationRatio: 0.08, tintColor: '#2d7e20', accentColor: '#7ce242' },
        { u: 0.54, kind: 'javaFern', layer: 'front', height: 0.16, blades: 5, elevationRatio: 0.08, tintColor: '#2d7e20', accentColor: '#8ae84e' },
      ];
    } else if (theme === 'forest') {
      floatingCount = 6;
      specList = [
        { u: 0.09, kind: 'vallisneria', layer: 'back', height: 0.56, blades: 6 },
        { u: 0.2, kind: 'vallisneria', layer: 'back', height: 0.5, blades: 5 },
        { u: 0.37, kind: 'vallisneria', layer: 'back', height: 0.48, blades: 5 },
        { u: 0.62, kind: 'vallisneria', layer: 'back', height: 0.5, blades: 5 },
        { u: 0.8, kind: 'vallisneria', layer: 'back', height: 0.56, blades: 6 },
        { u: 0.15, kind: 'javaFern', layer: 'front', height: 0.2, blades: 5 },
        { u: 0.48, kind: 'javaFern', layer: 'front', height: 0.18, blades: 5, elevationRatio: 0.06 },
        { u: 0.72, kind: 'sword', layer: 'front', height: 0.2, blades: 5 },
        { u: 0.87, kind: 'javaFern', layer: 'front', height: 0.19, blades: 5 },
      ];
    } else if (theme === 'meadow') {
      floatingCount = 0;
      specList = [
        { u: 0.12, kind: 'hairgrass', layer: 'front', height: 0.13, blades: 6, tintColor: '#3a901c', accentColor: '#78da38' },
        { u: 0.27, kind: 'hairgrass', layer: 'front', height: 0.14, blades: 6, tintColor: '#3e961e', accentColor: '#84e242' },
        { u: 0.43, kind: 'hairgrass', layer: 'front', height: 0.15, blades: 6, tintColor: '#44a020', accentColor: '#8ce646' },
        { u: 0.55, kind: 'hairgrass', layer: 'front', height: 0.14, blades: 5, elevationRatio: 0.08, tintColor: '#48a422', accentColor: '#92ea4c' },
        { u: 0.74, kind: 'hairgrass', layer: 'front', height: 0.14, blades: 6, elevationRatio: 0.04, tintColor: '#40981e', accentColor: '#86e242' },
        { u: 0.89, kind: 'hairgrass', layer: 'front', height: 0.13, blades: 6, tintColor: '#3a901c', accentColor: '#7ae038' },
      ];
    } else if (theme === 'neonCoral') {
      floatingCount = 0;
      specList = [
        { u: 0.09, kind: 'anemone', layer: 'front', height: 0.18, blades: 7, elevationRatio: 0.14, tintColor: '#c41268', accentColor: '#ff52aa' },
        { u: 0.21, kind: 'anemone', layer: 'front', height: 0.15, blades: 6, elevationRatio: 0.1, tintColor: '#9c1c36', accentColor: '#ff485c' },
        { u: 0.37, kind: 'anemone', layer: 'back', height: 0.19, blades: 7, elevationRatio: 0.18, tintColor: '#b08694', accentColor: '#ffdcf0' },
        { u: 0.45, kind: 'anemone', layer: 'front', height: 0.16, blades: 7, elevationRatio: 0.04, tintColor: '#b81054', accentColor: '#ff4e92' },
        { u: 0.6, kind: 'anemone', layer: 'back', height: 0.17, blades: 7, elevationRatio: 0.2, tintColor: '#8a5812', accentColor: '#ffce48' },
        { u: 0.71, kind: 'anemone', layer: 'front', height: 0.18, blades: 8, elevationRatio: 0.12, tintColor: '#c43e0a', accentColor: '#ff9632' },
        { u: 0.82, kind: 'anemone', layer: 'front', height: 0.16, blades: 7, elevationRatio: 0.1, tintColor: '#5c14a8', accentColor: '#28f0e4' },
        { u: 0.91, kind: 'anemone', layer: 'front', height: 0.18, blades: 8, elevationRatio: 0.18, tintColor: '#96127c', accentColor: '#ff64c4' },
      ];
    } else if (theme === 'deepReef') {
      floatingCount = 0;
      specList = [
        { u: 0.16, kind: 'anemone', layer: 'front', height: 0.15, blades: 6, elevationRatio: 0.12, tintColor: '#164c56', accentColor: '#58c4b4' },
        { u: 0.38, kind: 'anemone', layer: 'back', height: 0.16, blades: 7, elevationRatio: 0.18, tintColor: '#1e386e', accentColor: '#66a8f0' },
        { u: 0.52, kind: 'anemone', layer: 'front', height: 0.17, blades: 7, elevationRatio: 0.16, tintColor: '#28326c', accentColor: '#8ea8f8' },
        { u: 0.68, kind: 'anemone', layer: 'front', height: 0.16, blades: 6, elevationRatio: 0.14, tintColor: '#144e4a', accentColor: '#64d6c2' },
        { u: 0.82, kind: 'anemone', layer: 'back', height: 0.16, blades: 7, elevationRatio: 0.22, tintColor: '#3c246c', accentColor: '#b084f2' },
        { u: 0.91, kind: 'anemone', layer: 'front', height: 0.14, blades: 6, elevationRatio: 0.1, tintColor: '#1c4268', accentColor: '#589ee0' },
      ];
    } else if (theme === 'neonRock') {
      floatingCount = 0;
      specList = [
        { u: 0.08, kind: 'sword', layer: 'back', height: 0.44, blades: 6, tintColor: '#124a62', accentColor: '#3ca4b8' },
        { u: 0.16, kind: 'sword', layer: 'back', height: 0.36, blades: 5, tintColor: '#16526a', accentColor: '#4cb6cc' },
        { u: 0.34, kind: 'redRotala', layer: 'back', height: 0.46, blades: 6, elevationRatio: 0.12, tintColor: '#7614a8', accentColor: '#ff52f2' },
        { u: 0.42, kind: 'redRotala', layer: 'back', height: 0.5, blades: 6, elevationRatio: 0.18, tintColor: '#8818ba', accentColor: '#ff70ff' },
        { u: 0.58, kind: 'redRotala', layer: 'back', height: 0.42, blades: 6, tintColor: '#1e4c7c', accentColor: '#ff3298' },
        { u: 0.68, kind: 'redRotala', layer: 'back', height: 0.4, blades: 5, tintColor: '#1c4a76', accentColor: '#ff44a4' },
        { u: 0.88, kind: 'rotala', layer: 'back', height: 0.52, blades: 6, tintColor: '#145c82', accentColor: '#52cae8' },
        { u: 0.45, kind: 'redRotala', layer: 'front', height: 0.16, blades: 5, tintColor: '#7c129c', accentColor: '#ff5ee8' },
        { u: 0.6, kind: 'redRotala', layer: 'front', height: 0.18, blades: 5, tintColor: '#8416a4', accentColor: '#ff70f0' },
      ];
    } else if (theme === 'iwagumi') {
      floatingCount = 0;
      specList = [
        { u: 0.08, kind: 'hairgrass', layer: 'front', height: 0.15, blades: 6, tintColor: '#369818', accentColor: '#82ea38' },
        { u: 0.16, kind: 'hairgrass', layer: 'front', height: 0.14, blades: 5, tintColor: '#3ca21c', accentColor: '#8cf042' },
        { u: 0.34, kind: 'hairgrass', layer: 'front', height: 0.12, blades: 5, tintColor: '#3ca21c', accentColor: '#8cf042' },
        { u: 0.56, kind: 'hairgrass', layer: 'front', height: 0.12, blades: 5, tintColor: '#3ca21c', accentColor: '#8cf042' },
        { u: 0.84, kind: 'hairgrass', layer: 'front', height: 0.14, blades: 5, tintColor: '#369818', accentColor: '#82ea38' },
        { u: 0.93, kind: 'hairgrass', layer: 'front', height: 0.16, blades: 6, tintColor: '#369818', accentColor: '#82ea38' },
      ];
    } else if (theme === 'reedStream') {
      floatingCount = 4;
      specList = [
        { u: 0.05, kind: 'vallisneria', layer: 'back', height: 0.72, blades: 7, tintColor: '#287220', accentColor: '#72da48' },
        { u: 0.13, kind: 'vallisneria', layer: 'back', height: 0.74, blades: 7, tintColor: '#2e7e24', accentColor: '#84e454' },
        { u: 0.22, kind: 'vallisneria', layer: 'back', height: 0.7, blades: 6, tintColor: '#2e7e24', accentColor: '#7ee050' },
        { u: 0.32, kind: 'vallisneria', layer: 'back', height: 0.66, blades: 6, tintColor: '#287220', accentColor: '#6cd242' },
        { u: 0.44, kind: 'vallisneria', layer: 'back', height: 0.6, blades: 5, tintColor: '#2a7622', accentColor: '#74d848' },
        { u: 0.64, kind: 'hairgrass', layer: 'front', height: 0.22, blades: 7, tintColor: '#348224', accentColor: '#78d248' },
        { u: 0.76, kind: 'hairgrass', layer: 'front', height: 0.2, blades: 6, tintColor: '#348224', accentColor: '#78d248' },
        { u: 0.87, kind: 'hairgrass', layer: 'front', height: 0.24, blades: 7, tintColor: '#2e7820', accentColor: '#6ec840' },
        { u: 0.94, kind: 'hairgrass', layer: 'front', height: 0.26, blades: 7, tintColor: '#2e7820', accentColor: '#6ec840' },
      ];
    } else if (theme === 'paludarium') {
      floatingCount = 10;
      specList = [
        { u: 0.07, kind: 'vallisneria', layer: 'back', height: 0.56, blades: 6 },
        { u: 0.16, kind: 'sword', layer: 'back', height: 0.36, blades: 6 },
        { u: 0.25, kind: 'lotus', layer: 'front', height: 0.24, blades: 5, tintColor: '#6e201c', accentColor: '#be4638' },
        { u: 0.36, kind: 'javaFern', layer: 'front', height: 0.22, blades: 6, elevationRatio: 0.32, tintColor: '#1e641c', accentColor: '#68cb3a' },
        { u: 0.48, kind: 'javaFern', layer: 'front', height: 0.2, blades: 5, elevationRatio: 0.36, tintColor: '#1e641c', accentColor: '#74d644' },
        { u: 0.61, kind: 'javaFern', layer: 'front', height: 0.23, blades: 6, elevationRatio: 0.3, tintColor: '#1a5c1a', accentColor: '#68cb3a' },
        { u: 0.72, kind: 'javaFern', layer: 'front', height: 0.2, blades: 5, elevationRatio: 0.22, tintColor: '#1e641c', accentColor: '#62c436' },
        { u: 0.84, kind: 'sword', layer: 'back', height: 0.38, blades: 6 },
        { u: 0.92, kind: 'vallisneria', layer: 'back', height: 0.58, blades: 6 },
      ];
    } else if (theme === 'springBlossom' || theme === 'springButterfly') {
      floatingCount = 10;
      specList = [
        { u: 0.07, kind: 'hairgrass', layer: 'front', height: 0.16, blades: 6, tintColor: '#489836', accentColor: '#98e862' },
        { u: 0.16, kind: 'redRotala', layer: 'back', height: 0.34, blades: 5, tintColor: '#9e3a66', accentColor: '#ff96c0' },
        { u: 0.84, kind: 'redRotala', layer: 'back', height: 0.36, blades: 5, tintColor: '#9e3a66', accentColor: '#ff96c0' },
        { u: 0.92, kind: 'hairgrass', layer: 'front', height: 0.18, blades: 6, tintColor: '#489836', accentColor: '#98e862' },
      ];
    } else if (theme === 'summerBeach' || theme === 'summerResort') {
      floatingCount = 0;
      specList = [
        { u: 0.08, kind: 'vallisneria', layer: 'back', height: 0.36, blades: 5, tintColor: '#1e7a5e', accentColor: '#58d4a6' },
        { u: 0.35, kind: 'anemone', layer: 'front', height: 0.14, blades: 6, tintColor: '#c45276', accentColor: '#ff9eb8' },
        { u: 0.66, kind: 'anemone', layer: 'front', height: 0.14, blades: 6, tintColor: '#1f7a82', accentColor: '#6ef2ec' },
        { u: 0.92, kind: 'vallisneria', layer: 'back', height: 0.38, blades: 5, tintColor: '#1e7a5e', accentColor: '#58d4a6' },
      ];
    } else if (theme === 'autumnMaple') {
      floatingCount = 6;
      specList = [
        { u: 0.06, kind: 'redRotala', layer: 'back', height: 0.38, blades: 5, tintColor: '#8c2e16', accentColor: '#e87634' },
        { u: 0.16, kind: 'lotus', layer: 'front', height: 0.2, blades: 5, tintColor: '#7a2a16', accentColor: '#d95d28' },
        { u: 0.85, kind: 'redRotala', layer: 'back', height: 0.38, blades: 5, tintColor: '#9c4a18', accentColor: '#f2a43c' },
        { u: 0.93, kind: 'hairgrass', layer: 'front', height: 0.16, blades: 6, tintColor: '#725624', accentColor: '#d49a38' },
      ];
    } else if (theme === 'autumnHalloween') {
      floatingCount = 4;
      specList = [
        { u: 0.07, kind: 'redRotala', layer: 'back', height: 0.34, blades: 5, tintColor: '#4a1c68', accentColor: '#b25cff' },
        { u: 0.36, kind: 'hairgrass', layer: 'front', height: 0.14, blades: 5, tintColor: '#2d2042', accentColor: '#7d52b6' },
        { u: 0.92, kind: 'redRotala', layer: 'back', height: 0.36, blades: 5, tintColor: '#4a1c68', accentColor: '#b25cff' },
      ];
    } else if (theme === 'winterTree' || theme === 'winterVillage') {
      floatingCount = 0;
      specList = [
        { u: 0.06, kind: 'hairgrass', layer: 'front', height: 0.15, blades: 5, tintColor: '#1c5646', accentColor: '#90d8c8' },
        { u: 0.94, kind: 'hairgrass', layer: 'front', height: 0.15, blades: 5, tintColor: '#1c5646', accentColor: '#90d8c8' },
      ];
    } else {
      floatingCount = 18;
      specList = [
        { u: 0.055, kind: 'vallisneria', layer: 'back', height: 0.56, blades: 7 },
        { u: 0.115, kind: 'rotala', layer: 'back', height: 0.42, blades: 5 },
        { u: 0.19, kind: 'sword', layer: 'front', height: 0.30, blades: 6 },
        { u: 0.27, kind: 'javaFern', layer: 'front', height: 0.21, blades: 5 },
        { u: 0.37, kind: 'vallisneria', layer: 'back', height: 0.50, blades: 6 },
        { u: 0.45, kind: 'rotala', layer: 'back', height: 0.36, blades: 5 },
        { u: 0.53, kind: 'javaFern', layer: 'front', height: 0.18, blades: 4 },
        { u: 0.62, kind: 'sword', layer: 'back', height: 0.33, blades: 6 },
        { u: 0.70, kind: 'javaFern', layer: 'front', height: 0.22, blades: 5 },
        { u: 0.79, kind: 'rotala', layer: 'back', height: 0.44, blades: 6 },
        { u: 0.87, kind: 'vallisneria', layer: 'back', height: 0.58, blades: 7 },
        { u: 0.935, kind: 'sword', layer: 'front', height: 0.28, blades: 5 },
        { u: 0.49, kind: 'rotala', layer: 'front', height: 0.25, blades: 4 },
      ];
    }

    const stage = getAquascapeStage(bounds);
    const wingOffsets = [-0.94, -0.66, -0.41, -0.16, 1.14, 1.39, 1.66, 1.94];
    const wingSpecs: PlantSpec[] =
      specList.length > 0
        ? wingOffsets.map((u, idx) => {
            const sample = specList[(idx * 3 + 1) % specList.length];
            return {
              ...sample,
              u,
              elevationRatio: 0,
              height: clamp(sample.height * (idx % 2 === 0 ? 0.92 : 1.06), 0.14, 0.56),
            };
          })
        : [];
    const fullSpecList = [...specList, ...wingSpecs];
    for (const spec of fullSpecList) {
      const blades: PlantBlade[] = [];
      for (let b = 0; b < spec.blades; b++) {
        const segmentCount =
          spec.kind === 'vallisneria' || spec.kind === 'hairgrass'
            ? 8
            : spec.kind === 'rotala' || spec.kind === 'redRotala'
              ? 7
              : spec.kind === 'lotus'
                ? 5
                : 6;
        const spreadT = spec.blades > 1 ? b / (spec.blades - 1) - 0.5 : 0;
        const lean =
          spreadT *
          (spec.kind === 'anemone'
            ? 0.72
            : spec.kind === 'sword'
              ? 0.45
              : spec.kind === 'javaFern'
                ? 0.38
                : spec.kind === 'lotus'
                  ? 0.42
                  : spec.kind === 'hairgrass'
                    ? 0.32
                    : 0.18);
        const offsetSpan =
          spec.kind === 'vallisneria'
            ? 28
            : spec.kind === 'anemone'
              ? 18
              : spec.kind === 'hairgrass'
                ? 24
                : 22;
        const width =
          spec.kind === 'lotus'
            ? 18 + this.rng() * 8
            : spec.kind === 'sword'
              ? 13 + this.rng() * 5
              : spec.kind === 'javaFern'
                ? 9 + this.rng() * 4
                : spec.kind === 'vallisneria'
                  ? 5.5 + this.rng() * 2.5
                  : spec.kind === 'redRotala'
                    ? 4.5 + this.rng() * 1.5
                    : spec.kind === 'anemone'
                      ? 4.2 + this.rng() * 2.0
                      : spec.kind === 'hairgrass'
                        ? 2.0 + this.rng() * 1.2
                        : 4 + this.rng() * 1.5;

        blades.push({
          offsetX: spreadT * offsetSpan + (this.rng() - 0.5) * 6,
          lengthRatio: 0.72 + this.rng() * 0.36,
          width,
          segmentCount,
          angles: new Array(segmentCount).fill(lean * 0.25),
          angularVelocities: new Array(segmentCount).fill(0),
          lean,
          phase: this.rng() * Math.PI * 2,
        });
      }

      const x = stage.offsetX + spec.u * stage.width;
      const elevOffset = stage.depth * (spec.elevationRatio ?? 0);
      const baseY = Math.max(
        bounds.waterSurfaceY + 34,
        getSubstrateY(x, bounds) + (spec.layer === 'front' ? 5 : 2) - elevOffset
      );

      this.rootedPlants.push({
        id: this.nextId++,
        kind: spec.kind,
        layer: spec.layer,
        u: spec.u,
        x,
        baseY,
        heightRatio: spec.height,
        bladeCount: spec.blades,
        blades,
        hueShift: (this.rng() - 0.5) * 14,
        elevationRatio: spec.elevationRatio,
        tintColor: spec.tintColor,
        accentColor: spec.accentColor,
      });
    }

    // 부상 수초 생성 (개구리밥 + 프로그빗)
    for (let i = 0; i < floatingCount; i++) {
      const kind = i % 3 === 0 ? 'frogbit' : 'duckweed';
      const u =
        floatingCount === 1
          ? 0.5
          : 0.06 + (i / (floatingCount - 1)) * 0.88 + (this.rng() - 0.5) * 0.03;
      const x = clamp(u, 0.04, 0.96) * bounds.width;
      const rootCount = kind === 'frogbit' ? 4 : 2;
      const rootLengths: number[] = [];
      const rootAngles: number[] = [];
      for (let r = 0; r < rootCount; r++) {
        rootLengths.push(
          kind === 'frogbit' ? 32 + this.rng() * 34 : 18 + this.rng() * 18
        );
        rootAngles.push((this.rng() - 0.5) * 0.25);
      }

      this.floatingPlants.push({
        id: this.nextId++,
        kind,
        x,
        y: bounds.waterSurfaceY,
        vx: (this.rng() - 0.5) * 6,
        radius: kind === 'frogbit' ? 14 + this.rng() * 6 : 8 + this.rng() * 4.5,
        leafCount: kind === 'frogbit' ? 3 + Math.floor(this.rng() * 2) : 4 + Math.floor(this.rng() * 4),
        rotation: this.rng() * Math.PI * 2,
        rootLengths,
        rootAngles,
        phase: this.rng() * Math.PI * 2,
      });
    }
  }

  public syncLayout(bounds: WorldBounds, prevBounds?: WorldBounds): void {
    const stage = getAquascapeStage(bounds);
    for (const plant of this.rootedPlants) {
      plant.x = stage.offsetX + plant.u * stage.width;
      const elevOffset = stage.depth * (plant.elevationRatio ?? 0);
      plant.baseY = Math.max(
        bounds.waterSurfaceY + 34,
        getSubstrateY(plant.x, bounds) + (plant.layer === 'front' ? 5 : 2) - elevOffset
      );
    }
    for (const fp of this.floatingPlants) {
      fp.x = prevBounds
        ? remapCoordinateX(fp.x, prevBounds, bounds, 18)
        : clamp(fp.x, 18, Math.max(24, bounds.width - 18));
      fp.y = bounds.waterSurfaceY;
    }
  }

  public update(
    dt: number,
    time: number,
    bounds: WorldBounds,
    fluid: FluidSystem,
    fishes: FishEntity[],
    fountainSplashX?: number
  ): void {
    const stage = getAquascapeStage(bounds);

    // 바닥 수초 세그먼트 흔들림 계산
    for (const plant of this.rootedPlants) {
      if (plant.x < -90 || plant.x > bounds.width + 90) continue;
      const plantMaxHeight = getRootedPlantMaxHeight(plant, bounds);

      for (const blade of plant.blades) {
        const bladeHeight = plantMaxHeight * blade.lengthRatio;
        const segLen = bladeHeight / blade.segmentCount;
        let curX = plant.x + blade.offsetX * stage.scale;
        let curY = plant.baseY;
        let accumAngle = 0;

        for (let s = 0; s < blade.segmentCount; s++) {
          const segProgress = (s + 1) / blade.segmentCount;
          const midY = curY - segLen * 0.5;
          const current = fluid.getCurrentAt(curX, midY, time, bounds);

          // 기본 부력 + 수류 + 개체별 위상 흔들림
          let targetAngle =
            blade.lean * (0.55 + segProgress * 0.7) +
            current.vx * 0.012 * (0.4 + segProgress * 0.8) +
            Math.sin(time * 1.15 + blade.phase - s * 0.45) * (0.04 + segProgress * 0.06);

          // 상승하는 기포와 가까운 줄기 흔들림 반응
          for (const bubble of fluid.bubbles) {
            const dx = curX - bubble.x;
            const dy = midY - bubble.y;
            if (dx * dx + dy * dy < 1600) {
              const push = (dx >= 0 ? 1 : -1) * 0.08 * (1 - Math.hypot(dx, dy) / 40);
              targetAngle += push;
            }
          }

          // 지나가는 물고기의 부드러운 물살 반응
          for (const fish of fishes) {
            const dx = curX - fish.x;
            const dy = midY - fish.y;
            if (dx * dx + dy * dy < 3025) {
              targetAngle += clamp(fish.vx * 0.0014, -0.18, 0.18);
            }
          }

          targetAngle = clamp(targetAngle, -0.78, 0.78);
          const stiffness = 14 - segProgress * 4;
          const damping = 5.4;
          const accel =
            (targetAngle - blade.angles[s]) * stiffness -
            blade.angularVelocities[s] * damping;
          blade.angularVelocities[s] += accel * dt;
          blade.angles[s] = clamp(blade.angles[s] + blade.angularVelocities[s] * dt, -0.88, 0.88);

          accumAngle += blade.angles[s];
          curX += Math.sin(accumAngle) * segLen;
          curY -= Math.cos(accumAngle) * segLen;
        }
      }
    }

    // 부상 수초 수면 표류 및 분수 파문 연동 뿌리 흔들림
    for (let i = 0; i < this.floatingPlants.length; i++) {
      const fp = this.floatingPlants[i];
      const surfaceCurrent = fluid.getCurrentAt(fp.x, bounds.waterSurfaceY + 12, time, bounds);
      let targetVx = surfaceCurrent.vx * 0.42 + Math.sin(time * 0.35 + fp.phase) * 2.2;

      let fountainSway = 0;
      if (fountainSplashX !== undefined) {
        const distFromSplash = fp.x - fountainSplashX;
        const absDist = Math.abs(distFromSplash);
        if (absDist < 95) {
          const strength = (1 - absDist / 95);
          targetVx += (distFromSplash >= 0 ? 1 : -1) * strength * 16;
          fountainSway = Math.sin(time * 4.5 + fp.phase) * strength * 0.24;
        }
      }

      fp.vx = lerp(fp.vx, targetVx, clamp(dt * 1.8, 0, 1));
      fp.x += fp.vx * dt;

      // 서로 살짝 밀어내어 자연스럽게 퍼지도록 유지
      for (let j = i + 1; j < this.floatingPlants.length; j++) {
        const other = this.floatingPlants[j];
        const dx = other.x - fp.x;
        const minDist = (fp.radius + other.radius) * 0.9;
        if (Math.abs(dx) < minDist) {
          const push = (dx >= 0 ? 1 : -1) * (minDist - Math.abs(dx)) * 0.6 * dt;
          fp.x -= push;
          other.x += push;
        }
      }

      if (fp.x < 18) {
        fp.x = 18;
        fp.vx = Math.abs(fp.vx) * 0.6;
      } else if (fp.x > bounds.width - 18) {
        fp.x = bounds.width - 18;
        fp.vx = -Math.abs(fp.vx) * 0.6;
      }

      const waveOffset = fluid.getSurfaceOffset(fp.x, bounds.width);
      fp.y = bounds.waterSurfaceY + waveOffset;
      fp.rotation += Math.sin(time * 0.5 + fp.phase) * 0.08 * dt;

      for (let r = 0; r < fp.rootAngles.length; r++) {
        const targetRootAngle =
          -fp.vx * 0.015 +
          surfaceCurrent.vx * 0.01 +
          fountainSway +
          Math.sin(time * 1.3 + fp.phase + r * 0.9) * 0.12;
        fp.rootAngles[r] = lerp(fp.rootAngles[r], clamp(targetRootAngle, -0.55, 0.55), clamp(dt * 3, 0, 1));
      }
    }
  }
}
