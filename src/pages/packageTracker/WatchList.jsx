import { Button, Empty, Input, List, Space, Typography } from "antd";
import { Check, Copy, Package, Pencil, Trash2, X } from "lucide-react";
import { useState } from "react";

import useTrackingListActions from "../../hooks/useTrackingListActions";
import useAntMessage from "../../hooks/useAntMessage";
import useTrackingNickname from "../../hooks/useTrackingNickname";
import { useDeviceInfo } from "../../hooks/useDeviceInfo";
import { timeAgo } from "../../utils/helpers";
import SwipeRow from "../../components/Swipe";

const { Text } = Typography;

function WatchItem({ item, onSearch, onRemove, openedRowId, setOpenedRowId }) {
  const message = useAntMessage();
  const { isTouchDevice } = useDeviceInfo();

  const { deleting, handleDelete, handleSearch } = useTrackingListActions({
    collectionName: "watchlist",
    trackingNumber: item.trackingNumber,
    onSearch,
    onDelete: onRemove,
  });

  const nicknameEditor = useTrackingNickname(
    item.trackingNumber,
    item.nickname,
  );

  async function handleCopyTrackingNumber() {
    try {
      await navigator.clipboard.writeText(item.trackingNumber);
      message.success("Đã sao chép mã vận đơn");
    } catch (error) {
      console.error("Failed to copy tracking number:", error);
      message.error("Không thể sao chép mã vận đơn");
    }
  }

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
        {nicknameEditor.editing ? (
          <Space style={{ width: "100%" }} styles={{ item: { width: "100%" } }}>
            <Input
              autoFocus
              size="large"
              placeholder="Tên gợi nhớ"
              value={nicknameEditor.nickname}
              onChange={(event) =>
                nicknameEditor.setNickname(event.target.value)
              }
              onPressEnter={nicknameEditor.saveNickname}
              onKeyDown={(event) => {
                if (event.key === "Escape") nicknameEditor.cancelEditing();
              }}
              disabled={nicknameEditor.saving}
              maxLength={50}
              style={{ fontWeight: 600, minWidth: 200 }}
              suffix={
                <>
                  <Button
                    type="text"
                    size="small"
                    icon={<Check size={16} />}
                    loading={nicknameEditor.saving}
                    onClick={nicknameEditor.saveNickname}
                    aria-label="Lưu tên gợi nhớ"
                  />
                  <Button
                    type="text"
                    size="small"
                    icon={<X size={16} />}
                    disabled={nicknameEditor.saving}
                    onClick={nicknameEditor.cancelEditing}
                    aria-label="Hủy đổi tên"
                  />
                </>
              }
            />
          </Space>
        ) : (
          item.nickname && (
            <Space size={2}>
              <Text
                strong
                ellipsis
                onClick={handleSearch}
                style={{ cursor: "pointer" }}
              >
                {item.nickname}
              </Text>
              <Button
                type="text"
                icon={<Pencil size={16} />}
                onClick={nicknameEditor.startEditing}
                aria-label="Đặt tên gợi nhớ"
              />
            </Space>
          )
        )}

        <Space size={2}>
          <Text className="watch-tn" onClick={handleSearch}>
            {item.trackingNumber}
          </Text>
          <Button
            type="text"
            icon={<Copy size={16} />}
            onClick={handleCopyTrackingNumber}
            aria-label="Sao chép mã vận đơn"
          />
          {!nicknameEditor.editing && !item.nickname && (
            <Button
              type="text"
              icon={<Pencil size={16} />}
              onClick={nicknameEditor.startEditing}
              aria-label="Đặt tên gợi nhớ"
            />
          )}
        </Space>

        <Text className="watch-status">
          {item.lastStatus || "Đang cập nhật"}
        </Text>

        {item.lastCheckpointTime && (
          <Text type="secondary" className="watch-time">
            Cập nhật: {timeAgo(item.lastCheckpointTime)}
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
            icon={<Trash2 size={16} />}
            loading={deleting}
            onClick={handleDelete}
            aria-label="Dừng theo dõi"
          />
        </Space>
      }
    >
      {content}
    </List.Item>
  );
}

export default function WatchList({ items, onSearch, onRemove }) {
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
          description='Chưa theo dõi đơn nào. Tra cứu và bấm "Theo dõi" để nhận thông báo.'
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      </div>
    );
  }

  if (isTouchDevice) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {items.map((item) => (
          <WatchItem
            key={item.trackingNumber}
            item={item}
            onSearch={onSearch}
            onRemove={onRemove}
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
        <WatchItem
          key={item.trackingNumber}
          item={item}
          onSearch={onSearch}
          onRemove={onRemove}
        />
      )}
    />
  );
}
