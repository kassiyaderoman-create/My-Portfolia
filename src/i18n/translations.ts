import { LanguageId } from '../types/os';

export interface Translations {
  apps: {
    projects: string;
    projectsShort: string;
    projectsDesc: string;
    computer: string;
    computerShort: string;
    computerDesc: string;
    browser: string;
    browserShort: string;
    browserDesc: string;
    pictures: string;
    picturesShort: string;
    picturesDesc: string;
    media: string;
    mediaShort: string;
    mediaDesc: string;
    terminal: string;
    terminalShort: string;
    terminalDesc: string;
    controlpanel: string;
    controlpanelShort: string;
    controlpanelDesc: string;
    aboutMe: string;
    aboutMeShort: string;
    aboutMeDesc: string;
    notepad: string;
    notepadShort: string;
    notepadDesc: string;
    calculator: string;
    calculatorShort: string;
    calculatorDesc: string;
    settings: string;
    settingsShort: string;
    settingsDesc: string;
    about: string;
    aboutShort: string;
    aboutDesc: string;
    recycle: string;
    recycleShort: string;
    recycleDesc: string;
  };
  shell: {
    start: string;
    searchApps: string;
    noAppMatch: string;
    recentApps: string;
    clearRecent: string;
    allApps: string;
    quickShortcuts: string;
    restart: string;
    lock: string;
    showDesktop: string;
    cascadeWindows: string;
    tileWindows: string;
    arrangeIcons: string;
    snapToGrid: string;
    nextWallpaper: string;
    displayProperties: string;
    open: string;
    resetIconPosition: string;
    publicView: string;
    draftEditMode: string;
    sessionLocked: string;
    clickToSignIn: string;
    skipStartup: string;
    continueLabel: string;
    welcomeWord: string;
    languageToggle: string;
  };
  projects: {
    newProject: string;
    importJson: string;
    syncGithub: string;
    exportJson: string;
    searchPlaceholder: string;
    back: string;
    allProjects: string;
    favorites: string;
    withLinks: string;
    fromGithub: string;
    browse: string;
    categories: string;
    allCategories: string;
    details: string;
    openWindow: string;
    openWebsite: string;
    openRepository: string;
    edit: string;
    delete: string;
    favorite: string;
    favorited: string;
    noMatches: string;
    readOnlyNotice: string;
    draftModeNotice: string;
    overview: string;
    description: string;
    technologies: string;
    links: string;
    screenshots: string;
    versionHistory: string;
    downloads: string;
    notProvided: string;
    noScreenshots: string;
    noVersions: string;
    noDownloads: string;
    publicPortfolio: string;
    objects: string;
    objectSingular: string;
    selected: string;
    save: string;
    cancel: string;
    moveToBin: string;
    confirmMoveToBin: string;
    duplicateSkipped: string;
    importSelected: string;
    alreadyImported: string;
    loadingGithub: string;
    refresh: string;
    selectAllNew: string;
    noReposFound: string;
  };
  common: {
    close: string;
    minimize: string;
    maximize: string;
    restore: string;
    save: string;
    cancel: string;
    reset: string;
    upload: string;
    download: string;
    delete: string;
    loading: string;
    retry: string;
    online: string;
    offline: string;
  };
}

