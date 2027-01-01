import type { ReactNode, SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function base({ size = 18, ...props }: IconProps) {
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    ...props,
  };
}

export function IconSearch(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.2-3.2" />
    </svg>
  );
}

export function IconX(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export function IconMenu(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

export function IconHome(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 10.5 12 4l8 6.5V20H4v-9.5Z" />
      <path d="M9.5 20v-6h5v6" />
    </svg>
  );
}

export function IconSwords(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M14.5 4H20v5.5L10 19.5 4.5 14 14.5 4Z" />
      <path d="m4 4 6 6M14 14l6 6M3 21l3-3M18 21l-3-3" />
    </svg>
  );
}

export function IconShield(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3 20 6v6c0 4.5-3.2 7.6-8 9-4.8-1.4-8-4.5-8-9V6l8-3Z" />
      <path d="m9 12 2.2 2.2L15.5 10" />
    </svg>
  );
}

export function IconCalendar(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M8 3v4M16 3v4M3.5 10h17" />
      <path d="M8 14h3M13 14h3M8 17h3" />
    </svg>
  );
}

export function IconFlask(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M9 3h6M10 3v6l-5.2 9.6A2 2 0 0 0 6.5 21h11a2 2 0 0 0 1.7-3.4L14 9V3" />
      <path d="M7.5 15h9" />
      <circle cx="11" cy="17.5" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconList(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M8 6h12M8 12h12M8 18h12" />
      <path d="M4 6h.01M4 12h.01M4 18h.01" strokeWidth="2.4" />
    </svg>
  );
}

export function IconYoutube(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
      <path d="m10 9 5 3-5 3V9Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconFacebook(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M14.5 8.5h2.2V5.4h-2.6c-2.5 0-4 1.6-4 4.2V12H7.6v3.1H10V21h3.3v-5.9h2.5l.5-3.1h-3v-2c0-1 .5-1.5 1.2-1.5Z" />
    </svg>
  );
}

export function IconChat(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7A2.5 2.5 0 0 1 17.5 16H11l-4.5 3.5V16H6.5A2.5 2.5 0 0 1 4 13.5v-7Z" />
      <path d="M8.5 9h7M8.5 12h4.5" />
    </svg>
  );
}

export function IconArrowRight(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function IconArrowLeft(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  );
}

export function IconChevronDown(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function IconChevronRight(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

export function IconPlus(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function IconTrash(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4L18 7" />
      <path d="M10 11v5M14 11v5" />
    </svg>
  );
}

export function IconDownload(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 4v11M7.5 11 12 15.5 16.5 11M5 20h14" />
    </svg>
  );
}

export function IconUpload(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 16V5M7.5 9.5 12 5l4.5 4.5M5 20h14" />
    </svg>
  );
}

export function IconSave(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5 4h11l3 3v13H5V4Z" />
      <path d="M8 4v5h7V4M8 20v-6h8v6" />
    </svg>
  );
}

export function IconSparkles(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3.5 13.8 9 19 10.8 13.8 12.6 12 18l-1.8-5.4L5 10.8 10.2 9 12 3.5Z" />
      <path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" />
    </svg>
  );
}

export function IconClock(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}

export function IconCheck(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

export function IconSort(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M8 5v14M4.5 8.5 8 5l3.5 3.5M16 19V5M12.5 15.5 16 19l3.5-3.5" />
    </svg>
  );
}

export function IconInfo(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5M12 7.6h.01" strokeWidth="2.2" />
    </svg>
  );
}

export function IconTrophy(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" />
      <path d="M8 5H5v2a3 3 0 0 0 3 3M16 5h3v2a3 3 0 0 1-3 3M12 13v4M8.5 20h7M9.5 17h5" />
    </svg>
  );
}

export function IconAsterisk(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 4v16M5.2 8l13.6 8M18.8 8 5.2 16" />
    </svg>
  );
}

export function IconSword(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M21 3 15 5 7.5 12.5l4 4L19 9l2-6Z" />
      <path d="m7.5 12.5-3 3 4 4 3-3M5 19l-2 2M9 11l4 4" />
    </svg>
  );
}

