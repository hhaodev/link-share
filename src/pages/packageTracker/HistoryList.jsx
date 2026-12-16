import { Button, Empty, List, Space, Typography } from "antd";
import { Trash2, Package } from "lucide-react";
import { useState } from "react";

import SwipeRow from "../../components/Swipe";
import { useDeviceInfo } from "../../hooks/useDeviceInfo";
import useTrackingListActions from "../../hooks/useTrackingListActions";
import { timeAgo } from "../../utils/helpers";

const { Text } = Typography;

function HistoryItem({
  item,
  watchedItems = [],
  onSearch,
  onDelete,
  openedRowId,
  setOpenedRowId,
}) {
  const { isTouchDevice } = useDeviceInfo();
  const watchedItem = watchedItems.find(
    (watched) => watched.trackingNumber === item.trackingNumber,
  );
  const { deleting, handleDelete, handleSearch } = useTrackingListActions({
    collectionName: "history",
    trackingNumber: item.trackingNumber,
    onSearch,
    onDelete,
  });

  const content = (
    <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1 }}>
      <Package size={24} />
      <div
        style={{
          display: "flex",
          flex: 1,
          flexDirection: "column",
          gap: 2,
          minWidth: 0,
        }}
      >
        {watchedItem?.nickname && (
          <Space size={2}>
            <Text
              strong
              ellipsis
              onClick={handleSearch}
              style={{ cursor: "pointer" }}
            >
              {watchedItem?.nickname}
            </Text>
          </Space>
        )}
        <Space size={2}>
          <Text className="watch-tn" onClick={handleSearch}>
            {item.trackingNumber}
          </Text>
        </Space>
        {item.searchedAt && (
          <Text type="secondary" className="watch-time">
            {timeAgo(
              item.searchedAt?.toDate
                ? item.searchedAt.toDate()
                : item.searchedAt,
            )}
          </Text>
        )}
      </div>
    </div>
  );

  if (isTouchDevice) {
    return (
      <SwipeRow
        open={openedRowId === item.id}
        onOpenChange={(nextOpen) => {
          setOpenedRowId((current) => {
            if (nextOpen) return item.id;
            return current === item.id ? null : current;
          });
        }}
        onSwipeStart={() => {
          setOpenedRowId((current) => (current === item.id ? current : null));
        }}
        onCommit={handleDelete}
      >
        <div style={{ padding: "8px 0", width: "100%" }}>{content}</div>
      </SwipeRow>
    );
  }

  return (
    <List.Item
      extra={
        <Space vertical style={{ marginLeft: 8 }}>
          <Button
            type="text"
            danger
            icon={<Trash2 size={16} aria-hidden="true" />}
            loading={deleting}
            onClick={handleDelete}
            aria-label="Xóa khỏi lịch sử"
          />
        </Space>
      }
    >
      {content}
    </List.Item>
  );
}

export default function HistoryList({
  items,
  watchedItems = [],
  onSearch,
  onDelete,
}) {
  const { isTouchDevice } = useDeviceInfo();
  const [openedRowId, setOpenedRowId] = useState(null);

  if (items.length === 0) {
    return (
      <div
        style={{
          backgroundColor: "var(--app-surface-panel)",
          padding: "16px",
          border: "1px solid var(--app-border-subtle)",
          borderRadius: "var(--app-radius-panel)",
        }}
      >
        <Empty
          description="Chưa có lịch sử tra cứu nào"
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      </div>
    );
  }

  if (isTouchDevice) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {items.map((item) => (
          <HistoryItem
            key={item.trackingNumber}
            item={item}
            watchedItems={watchedItems}
            onSearch={onSearch}
            onDelete={onDelete}
            openedRowId={openedRowId}
            setOpenedRowId={setOpenedRowId}
          />
        ))}
      </div>
    );
  }

  return (
    <List
      size="small"
      bordered
      dataSource={items}
      renderItem={(item) => (
        <HistoryItem
          key={item.trackingNumber}
          item={item}
          watchedItems={watchedItems}
          onSearch={onSearch}
          onDelete={onDelete}
        />
      )}
    />
  );
}
