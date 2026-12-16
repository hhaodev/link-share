import { Layout } from "antd";
import { Boxes, Link2, Package } from "lucide-react";
import { useDeviceInfo } from "../hooks/useDeviceInfo";

const { Header } = Layout;

const platforms = [
  { value: "linksharing", label: "Link Sharing", Icon: Link2 },
  { value: "packagetracker", label: "Package Tracker", Icon: Package },
  { value: "packagespace", label: "Package Space", Icon: Boxes },
];
export default function AppHeader({ activeTab }) {
  const { isMobileView } = useDeviceInfo();
  const activePlatform =
    platforms.find((platform) => platform.value === activeTab) ?? platforms[1];
  const ActiveIcon = activePlatform.Icon;

  return (
    <Header
      className="app-header"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        paddingLeft: !isMobileView ? 30 : undefined,
      }}
    >
      <div
        className="app-header-inner"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
        }}
      >
        <div className="app-brand">
          <div className="app-brand-mark">
            <ActiveIcon
              size={22}
              color="var(--app-accent)"
              aria-hidden="true"
            />
          </div>
          <div className="app-logo">{activePlatform.label}</div>
        </div>
      </div>
    </Header>
  );
}
