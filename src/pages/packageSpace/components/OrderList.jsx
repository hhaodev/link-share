import {
  Alert,
  Button,
  Dropdown,
  Empty,
  Input,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import {
  Copy,
  MoreHorizontal,
  Pencil,
  Plus,
  Share2,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { formatDate, toVND } from "../../../utils/helpers";
import ColumnConfigFilter from "./ColumnConfigFilter";
import OrderFilterPanel from "./OrderFilterPanel";
import {
  calculateAdditionalCostAdjustment,
  getAdditionalCosts,
} from "../dashboardConfig";

function OrderActions({ order, onEdit, onShare, onDelete }) {
  return (
    <div style={{ display: "flex", gap: "8px", flexDirection: "column" }}>
      <Button
        type="text"
        icon={<Pencil size={18} aria-hidden="true" />}
        aria-label={`Thao tác đơn ${order.trackingNumber}`}
        onClick={() => onEdit(order)}
      />
      <Dropdown
        trigger={["click"]}
        placement="bottomRight"
        menu={{
          items: [
            {
              key: "edit",
              label: "Chỉnh sửa",
              icon: <Pencil size={15} aria-hidden="true" />,
              onClick: () => onEdit(order),
            },
            {
              key: "share",
              label: "Chia sẻ",
              icon: <Share2 size={15} aria-hidden="true" />,
              onClick: () => onShare(order),
            },
            { key: "actions-divider", type: "divider" },
            {
              key: "delete",
              label: "Xóa",
              danger: true,
              icon: <Trash2 size={15} aria-hidden="true" />,
              onClick: () => onDelete(order),
            },
          ],
        }}
      >
        <Button
          type="text"
          icon={<MoreHorizontal size={18} aria-hidden="true" />}
          aria-label={`Thao tác đơn ${order.trackingNumber}`}
        />
      </Dropdown>
    </div>
  );
}

function OrderTrackingNumber({ order, onOpen, onCopy }) {
  return (
    <div className="package-order-tracking">
      <div className="package-order-tracking-actions">
        {order.orderNumber && (
          <Typography.Text type="secondary">
            {order.orderNumber}
          </Typography.Text>
        )}
        {order.orderNumber && (
          <Button
            type="text"
            size="small"
            icon={<Copy size={15} aria-hidden="true" />}
            aria-label={`Sao chép mã đơn hàng ${order.orderNumber}`}
            onClick={() => onCopy(order.orderNumber, "mã đơn hàng")}
          />
        )}
      </div>
      <div className="package-order-tracking-actions">
        <Button
          className="package-order-tracking-link"
          type="link"
          size="small"
          onClick={() => onOpen(order.trackingNumber)}
        >
          {order.trackingNumber}
        </Button>
        {order.trackingNumber && (
          <Button
            type="text"
            size="small"
            icon={<Copy size={15} aria-hidden="true" />}
            aria-label={`Sao chép mã vận đơn ${order.trackingNumber}`}
            onClick={() => onCopy(order.trackingNumber, "mã vận đơn")}
          />
        )}
      </div>
    </div>
  );
}

const orderColumns = [
  {
    title: "Mã đơn & Mã vận đơn",
    dataIndex: "trackingNumber",
    key: "trackingNumber",
    render: (_, order) => (
      <div className="package-order-tracking">
        {order.orderNumber && (
          <Typography.Text type="secondary">
            {order.orderNumber}
          </Typography.Text>
        )}
        <Typography.Text>{order.trackingNumber}</Typography.Text>
      </div>
    ),
  },
  {
    title: "Sản phẩm",
    dataIndex: "product",
    key: "product",
    render: (value, order) => {
      return (
        <div className="package-order-products">
          <Typography.Text>{value}</Typography.Text>
          {order?.distributor && (
            <Typography.Text type="secondary">
              {order?.distributor}
            </Typography.Text>
          )}
        </div>
      );
    },
  },
  {
    title: "Giá vốn & giá thu",
    key: "prices",
    render: (_, order) => {
      const additionalCosts = getAdditionalCosts(order);
      const hasAdditionalCosts = additionalCosts.some(
        (cost) => cost?.amount != null,
      );
      if (
        order.cost == null &&
        order.salePrice == null &&
        !hasAdditionalCosts
      ) {
        return null;
      }

      return (
        <div className="package-order-prices">
          <div className="package-order-prices-item">
            <Typography.Text>Vốn:</Typography.Text>
            <Typography.Text>{toVND(order.cost) ?? "—"}</Typography.Text>
          </div>
          <div className="package-order-prices-item">
            <Typography.Text>Giá bán:</Typography.Text>
            <Typography.Text>{toVND(order.salePrice) ?? "—"}</Typography.Text>
          </div>
          {hasAdditionalCosts && (
            <div className="package-order-prices-item">
              <Typography.Text>Chi phí khác:</Typography.Text>
              <Typography.Text>
                {toVND(calculateAdditionalCostAdjustment(order))}
              </Typography.Text>
            </div>
          )}
        </div>
      );
    },
  },
  {
    title: "Lợi nhuận",
    key: "profit",
    render: (_, order) => {
      return (
        <Typography.Text>
          {toVND(
            order?.salePrice -
              order?.cost +
              calculateAdditionalCostAdjustment(order),
          )}
        </Typography.Text>
      );
    },
  },
  {
    title: "Trạng thái đơn hàng",
    dataIndex: "orderStatus",
    key: "orderStatus",
    render: (status) =>
      status && (
        <Tag>
          <Typography.Text>{status}</Typography.Text>
        </Tag>
      ),
  },
  {
    title: "Trạng thái thu tiền",
    dataIndex: "paymentStatus",
    key: "paymentStatus",
    render: (status) =>
      status && (
        <Tag>
          <Typography.Text
            style={{ color: status === "Đã thu tiền" ? "green" : "red" }}
          >
            {status}
          </Typography.Text>
        </Tag>
      ),
  },
  {
    title: "Người nhận & SĐT",
    key: "recipient",
    render: (_, order) =>
      order.recipient || order.phone ? (
        <div className="package-order-recipient">
          <div className="package-order-prices-item">
            <Typography.Text>Tên:</Typography.Text>
            <Typography.Text>{order.recipient ?? "—"}</Typography.Text>
          </div>
          <div className="package-order-prices-item">
            <Typography.Text>SĐT:</Typography.Text>
            <Typography.Text>{order.phone ?? "—"}</Typography.Text>
          </div>
        </div>
      ) : null,
  },
  {
    title: "Địa chỉ nhận hàng",
    key: "receivedAddress",
    dataIndex: "receivedAddress",
    render: (value) => <Typography.Text>{value}</Typography.Text>,
  },
  {
    title: "Ngày đặt & nhận",
    key: "orderDate",
    render: (_, order) =>
      order.orderDate || order.receivedDate ? (
        <div className="package-order-date">
          {order.orderDate && (
            <div className="package-order-prices-item">
              <Typography.Text>Ngày đặt:</Typography.Text>
              <Typography.Text>{formatDate(order.orderDate)}</Typography.Text>
            </div>
          )}
          {order.receivedDate && (
            <div className="package-order-prices-item">
              <Typography.Text>Ngày nhận:</Typography.Text>
              <Typography.Text>
                {formatDate(order.receivedDate)}
              </Typography.Text>
            </div>
          )}
        </div>
      ) : null,
  },
];

const defaultVisibleColumnKeys = [
  "trackingNumber",
  "product",
  "orderStatus",
  "prices",
  "profit",
  "paymentStatus",
  "recipient",
  "receivedAddress",
  "orderDate",
  "actions",
];

export default function OrderList({
  orders,
  filteredOrders,
  loading,
  error,
  search,
  onSearchChange,
  selectedOrderStatuses,
  selectedPaymentStatuses,
  orderDateRange,
  receivedDateRange,
  onApplyFilters,
  onAdd,
  onOpenTracking,
  onCopyTrackingNumber,
  onEdit,
  onShare,
  onDelete,
}) {
  const [visibleColumnKeys, setVisibleColumnKeys] = useState(
    defaultVisibleColumnKeys,
  );
  const tableColumns = [
    {
      ...orderColumns[0],
      render: (_, order) => (
        <OrderTrackingNumber
          order={order}
          onOpen={onOpenTracking}
          onCopy={onCopyTrackingNumber}
        />
      ),
    },
    ...orderColumns.slice(1),
    {
      title: "Thao tác",
      key: "actions",
      width: 88,
      align: "center",
      render: (_, order) => (
        <OrderActions
          order={order}
          onEdit={onEdit}
          onShare={onShare}
          onDelete={onDelete}
        />
      ),
    },
  ];

  const visibleColumns = tableColumns.filter(({ key }) =>
    visibleColumnKeys.includes(key),
  );

  return (
    <section className="package-orders" aria-label="Danh sách đơn hàng">
      <div className="package-orders-toolbar">
        <Input
          allowClear
          placeholder="Tìm mã vận đơn / sản phẩm / nhà phân phối / người nhận / SĐT"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          aria-label="Tìm kiếm đơn hàng"
          size="large"
        />
        <Space.Compact>
          <ColumnConfigFilter
            columns={tableColumns?.map(({ key, title }) => ({ key, title }))}
            visibleKeys={visibleColumnKeys}
            onChange={setVisibleColumnKeys}
          />
          <OrderFilterPanel
            orders={orders}
            selectedOrderStatuses={selectedOrderStatuses}
            selectedPaymentStatuses={selectedPaymentStatuses}
            orderDateRange={orderDateRange}
            receivedDateRange={receivedDateRange}
            onApply={onApplyFilters}
          />
          <Button
            type="primary"
            size="large"
            icon={<Plus size={16} aria-hidden="true" />}
            onClick={onAdd}
          />
        </Space.Compact>
      </div>

      {error && (
        <Alert
          className="package-orders-error"
          type="error"
          showIcon
          message="Không thể tải danh sách đơn hàng"
        />
      )}

      <div className="package-orders-table">
        <Table
          rowKey="id"
          columns={visibleColumns}
          dataSource={filteredOrders}
          loading={loading}
          pagination={false}
          scroll={{ x: "max-content" }}
          tableLayout="auto"
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  search ? "Không tìm thấy đơn hàng" : "Chưa có đơn hàng"
                }
              />
            ),
          }}
        />
      </div>
      <div className="package-orders-footer">
        Tổng cộng: {filteredOrders.length} đơn hàng
      </div>
    </section>
  );
}
