import { Button, Checkbox, Popover, Typography } from "antd";
import { useEffect, useState } from "react";
import { Settings2 } from "lucide-react";
import useAntMessage from "../../../hooks/useAntMessage";
import { summaryCards } from "../dashboardConfig";
import WalletSummaryCard from "./WalletSummaryCard";

const preferenceKey = (userId) =>
  `package-dashboard-summary-cards:${userId || "default"}`;

function getDefaultVisibleKeys() {
  return summaryCards.map(({ key }) => key);
}

function readVisibleKeys(storageKey) {
  try {
    const storedKeys = JSON.parse(localStorage.getItem(storageKey));
    if (!Array.isArray(storedKeys)) {
      return getDefaultVisibleKeys();
    }

    const knownKeys = new Set(summaryCards.map(({ key }) => key));
    return storedKeys.filter(
      (key) => typeof key === "string" && knownKeys.has(key),
    );
  } catch (error) {
    console.error("Failed to load dashboard summary preferences:", error);
    return getDefaultVisibleKeys();
  }
}

export default function DashboardSummary({
  values,
  userId,
  sharingControl,
  selectPackageTable,
}) {
  const message = useAntMessage();
  const storageKey = preferenceKey(userId);
  const [visibleKeys, setVisibleKeys] = useState(getDefaultVisibleKeys);
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    setVisibleKeys(readVisibleKeys(storageKey));
    setPreferencesLoaded(true);
  }, [storageKey]);

  useEffect(() => {
    if (!preferencesLoaded) {
      return;
    }

    try {
      localStorage.setItem(storageKey, JSON.stringify(visibleKeys));
    } catch (error) {
      console.error("Failed to save dashboard summary preferences:", error);
      message.error("Không thể lưu cấu hình thẻ tổng quan");
    }
  }, [preferencesLoaded, storageKey, visibleKeys]);

  const toggleSelectAll = () => {
    if (visibleKeys.length === summaryCards.length) {
      setVisibleKeys([]);
    } else {
      setVisibleKeys(summaryCards.map(({ key }) => key));
    }
  };

  return (
    <div className="package-summary-section">
      <div className="package-summary-heading">
        <span className="package-summary-heading-label">Tổng quan</span>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {selectPackageTable && <div>{selectPackageTable}</div>}
          {sharingControl && <div>{sharingControl}</div>}
          <Popover
            trigger="click"
            placement="bottomRight"
            open={settingsOpen}
            onOpenChange={setSettingsOpen}
            content={
              <div className="package-summary-settings-popover">
                <div className="package-order-filter-heading">
                  <Typography.Text strong>Hiển thị thẻ</Typography.Text>
                  <Button
                    type="link"
                    size="small"
                    onClick={() => toggleSelectAll()}
                  >
                    {getDefaultVisibleKeys()?.length === visibleKeys.length
                      ? "Bỏ chọn tất cả"
                      : "Chọn tất cả"}
                  </Button>
                </div>
                <Checkbox.Group
                  className="package-summary-settings"
                  value={visibleKeys}
                  options={summaryCards.map(({ key, label, detail }) => ({
                    label: `${label}${detail ? ` (${detail})` : ""}`,
                    value: key,
                  }))}
                  onChange={setVisibleKeys}
                />
              </div>
            }
          >
            <Button
              className="tracker-settings-button"
              icon={<Settings2 size={16} aria-hidden="true" />}
              aria-label="Cấu hình thẻ tổng quan"
            />
          </Popover>
        </div>
      </div>
      <section className="package-summary" aria-label="Tổng quan đơn hàng">
        {summaryCards
          .filter(({ key }) => visibleKeys.includes(key))
          .map(({ key, label, value, detail, icon: Icon, tone }) =>
            key === "walletBalance" ? (
              <WalletSummaryCard
                key={key}
                label={label}
                balance={values[key] ?? value}
                userId={userId}
              />
            ) : (
              <article className="package-summary-card" key={key}>
                <div className="package-summary-copy">
                  <span className="package-summary-label">{label}</span>
                  <strong className="package-summary-value">
                    {values[key] ?? value}
                  </strong>
                  {detail && (
                    <span className="package-summary-detail">{detail}</span>
                  )}
                </div>
                <span
                  className={`package-summary-icon package-summary-icon--${tone}`}
                >
                  <Icon size={18} aria-hidden="true" />
                </span>
              </article>
            ),
          )}
      </section>
    </div>
  );
}
