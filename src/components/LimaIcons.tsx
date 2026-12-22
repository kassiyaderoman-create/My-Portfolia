import { CoreAppId } from '../types/os';

interface IconProps {
  className?: string;
}

/** Original LIMA OS 4-petal sunlit prism emblem */
export function LimaEmblem({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="lima-tl" x1="4" y1="4" x2="15" y2="15" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FF7A59" />
          <stop offset="1" stopColor="#DC3F22" />
        </linearGradient>
        <linearGradient id="lima-tr" x1="17" y1="4" x2="28" y2="15" gradientUnits="userSpaceOnUse">
          <stop stopColor="#94DF53" />
          <stop offset="1" stopColor="#469D2D" />
        </linearGradient>
        <linearGradient id="lima-bl" x1="4" y1="17" x2="15" y2="28" gradientUnits="userSpaceOnUse">
          <stop stopColor="#58B6FF" />
          <stop offset="1" stopColor="#1B64DA" />
        </linearGradient>
        <linearGradient id="lima-br" x1="17" y1="17" x2="28" y2="28" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFE168" />
          <stop offset="1" stopColor="#E69A12" />
        </linearGradient>
      </defs>
      <path d="M5 7.5C8.2 5.4 11.8 5.2 15 6.8V15H5V7.5Z" fill="url(#lima-tl)" stroke="rgba(255,255,255,0.45)" strokeWidth="0.6" />
      <path d="M17 6.8C20.2 5.2 23.8 5.4 27 7.5V15H17V6.8Z" fill="url(#lima-tr)" stroke="rgba(255,255,255,0.45)" strokeWidth="0.6" />
      <path d="M5 17H15V25.2C11.8 26.8 8.2 26.6 5 24.5V17Z" fill="url(#lima-bl)" stroke="rgba(255,255,255,0.45)" strokeWidth="0.6" />
      <path d="M17 17H27V24.5C23.8 26.6 20.2 26.8 17 25.2V17Z" fill="url(#lima-br)" stroke="rgba(255,255,255,0.45)" strokeWidth="0.6" />
    </svg>
  );
}

export function MyComputerIcon({ className = 'w-10 h-10' }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="mc-case" x1="6" y1="6" x2="40" y2="34" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F5F8FC" />
          <stop offset="1" stopColor="#AEB8C7" />
        </linearGradient>
        <linearGradient id="mc-screen" x1="10" y1="9" x2="38" y2="27" gradientUnits="userSpaceOnUse">
          <stop stopColor="#49A8F6" />
          <stop offset="1" stopColor="#174EA6" />
        </linearGradient>
      </defs>
      <rect x="6" y="34" width="36" height="8" rx="2.5" fill="url(#mc-case)" stroke="#556171" strokeWidth="1.2" />
      <rect x="11" y="37" width="16" height="2" rx="1" fill="#7C8796" />
      <circle cx="35.5" cy="38" r="1.8" fill="#52BA4A" />
      <rect x="8" y="6" width="32" height="25" rx="3" fill="url(#mc-case)" stroke="#556171" strokeWidth="1.2" />
      <rect x="11.5" y="9.5" width="25" height="17" rx="1.2" fill="url(#mc-screen)" stroke="#2F4E78" strokeWidth="1" />
      <path d="M13.5 11.5H27" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" strokeLinecap="round" />
      <rect x="18" y="31" width="12" height="3.5" fill="#9AA4B3" stroke="#556171" strokeWidth="1" />
    </svg>
  );
}

