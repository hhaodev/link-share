import {
  Alert,
  Button,
  Dropdown,
  Empty,
  Input,
  Spin,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  MoreHorizontal,
  Pencil,
  Plus,
  Sheet,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { useEffect, useLayoutEffect, useState } from "react";
import { db } from "../../../firebase";
import useAntMessage from "../../../hooks/useAntMessage";
import { formatDate, toVND } from "../../../utils/helpers";
import {
  calculateAdditionalCostAdjustment,
  getAdditionalCosts,
  orderStatusColors,
  orderStatusOptions,
  paymentStatusOptions,
} from "../dashboardConfig";
import { buildOrdersXlsx, mapOrdersForExport } from "../exportOrdersXlsx";
import ColumnConfigFilter from "./ColumnConfigFilter";
import CustomOrderFilterDrawer from "./CustomOrderFilterDrawer";
import DeleteOrderModal from "./DeleteOrderModal";
import OrderDetailDrawer from "./OrderDetailDrawer";
import OrderFilterPanel from "./OrderFilterPanel";
import InlineOrderStatus from "./InlineOrderStatus";

function OrderActions({ order, onEdit, onShare, onDelete }) {
  return (
    <div style={{ display: "flex", gap: "8px", flexDirection: "column" }}>
      {/* <Button
        type="text"
        icon={<Pencil size={18} aria-hidden="true" />}
        aria-label={`Thao tác đơn ${order.trackingNumber}`}
        onClick={() => onEdit(order)}
      /> */}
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
            // {
            //   key: "share",
            //   label: "Chia sẻ",
            //   icon: <Share2 size={15} aria-hidden="true" />,
            //   onClick: () => onShare(order),
            // },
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
      const profit =
        order?.salePrice -
        order?.cost +
        calculateAdditionalCostAdjustment(order);
      const cost = Number(order?.cost);
      const profitPercentage =
        Number.isFinite(profit) && Number.isFinite(cost) && cost > 0
          ? ((profit / cost) * 100).toFixed(1)
          : null;

      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <Typography.Text>{toVND(profit)}</Typography.Text>
          {profitPercentage && (
            <Typography.Text>({profitPercentage ?? "—"}%)</Typography.Text>
          )}
        </div>
      );
    },
  },
  {
    title: "Trạng thái đơn hàng",
    dataIndex: "orderStatus",
    key: "orderStatus",
    render: (_, order, __, readOnly) => (
      <InlineOrderStatus
        order={order}
        field="orderStatus"
        options={orderStatusOptions}
        colors={orderStatusColors}
        readOnly={readOnly}
      />
    ),
  },
  {
    title: "Trạng thái thu tiền",
    dataIndex: "paymentStatus",
    key: "paymentStatus",
    render: (_, order, __, readOnly) => (
      <InlineOrderStatus
        order={order}
        field="paymentStatus"
        options={paymentStatusOptions}
        readOnly={readOnly}
      />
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
      order.orderDate || order.receivedDate || order.saleDate ? (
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
          {order.saleDate && (
            <div className="package-order-prices-item">
              <Typography.Text>Ngày bán:</Typography.Text>
              <Typography.Text>{formatDate(order.saleDate)}</Typography.Text>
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

function normalizeCustomFilterState(storedState) {
  const rawTags = Array.isArray(storedState) ? storedState : storedState?.tags;
  const tags = Array.isArray(rawTags)
    ? rawTags.filter(
        (tag) =>
          tag &&
          typeof tag.id === "string" &&
          typeof tag.name === "string" &&
          (tag.logic === "and" || tag.logic === "or") &&
          Array.isArray(tag.rules) &&
          tag.rules.every(
            (rule) =>
              rule &&
              typeof rule.field === "string" &&
              typeof rule.operator === "string",
          ),
      )
    : [];
  return {
    tags,
    selectedTagId:
      typeof storedState?.selectedTagId === "string" &&
      tags.some((tag) => tag.id === storedState.selectedTagId)
        ? storedState.selectedTagId
        : null,
  };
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
  saleDateRange,
  onApplyFilters,
  onAdd,
  onImport,
  onOpenTracking,
  onCopyTrackingNumber,
  onToggleWatchlist,
  watchlistItems,
  watchlistLoading,
  updatingWatchlistTrackingNumber,
  onEdit,
  onShare,
  onDelete,
  summaryValues,
  onDeleteSelected,
  deletingSelectedOrders,
  onCustomOrderFilterChange,
  readOnly = false,
}) {
  const message = useAntMessage();
  const storageKey = columnPreferenceKey(userId);
  const [visibleColumnKeys, setVisibleColumnKeys] = useState(
    defaultVisibleColumnKeys,
  );
  const [loadedStorageKey, setLoadedStorageKey] = useState(null);
  const [viewingOrder, setViewingOrder] = useState(false);
  const [viewingOrderData, setViewingOrderData] = useState(null);
  const viewingSpxTrackingNumber =
    String(viewingOrderData?.trackingNumber || "")
      .match(/\bSPX[A-Z0-9]{8,}\b/i)?.[0]
      .toUpperCase() || "";
  const [selectedOrderIds, setSelectedOrderIds] = useState([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [customFilterTags, setCustomFilterTags] = useState([]);
  const [customFilterTagsLoading, setCustomFilterTagsLoading] = useState(true);
  const [customFilterTagsLoadError, setCustomFilterTagsLoadError] =
    useState(false);
  const [activeCustomFilterTagId, setActiveCustomFilterTagId] = useState(null);
  const [savingCustomFilterState, setSavingCustomFilterState] = useState(false);
  const [customFilterDrawerOpen, setCustomFilterDrawerOpen] = useState(false);
  const [editingCustomFilterTag, setEditingCustomFilterTag] = useState(null);

  useLayoutEffect(() => {
    setVisibleColumnKeys(readVisibleColumnKeys(storageKey));
    setLoadedStorageKey(storageKey);
  }, [storageKey]);

  useEffect(() => {
    if (!userId) {
      setCustomFilterTags([]);
      setCustomFilterTagsLoading(false);
      setCustomFilterTagsLoadError(false);
      setActiveCustomFilterTagId(null);
      onCustomOrderFilterChange(null);
      return undefined;
    }

    setCustomFilterTagsLoading(true);
    setCustomFilterTagsLoadError(false);
    const filterDocument = doc(
      db,
      "users",
      userId,
      "accountSettings",
      "orderFilters",
    );
    const unsubscribe = onSnapshot(
      filterDocument,
      (snapshot) => {
        const storedFilterState = normalizeCustomFilterState(
          snapshot.exists() ? snapshot.data() : null,
        );
        const selectedTag = storedFilterState.tags.find(
          ({ id }) => id === storedFilterState.selectedTagId,
        );
        setCustomFilterTags(storedFilterState.tags);
        setCustomFilterTagsLoading(false);
        setCustomFilterTagsLoadError(false);
        setActiveCustomFilterTagId(selectedTag?.id ?? null);
        onCustomOrderFilterChange(
          selectedTag
            ? { logic: selectedTag.logic, rules: selectedTag.rules }
            : null,
        );
      },
      (error) => {
        console.error("Failed to sync custom order filters:", error);
        setCustomFilterTagsLoading(false);
        setCustomFilterTagsLoadError(true);
        message.error("Không thể tải tag lọc từ tài khoản");
      },
    );
    return unsubscribe;
  }, [message, onCustomOrderFilterChange, readOnly, userId]);

  useLayoutEffect(() => {
    if (loadedStorageKey !== storageKey) return;

    try {
      localStorage.setItem(storageKey, JSON.stringify(visibleColumnKeys));
    } catch (error) {
      console.error("Failed to save order table column preferences:", error);
      message.error("Không thể lưu cấu hình cột bảng");
    }
  }, [loadedStorageKey, message, storageKey, visibleColumnKeys]);

  useLayoutEffect(() => {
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

    if (/^[A-Z0-9]{8}$/i.test(trackingNumber)) {
      const url = new URL("https://donhang.ghn.vn/");
      url.searchParams.set("order_code", trackingNumber.toUpperCase());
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

  async function persistCustomFilterState(tags, selectedTagId) {
    if (!userId || savingCustomFilterState) return false;
    setSavingCustomFilterState(true);
    try {
      await setDoc(
        doc(db, "users", userId, "accountSettings", "orderFilters"),
        { tags, selectedTagId },
        { merge: true },
      );
      return true;
    } catch (error) {
      console.error("Failed to save custom order filters:", error);
      message.error("Không thể đồng bộ tag lọc lên tài khoản");
      return false;
    } finally {
      setSavingCustomFilterState(false);
    }
  }

  async function saveCustomFilterTag(filter, editingTagId) {
    if (editingTagId) {
      const nextTags = customFilterTags.map((tag) =>
        tag.id === editingTagId ? { ...tag, ...filter } : tag,
      );
      if (!customFilterTags.some(({ id }) => id === editingTagId)) return;
      if (
        !(await persistCustomFilterState(nextTags, activeCustomFilterTagId))
      ) {
        return;
      }
      setCustomFilterTags(nextTags);
      if (activeCustomFilterTagId === editingTagId) {
        onCustomOrderFilterChange({ logic: filter.logic, rules: filter.rules });
      }
      setCustomFilterDrawerOpen(false);
      setEditingCustomFilterTag(null);
      message.success(`Đã cập nhật tag "${filter.name}"`);
      return;
    }

    const tag = {
      ...filter,
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    };
    const nextTags = [...customFilterTags, tag];
    if (!(await persistCustomFilterState(nextTags, tag.id))) {
      return;
    }
    setCustomFilterTags(nextTags);
    setActiveCustomFilterTagId(tag.id);
    onCustomOrderFilterChange({ logic: tag.logic, rules: tag.rules });
    setCustomFilterDrawerOpen(false);
    message.success(`Đã tạo tag "${tag.name}"`);
  }

  async function toggleCustomFilterTag(tag) {
    if (customFilterTagsLoading || savingCustomFilterState) return;
    const selectedTag = activeCustomFilterTagId === tag.id ? null : tag;
    const selectedTagId = selectedTag?.id ?? null;
    if (!(await persistCustomFilterState(customFilterTags, selectedTagId))) {
      return;
    }
    setActiveCustomFilterTagId(selectedTag?.id ?? null);
    onCustomOrderFilterChange(
      selectedTag
        ? { logic: selectedTag.logic, rules: selectedTag.rules }
        : null,
    );
  }

  async function removeCustomFilterTag(tag) {
    const nextTags = customFilterTags.filter(({ id }) => id !== tag.id);
    const selectedTagId =
      activeCustomFilterTagId === tag.id ? null : activeCustomFilterTagId;
    if (!(await persistCustomFilterState(nextTags, selectedTagId))) {
      return;
    }
    setCustomFilterTags(nextTags);
    if (activeCustomFilterTagId === tag.id) {
      setActiveCustomFilterTagId(null);
      onCustomOrderFilterChange(null);
    }
  }

  async function moveCustomFilterTag(tagId, offset) {
    const currentIndex = customFilterTags.findIndex(({ id }) => id === tagId);
    const targetIndex = currentIndex + offset;
    if (
      currentIndex < 0 ||
      targetIndex < 0 ||
      targetIndex >= customFilterTags.length
    ) {
      return;
    }

    const nextTags = [...customFilterTags];
    [nextTags[currentIndex], nextTags[targetIndex]] = [
      nextTags[targetIndex],
      nextTags[currentIndex],
    ];
    if (!(await persistCustomFilterState(nextTags, activeCustomFilterTagId))) {
      return;
    }
    setCustomFilterTags(nextTags);
  }

  function openCustomFilterDrawer(filter = null) {
    setEditingCustomFilterTag(filter);
    setCustomFilterDrawerOpen(true);
  }

  function closeCustomFilterDrawer() {
    if (savingCustomFilterState) return;
    setCustomFilterDrawerOpen(false);
    setEditingCustomFilterTag(null);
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

  async function confirmDeleteSelectedOrders() {
    const deleted = await onDeleteSelected(selectedOrderIds);
    if (deleted) {
      setSelectedOrderIds([]);
      setBulkDeleteOpen(false);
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
    ...orderColumns.slice(1).map((column) => ({
      ...column,
      render: column.render
        ? (value, order, index) => column.render(value, order, index, readOnly)
        : undefined,
    })),
    {
      key: "actions",
      width: 30,
      align: "center",
      fixed: "right",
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

  const visibleColumns = tableColumns
    .filter(({ key }) => visibleColumnKeys.includes(key))
    .filter(({ key }) => !readOnly || key !== "actions");

  return (
    <section className="package-orders" aria-label="Danh sách đơn hàng">
      <div className="package-orders-toolbar">
        <Input
          allowClear
          placeholder="Tìm mã đơn hàng, mã vận đơn, sản phẩm, nhà phân phối, người nhận, SĐT, địa chỉ."
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          aria-label="Tìm kiếm đơn hàng"
          size="large"
        />
        <Space.Compact>
          {!readOnly && selectedOrderIds.length > 0 && (
            <Button
              type="primary"
              danger
              size="large"
              icon={<Trash2 size={16} aria-hidden="true" />}
              loading={deletingSelectedOrders}
              onClick={() => setBulkDeleteOpen(true)}
            >
              ({selectedOrderIds.length})
            </Button>
          )}
          <Dropdown
            trigger={["click"]}
            menu={{
              items: [
                ...(!readOnly
                  ? [
                      {
                        key: "import",
                        label: "Nhập từ Excel",
                        icon: <Upload size={16} aria-hidden="true" />,
                        onClick: onImport,
                      },
                    ]
                  : []),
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
            <Button
              icon={<Sheet size={16} aria-hidden="true" />}
              size="large"
              title="Nhập hoặc xuất Excel"
            />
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
            saleDateRange={saleDateRange}
            onApply={onApplyFilters}
          />
          {!readOnly && (
            <Button
              type="primary"
              size="large"
              icon={<Plus size={16} aria-hidden="true" />}
              onClick={onAdd}
            />
          )}
        </Space.Compact>
      </div>
      <DeleteOrderModal
        selectedCount={
          !readOnly && bulkDeleteOpen ? selectedOrderIds.length : 0
        }
        deleting={deletingSelectedOrders}
        onCancel={() => !deletingSelectedOrders && setBulkDeleteOpen(false)}
        onConfirm={confirmDeleteSelectedOrders}
      />

      <div
        className="package-order-filter-tags"
        style={{
          display: "grid",
          gap: 8,
          padding: "10px 12px",
          borderBottom: "1px solid var(--app-border-subtle)",
        }}
      >
        <Space wrap>
          <Typography.Text strong>Tag:</Typography.Text>
          {customFilterTags.map((tag, index) => (
            <Space.Compact key={tag.id}>
              <Button
                type={
                  activeCustomFilterTagId === tag.id ? "primary" : "default"
                }
                size="medium"
                disabled={
                  customFilterTagsLoading ||
                  savingCustomFilterState ||
                  customFilterTagsLoadError
                }
                onClick={() => toggleCustomFilterTag(tag)}
              >
                {tag.name}
              </Button>
              <Dropdown
                trigger={["click"]}
                placement="bottomRight"
                menu={{
                  items: [
                    {
                      key: "edit",
                      label: "Chỉnh sửa",
                      icon: <Pencil size={14} aria-hidden="true" />,
                      onClick: () => openCustomFilterDrawer(tag),
                    },
                    {
                      key: "move-up",
                      label: "Chuyển lên",
                      icon: <ArrowUp size={14} aria-hidden="true" />,
                      disabled: index === 0,
                      onClick: () => moveCustomFilterTag(tag.id, -1),
                    },
                    {
                      key: "move-down",
                      label: "Chuyển xuống",
                      icon: <ArrowDown size={14} aria-hidden="true" />,
                      disabled: index === customFilterTags.length - 1,
                      onClick: () => moveCustomFilterTag(tag.id, 1),
                    },
                    { key: "tag-divider", type: "divider" },
                    {
                      key: "delete",
                      label: "Xóa tag",
                      danger: true,
                      icon: <X size={14} aria-hidden="true" />,
                      onClick: () => removeCustomFilterTag(tag),
                    },
                  ],
                  disabled:
                    customFilterTagsLoading ||
                    savingCustomFilterState ||
                    customFilterTagsLoadError,
                }}
              >
                <Button
                  size="medium"
                  icon={<MoreHorizontal size={14} aria-hidden="true" />}
                  aria-label={`Tùy chọn tag ${tag.name}`}
                  disabled={
                    customFilterTagsLoading ||
                    savingCustomFilterState ||
                    customFilterTagsLoadError
                  }
                />
              </Dropdown>
            </Space.Compact>
          ))}
          {!customFilterTagsLoading &&
            !savingCustomFilterState &&
            !customFilterTagsLoadError && (
              <Button
                size="medium"
                icon={<Plus size={14} aria-hidden="true" />}
                disabled={
                  customFilterTagsLoading ||
                  savingCustomFilterState ||
                  customFilterTagsLoadError
                }
                onClick={() => openCustomFilterDrawer()}
              />
            )}
          {(customFilterTagsLoading || savingCustomFilterState) && (
            <Button disabled icon={<Spin size="small" />} />
          )}
        </Space>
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
          rowSelection={
            readOnly
              ? undefined
              : {
                  selectedRowKeys: selectedOrderIds,
                  onChange: setSelectedOrderIds,
                }
          }
          columns={visibleColumns}
          dataSource={filteredOrders}
          loading={loading}
          pagination={filteredOrders.length > 10 ? { pageSize: 10 } : false}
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
                  [
                    "button",
                    "a",
                    "input",
                    "textarea",
                    "select",
                    "[role='button']",
                    "[role='menuitem']",
                    ".ant-select",
                    ".ant-select-dropdown",
                    ".ant-dropdown",
                    ".ant-popover",
                    ".ant-picker",
                    ".ant-modal",
                  ].join(","),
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
        onEdit={readOnly ? undefined : onEdit}
        onCopy={onCopyTrackingNumber}
        onOpenTracking={openTrackingFromDetail}
        onToggleWatchlist={onToggleWatchlist}
        isWatching={watchlistItems.some(
          (item) =>
            String(item.trackingNumber || "")
              .trim()
              .toUpperCase() === viewingSpxTrackingNumber,
        )}
        updatingWatchlist={
          updatingWatchlistTrackingNumber === viewingSpxTrackingNumber
        }
        watchlistLoading={watchlistLoading}
      />
      <CustomOrderFilterDrawer
        open={customFilterDrawerOpen}
        filter={editingCustomFilterTag}
        saving={savingCustomFilterState}
        onCancel={closeCustomFilterDrawer}
        onSave={saveCustomFilterTag}
      />
    </section>
  );
}
