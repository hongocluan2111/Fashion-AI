

export enum AppMode {
  EXTRACTION = 'EXTRACTION', // Bóc tách
  MODEL = 'MODEL',           // Người mẫu
  PERSPECTIVE = 'PERSPECTIVE' // Góc nhìn khác
}

export enum AspectRatio {
  SQUARE = '1:1',
  PORTRAIT = '9:16',
  LANDSCAPE = '16:9'
}

export enum FitPreference {
  TIGHT = 'tight', // Ôm sát
  LOOSE = 'loose'  // Rộng rãi
}

export interface GeneratedImage {
  url: string;
  timestamp: number;
}

export interface Base64Image {
  data: string;
  mimeType: string;
}

declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }

  interface Window {
    aistudio?: AIStudio;
  }
}