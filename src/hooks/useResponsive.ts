import { useSyncExternalStore } from "react";

/** A phone, upright or sideways (then it is wide, but very low). */
export const isPhone = () => window.innerWidth < 768 || window.innerHeight < 480;
const isWide = () => window.innerWidth > window.innerHeight;

const onResize = (tell: () => void) => {
  window.addEventListener("resize", tell);
  return () => window.removeEventListener("resize", tell);
};

export function useResponsive() {
  return { isMobile: useSyncExternalStore(onResize, isPhone), isLandscape: useSyncExternalStore(onResize, isWide) };
}
