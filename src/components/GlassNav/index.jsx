import { useLayoutEffect, useRef, useState } from "react";
import { Boxes, Link2, Package } from "lucide-react";
import { motion } from "motion/react";
import GlassSurface from "../GlassSurface";
import "./index.css";
import { useDeviceInfo } from "../../hooks/useDeviceInfo";

const tabs = [
  { key: "linksharing", label: "Link Sharing", icon: Link2 },
  { key: "packagetracker", label: "Package Tracker", icon: Package },
  { key: "packagespace", label: "Package Space", icon: Boxes },
];

export default function LiquidGlassNav({
  activeTab,
  onTabChange,
  layout = "horizontal",
}) {
  const { isMobileView } = useDeviceInfo();
  const navRef = useRef(null);
  const buttonRefs = useRef({});
  const [indicator, setIndicator] = useState({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    ready: false,
  });

  useLayoutEffect(() => {
    const updateIndicator = () => {
      const button = buttonRefs.current[activeTab];

      if (!button) return;

      setIndicator({
        x: button.offsetLeft,
        y: button.offsetTop,
        width: button.offsetWidth,
        height: button.offsetHeight,
        ready: true,
      });
    };

    updateIndicator();

    const observer = new ResizeObserver(updateIndicator);

    if (navRef.current) observer.observe(navRef.current);

    Object.values(buttonRefs.current).forEach((button) => {
      if (button) observer.observe(button);
    });

    window.addEventListener("resize", updateIndicator);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateIndicator);
    };
  }, [activeTab, layout, isMobileView]);

  return (
    <GlassSurface
      width={isMobileView ? "calc(100% - 30px)" : "fit-content"}
      blur={2}
      displace={0}
    >
      <nav ref={navRef} className={`liquid-nav liquid-nav--${layout}`}>
        <motion.span
          className="liquid-nav__capsule"
          initial={false}
          animate={{
            x: indicator.x,
            y: indicator.y,
            width: indicator.width,
            height: indicator.height,
            opacity: 1,
          }}
          transition={{
            type: "spring",
            stiffness: 450,
            damping: 35,
            mass: 0.8,
          }}
        />

        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;

          return (
            <button
              key={tab.key}
              ref={(el) => {
                buttonRefs.current[tab.key] = el;
              }}
              type="button"
              className={`liquid-nav__item ${
                active ? "liquid-nav__item--active" : ""
              }`}
              aria-current={active ? "page" : undefined}
              onClick={() => onTabChange(tab.key)}
            >
              <span className="liquid-nav__content">
                <Icon size={24} />
                {isMobileView && (
                  <span className="liquid-nav__label">{tab.label}</span>
                )}
              </span>
            </button>
          );
        })}
      </nav>
    </GlassSurface>
  );
}
