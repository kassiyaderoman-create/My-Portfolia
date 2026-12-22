import { AppDefinition, CoreAppId, DesktopPosition, DesktopPreferences, WallpaperId } from '../types/os';

export interface WallpaperOption {
  id: WallpaperId;
  label: string;
  description: string;
  imageUrl?: string;
  cssBackground: string;
}

export const WALLPAPERS: WallpaperOption[] = [
  {
    id: 'meadow',
    label: 'Lima Meadow',
    description: 'Sunlit rolling hillside under clear azure sky',
    imageUrl: '/src/assets/images/wallpaper_lima_meadow_1797935321869.jpg',
    cssBackground: 'linear-gradient(180deg, #1b8fe0 0%, #7ec8f2 52%, #5ea82d 53%, #3c7e1a 100%)',
  },
  {
    id: 'dreamcore',
    label: 'Dreamcore Cloudroom',
    description: 'Nostalgic sunlit green hills floating into cumulus clouds',
    imageUrl: '/src/assets/images/wallpaper_dreamcore_cloudroom_1797953345161.jpg',
    cssBackground: 'linear-gradient(180deg, #186ad4 0%, #6cb8f7 56%, #56a83a 58%, #2e6e1d 100%)',
  },
  {
    id: 'poolcore',
    label: 'Poolcore Horizon',
    description: 'Quiet aquamarine reflecting pool at pastel twilight',
    imageUrl: '/src/assets/images/wallpaper_poolcore_horizon_1797953346386.jpg',
    cssBackground: 'linear-gradient(180deg, #4b87c2 0%, #8ad5e3 48%, #2f99ab 52%, #1b5c70 100%)',
  },
  {
    id: 'glass',
    label: 'Cerulean Ribbon',
    description: 'Translucent sky-blue and silver glass curves',
    imageUrl: '/src/assets/images/wallpaper_y2k_glass_wave_1797935321844.jpg',
    cssBackground: 'linear-gradient(135deg, #0b5ab5 0%, #2aa3e8 50%, #7ad3f6 100%)',
  },
  {
    id: 'alpine',
    label: 'Golden Lake',
    description: 'Still alpine water reflecting distant mountain peaks',
    imageUrl: '/src/assets/images/wallpaper_autumn_ridge_1797935322852.jpg',
    cssBackground: 'linear-gradient(180deg, #749cc4 0%, #e5be8c 50%, #2f4d57 100%)',
  },
  {
    id: 'twilight',
    label: 'Twilight Horizon',
    description: 'Deep cobalt evening sky gradient for high icon contrast',
    cssBackground:
      'radial-gradient(ellipse 120% 60% at 50% 100%, #3b72c4 0%, #1c3d7a 42%, #0e1e40 78%, #071124 100%)',
  },
  {
    id: 'solid',
    label: 'Solid Color',
    description: 'Classic flat desktop surface color',
    cssBackground: '#24588a',
  },
];

export const SOLID_COLOR_SWATCHES = [
  '#24588a',
  '#008080',
  '#3a6ea5',
  '#4e6742',
  '#364152',
  '#5c4b51',
];

