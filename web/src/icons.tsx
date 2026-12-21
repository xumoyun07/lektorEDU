import type { ReactNode, SVGProps } from 'react';

function Svg({ children, ...props }: SVGProps<SVGSVGElement> & { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className="icon" {...props}>
      {children}
    </svg>
  );
}
type IconProps = SVGProps<SVGSVGElement>;

export function IconList(props: IconProps) {
  return <Svg {...props}><path d="M8 6h13M8 12h13M8 18h13" /><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01" /></Svg>;
}
export function IconPlus(props: IconProps) {
  return <Svg {...props}><path d="M12 5v14M5 12h14" /></Svg>;
}
export function IconHelp(props: IconProps) {
  return <Svg {...props}><circle cx="12" cy="12" r="9" /><path d="M9.2 9.1a2.9 2.9 0 1 1 4.4 2.5c-.9.5-1.6 1.1-1.6 2.1M12 17h.01" /></Svg>;
}
export function IconSettings(props: IconProps) {
  return <Svg {...props}><path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h13" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="12" r="2" /><circle cx="19" cy="17" r="2" /></Svg>;
}
export function IconShield(props: IconProps) {
  return <Svg {...props}><path d="M12 3l7 3v5c0 4.4-2.9 8.4-7 10-4.1-1.6-7-5.6-7-10V6l7-3z" /><path d="M9 12l2 2 4-4" /></Svg>;
}
export function IconCheck(props: IconProps) {
  return <Svg {...props}><path d="M5 12.5l4.5 4.5L19 7.5" /></Svg>;
}
export function IconX(props: IconProps) {
  return <Svg {...props}><path d="M6 6l12 12M18 6L6 18" /></Svg>;
}
export function IconArrowRight(props: IconProps) {
  return <Svg {...props}><path d="M5 12h14M13 6l6 6-6 6" /></Svg>;
}
export function IconDownload(props: IconProps) {
  return <Svg {...props}><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></Svg>;
}
export function IconLink(props: IconProps) {
  return <Svg {...props}><path d="M10 13a5 5 0 0 0 7.1 0l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1" /><path d="M14 11a5 5 0 0 0-7.1 0l-2 2a5 5 0 0 0 7.1 7.1l1.1-1.1" /></Svg>;
}
export function IconTrash(props: IconProps) {
  return <Svg {...props}><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13M10 11v6M14 11v6" /></Svg>;
}

