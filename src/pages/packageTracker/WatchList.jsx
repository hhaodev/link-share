import { Button, Empty, Input, List, Space, Typography } from "antd";
import { Check, Copy, PackageSearch, Pencil, Trash2, X } from "lucide-react";
import useTrackingListActions from "../../hooks/useTrackingListActions";
import useAntMessage from "../../hooks/useAntMessage";
import useTrackingNickname from "../../hooks/useTrackingNickname";
import { timeAgo } from "../../utils/helpers";

const { Text } = Typography;

function WatchItem({ item, onSearch, onRemove }) {
  const message = useAntMessage();
  const { deleting, searching, handleDelete, handleSearch } =
    useTrackingListActions({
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
      await navigator?.clipboard?.writeText(item.trackingNumber);
      message.success("Đã sao chép mã vận đơn");
    } catch (error) {
      console.error("Failed to copy tracking number:", error);
      message.error("Không thể sao chép mã vận đơn");
    }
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
            aria-label="Dừng theo dõi"
          />
        </Space>
      }
    >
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
                    icon={<Check size={16} aria-hidden="true" />}
                    loading={nicknameEditor.saving}
                    aria-label="Lưu tên gợi nhớ"
                    onClick={nicknameEditor.saveNickname}
                  />
                  <Button
                    type="text"
                    size="small"
                    icon={<X size={16} aria-hidden="true" />}
                    disabled={nicknameEditor.saving}
                    aria-label="Hủy đổi tên"
                    onClick={nicknameEditor.cancelEditing}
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
                icon={<Pencil size={16} aria-hidden="true" />}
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
            icon={<Copy size={16} aria-hidden="true" />}
            onClick={handleCopyTrackingNumber}
            aria-label="Sao chép mã vận đơn"
          />
          {!nicknameEditor.editing && !item.nickname && (
            <Button
              type="text"
              icon={<Pencil size={16} aria-hidden="true" />}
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
    </List.Item>
  );
}

export default function WatchList({ items, onSearch, onRemove }) {
  if (items.length === 0) {
    return (
      <Empty
        description='Chưa theo dõi đơn nào. Tra cứu và bấm "Theo dõi" để nhận thông báo.'
        image={Empty.PRESENTED_IMAGE_SIMPLE}
      />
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