export function IconDagger(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M20.5 3.5 18 9.5l-6.5 6.5-3.5-3.5L14.5 6l6-2.5Z" />
      <path d="m8 16-3 3M6 13l5 5" />
    </svg>
  );
}

export function IconCrystal(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 2.5 18.5 9 12 21.5 5.5 9 12 2.5Z" />
      <path d="M5.5 9h13M12 2.5 9 9l3 12.5L15 9l-3-6.5Z" />
    </svg>
  );
}

export function IconCrown(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 18h16M4 18l-1.2-9 5.2 4L12 5l4 8 5.2-4L20 18" />
    </svg>
  );
}

export function IconGem(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M7 4h10l4 6-9 10L3 10l4-6Z" />
      <path d="M3 10h18M9 4l3 16M15 4l-3 16" />
    </svg>
  );
}

export function IconBow(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5 4c7 3 11 7 14 14" />
      <path d="M5 4 19 18" />
      <path d="M3 20 20 4" />
      <path d="M14 4h6v6" />
    </svg>
  );
}

const ATTRIBUTE_HEX_PATH = 'M12 1.75 20.6 6.63v10.74L12 22.25 3.4 17.37V6.63L12 1.75Z';
const ATTRIBUTE_HEX_BEVEL_PATH = 'M12 3.35 19.15 7.53v8.94L12 20.65 4.85 16.47V7.53L12 3.35Z';

function AttributeEmblem({
  fill,
  children,
  size = 22,
  ...props
}: IconProps & { fill: string; children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <path
        d={ATTRIBUTE_HEX_PATH}
        fill={fill}
        stroke="#D9C7A3"
        strokeWidth={1.2}
        strokeLinejoin="round"
      />
      <path
        d={ATTRIBUTE_HEX_BEVEL_PATH}
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity={0.18}
        strokeWidth={0.6}
      />
      {children}
    </svg>
  );
}

export function IconStrength(props: IconProps) {
  return (
    <AttributeEmblem {...props} fill="#9C2A24" data-icon="attribute-strength">
      <g transform="translate(12 12) rotate(45) scale(0.9) translate(-12 -12)" fill="#FFFFFF">
        <rect x="11.1" y="4.0" width="1.8" height="15.4" rx="0.9" />
        <path d="M12.6 4.4C15.6 4.0 18.4 5.7 19.4 8.8 19.6 9.4 19.5 10.0 19.2 10.5 17.0 9.2 14.7 8.9 12.6 9.5Z" />
        <path d="M11.3 5.6C9.9 5.8 8.7 6.7 8.0 8.1 9.2 7.8 10.3 7.9 11.3 8.4Z" />
      </g>
    </AttributeEmblem>
  );
}

export function IconAgility(props: IconProps) {
  return (
    <AttributeEmblem {...props} fill="#3A7D38" data-icon="attribute-agility">
      <g fill="#FFFFFF">
        <path d="M9.8 4.9H12.4C12.8 4.9 13.0 5.2 13.0 5.5V10.8C13.0 12.0 13.5 13.0 14.4 13.6L17.3 14.8C18.2 15.1 18.7 15.9 18.7 16.8V17.5C18.7 17.8 18.5 18.0 18.2 18.0H8.9C8.5 18.0 8.2 17.7 8.2 17.3V11.9C8.2 11.4 8.4 10.9 8.8 10.5L9.3 10.0V5.4C9.3 5.1 9.5 4.9 9.8 4.9Z" />
        <rect x="4.8" y="7.9" width="2.2" height="1.2" rx="0.6" />
        <rect x="4.5" y="11.0" width="2.6" height="1.2" rx="0.6" />
        <rect x="4.8" y="14.1" width="2.1" height="1.2" rx="0.6" />
      </g>
    </AttributeEmblem>
  );
}

export function IconIntelligence(props: IconProps) {
  return (
    <AttributeEmblem {...props} fill="#264E86" data-icon="attribute-intelligence">
      <g
        transform="translate(12 12) rotate(45) scale(0.88) translate(-12 -12)"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M11.2 20.0V12.2C11.2 10.4 12.9 9.8 14.1 8.6 15.6 7.2 15.5 4.6 13.7 3.7 11.7 2.7 9.2 3.7 8.4 5.8 8.1 6.6 8.1 7.4 8.4 8.1" />
      </g>
    </AttributeEmblem>
  );
}

