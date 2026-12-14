import { useState } from "react";
import { Badge, Space, Spin, Tabs } from "antd";
import HistoryList from "./HistoryList";
import WatchList from "./WatchList";
import { useGlobal } from "../../contexts/GlobalContext";

export default function TrackerLists({
  watchList,
  history,
  watchedItems,
  historyItems,
  onSearch,
  onRemoveWatch,
  onDeleteHistory,
}) {
  const { activeViewTab, setActiveViewTab } = useGlobal();

  const items = [
    {
      key: "watch",
      label: (
        <Space size={6}>
          Đang theo dõi
          <Badge count={watchedItems?.length} color="var(--app-accent)" />
        </Space>
      ),
      children: watchList.loading ? (
        <div style={{ padding: 24, textAlign: "center" }}>
          <Spin />
        </div>
      ) : (
        <WatchList
          items={watchedItems}
          onSearch={onSearch}
          onRemove={onRemoveWatch}
        />
      ),
    },
    {
      key: "history",
      label: (
        <Space size={6}>
          Lịch sử
          <Badge count={historyItems?.length} color="var(--app-accent)" />
        </Space>
      ),
      children: history.loading ? (
        <div style={{ padding: 24, textAlign: "center" }}>
          <Spin />
        </div>
      ) : (
        <HistoryList
          items={historyItems}
          watchedItems={watchedItems}
          onSearch={onSearch}
          onDelete={onDeleteHistory}
        />
      ),
    },
  ];

  return (
    <Tabs
      destroyOnHidden
      className="tracker-tabs"
      activeKey={activeViewTab}
      onChange={setActiveViewTab}
      items={items}
    />
  );
}