export function ProjectsFolderIcon({ className = 'w-10 h-10' }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="pf-back" x1="6" y1="8" x2="6" y2="38" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F8D264" />
          <stop offset="1" stopColor="#D7991C" />
        </linearGradient>
        <linearGradient id="pf-front" x1="8" y1="16" x2="36" y2="41" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFE589" />
          <stop offset="0.55" stopColor="#F4C041" />
          <stop offset="1" stopColor="#D29018" />
        </linearGradient>
      </defs>
      <path d="M6 12C6 10.34 7.34 9 9 9H18.5L22 13.5H39C40.66 13.5 42 14.84 42 16.5V37C42 38.66 40.66 40 39 40H9C7.34 40 6 38.66 6 37V12Z" fill="url(#pf-back)" stroke="#9A6B0E" strokeWidth="1.2" />
      <rect x="11" y="13" width="26" height="16" rx="1.5" fill="#FFFFFF" stroke="#B6C0CC" strokeWidth="1" />
      <rect x="14" y="16" width="14" height="2" rx="1" fill="#3B82F6" opacity="0.7" />
      <rect x="14" y="20" width="20" height="1.5" rx="0.75" fill="#CBD5E1" />
      <path d="M4.5 21.5C4.5 19.84 5.84 18.5 7.5 18.5H40.5C42.16 18.5 43.5 19.84 43.5 21.5L41.8 37.5C41.62 39.1 40.28 40.3 38.67 40.3H9.33C7.72 40.3 6.38 39.1 6.2 37.5L4.5 21.5Z" fill="url(#pf-front)" stroke="#9A6B0E" strokeWidth="1.2" />
      <path d="M7.5 20H40.5" stroke="rgba(255,255,255,0.75)" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function BrowserIcon({ className = 'w-10 h-10' }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="br-globe" cx="0.35" cy="0.3" r="0.75">
          <stop stopColor="#85D7FF" />
          <stop offset="0.58" stopColor="#2681E8" />
          <stop offset="1" stopColor="#12429A" />
        </radialGradient>
      </defs>
      <circle cx="24" cy="24" r="16.5" fill="url(#br-globe)" stroke="#0F357A" strokeWidth="1.3" />
      <ellipse cx="24" cy="24" rx="7.5" ry="16" stroke="rgba(255,255,255,0.55)" strokeWidth="1.1" />
      <path d="M8.5 19H39.5M8.5 29H39.5" stroke="rgba(255,255,255,0.48)" strokeWidth="1.1" />
      <ellipse cx="24" cy="24" rx="20" ry="6.5" stroke="#FFE06B" strokeWidth="2.4" transform="rotate(-24 24 24)" />
    </svg>
  );
}

export function PicturesIcon({ className = 'w-10 h-10' }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="10" width="32" height="25" rx="2.5" fill="#F8FAFC" stroke="#5A6B82" strokeWidth="1.2" transform="rotate(-6 22 22)" />
      <rect x="10" y="13" width="32" height="25" rx="2.5" fill="#FFFFFF" stroke="#4F6580" strokeWidth="1.2" />
      <rect x="13" y="16" width="26" height="19" rx="1" fill="#63BEFA" />
      <circle cx="32" cy="21.5" r="3" fill="#FFE06B" />
      <path d="M13 31L20 23.5L26 29.5L31 25L39 32.5V35H13V31Z" fill="#4BA13A" />
      <path d="M13 32L20 26L28 35H13V32Z" fill="#327A26" />
    </svg>
  );
}

export function MediaPlayerIcon({ className = 'w-10 h-10' }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="mp-orb" cx="0.35" cy="0.3" r="0.72">
          <stop stopColor="#FFAE63" />
          <stop offset="0.55" stopColor="#EC6E28" />
          <stop offset="1" stopColor="#A63512" />
        </radialGradient>
      </defs>
      <circle cx="24" cy="24" r="17.5" fill="url(#mp-orb)" stroke="#75250B" strokeWidth="1.3" />
      <circle cx="24" cy="24" r="12" fill="#FFFFFF" opacity="0.18" />
      <path d="M19.5 15.5L33 24L19.5 32.5V15.5Z" fill="#FFFFFF" stroke="#9A3615" strokeWidth="0.9" strokeLinejoin="round" />
    </svg>
  );
}

