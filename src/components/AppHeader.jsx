import { Layout, Segmented } from "antd";
import { Boxes, Link2, Package } from "lucide-react";

const { Header } = Layout;

const platforms = [
  { value: "linksharing", label: "Link Sharing", Icon: Link2 },
  { value: "packagetracker", label: "Package Tracker", Icon: Package },
  { value: "packagespace", label: "Package Space", Icon: Boxes },
];

export default function AppHeader({ activeTab, onTabChange }) {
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

        <Segmented
          className="app-navigation"
          aria-label="Chọn nền tảng"
          value={activeTab}
          onChange={onTabChange}
          options={platforms.map(({ value, Icon }) => ({
            value,
            icon: (
              <Icon
                size={18}
                color={activeTab === value ? "var(--app-accent)" : undefined}
                aria-hidden="true"
              />
            ),
          }))}
        />
      </div>
    </Header>
  );
}
