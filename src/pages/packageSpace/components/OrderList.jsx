import {
  Alert,
  Button,
  Dropdown,
  Empty,
  Input,
  Popconfirm,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import {
  Copy,
  Download,
  MoreHorizontal,
  Pencil,
  Plus,
  Share2,
  Trash2,
  Upload,
} from "lucide-react";
import { useEffect, useState } from "react";
import { formatDate, toVND } from "../../../utils/helpers";
import useAntMessage from "../../../hooks/useAntMessage";
import ColumnConfigFilter from "./ColumnConfigFilter";
import OrderFilterPanel from "./OrderFilterPanel";
import {
  calculateAdditionalCostAdjustment,
  getAdditionalCosts,
  orderStatusColors,
} from "../dashboardConfig";
import OrderDetailDrawer from "./OrderDetailDrawer";
import { buildOrdersXlsx, mapOrdersForExport } from "../exportOrdersXlsx";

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
          onClick={() => onOpen(order)}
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
        <Tag
          style={{
            color: "#fff",
            backgroundColor: orderStatusColors[status] || "#595959",
            borderColor: orderStatusColors[status] || "#595959",
          }}
        >
          {status}
        </Tag>
      ),
  },
  {
    title: "Trạng thái thu tiền",
    dataIndex: "paymentStatus",
    key: "paymentStatus",
    render: (status) =>
      status && (
        <Tag
          style={{
            color: "#fff",
            backgroundColor: status === "Đã thu tiền" ? "#15803d" : "#b91c1c",
            borderColor: status === "Đã thu tiền" ? "#15803d" : "#b91c1c",
          }}
        >
          {status}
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

const columnPreferenceKey = (userId) =>
  `package-order-visible-columns:${userId || "default"}`;

function readVisibleColumnKeys(storageKey) {
  try {
    const storedKeys = JSON.parse(localStorage.getItem(storageKey));
    if (!Array.isArray(storedKeys)) {
      return defaultVisibleColumnKeys;
    }

    const knownKeys = new Set(defaultVisibleColumnKeys);
    return [
      ...new Set(
        storedKeys.filter(
          (key) => typeof key === "string" && knownKeys.has(key),
        ),
      ),
      "product",
      "actions",
    ];
  } catch (error) {
    console.error("Failed to load order table column preferences:", error);
    return defaultVisibleColumnKeys;
  }
}

export default function OrderList({
  userId,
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
  onImport,
  onOpenTracking,
  onCopyTrackingNumber,
  onEdit,
  onShare,
  onDelete,
  summaryValues,
  onDeleteSelected,
  deletingSelectedOrders,
}) {
  const message = useAntMessage();
  const storageKey = columnPreferenceKey(userId);
  const [visibleColumnKeys, setVisibleColumnKeys] = useState(
    defaultVisibleColumnKeys,
  );
  const [loadedStorageKey, setLoadedStorageKey] = useState(null);
  const [viewingOrder, setViewingOrder] = useState(false);
  const [viewingOrderData, setViewingOrderData] = useState(null);
  const [selectedOrderIds, setSelectedOrderIds] = useState([]);

  useEffect(() => {
    setVisibleColumnKeys(readVisibleColumnKeys(storageKey));
    setLoadedStorageKey(storageKey);
  }, [storageKey]);

  useEffect(() => {
    if (loadedStorageKey !== storageKey) return;

    try {
      localStorage.setItem(storageKey, JSON.stringify(visibleColumnKeys));
    } catch (error) {
      console.error("Failed to save order table column preferences:", error);
      message.error("Không thể lưu cấu hình cột bảng");
    }
  }, [loadedStorageKey, message, storageKey, visibleColumnKeys]);

  useEffect(() => {
    setSelectedOrderIds([]);
  }, [filteredOrders]);

  function openTrackingOrder(order) {
    const trackingNumber = String(order.trackingNumber || "").trim();
    if (/^8\d{11}$/.test(trackingNumber)) {
      const url = new URL("https://jtexpress.vn/vi/tracking");
      url.searchParams.set("billcode", trackingNumber);
      url.searchParams.set("type", "track");
      const phoneLastFour = String(order.phone || "")
        .replace(/\D/g, "")
        .slice(-4);
      if (phoneLastFour) {
        url.searchParams.set("cellphone", phoneLastFour);
      }
      window.open(url.toString(), "_blank", "noopener,noreferrer");
      return;
    }

    if (/^(?=.*[A-Z])(?=.*\d)[A-Z0-9]{8}$/i.test(trackingNumber)) {
      const url = new URL("https://donhang.ghn.vn/");
      url.searchParams.set("order_code", trackingNumber);
      const phoneLastFour = String(order.phone || "")
        .replace(/\D/g, "")
        .slice(-4);
      if (phoneLastFour) {
        url.searchParams.set("phone_last4", phoneLastFour);
        onCopyTrackingNumber(phoneLastFour, "4 số cuối SĐT");
      }
      window.open(url.toString(), "_blank", "noopener,noreferrer");
      return;
    }

    onOpenTracking(trackingNumber);
  }

  function openTrackingFromDetail(order) {
    openTrackingOrder(order);
  }

  function exportOrders() {
    try {
      const exportData = mapOrdersForExport(orders, summaryValues);
      const blob = buildOrdersXlsx(exportData);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `don-hang-${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      message.success(`Đã xuất toàn bộ ${orders.length} đơn hàng`);
    } catch (error) {
      console.error("Failed to export package orders:", error);
      message.error("Không thể xuất dữ liệu đơn hàng");
    }
  }

  const tableColumns = [
    {
      ...orderColumns[0],
      render: (_, order) => (
        <OrderTrackingNumber
          order={order}
          onOpen={openTrackingOrder}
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
          {selectedOrderIds.length > 0 && (
            <Popconfirm
              title={`Xóa ${selectedOrderIds.length} đơn hàng đã chọn?`}
              description="Thao tác này không thể hoàn tác."
              okText="Xóa"
              cancelText="Hủy"
              okButtonProps={{
                danger: true,
                loading: deletingSelectedOrders,
              }}
              onConfirm={async () => {
                const deleted = await onDeleteSelected(selectedOrderIds);
                if (deleted) setSelectedOrderIds([]);
              }}
            >
              <Button
                type="primary"
                danger
                size="large"
                icon={<Trash2 size={16} aria-hidden="true" />}
                loading={deletingSelectedOrders}
              >
                ({selectedOrderIds.length})
              </Button>
            </Popconfirm>
          )}
          <Dropdown
            trigger={["click"]}
            menu={{
              items: [
                {
                  key: "import",
                  label: "Nhập từ Excel",
                  icon: <Upload size={16} aria-hidden="true" />,
                  onClick: onImport,
                },
                {
                  key: "export",
                  label: `Xuất toàn bộ dữ liệu (${orders.length})`,
                  icon: <Download size={16} aria-hidden="true" />,
                  disabled: orders.length === 0,
                  onClick: exportOrders,
                },
              ],
            }}
          >
            <Button size="large" title="Nhập hoặc xuất Excel">
              Excel
            </Button>
          </Dropdown>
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
          rowSelection={{
            selectedRowKeys: selectedOrderIds,
            onChange: setSelectedOrderIds,
          }}
          columns={visibleColumns}
          dataSource={filteredOrders}
          loading={loading}
          pagination={false}
          scroll={{ x: "max-content" }}
          tableLayout="auto"
          onRow={(order) => ({
            tabIndex: 0,
            "aria-label": `Xem chi tiết ${order.product || "đơn hàng"}`,
            style: { cursor: "pointer" },
            onClick: (event) => {
              event.preventDefault();
              event.stopPropagation();
              if (
                event.target.closest(
                  "button, a, input, textarea, select, [role='button'], [role='menuitem'], .ant-dropdown, .ant-popover",
                )
              ) {
                return;
              }
              setViewingOrderData(order);
              setViewingOrder(true);
            },
          })}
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
      <OrderDetailDrawer
        open={viewingOrder}
        order={viewingOrderData}
        onClose={() => setViewingOrder(false)}
        onEdit={onEdit}
        onCopy={onCopyTrackingNumber}
        onOpenTracking={openTrackingFromDetail}
      />
    </section>
  );
}
