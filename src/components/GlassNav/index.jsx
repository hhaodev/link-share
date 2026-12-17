import { Boxes, Link2, Package } from "lucide-react";
import { motion } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";
import { useDeviceInfo } from "../../hooks/useDeviceInfo";
import AccountBar from "../AccountBar";
import GlassSurface from "../GlassSurface";
import "./index.css";

const tabs = [
  { key: "linksharing", label: "", icon: Link2 },
  { key: "packagetracker", label: "", icon: Package },
  { key: "packagespace", label: "", icon: Boxes },
];

export default function LiquidGlassNav({
  activeTab,
  onTabChange,
  layout = "horizontal",
}) {
  const { isMobileView } = useDeviceInfo();
  const navRef = useRef(null);
  const buttonRefs = useRef({});
  const [indicator, setIndicator] = useState(null);

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;

    let raf = 0;

    const updateIndicator = () => {
      cancelAnimationFrame(raf);

      raf = requestAnimationFrame(() => {
        const button = buttonRefs.current[activeTab];
        if (!button || !nav) return;

        const navRect = nav.getBoundingClientRect();
        const buttonRect = button.getBoundingClientRect();

        const next = {
          x: buttonRect.left - navRect.left,
          y: buttonRect.top - navRect.top,
          width: buttonRect.width,
          height: buttonRect.height,
        };

        setIndicator((previous) => {
          if (
            previous &&
            Math.abs(previous.x - next.x) < 0.1 &&
            Math.abs(previous.y - next.y) < 0.1 &&
            Math.abs(previous.width - next.width) < 0.1 &&
            Math.abs(previous.height - next.height) < 0.1
          ) {
            return previous;
          }

          return next;
        });
      });
    };

    updateIndicator();

    const observer = new ResizeObserver(updateIndicator);
    observer.observe(nav);

    Object.values(buttonRefs.current).forEach((button) => {
      if (button) observer.observe(button);
    });

    window.addEventListener("resize", updateIndicator);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("resize", updateIndicator);
    };
  }, [activeTab, layout, isMobileView]);

  const Wrapper = GlassSurface;

  return (
    <Wrapper>
      <nav ref={navRef} className={`liquid-nav liquid-nav--${layout}`}>
        {indicator && (
          <motion.span
            className="liquid-nav__capsule"
            initial={false}
            animate={{
              x: indicator.x,
              y: indicator.y,
              width: indicator.width,
              height: indicator.height,
            }}
            transition={{
              type: "spring",
              stiffness: 260,
              damping: 26,
              mass: 0.8,
            }}
          />
        )}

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
                <Icon size={26} />
                {isMobileView && (
                  <span className="liquid-nav__label">{tab.label}</span>
                )}
              </span>
            </button>
          );
        })}

        <div className={`liquid-nav__item`}>
          <span className="liquid-nav__content">
            <AccountBar />
          </span>
        </div>
      </nav>
    </Wrapper>
  );
}
