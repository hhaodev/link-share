import { Boxes, Link2, Package } from "lucide-react";
import { LayoutGroup, motion } from "motion/react";
import GlassSurface from "../GlassSurface";
import "./index.css";
import { useDeviceInfo } from "../../hooks/useDeviceInfo";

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
  return (
    <GlassSurface
      width={isMobileView ? "calc(100% - 30px)" : "fit-content"}
      blur={60}
    >
      <LayoutGroup id="liquid-navigation">
        <nav className={`liquid-nav liquid-nav--${layout}`}>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;

            return (
              <button
                key={tab.key}
                type="button"
                className={`liquid-nav__item ${
                  active ? "liquid-nav__item--active" : ""
                }`}
                aria-current={active ? "page" : undefined}
                onClick={() => onTabChange(tab.key)}
              >
                {active && (
                  <motion.span
                    layoutId="liquid-nav-capsule"
                    className="liquid-nav__capsule"
                    transition={{
                      layout: {
                        type: "spring",
                        stiffness: 450,
                        damping: 35,
                        mass: 0.8,
                      },
                    }}
                  />
                )}

                <span className="liquid-nav__content">
                  <Icon size={24} />
                  <span className="liquid-nav__label">{tab.label}</span>
                </span>
              </button>
            );
          })}
        </nav>
      </LayoutGroup>
    </GlassSurface>
  );
}
