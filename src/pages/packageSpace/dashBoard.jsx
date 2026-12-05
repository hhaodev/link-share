import {
  Alert,
  Button,
  Card,
  Drawer,
  Dropdown,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Popover,
  Select,
  Spin,
  Table,
  Tag,
  Typography,
  message,
} from "antd";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import {
  BadgeCheck,
  Banknote,
  Copy,
  Clock3,
  Filter,
  HandCoins,
  MoreHorizontal,
  Pencil,
  Plus,
  Receipt,
  Share2,
  Trash2,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import AccountBar from "../../components/AccountBar";
import { useUser } from "../../contexts/UserContext";
import { db } from "../../firebase";
import useUserCollection from "../../hooks/useUserCollection";
import { toVND } from "../../utils/helpers";
import { fetchTracking } from "../../utils/spxApi";
import TrackingTimeline from "../packageTracker/TrackingTimeline";

const summaryCards = [
  {
    key: "capital",
    label: "Tiền vốn (đã mua)",
    value: "0 ₫",
    icon: Wallet,
    tone: "blue",
  },
  {
    key: "sales",
    label: "Tiền bán (giá thu)",
    value: "0 ₫",
    icon: Banknote,
    tone: "amber",
  },
  {
    key: "profit",
    label: "Lợi nhuận",
    value: "0 ₫",
    detail: "Ước tính",
    icon: TrendingUp,
    tone: "green",
  },
  {
    key: "currentProfit",
    label: "Lợi nhuận",
    value: "0 ₫",
    detail: "Hiện tại",
    icon: TrendingUp,
    tone: "cyan",
  },
  {
    key: "otherCosts",
    label: "Chi phí khác",
    value: "0 ₫",
    icon: Receipt,
    tone: "purple",
  },
  {
    key: "collected",
    label: "Đã thu xong",
    value: "0 ₫",
    icon: BadgeCheck,
    tone: "cyan",
  },
  {
    key: "uncollected",
    label: "Chưa thu",
    value: "0 ₫",
    icon: Clock3,
    tone: "red",
  },
];

const orderStatuses = [
  "Tất cả",
  "Đang chuẩn bị",
  "Đang vận chuyển",
  "Đang giao",
  "Giao thành công",
  "Đã nhận kho",
  "Đã bán ra",
  "Chưa thu tiền",
  "Đã hủy",
  "Lỗi / Hết hạn",
];

const shippingStatusOptions = orderStatuses
  .filter((status) => status !== "Tất cả" && status !== "Chưa thu tiền")
  .map((status) => ({ label: status, value: status }));

const paymentStatusOptions = [
  { label: "Chưa thu tiền", value: "Chưa thu tiền" },
  { label: "Đã thu tiền", value: "Đã thu tiền" },
];

const costOperatorOptions = [
  { label: "+", value: "+" },
  { label: "−", value: "-" },
];

function formatCurrencyInput(value) {
  return String(value ?? "").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function parseCurrencyInput(value) {
  return value?.replace(/\./g, "") ?? "";
}

function getAdditionalCosts(order) {
  return Array.isArray(order.otherFees) ? order.otherFees : [];
}

function calculateAdditionalCostAdjustment(order) {
  return getAdditionalCosts(order).reduce((total, cost) => {
    const amount = Number(cost?.amount) || 0;
    return total + (cost?.operator === "-" ? -amount : amount);
  }, 0);
}

function countOrdersByStatus(orders, status) {
  if (status === "Tất cả") {
    return orders.length;
  }

  return orders.filter(
    (order) =>
      order.shippingStatus === status || order.paymentStatus === status,
  ).length;
}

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
      {order.orderNumber && (
        <Typography.Text type="secondary">{order.orderNumber}</Typography.Text>
      )}
      <div className="package-order-tracking-actions">
        <Button
          className="package-order-tracking-link"
          type="link"
          size="small"
          onClick={() => onOpen(order.trackingNumber)}
        >
          {order.trackingNumber}
        </Button>
        <Button
          type="text"
          size="small"
          icon={<Copy size={15} aria-hidden="true" />}
          aria-label={`Sao chép mã vận đơn ${order.trackingNumber}`}
          onClick={() => onCopy(order.trackingNumber)}
        />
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
  },
  {
    title: "Trạng thái vận chuyển",
    dataIndex: "shippingStatus",
    key: "shippingStatus",
    render: (status) => status && <Tag>{status}</Tag>,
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
    title: "Trạng thái thu tiền",
    dataIndex: "paymentStatus",
    key: "paymentStatus",
    render: (status) =>
      status && (
        <Tag color={status === "Đã thu tiền" ? "green" : "red"}>{status}</Tag>
      ),
  },
  {
    title: "Người nhận & SĐT",
    key: "recipient",
    render: (_, order) =>
      order.recipient || order.phone ? (
        <div className="package-order-recipient">
          <Typography.Text>{order.recipient}</Typography.Text>
          <Typography.Text type="secondary">{order.phone}</Typography.Text>
        </div>
      ) : null,
  },
];

