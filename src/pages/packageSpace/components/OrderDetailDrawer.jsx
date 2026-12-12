import { Button, Descriptions, Drawer, Space, Tag, Typography } from "antd";
import { Bell, Copy } from "lucide-react";
import { formatDate, toVND } from "../../../utils/helpers";
import {
  calculateAdditionalCostAdjustment,
  getAdditionalCosts,
  orderStatusColors,
} from "../dashboardConfig";
import { DrawerSizes } from "../../../contants";

function formatAmount(value) {
  return value == null ? "—" : toVND(value);
}

export default function OrderDetailDrawer({
  open,
  order,
  onClose,
  onEdit,
  onCopy,
  onOpenTracking,
}) {
  const additionalCosts = getAdditionalCosts(order).filter(
    (cost) => cost?.amount != null,
  );
  const profit =
    (Number(order?.salePrice) || 0) -
    (Number(order?.cost) || 0) +
    calculateAdditionalCostAdjustment(order);
  const orderStatusColor = orderStatusColors[order?.orderStatus] || "#595959";
  const paymentStatusColor =
    order?.paymentStatus === "Đã thu tiền" ? "#15803d" : "#b91c1c";

  return (
    <Drawer
      title={"Chi tiết đơn hàng"}
      open={open}
      onClose={onClose}
      size={DrawerSizes.middle}
      destroyOnHidden
      footer={
        <Space style={{ display: "flex", justifyContent: "flex-end" }}>
          <Button size="large" onClick={onClose}>
            Đóng
          </Button>
          {onEdit && (
            <Button
              size="large"
              type="primary"
              onClick={() => {
                onClose();
                onEdit(order);
              }}
            >
              Chỉnh sửa
            </Button>
          )}
        </Space>
      }
    >
      <Descriptions column={1} size="small" bordered>
        <Descriptions.Item label="Sản phẩm">
          {order?.product || "—"}
        </Descriptions.Item>
        <Descriptions.Item label="Nhà phân phối">
          {order?.distributor || "—"}
        </Descriptions.Item>
        <Descriptions.Item label="Mã đơn hàng">
          {order?.orderNumber ? (
            <Space size={4}>
              <span>{order?.orderNumber}</span>
              <Button
                type="text"
                size="small"
                icon={<Copy size={14} aria-hidden="true" />}
                aria-label="Sao chép mã đơn hàng"
                onClick={() => onCopy(order?.orderNumber, "mã đơn hàng")}
              />
            </Space>
          ) : (
            "—"
          )}
        </Descriptions.Item>
        <Descriptions.Item label="Mã vận đơn">
          {order?.trackingNumber ? (
            <Space size={4}>
              <Button
                type="link"
                size="small"
                className="package-order-tracking-link"
                onClick={() => onOpenTracking(order)}
              >
                {order?.trackingNumber}
              </Button>
              <Button
                type="text"
                size="small"
                icon={<Copy size={14} aria-hidden="true" />}
                aria-label="Sao chép mã vận đơn"
                onClick={() => onCopy(order?.trackingNumber, "mã vận đơn")}
              />
            </Space>
          ) : (
            "—"
          )}
        </Descriptions.Item>
        <Descriptions.Item label="Trạng thái đơn hàng">
          <Tag
            style={{
              color: "#fff",
              backgroundColor: orderStatusColor,
              borderColor: orderStatusColor,
            }}
          >
            {order?.orderStatus || "—"}
          </Tag>
        </Descriptions.Item>
        <Descriptions.Item label="Trạng thái thu tiền">
          <Tag
            style={{
              color: "#fff",
              backgroundColor: paymentStatusColor,
              borderColor: paymentStatusColor,
            }}
          >
            {order?.paymentStatus || "Chưa thu tiền"}
          </Tag>
        </Descriptions.Item>
        <Descriptions.Item label="Giá vốn">
          {formatAmount(order?.cost)}
        </Descriptions.Item>
        <Descriptions.Item label="Giá bán">
          {formatAmount(order?.salePrice)}
        </Descriptions.Item>
        <Descriptions.Item label="Chi phí khác">
          {additionalCosts.length ? (
            <Space vertical size={2}>
              {additionalCosts.map((cost, index) => (
                <Typography.Text
                  key={`${cost.operator}-${cost.amount}-${index}`}
                >
                  {cost.operator === "-" ? "−" : "+"} {toVND(cost.amount)}
                </Typography.Text>
              ))}
            </Space>
          ) : (
            "—"
          )}
        </Descriptions.Item>
        <Descriptions.Item label="Lợi nhuận">{toVND(profit)}</Descriptions.Item>
        <Descriptions.Item label="Người nhận">
          {order?.recipient || "—"}
        </Descriptions.Item>
        <Descriptions.Item label="Số điện thoại">
          {order?.phone || "—"}
        </Descriptions.Item>
        <Descriptions.Item label="Địa chỉ nhận hàng">
          {order?.receivedAddress || "—"}
        </Descriptions.Item>
        <Descriptions.Item label="Ngày đặt hàng">
          {order?.orderDate ? formatDate(order?.orderDate) : "—"}
        </Descriptions.Item>
        <Descriptions.Item label="Ngày nhận hàng">
          {order?.receivedDate ? formatDate(order?.receivedDate) : "—"}
        </Descriptions.Item>
        <Descriptions.Item label="Ngày bán hàng">
          {order?.saleDate ? formatDate(order?.saleDate) : "—"}
        </Descriptions.Item>
      </Descriptions>
    </Drawer>
  );
}