export function TerminalIcon({ className = 'w-10 h-10' }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="9" width="36" height="30" rx="3" fill="#182230" stroke="#4F5E73" strokeWidth="1.4" />
      <rect x="7" y="10" width="34" height="6" rx="2" fill="#2A65C7" />
      <path d="M13 22L19 26.5L13 31" stroke="#85E875" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="22" y1="31" x2="31" y2="31" stroke="#E2E8F0" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function ControlPanelIcon({ className = 'w-10 h-10' }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="9" width="36" height="30" rx="3.5" fill="#F1F4F8" stroke="#536275" strokeWidth="1.3" />
      <rect x="7" y="10" width="34" height="6" rx="2.5" fill="#3B79D9" />
      {[21, 28, 34].map((y, idx) => (
        <g key={y}>
          <line x1="12" y1={y} x2="36" y2={y} stroke="#94A3B8" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx={idx === 0 ? 19 : idx === 1 ? 30 : 23} cy={y} r="3.4" fill="#FFFFFF" stroke="#2D66C4" strokeWidth="1.8" />
        </g>
      ))}
    </svg>
  );
}

export function AboutMeIcon({ className = 'w-10 h-10' }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="am-bg" x1="8" y1="6" x2="40" y2="42" gradientUnits="userSpaceOnUse">
          <stop stopColor="#8FD05A" />
          <stop offset="1" stopColor="#3B8A2A" />
        </linearGradient>
      </defs>
      <rect x="7" y="7" width="34" height="34" rx="6" fill="url(#am-bg)" stroke="#29611E" strokeWidth="1.3" />
      <circle cx="24" cy="19.5" r="6.5" fill="#FFFFFF" />
      <path d="M13 35.5C13 29.8 17.8 27 24 27C30.2 27 35 29.8 35 35.5V37H13V35.5Z" fill="#FFFFFF" />
    </svg>
  );
}

export function DisplayIcon({ className = 'w-10 h-10' }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="disp-screen" x1="8" y1="8" x2="40" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2687EC" />
          <stop offset="0.58" stopColor="#65BEFA" />
          <stop offset="0.6" stopColor="#63AE39" />
          <stop offset="1" stopColor="#3B7A21" />
        </linearGradient>
        <linearGradient id="disp-bezel" x1="5" y1="6" x2="5" y2="34" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F5F7FA" />
          <stop offset="1" stopColor="#B8C1CE" />
        </linearGradient>
      </defs>
      <rect x="19" y="34" width="10" height="5" fill="#9AA4B2" stroke="#5A6473" strokeWidth="1" />
      <rect x="13" y="38.5" width="22" height="4" rx="1.8" fill="url(#disp-bezel)" stroke="#5A6473" strokeWidth="1.1" />
      <rect x="5" y="6" width="38" height="28" rx="3" fill="url(#disp-bezel)" stroke="#5A6473" strokeWidth="1.2" />
      <rect x="8.5" y="9.5" width="31" height="20.5" rx="1" fill="url(#disp-screen)" stroke="#3B5C82" strokeWidth="1" />
      <ellipse cx="18" cy="14" rx="7" ry="2.2" fill="rgba(255,255,255,0.45)" />
      <rect x="21" y="31" width="6" height="1.5" rx="0.75" fill="#469D2D" />
    </svg>
  );
}

export function NotepadIcon({ className = 'w-10 h-10' }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect x="9" y="9" width="28" height="33" rx="2.5" fill="#FFFFFF" stroke="#547194" strokeWidth="1.2" />
      <path d="M9 11.5C9 10.12 10.12 9 11.5 9H34.5C35.88 9 37 10.12 37 11.5V15H9V11.5Z" fill="#4F89D4" />
      {[13, 18, 23, 28, 33].map((cx) => (
        <rect key={cx} x={cx} y="5.5" width="2.4" height="6.5" rx="1.2" fill="#DCE4EE" stroke="#4D5F75" strokeWidth="0.9" />
      ))}
      <line x1="14" y1="21" x2="31" y2="21" stroke="#8FA8C8" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="14" y1="26" x2="29" y2="26" stroke="#8FA8C8" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="14" y1="31" x2="32" y2="31" stroke="#8FA8C8" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M38 18L42.5 22.5L29 36L23.5 37L24.5 31.5L38 18Z" fill="#F6C543" stroke="#8F6310" strokeWidth="1" />
      <path d="M38 18L42.5 22.5L40 25L35.5 20.5L38 18Z" fill="#EB6C5A" />
    </svg>
  );
}

