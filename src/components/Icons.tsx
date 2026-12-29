import type { SVGProps } from 'react';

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

export function IconFist(props: IconProps) {
  return (
    <svg {...base(props)} data-icon="fist">
      <path d="M7 12.2V8.8a1.5 1.5 0 0 1 3 0v1.4" />
      <path d="M10 10.2V7.2a1.5 1.5 0 0 1 3 0v3" />
      <path d="M13 10.2V7.7a1.5 1.5 0 0 1 3 0v2.5" />
      <path d="M16 10.2V9a1.5 1.5 0 0 1 3 0v6.1c0 3.2-2.3 5.7-5.6 5.7h-.9c-1.6 0-3.1-.6-4.2-1.8l-3.3-3.6a1.6 1.6 0 0 1 2.3-2.2L7 13.5" />
      <path d="M10 13.5v2M13 13.5v2M16 13.5v2" />
    </svg>
  );
}

export function IconWingedFoot(props: IconProps) {
  return (
    <svg {...base(props)} data-icon="winged-foot">
      <path d="M6.5 14.5h8.2c1.1 0 2.2-.4 3-1.2l3-3c.9-.9.3-2.4-1-2.4h-4.1l-1.9-2.2a2 2 0 0 0-1.5-.7H7.6A2.1 2.1 0 0 0 5.5 7.1v7.4" />
      <path d="M5.5 17.5h11" />
      <path d="M5.2 8.4C3.9 7.6 2.5 7.5 1.4 8c1 .2 1.8.6 2.5 1.2M5.2 10.8c-1.3-.6-2.6-.5-3.6 0 1 .2 1.8.6 2.4 1.1" />
    </svg>
  );
}

export function IconArcaneOrb(props: IconProps) {
  return (
    <svg {...base(props)} data-icon="arcane-orb">
      <circle cx="12" cy="13" r="5.3" />
      <path d="M9.6 13c.8-.7 1.6-.7 2.4 0s1.6.7 2.4 0" />
      <path d="M12 3v2.2M5.8 5.2 7.3 6.7M18.2 5.2l-1.5 1.5M3 12.5h2.1M18.9 12.5H21" />
      <path d="M12 18.6v1.9M9.7 20h4.6" />
    </svg>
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