function FormationIcon({
  activeIndex,
  ...props
}: IconProps & { activeIndex: 0 | 1 | 2 }) {
  return (
    <svg {...base(props)}>
      {([0, 1, 2] as const).map((index) => (
        <rect
          key={index}
          x={2.5 + index * 7}
          y={7}
          width={5}
          height={10}
          rx={1.6}
          fill={index === activeIndex ? 'currentColor' : 'none'}
        />
      ))}
    </svg>
  );
}

export function IconFormationFront(props: IconProps) {
  return <FormationIcon {...props} activeIndex={2} data-icon="formation-front" />;
}

export function IconFormationMid(props: IconProps) {
  return <FormationIcon {...props} activeIndex={1} data-icon="formation-mid" />;
}

export function IconFormationBack(props: IconProps) {
  return <FormationIcon {...props} activeIndex={0} data-icon="formation-back" />;
}

export function IconSun(props: IconProps) {
  return (
    <svg {...base(props)} data-icon="sun">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" />
    </svg>
  );
}

export function IconMoon(props: IconProps) {
  return (
    <svg {...base(props)} data-icon="moon">
      <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a.4.4 0 0 0-.5-.5A9.5 9.5 0 1 0 21 15a.4.4 0 0 0-.5-.8Z" />
    </svg>
  );
}

export function IconStar(props: IconProps) {
  return (
    <svg {...base(props)} data-icon="star">
      <path
        d="M12 2.6l2.86 5.8 6.4.93-4.63 4.51 1.09 6.37L12 17.2l-5.72 3.01 1.09-6.37L2.74 9.33l6.4-.93L12 2.6Z"
        fill="currentColor"
        stroke="none"
      />
    </svg>
  );
}

export function IconPodium(props: IconProps) {
  return (
    <svg {...base(props)} data-icon="podium">
      <path
        d="M12 2.4l.85 1.72 1.9.28-1.37 1.34.32 1.9L12 6.72l-1.7.92.32-1.9-1.37-1.34 1.9-.28L12 2.4Z"
        fill="currentColor"
        stroke="none"
      />
      <rect x="3.4" y="11" width="4.6" height="9.8" rx="1.25" />
      <rect x="9.7" y="8" width="4.6" height="12.8" rx="1.25" />
      <rect x="16" y="14" width="4.6" height="6.8" rx="1.25" />
    </svg>
  );
}

export function IconBook(props: IconProps) {
  return (
    <svg {...base(props)} data-icon="book">
      <path d="M12 6.6C10.2 5.3 7.8 4.7 4.5 4.9v13c3.3-.2 5.7.4 7.5 1.7 1.8-1.3 4.2-1.9 7.5-1.7v-13c-3.3-.2-5.7.4-7.5 1.7Z" />
      <path d="M12 6.6v13" />
      <path d="M7.2 8.6c1.2 0 2.3.2 3.2.6M16.8 8.6c-1.2 0-2.3.2-3.2.6" />
    </svg>
  );
}

export function IconTicket(props: IconProps) {
  return (
    <svg {...base(props)} data-icon="ticket">
      <path d="M4 8.2A2.2 2.2 0 0 1 6.2 6h11.6A2.2 2.2 0 0 1 20 8.2v1.3a2.5 2.5 0 0 0 0 5v1.3a2.2 2.2 0 0 1-2.2 2.2H6.2A2.2 2.2 0 0 1 4 15.8v-1.3a2.5 2.5 0 0 0 0-5V8.2Z" />
      <path d="M14 8.5v1.4M14 11.3v1.4M14 14.1v1.4" />
    </svg>
  );
}

export function IconCopy(props: IconProps) {
  return (
    <svg {...base(props)} data-icon="copy">
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5" />
    </svg>
  );
}

export function IconCalculator(props: IconProps) {
  return (
    <svg {...base(props)} data-icon="calculator">
      <rect x="5" y="3" width="14" height="18" rx="2.2" />
      <path d="M8.5 7.2h7" />
      <path d="M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.4h.01M12 14.4h.01M15.5 14.4h.01M8.5 17.8h.01M12 17.8h.01M15.5 17.8h.01" />
    </svg>
  );
}