export function CalculatorIcon({ className = 'w-10 h-10' }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect x="9" y="5" width="30" height="38" rx="3.5" fill="#DCE3EC" stroke="#4F5A69" strokeWidth="1.3" />
      <rect x="13" y="9" width="22" height="8.5" rx="1.2" fill="#D5E8D0" stroke="#536B4E" strokeWidth="1" />
      <line x1="25" y1="13.5" x2="32" y2="13.5" stroke="#284222" strokeWidth="1.6" strokeLinecap="round" />
      {[21.5, 27.5, 33.5].map((y) =>
        [13.5, 21, 28.5].map((x) => (
          <rect key={`${x}-${y}`} x={x} y={y} width="5" height="4" rx="0.9" fill={x === 28.5 ? '#5D92DB' : '#FFFFFF'} stroke="#596575" strokeWidth="0.9" />
        )),
      )}
    </svg>
  );
}

export function SystemInfoIcon({ className = 'w-10 h-10' }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="info-orb" cx="0.35" cy="0.3" r="0.72">
          <stop stopColor="#72C6FF" />
          <stop offset="0.6" stopColor="#2673DD" />
          <stop offset="1" stopColor="#124094" />
        </radialGradient>
      </defs>
      <circle cx="24" cy="24" r="18" fill="url(#info-orb)" stroke="#0D3173" strokeWidth="1.4" />
      <ellipse cx="19" cy="14" rx="7" ry="3.2" fill="rgba(255,255,255,0.38)" transform="rotate(-18 19 14)" />
      <circle cx="24" cy="15.5" r="2.7" fill="#FFFFFF" />
      <rect x="21.3" y="21" width="5.4" height="13.5" rx="2.2" fill="#FFFFFF" />
    </svg>
  );
}

export function RecycleBinIcon({ className = 'w-10 h-10', hasItems = false }: IconProps & { hasItems?: boolean }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      {hasItems && (
        <g>
          <path d="M16 11L21 7L26 12L21 15L16 11Z" fill="#FFFFFF" stroke="#7A8EA3" strokeWidth="0.9" />
          <path d="M24 12L30 8L34 13L27 16L24 12Z" fill="#F4F6F9" stroke="#7A8EA3" strokeWidth="0.9" />
        </g>
      )}
      <path d="M11 14H37L34.2 40.5C34.05 41.9 32.87 43 31.46 43H16.54C15.13 43 13.95 41.9 13.8 40.5L11 14Z" fill="#C9E1F6" stroke="#486C91" strokeWidth="1.2" />
      <ellipse cx="24" cy="14" rx="13" ry="3.2" fill="#F4F9FD" stroke="#486C91" strokeWidth="1.2" />
      <path d="M18 22V36M24 21V37M30 22V36" stroke="#5D87B2" strokeWidth="1.3" strokeLinecap="round" opacity="0.65" />
    </svg>
  );
}

export function AppIcon({
  appId,
  className = 'w-10 h-10',
  hasRecycleItems = false,
}: {
  appId: CoreAppId | 'projectDetail';
  className?: string;
  hasRecycleItems?: boolean;
}) {
  switch (appId) {
    case 'computer':
      return <MyComputerIcon className={className} />;
    case 'projects':
    case 'projectDetail':
      return <ProjectsFolderIcon className={className} />;
    case 'browser':
      return <BrowserIcon className={className} />;
    case 'pictures':
      return <PicturesIcon className={className} />;
    case 'media':
      return <MediaPlayerIcon className={className} />;
    case 'terminal':
      return <TerminalIcon className={className} />;
    case 'controlpanel':
      return <ControlPanelIcon className={className} />;
    case 'aboutMe':
      return <AboutMeIcon className={className} />;
    case 'settings':
      return <DisplayIcon className={className} />;
    case 'notepad':
      return <NotepadIcon className={className} />;
    case 'calculator':
      return <CalculatorIcon className={className} />;
    case 'about':
      return <SystemInfoIcon className={className} />;
    case 'recycle':
      return <RecycleBinIcon className={className} hasItems={hasRecycleItems} />;
  }
}
