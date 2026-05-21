
export const DEFAULT_CANVAS_WIDTH = 400;
export const DEFAULT_CANVAS_HEIGHT = 700;
export const SPHERE_RADIUS_RATIO = 0.35; // Radius relative to height
export const SPHERE_COLOR = '#333333';
export const PLAYER_SIZE = 40;
export const GRAVITY = 0.6;
export const JUMP_FORCE = -12;

export interface CharacterConfig {
  id: string;
  name: string;
  hairColor: string;
  clothingColor: string;
  description: string;
  pixels: string[][];
}

// 12x12 Pixel Art Templates
export const CHARACTERS: CharacterConfig[] = [
  {
    id: 'purple',
    name: 'PINKRAY',
    hairColor: '#A855F7',
    clothingColor: '#1A1A1A',
    description: 'Purple hair, black crop top',
    pixels: [
      [' ', ' ', 'H', 'H', 'H', 'H', ' ', ' ', ' ', ' ', ' ', ' '],
      [' ', 'H', 'H', 'H', 'H', 'H', 'H', ' ', ' ', ' ', ' ', ' '],
      [' ', 'H', 'S', 'S', 'S', 'S', 'H', ' ', ' ', ' ', ' ', ' '],
      ['H', 'H', 'S', 'E', 'S', 'E', 'H', 'H', ' ', ' ', ' ', ' '],
      ['H', 'H', 'S', 'S', 'S', 'S', 'H', 'H', ' ', ' ', ' ', ' '],
      [' ', 'H', 'C', 'C', 'C', 'C', 'H', ' ', ' ', ' ', ' ', ' '],
      [' ', ' ', 'C', 'C', 'C', 'C', ' ', ' ', ' ', ' ', ' ', ' '],
      [' ', ' ', 'S', 'S', 'S', 'S', ' ', ' ', ' ', ' ', ' ', ' '],
      [' ', ' ', 'C', 'C', 'C', 'C', ' ', ' ', ' ', ' ', ' ', ' '],
      [' ', ' ', 'C', 'C', 'C', 'C', ' ', ' ', ' ', ' ', ' ', ' '],
      [' ', ' ', 'C', ' ', ' ', 'C', ' ', ' ', ' ', ' ', ' ', ' '],
      [' ', ' ', 'C', ' ', ' ', 'C', ' ', ' ', ' ', ' ', ' ', ' '],
    ]
  },
  {
    id: 'noir',
    name: 'KWIN',
    hairColor: '#111111',
    clothingColor: '#2D3748',
    description: 'Black short hair, suit',
    pixels: [
      [' ', ' ', ' ', 'H', 'H', 'H', ' ', ' ', ' ', ' ', ' ', ' '],
      [' ', ' ', 'H', 'H', 'H', 'H', 'H', ' ', ' ', ' ', ' ', ' '],
      [' ', ' ', 'H', 'S', 'S', 'S', 'H', ' ', ' ', ' ', ' ', ' '],
      [' ', ' ', 'S', 'E', 'S', 'E', 'S', ' ', ' ', ' ', ' ', ' '],
      [' ', ' ', 'S', 'S', 'S', 'S', 'S', ' ', ' ', ' ', ' ', ' '],
      [' ', ' ', 'F', 'C', 'C', 'C', 'F', ' ', ' ', ' ', ' ', ' '],
      [' ', ' ', 'F', 'C', 'C', 'C', 'F', ' ', ' ', ' ', ' ', ' '],
      [' ', ' ', ' ', 'C', 'C', 'C', ' ', ' ', ' ', ' ', ' ', ' '],
      [' ', ' ', ' ', 'C', 'C', 'C', ' ', ' ', ' ', ' ', ' ', ' '],
      [' ', ' ', ' ', 'C', 'C', 'C', ' ', ' ', ' ', ' ', ' ', ' '],
      [' ', ' ', ' ', 'C', ' ', 'C', ' ', ' ', ' ', ' ', ' ', ' '],
      [' ', ' ', ' ', 'C', ' ', 'C', ' ', ' ', ' ', ' ', ' ', ' '],
    ]
  },
  {
    id: 'sol',
    name: 'DIDI',
    hairColor: '#FACC15',
    clothingColor: '#FFFFFF',
    description: 'Yellow hair, white shirt',
    pixels: [
      [' ', ' ', 'H', 'H', 'H', 'H', ' ', ' ', ' ', ' ', ' ', ' '],
      [' ', 'H', 'H', 'H', 'H', 'H', 'H', ' ', ' ', ' ', ' ', ' '],
      [' ', 'H', 'S', 'S', 'S', 'S', 'H', ' ', ' ', ' ', ' ', ' '],
      [' ', 'H', 'S', 'E', 'S', 'E', 'H', ' ', ' ', ' ', ' ', ' '],
      [' ', 'H', 'S', 'S', 'S', 'S', 'H', ' ', ' ', ' ', ' ', ' '],
      [' ', ' ', 'C', 'C', 'C', 'C', ' ', ' ', ' ', ' ', ' ', ' '],
      [' ', ' ', 'C', 'C', 'C', 'C', ' ', ' ', ' ', ' ', ' ', ' '],
      [' ', ' ', 'B', 'B', 'B', 'B', ' ', ' ', ' ', ' ', ' ', ' '],
      [' ', ' ', 'B', 'B', 'B', 'B', ' ', ' ', ' ', ' ', ' ', ' '],
      [' ', ' ', 'B', 'B', 'B', 'B', ' ', ' ', ' ', ' ', ' ', ' '],
      [' ', ' ', 'B', ' ', ' ', 'B', ' ', ' ', ' ', ' ', ' ', ' '],
      [' ', ' ', 'B', ' ', ' ', 'B', ' ', ' ', ' ', ' ', ' ', ' '],
    ]
  }
];

export const COLORS = {
  H: 'hair',
  S: '#FEE2E2', // Skin
  E: '#000000', // Eye
  C: 'clothing',
  F: '#F3F4F6', // Fur (white-ish)
  B: '#000000', // Shorts (black)
};
