import { Button, Empty, List, Space, Typography } from "antd";
import { Trash2 } from "lucide-react";
import useTrackingListActions from "../../hooks/useTrackingListActions";

const { Text } = Typography;

function HistoryItem({ item, watchedItems, onSearch, onDelete }) {
  const watchedItem = watchedItems.find(
    (watched) => watched.trackingNumber === item.trackingNumber,
  );
  const { deleting, searching, handleDelete, handleSearch } =
    useTrackingListActions({
      collectionName: "history",
      trackingNumber: item.trackingNumber,
      onSearch,
      onDelete,
    });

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
      <Text className="watch-tn" onClick={handleSearch}>
        {item.trackingNumber}
        {`${watchedItem?.nickname ? ` - ${watchedItem.nickname}` : ""}`}
      </Text>
    </List.Item>
  );
}

export default function HistoryList({
  items,
  watchedItems = [],
  onSearch,
  onDelete,
}) {
  if (items.length === 0) {
    return (
      <Empty
        description="Chưa có lịch sử tra cứu nào"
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
