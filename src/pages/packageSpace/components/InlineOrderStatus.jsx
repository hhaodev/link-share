import { useEffect, useState } from "react";
import { Button, Select, Space, Tag, Tooltip, message } from "antd";
import { EditOutlined, CloseOutlined } from "@ant-design/icons";
import { doc, updateDoc } from "firebase/firestore";
import dayjs from "dayjs";
import { db } from "../../../firebase";
import { useUser } from "../../../contexts/UserContext";
import useAntdOverlay from "../../../hooks/useAntOverlay";

export default function InlineOrderStatus({
  order,
  field,
  options,
  colors,
  readOnly,
}) {
  const hasOverlay = useAntdOverlay();
  const user = useUser();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [currentValue, setCurrentValue] = useState(order[field]);

  useEffect(() => {
    setCurrentValue(order[field]);
  }, [order[field]]);

  const handleChange = async (value) => {
    if (value === currentValue) {
      setEditing(false);
      return;
    }

    const previousValue = currentValue;
    setCurrentValue(value);
    setSaving(true);

    try {
      const updateData = {
        [field]: value,
        updatedAt: new Date(),
      };

      if (field === "orderStatus") {
        if (value === "Đã bán ra") {
          updateData.saleDate = dayjs().format("YYYY-MM-DD");
        }

        if (value === "Đã nhận kho") {
          updateData.receivedDate = dayjs().format("YYYY-MM-DD");
        }
      }

      await updateDoc(
        doc(db, "users", user?.uid, "orders", order.id),
        updateData,
      );

      setEditing(false);
      message.success("Đã cập nhật trạng thái");
    } catch (error) {
      console.error("Failed to update order status:", error);
      setCurrentValue(previousValue);
      message.error("Không thể cập nhật trạng thái");
    } finally {
      setSaving(false);
    }
  };

  const backgroundColor = colors?.[currentValue] || "#595959";

  if (editing) {
    return (
      <Space size={4}>
        <Select
          open={!hasOverlay}
          size="large"
          style={{ minWidth: 200 }}
          value={currentValue}
          options={options}
          loading={saving}
          disabled={saving}
          onChange={handleChange}
        />

        <Tooltip title="Hủy">
          <Button
            type="text"
            size="large"
            icon={<CloseOutlined />}
            disabled={saving}
            onClick={() => {
              setCurrentValue(order[field]);
              setEditing(false);
            }}
          />
        </Tooltip>
      </Space>
    );
  }

  return (
    <Space size={4}>
      {currentValue && (
        <Tag
          style={{
            color: "#fff",
            backgroundColor:
              field === "paymentStatus"
                ? currentValue === "Đã thu tiền"
                  ? "#15803d"
                  : "#b91c1c"
                : backgroundColor,
            borderColor:
              field === "paymentStatus"
                ? currentValue === "Đã thu tiền"
                  ? "#15803d"
                  : "#b91c1c"
                : backgroundColor,
            marginInlineEnd: 0,
          }}
        >
          {currentValue}
        </Tag>
      )}

      {!readOnly && (
        <Tooltip title="Chỉnh sửa trạng thái">
          <Button
            type="text"
            size="large"
            icon={<EditOutlined />}
            onClick={() => setEditing(true)}
          />
        </Tooltip>
      )}
    </Space>
  );
}