export default function DashBoard() {
  const user = useUser();
  const {
    items: orders,
    loading: ordersLoading,
    error: ordersError,
  } = useUserCollection(user?.uid, "orders", "createdAt");
  const [activeStatus, setActiveStatus] = useState("Tất cả");
  const [search, setSearch] = useState("");
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [addOrderOpen, setAddOrderOpen] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [orderToDelete, setOrderToDelete] = useState(null);
  const [deletingOrder, setDeletingOrder] = useState(false);
  const [trackingDrawerOpen, setTrackingDrawerOpen] = useState(false);
  const [trackingDrawerNumber, setTrackingDrawerNumber] = useState("");
  const [trackingResult, setTrackingResult] = useState(null);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingError, setTrackingError] = useState("");
  const trackingRequestIdRef = useRef(0);
  const [form] = Form.useForm();

  const financialTotals = useMemo(
    () =>
      orders.reduce(
        (totals, order) => {
          const cost = Number(order.cost) || 0;
          const sale = Number(order.salePrice) || 0;
          const isCollected = order.paymentStatus === "Đã thu tiền";
          const otherCosts = calculateAdditionalCostAdjustment(order);

          return {
            capital: totals.capital + cost,
            sales: totals.sales + sale,
            otherCosts: totals.otherCosts + otherCosts,
            collected: totals.collected + (isCollected ? sale : 0),
            uncollected: totals.uncollected + (isCollected ? 0 : sale),
            estimatedProfit:
              totals.estimatedProfit +
              sale -
              cost +
              calculateAdditionalCostAdjustment(order),
            currentProfit:
              totals.currentProfit +
              (isCollected
                ? sale - cost + calculateAdditionalCostAdjustment(order)
                : 0),
          };
        },
        {
          capital: 0,
          sales: 0,
          otherCosts: 0,
          collected: 0,
          uncollected: 0,
          estimatedProfit: 0,
          currentProfit: 0,
        },
      ),
    [orders],
  );
  const summaryValues = {
    capital: toVND(financialTotals.capital),
    sales: toVND(financialTotals.sales),
    profit: toVND(financialTotals.estimatedProfit),
    currentProfit: toVND(financialTotals.currentProfit),
    otherCosts: toVND(financialTotals.otherCosts),
    collected: toVND(financialTotals.collected),
    uncollected: toVND(financialTotals.uncollected),
  };

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return orders.filter((order) => {
      const matchesStatus =
        activeStatus === "Tất cả" ||
        order.shippingStatus === activeStatus ||
        order.paymentStatus === activeStatus;
      const matchesSearch =
        !query ||
        [order.trackingNumber, order.product, order.recipient, order.phone]
          .filter(Boolean)
          .some((value) => String(value).toLocaleLowerCase().includes(query));
      return matchesStatus && matchesSearch;
    });
  }, [activeStatus, orders, search]);

  function closeAddOrderModal() {
    if (savingOrder) {
      return;
    }

    setAddOrderOpen(false);
    setEditingOrder(null);
    form.resetFields();
  }

  function openAddOrderModal() {
    setEditingOrder(null);
    form.resetFields();
    setAddOrderOpen(true);
  }

  function openEditOrderModal(order) {
    setEditingOrder(order);
    form.setFieldsValue({
      orderNumber: order.orderNumber ?? "",
      trackingNumber: order.trackingNumber ?? "",
      product: order.product ?? "",
      shippingStatus: order.shippingStatus ?? "Đang chuẩn bị",
      cost: order.cost ?? null,
      otherFees: Array.isArray(order.otherFees)
        ? order.otherFees.filter((fee) => fee?.amount != null)
        : [],
      salePrice: order.salePrice ?? null,
      paymentStatus: order.paymentStatus ?? "Chưa thu tiền",
      recipient: order.recipient ?? "",
      phone: order.phone ?? "",
    });
    setAddOrderOpen(true);
  }

  async function handleSaveOrder(values) {
    setSavingOrder(true);
    try {
      const orderData = {
        orderNumber: values.orderNumber?.trim() || null,
        trackingNumber: values.trackingNumber?.trim() || null,
        product: values.product?.trim() || null,
        shippingStatus: values.shippingStatus,
        cost: values.cost ?? null,
        otherFees: (values.otherFees ?? [])
          .filter((fee) => fee?.amount != null)
          .map((fee) => ({
            operator: fee.operator === "-" ? "-" : "+",
            amount: fee.amount,
          })),
        salePrice: values.salePrice ?? null,
        paymentStatus: values.paymentStatus,
        recipient: values.recipient?.trim() || null,
        phone: values.phone?.trim() || null,
        updatedAt: serverTimestamp(),
      };

      if (editingOrder) {
        await updateDoc(
          doc(db, "users", user.uid, "orders", editingOrder.id),
          orderData,
        );
        message.success("Đã cập nhật đơn hàng");
      } else {
        await addDoc(collection(db, "users", user.uid, "orders"), {
          ...orderData,
          createdAt: serverTimestamp(),
        });
        message.success("Đã thêm đơn hàng");
      }

      setAddOrderOpen(false);
      setEditingOrder(null);
      form.resetFields();
    } catch (error) {
      console.error("Failed to save package order:", error);
      message.error("Không thể lưu đơn hàng. Vui lòng thử lại.");
    } finally {
      setSavingOrder(false);
    }
  }

  async function handleDeleteOrder() {
    if (!orderToDelete) {
      return;
    }

    setDeletingOrder(true);
    try {
      await deleteDoc(doc(db, "users", user.uid, "orders", orderToDelete.id));
      message.success("Đã xóa đơn hàng");
      setOrderToDelete(null);
    } catch (error) {
      console.error("Failed to delete package order:", error);
      message.error("Không thể xóa đơn hàng. Vui lòng thử lại.");
    } finally {
      setDeletingOrder(false);
    }
  }

  async function handleShareOrder(order) {
    const shareUrl = new URL(window.location.href);
    shareUrl.searchParams.set("platform", "packagetracker");
    shareUrl.searchParams.set("tracking", order.trackingNumber);
    shareUrl.searchParams.delete("space");

    const shareData = {
      title: `Theo dõi đơn ${order.trackingNumber}`,
      text: order.product
        ? `${order.product} - ${order.trackingNumber}`
        : order.trackingNumber,
      url: shareUrl.toString(),
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        return;
      }

      await navigator.clipboard?.writeText(shareUrl.toString());
      message.success("Đã sao chép liên kết chia sẻ");
    } catch (error) {
      console.log("🚀 ~ handleShareOrder ~ error:", error);
      if (error?.name !== "AbortError") {
        console.error("Failed to share package order:", error);
        message.error("Không thể chia sẻ đơn hàng");
      }
    }
  }

  async function openTrackingDrawer(trackingNumber) {
    const requestId = ++trackingRequestIdRef.current;
    setTrackingDrawerNumber(trackingNumber);
    setTrackingDrawerOpen(true);
    setTrackingResult(null);
    setTrackingError("");
    setTrackingLoading(true);

    try {
      const result = await fetchTracking(trackingNumber);
      if (requestId === trackingRequestIdRef.current) {
        setTrackingResult(result);
      }
    } catch (error) {
      console.error("Failed to fetch tracking detail:", error);
      if (requestId === trackingRequestIdRef.current) {
        setTrackingError(error.message || "Không thể tải thông tin vận đơn.");
      }
    } finally {
      if (requestId === trackingRequestIdRef.current) {
        setTrackingLoading(false);
      }
    }
  }

  function closeTrackingDrawer() {
    trackingRequestIdRef.current += 1;
    setTrackingDrawerOpen(false);
    setTrackingLoading(false);
  }

  async function handleCopyTrackingNumber(trackingNumber) {
    try {
      await navigator.clipboard?.writeText(trackingNumber);
      message.success("Đã sao chép mã vận đơn");
    } catch (error) {
      console.error("Failed to copy tracking number:", error);
      message.error("Không thể sao chép mã vận đơn");
    }
  }

  const tableColumns = [
    {
      ...orderColumns[0],
      render: (_, order) => (
        <OrderTrackingNumber
          order={order}
          onOpen={openTrackingDrawer}
          onCopy={handleCopyTrackingNumber}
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
          onEdit={openEditOrderModal}
          onShare={handleShareOrder}
          onDelete={setOrderToDelete}
        />
      ),
    },
  ];

  return (
    <div className="package-dashboard">
      <AccountBar />

      <section className="package-summary" aria-label="Tổng quan đơn hàng">
        {summaryCards.map(({ key, label, value, detail, icon: Icon, tone }) => (
          <article className="package-summary-card" key={label}>
            <div className="package-summary-copy">
              <span className="package-summary-label">{label}</span>
              <strong className="package-summary-value">
                {summaryValues[key] ?? value}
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
        ))}
      </section>

      <section className="package-orders" aria-label="Danh sách đơn hàng">
        <div className="package-orders-toolbar">
          <Input.Search
            className="package-orders-search"
            allowClear
            placeholder="Tìm mã vận đơn / sản phẩm / người nhận / SĐT"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Tìm kiếm đơn hàng"
            size="large"
          />
          <Popover
            trigger="click"
            placement="bottomRight"
            open={filterPanelOpen}
            onOpenChange={setFilterPanelOpen}
            content={
              <div className="package-order-filter-panel">
                <div className="package-order-filter-heading">
                  <Typography.Text strong>Lọc theo trạng thái</Typography.Text>
                  {activeStatus !== "Tất cả" && (
                    <Button
                      type="link"
                      size="small"
                      onClick={() => {
                        setActiveStatus("Tất cả");
                        setFilterPanelOpen(false);
                      }}
                    >
                      Xóa lọc
                    </Button>
                  )}
                </div>
                <div className="package-order-filter-list">
                  {orderStatuses.map((status) => (
                    <Button
                      key={status}
                      className={`package-status-filter${activeStatus === status ? " is-active" : ""}`}
                      onClick={() => {
                        setActiveStatus(status);
                        setFilterPanelOpen(false);
                      }}
                    >
                      {status}
                      <span>{countOrdersByStatus(orders, status)}</span>
                    </Button>
                  ))}
                </div>
              </div>
            }
          >
            <Button
              className={`package-order-filter-trigger${activeStatus !== "Tất cả" ? " is-active" : ""}`}
              icon={<Filter size={16} aria-hidden="true" />}
              size="large"
              aria-label="Mở bộ lọc đơn hàng"
            >
              Lọc
            </Button>
          </Popover>
          <Button
            className="package-orders-add-button"
            type="primary"
            icon={<Plus size={16} aria-hidden="true" />}
            size="large"
            onClick={openAddOrderModal}
          >
            Thêm đơn hàng
          </Button>
        </div>

        {ordersError && (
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
            columns={tableColumns}
            dataSource={filteredOrders}
            loading={ordersLoading}
            pagination={false}
            scroll={{ x: 1222 }}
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

      <Drawer
        title={editingOrder ? "Chỉnh sửa đơn hàng" : "Thêm đơn hàng"}
        open={addOrderOpen}
        onClose={closeAddOrderModal}
        width="min(640px, 100vw)"
        closable={!savingOrder}
        maskClosable={!savingOrder}
        keyboard={!savingOrder}
        destroyOnClose
        footer={
          <div className="package-order-drawer-footer">
            <Button
              size="large"
              onClick={closeAddOrderModal}
              disabled={savingOrder}
            >
              Hủy
            </Button>
            <Button
              size="large"
              type="primary"
              onClick={() => form.submit()}
              loading={savingOrder}
            >
              Lưu đơn hàng
            </Button>
          </div>
        }
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSaveOrder}
          initialValues={{
            shippingStatus: "Đang chuẩn bị",
            paymentStatus: "Chưa thu tiền",
            otherFees: [],
          }}
        >
          <div className="package-order-form-grid">
            <Form.Item label="Mã vận đơn" name="trackingNumber">
              <Input
                placeholder="Nhập mã vận đơn"
                maxLength={100}
                size="large"
              />
            </Form.Item>
            <Form.Item label="Mã đơn hàng" name="orderNumber">
              <Input
                placeholder="Không bắt buộc"
                maxLength={100}
                size="large"
              />
            </Form.Item>
            <Form.Item
              className="package-order-form-wide"
              label="Sản phẩm"
              name="product"
            >
              <Input placeholder="Tên sản phẩm" maxLength={200} size="large" />
            </Form.Item>
            <Form.Item label="Trạng thái vận chuyển" name="shippingStatus">
              <Select options={shippingStatusOptions} size="large" />
            </Form.Item>
            <Form.Item label="Trạng thái thu tiền" name="paymentStatus">
              <Select options={paymentStatusOptions} size="large" />
            </Form.Item>
            <Form.Item label="Giá vốn" name="cost">
              <InputNumber
                className="package-order-amount-input"
                min={0}
                precision={0}
                placeholder="0"
                addonAfter="₫"
                formatter={formatCurrencyInput}
                parser={parseCurrencyInput}
                size="large"
              />
            </Form.Item>

            <Form.Item label="Giá thu" name="salePrice">
              <InputNumber
                className="package-order-amount-input"
                min={0}
                precision={0}
                placeholder="0"
                addonAfter="₫"
                formatter={formatCurrencyInput}
                parser={parseCurrencyInput}
                size="large"
              />
            </Form.Item>
            <div className="package-order-extra-cost-section package-order-form-wide">
              <div className="package-order-extra-cost-heading">
                <Typography.Text strong>Chi phí khác</Typography.Text>
              </div>
              <Form.List name="otherFees">
                {(fields, { add, remove }) => (
                  <div className="package-order-extra-cost-list">
                    {fields.map((field, index) => (
                      <div
                        className="package-order-extra-cost-row"
                        key={field.key}
                      >
                        <div className="package-order-extra-cost">
                          <Form.Item name={[field.name, "operator"]} noStyle>
                            <Select
                              options={costOperatorOptions}
                              size="large"
                              aria-label={`Phép tính chi phí ${index + 1}`}
                            />
                          </Form.Item>
                          <Form.Item name={[field.name, "amount"]} noStyle>
                            <InputNumber
                              className="package-order-amount-input"
                              min={0}
                              precision={0}
                              placeholder="Số tiền"
                              addonAfter="₫"
                              formatter={formatCurrencyInput}
                              parser={parseCurrencyInput}
                              size="large"
                              aria-label={`Số tiền chi phí ${index + 1}`}
                            />
                          </Form.Item>
                        </div>
                        <Button
                          type="text"
                          danger
                          icon={<Trash2 size={16} aria-hidden="true" />}
                          aria-label={`Xóa chi phí ${index + 1}`}
                          onClick={() => remove(field.name)}
                        />
                      </div>
                    ))}
                    <Button
                      className="package-order-add-cost"
                      icon={<Plus size={16} aria-hidden="true" />}
                      onClick={() => add({ operator: "+", amount: null })}
                    >
                      Thêm chi phí khác
                    </Button>
                  </div>
                )}
              </Form.List>
            </div>
            <Form.Item label="Người nhận" name="recipient">
              <Input
                placeholder="Tên người nhận"
                maxLength={120}
                size="large"
              />
            </Form.Item>
            <Form.Item label="Số điện thoại" name="phone">
              <Input
                placeholder="Số điện thoại người nhận"
                maxLength={30}
                size="large"
                type="number"
              />
            </Form.Item>
          </div>
        </Form>
      </Drawer>

      <Drawer
        title={trackingDrawerNumber || "Chi tiết vận đơn"}
        open={trackingDrawerOpen}
        onClose={closeTrackingDrawer}
        width="min(100%, 760px)"
        destroyOnClose
      >
        {trackingLoading ? (
          <div style={{ padding: 24, textAlign: "center" }}>
            <Spin />
          </div>
        ) : trackingError ? (
          <Alert type="error" showIcon message={trackingError} />
        ) : trackingResult ? (
          <TrackingTimeline
            checkpoints={trackingResult.checkpoints ?? []}
            loading={false}
            error={null}
            hasCard={false}
          />
        ) : null}
      </Drawer>

      <Modal
        title="Xóa đơn hàng"
        open={Boolean(orderToDelete)}
        onCancel={() => !deletingOrder && setOrderToDelete(null)}
        onOk={handleDeleteOrder}
        okText="Xóa"
        cancelText="Hủy"
        okButtonProps={{ danger: true }}
        confirmLoading={deletingOrder}
        closable={!deletingOrder}
        maskClosable={!deletingOrder}
        keyboard={!deletingOrder}
        centered
        width={300}
      >
        <Typography.Paragraph>
          Xóa đơn hàng{" "}
          <Typography.Text strong>
            {orderToDelete?.trackingNumber}
          </Typography.Text>
          . Thao tác này không thể hoàn tác.
        </Typography.Paragraph>
      </Modal>
    </div>
  );
}