export const TRANSLATIONS: Record<LanguageId, Translations> = {
  en: {
    apps: {
      projects: 'My Projects',
      projectsShort: 'My Projects',
      projectsDesc: 'Browse portfolio records and open project windows',
      computer: 'My Computer',
      computerShort: 'My Computer',
      computerDesc: 'Local storage drives, folders, and system overview',
      browser: 'Web Explorer',
      browserShort: 'Web Explorer',
      browserDesc: 'Browse public sites, bookmarks, and live previews',
      pictures: 'My Pictures',
      picturesShort: 'My Pictures',
      picturesDesc: 'View wallpapers, upload photos, and set backgrounds',
      media: 'Media Player',
      mediaShort: 'Media Player',
      mediaDesc: 'Play local audio files or synthesized retro tones',
      terminal: 'Terminal',
      terminalShort: 'Terminal',
      terminalDesc: 'Command-line interface for LIMA OS',
      controlpanel: 'Control Panel',
      controlpanelShort: 'Control Panel',
      controlpanelDesc: 'Appearance, language, portfolio data, and system settings',
      aboutMe: 'About Me',
      aboutMeShort: 'About Me',
      aboutMeDesc: 'Creator profile loaded live from GitHub',
      notepad: 'Notepad',
      notepadShort: 'Notepad',
      notepadDesc: 'Plain text notes saved locally in your browser',
      calculator: 'Calculator',
      calculatorShort: 'Calculator',
      calculatorDesc: 'Standard arithmetic calculator with memory',
      settings: 'Display Properties',
      settingsShort: 'Display',
      settingsDesc: 'Wallpapers, desktop themes, clock, and startup options',
      about: 'System Information',
      aboutShort: 'About LIMA',
      aboutDesc: 'System overview, environment readout, and shortcuts',
      recycle: 'Recycle Bin',
      recycleShort: 'Recycle Bin',
      recycleDesc: 'Restore or permanently clear removed draft projects',
    },
    shell: {
      start: 'start',
      searchApps: 'Search apps and projects...',
      noAppMatch: 'No matching applications or projects',
      recentApps: 'Recently Opened',
      clearRecent: 'Clear',
      allApps: 'All Applications',
      quickShortcuts: 'System',
      restart: 'Restart',
      lock: 'Lock',
      showDesktop: 'Show Desktop',
      cascadeWindows: 'Cascade Windows',
      tileWindows: 'Tile Windows',
      arrangeIcons: 'Arrange Icons',
      snapToGrid: 'Snap Icons to Grid',
      nextWallpaper: 'Next Wallpaper',
      displayProperties: 'Display Properties',
      open: 'Open',
      resetIconPosition: 'Reset Icon Position',
      publicView: 'Public Portfolio (Read-Only)',
      draftEditMode: 'Local Draft Edit Mode',
      sessionLocked: 'Session locked. Click your account to return to your desktop.',
      clickToSignIn: 'Click to sign back in',
      skipStartup: 'Skip startup',
      continueLabel: 'Continue',
      welcomeWord: 'welcome',
      languageToggle: 'Switch language',
    },
    projects: {
      newProject: 'New Project',
      importJson: 'Import JSON',
      syncGithub: 'GitHub Sync',
      exportJson: 'Export',
      searchPlaceholder: 'Search projects...',
      back: 'Back',
      allProjects: 'All Projects',
      favorites: 'Favorites',
      withLinks: 'With Links',
      fromGithub: 'From GitHub',
      browse: 'Browse',
      categories: 'Categories',
      allCategories: 'All categories',
      details: 'Details',
      openWindow: 'Open Window',
      openWebsite: 'Open Website',
      openRepository: 'Open Repository',
      edit: 'Edit',
      delete: 'Delete',
      favorite: 'Favorite',
      favorited: 'Favorited',
      noMatches: 'No matching projects',
      readOnlyNotice: 'Public view: global project records are read-only. Manage drafts in Control Panel.',
      draftModeNotice: 'Local draft mode active — changes stay in your browser only and are not secure admin writes.',
      overview: 'Overview',
      description: 'Description',
      technologies: 'Technologies',
      links: 'Links',
      screenshots: 'Screenshots',
      versionHistory: 'Version History',
      downloads: 'Downloadable Files',
      notProvided: 'Not provided yet.',
      noScreenshots: 'No screenshots attached yet.',
      noVersions: 'No version history recorded yet.',
      noDownloads: 'No downloadable files attached yet.',
      publicPortfolio: 'Public portfolio records',
      objects: 'items',
      objectSingular: 'item',
      selected: 'Selected',
      save: 'Save Project',
      cancel: 'Cancel',
      moveToBin: 'Move to Bin',
      confirmMoveToBin: 'Move this draft project to the Recycle Bin? You can restore it later.',
      duplicateSkipped: 'Duplicate skipped',
      importSelected: 'Import Selected',
      alreadyImported: 'Added',
      loadingGithub: 'Loading repositories from GitHub...',
      refresh: 'Refresh',
      selectAllNew: 'Select All New',
      noReposFound: 'No public repositories found.',
    },
    common: {
      close: 'Close',
      minimize: 'Minimize',
      maximize: 'Maximize',
      restore: 'Restore',
      save: 'Save',
      cancel: 'Cancel',
      reset: 'Reset',
      upload: 'Upload',
      download: 'Download',
      delete: 'Delete',
      loading: 'Loading...',
      retry: 'Retry',
      online: 'Online',
      offline: 'Offline',
    },
  },
  uz: {
    apps: {
      projects: 'Mening Loyihalarim',
      projectsShort: 'Loyihalar',
      projectsDesc: 'Portfolio yozuvlarini ko‘rish va oyna sifatida ochish',
      computer: 'Mening Kompyuterim',
      computerShort: 'Kompyuter',
      computerDesc: 'Mahalliy xotira disklari, papkalar va tizim haqida',
      browser: 'Web Explorer',
      browserShort: 'Web Explorer',
      browserDesc: 'Ochiq saytlar, xatcho‘plar va jonli ko‘rinishlar',
      pictures: 'Rasmlarim',
      picturesShort: 'Rasmlar',
      picturesDesc: 'Fon rasmlarini ko‘rish, yuklash va o‘rnatish',
      media: 'Media Pleyer',
      mediaShort: 'Media',
      mediaDesc: 'Mahalliy audio fayllar va sintez qilingan ohanglar',
      terminal: 'Terminal',
      terminalShort: 'Terminal',
      terminalDesc: 'LIMA OS buyruqlar satri interfeysi',
      controlpanel: 'Boshqaruv Paneli',
      controlpanelShort: 'Boshqaruv',
      controlpanelDesc: 'Mavzular, til, portfolio ma’lumotlari va tizim sozlamalari',
      aboutMe: 'Men Haqimda',
      aboutMeShort: 'Men Haqimda',
      aboutMeDesc: 'GitHub profilidan olingan real ma’lumotlar',
      notepad: 'Bloknot',
      notepadShort: 'Bloknot',
      notepadDesc: 'Brauzer xotirasida saqlanadigan oddiy matn qaydlar',
      calculator: 'Kalkulyator',
      calculatorShort: 'Kalkulyator',
      calculatorDesc: 'Xotira tugmalariga ega standart kalkulyator',
      settings: 'Ekran Sozlamalari',
      settingsShort: 'Ekran',
      settingsDesc: 'Fon rasmlari, mavzular, soat va ishga tushirish sozlamalari',
      about: 'Tizim Ma’lumoti',
      aboutShort: 'LIMA Haqida',
      aboutDesc: 'Tizim holati, muhit parametrlari va klaviatura yorliqlari',
      recycle: 'Chiqindilar Qutisi',
      recycleShort: 'Savat',
      recycleDesc: 'O‘chirilgan loyihalarni tiklash yoki butunlay o‘chirish',
    },
    shell: {
      start: 'start',
      searchApps: 'Ilova va loyihalarni qidirish...',
      noAppMatch: 'Mos ilova yoki loyiha topilmadi',
      recentApps: 'Yaqinda Ochilgan',
      clearRecent: 'Tozalash',
      allApps: 'Barcha Ilovalar',
      quickShortcuts: 'Tizim',
      restart: 'Qayta ishga tushirish',
      lock: 'Qulflash',
      showDesktop: 'Ish stolini ko‘rsatish',
      cascadeWindows: 'Oynalarni kaskadlash',
      tileWindows: 'Oynalarni joylashtirish',
      arrangeIcons: 'Belgilar tartibi',
      snapToGrid: 'To‘rga tekislash',
      nextWallpaper: 'Keyingi fon rasmi',
      displayProperties: 'Ekran sozlamalari',
      open: 'Ochish',
      resetIconPosition: 'Joyini tiklash',
      publicView: 'Ochiq Portfolio (Faqat o‘qish)',
      draftEditMode: 'Mahalliy Qoralama Rejimi',
      sessionLocked: 'Sessiya qulflandi. Ish stoliga qaytish uchun hisobingizni bosing.',
      clickToSignIn: 'Qaytib kirish uchun bosing',
      skipStartup: 'O‘tkazib yuborish',
      continueLabel: 'Davom etish',
      welcomeWord: 'xush kelibsiz',
      languageToggle: 'Tilni almashtirish',
    },
    projects: {
      newProject: 'Yangi Loyiha',
      importJson: 'JSON yuklash',
      syncGithub: 'GitHub Sinxron',
      exportJson: 'Eksport',
      searchPlaceholder: 'Loyihalarni qidirish...',
      back: 'Orqaga',
      allProjects: 'Barcha loyihalar',
      favorites: 'Saralanganlar',
      withLinks: 'Havolali',
      fromGithub: 'GitHub’dan',
      browse: 'Ko‘rish',
      categories: 'Bo‘limlar',
      allCategories: 'Barcha bo‘limlar',
      details: 'Tafsilotlar',
      openWindow: 'Oynada ochish',
      openWebsite: 'Saytni ochish',
      openRepository: 'Repozitoriy',
      edit: 'Tahrirlash',
      delete: 'O‘chirish',
      favorite: 'Saralash',
      favorited: 'Saralangan',
      noMatches: 'Mos loyihalar topilmadi',
      readOnlyNotice: 'Ochiq ko‘rinish: asosiy loyihalar faqat o‘qish uchun. Qoralamalarni Boshqaruv Panelida boshqaring.',
      draftModeNotice: 'Mahalliy qoralama rejimi faol — o‘zgarishlar faqat brauzeringizda saqlanadi (xavfsiz admin emas).',
      overview: 'Umumiy',
      description: 'Tavsif',
      technologies: 'Texnologiyalar',
      links: 'Havolalar',
      screenshots: 'Skrinshotlar',
      versionHistory: 'Versiya tarixi',
      downloads: 'Yuklab olish fayllari',
      notProvided: 'Hozircha kiritilmagan.',
      noScreenshots: 'Skrinshotlar hali qo‘shilmagan.',
      noVersions: 'Versiya tarixi hali kiritilmagan.',
      noDownloads: 'Yuklab olinadigan fayllar hali yo‘q.',
      publicPortfolio: 'Ochiq portfolio yozuvlari',
      objects: 'ta element',
      objectSingular: 'ta element',
      selected: 'Tanlangan',
      save: 'Saqlash',
      cancel: 'Bekor qilish',
      moveToBin: 'Savatga o‘tkazish',
      confirmMoveToBin: 'Ushbu qoralama loyihani Chiqindilar qutisiga o‘tkazasizmi? Keyin tiklash mumkin.',
      duplicateSkipped: 'Takroriy o‘tkazib yuborildi',
      importSelected: 'Tanlanganlarni yuklash',
      alreadyImported: 'Qo‘shilgan',
      loadingGithub: 'GitHub repozitoriylari yuklanmoqda...',
      refresh: 'Yangilash',
      selectAllNew: 'Barcha yangilarini tanlash',
      noReposFound: 'Ochiq repozitoriylar topilmadi.',
    },
    common: {
      close: 'Yopish',
      minimize: 'Kichraytirish',
      maximize: 'Kattalashtirish',
      restore: 'Tiklash',
      save: 'Saqlash',
      cancel: 'Bekor qilish',
      reset: 'Tiklash',
      upload: 'Yuklash',
      download: 'Yuklab olish',
      delete: 'O‘chirish',
      loading: 'Yuklanmoqda...',
      retry: 'Qayta urinish',
      online: 'Onlayn',
      offline: 'Oflayn',
    },
  },
};