export const APP_REGISTRY: Record<CoreAppId, AppDefinition> = {
  computer: {
    id: 'computer',
    titleKey: 'computer',
    shortTitleKey: 'computerShort',
    descriptionKey: 'computerDesc',
    defaultSize: { width: 700, height: 480 },
    minSize: { width: 420, height: 320 },
    pinnedOnStart: false,
    showOnDesktop: true,
  },
  projects: {
    id: 'projects',
    titleKey: 'projects',
    shortTitleKey: 'projectsShort',
    descriptionKey: 'projectsDesc',
    defaultSize: { width: 920, height: 590 },
    minSize: { width: 480, height: 350 },
    pinnedOnStart: true,
    showOnDesktop: true,
  },
  browser: {
    id: 'browser',
    titleKey: 'browser',
    shortTitleKey: 'browserShort',
    descriptionKey: 'browserDesc',
    defaultSize: { width: 900, height: 580 },
    minSize: { width: 420, height: 320 },
    pinnedOnStart: true,
    showOnDesktop: true,
  },
  pictures: {
    id: 'pictures',
    titleKey: 'pictures',
    shortTitleKey: 'picturesShort',
    descriptionKey: 'picturesDesc',
    defaultSize: { width: 780, height: 540 },
    minSize: { width: 400, height: 320 },
    pinnedOnStart: true,
    showOnDesktop: true,
  },
  media: {
    id: 'media',
    titleKey: 'media',
    shortTitleKey: 'mediaShort',
    descriptionKey: 'mediaDesc',
    defaultSize: { width: 540, height: 460 },
    minSize: { width: 340, height: 360 },
    pinnedOnStart: true,
    showOnDesktop: true,
  },
  terminal: {
    id: 'terminal',
    titleKey: 'terminal',
    shortTitleKey: 'terminalShort',
    descriptionKey: 'terminalDesc',
    defaultSize: { width: 660, height: 420 },
    minSize: { width: 360, height: 240 },
    pinnedOnStart: true,
    showOnDesktop: true,
  },
  controlpanel: {
    id: 'controlpanel',
    titleKey: 'controlpanel',
    shortTitleKey: 'controlpanelShort',
    descriptionKey: 'controlpanelDesc',
    defaultSize: { width: 720, height: 540 },
    minSize: { width: 420, height: 360 },
    pinnedOnStart: false,
    showOnDesktop: true,
  },
  aboutMe: {
    id: 'aboutMe',
    titleKey: 'aboutMe',
    shortTitleKey: 'aboutMeShort',
    descriptionKey: 'aboutMeDesc',
    defaultSize: { width: 580, height: 500 },
    minSize: { width: 360, height: 340 },
    pinnedOnStart: false,
    showOnDesktop: true,
  },
  notepad: {
    id: 'notepad',
    titleKey: 'notepad',
    shortTitleKey: 'notepadShort',
    descriptionKey: 'notepadDesc',
    defaultSize: { width: 620, height: 430 },
    minSize: { width: 320, height: 220 },
    pinnedOnStart: false,
    showOnDesktop: true,
  },
  calculator: {
    id: 'calculator',
    titleKey: 'calculator',
    shortTitleKey: 'calculatorShort',
    descriptionKey: 'calculatorDesc',
    defaultSize: { width: 296, height: 404 },
    minSize: { width: 268, height: 372 },
    pinnedOnStart: false,
    showOnDesktop: true,
  },
  settings: {
    id: 'settings',
    titleKey: 'settings',
    shortTitleKey: 'settingsShort',
    descriptionKey: 'settingsDesc',
    defaultSize: { width: 600, height: 540 },
    minSize: { width: 420, height: 390 },
    pinnedOnStart: false,
    showOnDesktop: false,
  },
  about: {
    id: 'about',
    titleKey: 'about',
    shortTitleKey: 'aboutShort',
    descriptionKey: 'aboutDesc',
    defaultSize: { width: 520, height: 460 },
    minSize: { width: 360, height: 320 },
    pinnedOnStart: false,
    showOnDesktop: false,
  },
  recycle: {
    id: 'recycle',
    titleKey: 'recycle',
    shortTitleKey: 'recycleShort',
    descriptionKey: 'recycleDesc',
    defaultSize: { width: 600, height: 400 },
    minSize: { width: 340, height: 250 },
    pinnedOnStart: false,
    showOnDesktop: true,
  },
};

export const DESKTOP_ICON_ORDER: CoreAppId[] = [
  'computer',
  'projects',
  'browser',
  'pictures',
  'media',
  'terminal',
  'controlpanel',
  'aboutMe',
  'notepad',
  'calculator',
  'recycle',
];

export const ALL_APP_ORDER: CoreAppId[] = [
  'projects',
  'computer',
  'browser',
  'pictures',
  'media',
  'terminal',
  'notepad',
  'calculator',
  'controlpanel',
  'settings',
  'aboutMe',
  'about',
  'recycle',
];

export const DEFAULT_ICON_POSITIONS: Record<CoreAppId, DesktopPosition> = {
  computer: { x: 18, y: 18 },
  projects: { x: 18, y: 122 },
  browser: { x: 18, y: 226 },
  pictures: { x: 18, y: 330 },
  media: { x: 18, y: 434 },
  terminal: { x: 118, y: 18 },
  controlpanel: { x: 118, y: 122 },
  aboutMe: { x: 118, y: 226 },
  notepad: { x: 118, y: 330 },
  calculator: { x: 118, y: 434 },
  recycle: { x: 218, y: 18 },
  settings: { x: 218, y: 122 },
  about: { x: 218, y: 226 },
};

export const DEFAULT_PREFERENCES: DesktopPreferences = {
  theme: 'sapphire',
  colorMode: 'light',
  language: 'en',
  wallpaper: 'meadow',
  solidColor: '#24588a',
  iconSize: 'normal',
  windowTransparency: 0,
  uiScale: 1,
  snapToGrid: true,
  soundEnabled: false,
  soundVolume: 70,
  reducedMotion: false,
  showBootOnStartup: true,
  use24HourClock: false,
  crtEffectsEnabled: false,
  crtIntensity: 38,
  crtGlow: true,
  assistantVisible: true,
  iconPositions: { ...DEFAULT_ICON_POSITIONS },
  recentApps: [],
  widgets: {
    clock: { enabled: false, x: 24, y: 24 },
    calendar: { enabled: false, x: 24, y: 170 },
    recentProjects: { enabled: false, x: 24, y: 380 },
    githubActivity: { enabled: false, x: 260, y: 24 },
    quickNotes: { enabled: false, x: 260, y: 220 },
    featuredProjects: { enabled: false, x: 260, y: 400 },
    musicControls: { enabled: false, x: 500, y: 24 },
  },
  readNotificationIds: [],
};

export const INITIAL_NOTEPAD_CONTENT = `Welcome to LIMA OS Notepad.

Notes typed here are saved automatically to your browser's local storage.
You can download this file as plain text (.txt) using Download .txt above.
`;
