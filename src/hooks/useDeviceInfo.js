import { useEffect, useState } from "react";

export function useDeviceInfo() {
  const [deviceInfo, setDeviceInfo] = useState(() => getDeviceInfo());

  useEffect(() => {
    const queries = [
      window.matchMedia("(max-width: 768px)"),
      window.matchMedia("(pointer: coarse)"),
      window.matchMedia("(hover: hover)"),
      window.matchMedia("(orientation: portrait)"),
      window.matchMedia("(display-mode: standalone)"),
    ];

    const update = () => {
      setDeviceInfo(getDeviceInfo());
    };

    queries.forEach((query) => {
      query.addEventListener("change", update);
    });

    window.addEventListener("resize", update);

    return () => {
      queries.forEach((query) => {
        query.removeEventListener("change", update);
      });

      window.removeEventListener("resize", update);
    };
  }, []);

  return deviceInfo;
}

function getDeviceInfo() {
  const width = window.innerWidth;
  const height = window.innerHeight;

  const isMobileView = window.matchMedia("(max-width: 768px)").matches;
  const isTouchDevice = window.matchMedia("(pointer: coarse)").matches;
  const canHover = window.matchMedia("(hover: hover)").matches;
  const isPortrait = window.matchMedia("(orientation: portrait)").matches;
  const isStandaloneApp =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  const isIOS =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  const isMacOS = /Macintosh|Mac OS X/i.test(navigator.userAgent) && !isIOS;

  const isAppleDevice = isIOS || isMacOS;

  const isAndroid = /Android/i.test(navigator.userAgent);

  return {
    // Viewport
    width,
    height,

    // Responsive
    isMobileView,
    isTabletView: width > 768 && width <= 1024,
    isDesktopView: width > 1024,

    // Input capabilities
    isTouchDevice,
    canHover,
    isMouseDevice: window.matchMedia("(pointer: fine)").matches,

    // Orientation
    isPortrait,
    isLandscape: !isPortrait,

    // Operating system
    isAppleDevice,
    isIOS,
    isMacOS,
    isAndroid,

    isStandaloneApp,

    // Device category (ước lượng)
    isMobileDevice: isIOS || isAndroid,
  };
}
