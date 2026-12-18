import { Alert, Button, Dropdown, Form, Modal, Space, Spin, Tag } from "antd";
import {
  addDoc,
  writeBatch,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
  getDoc,
} from "firebase/firestore";
import dayjs from "dayjs";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AccountBar from "../../components/AccountBar";
import { useUser } from "../../contexts/UserContext";
import { db } from "../../firebase";
import useUserCollection from "../../hooks/useUserCollection";
import useAntMessage from "../../hooks/useAntMessage";
import { useQueryState } from "../../hooks/useQueryState";
import useSharedPackageTables from "../../hooks/useSharedPackageTables";
import { toVND } from "../../utils/helpers";
import { fetchTracking } from "../../utils/spxApi";
import DashboardSummary from "./components/DashboardSummary";
import DeleteOrderModal from "./components/DeleteOrderModal";
import OrderFormDrawer from "./components/OrderFormDrawer";
import ImportOrdersModal from "./components/ImportOrdersModal";
import OrderList from "./components/OrderList";
import TrackingDrawer from "./components/TrackingDrawer";
import PackageTableSharing from "./components/PackageTableSharing";
import { calculateAdditionalCostAdjustment } from "./dashboardConfig";
import { matchesCustomOrderFilter } from "./customOrderFilters";
import { ModalSizes } from "../../contants";
import { useGlobal } from "../../contexts/GlobalContext";

function isWithinDateRange(value, range) {
  if (!range?.[0] || !range?.[1]) {
    return true;
  }

  if (!value) {
    return false;
  }

  const dateValue =
    typeof value?.toDate === "function" ? value.toDate() : value;
  const date = dayjs(dateValue);
  return (
    date.isValid() &&
    !date.isBefore(range[0].startOf("day")) &&
    !date.isAfter(range[1].endOf("day"))
  );
}

export default function DashBoard() {
  const message = useAntMessage();
  const user = useUser();
  const { setCurrencyUnitGlobal, setLoadingCurrency } = useGlobal();
  const [requestedOwnerId, setRequestedOwnerId] = useQueryState(
    "packageOwner",
    "",
  );
  const {
    items: sharedTables,
    revokedOwnerIds,
    loading: sharedTablesLoading,
    error: sharedTablesError,
  } = useSharedPackageTables(user);
  const requestedShare = sharedTables.find(
    (share) => share.ownerUid === requestedOwnerId,
  );
  const requestedShareWasRevoked =
    Boolean(requestedOwnerId) &&
    requestedOwnerId !== user.uid &&
    revokedOwnerIds.includes(requestedOwnerId) &&
    !sharedTablesLoading &&
    !sharedTablesError &&
    !requestedShare;
  const requestedOwnerIsPending =
    Boolean(requestedOwnerId) &&
    requestedOwnerId !== user.uid &&
    (sharedTablesLoading ||
      Boolean(sharedTablesError) ||
      requestedShareWasRevoked);

  useEffect(() => {
    if (
      !user?.uid ||
      !user.email ||
      !requestedOwnerId ||
      requestedOwnerId === user.uid ||
      sharedTablesLoading ||
      sharedTablesError ||
      requestedShare ||
      requestedShareWasRevoked
    ) {
      return;
    }

    setRequestedOwnerId("");
  }, [
    requestedOwnerId,
    requestedShare,
    requestedShareWasRevoked,
    setRequestedOwnerId,
    sharedTablesError,
    sharedTablesLoading,
    user?.email,
    user?.uid,
  ]);

  const activeOwnerId =
    requestedOwnerId === user.uid
      ? user.uid
      : requestedShare?.ownerUid ||
        (requestedOwnerIsPending ? requestedOwnerId : user.uid);
  const readOnly = activeOwnerId !== user.uid;
  const canSelectTables = sharedTables.length > 0 || readOnly;
  const activeTable = sharedTables.find(
    (share) => share.ownerUid === activeOwnerId,
  );
  const activeTableLabel =
    activeOwnerId === user.uid
      ? "Dashboard của tôi"
      : activeTable?.ownerName
        ? `Dashboard của ${activeTable.ownerName}`
        : "Dashboard được chia sẻ";

  function selectPackageTable(ownerId) {
    if (ownerId === user.uid) {
      setRequestedOwnerId("");
      return;
    }
    setRequestedOwnerId(ownerId);
  }

  const {
    items: orders,
    loading: ordersLoading,
    error: ordersError,
  } = useUserCollection(activeOwnerId, "orders", "createdAt");
  const watchlist = useUserCollection(user?.uid, "watchlist", "updatedAt");
  const [selectedOrderStatuses, setSelectedOrderStatuses] = useState([]);
  const [selectedPaymentStatuses, setSelectedPaymentStatuses] = useState([]);
  const [orderDateRange, setOrderDateRange] = useState(null);
  const [receivedDateRange, setReceivedDateRange] = useState(null);
  const [saleDateRange, setSaleDateRange] = useState(null);
  const [search, setSearch] = useState("");
  const [activeCustomOrderFilter, setActiveCustomOrderFilter] = useState(null);
  const [addOrderOpen, setAddOrderOpen] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [importOrdersOpen, setImportOrdersOpen] = useState(false);
  const [importingOrders, setImportingOrders] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [orderToDelete, setOrderToDelete] = useState(null);
  const [deletingOrder, setDeletingOrder] = useState(false);
  const [deletingSelectedOrders, setDeletingSelectedOrders] = useState(false);
  const [trackingDrawerOpen, setTrackingDrawerOpen] = useState(false);
  const [trackingDrawerNumber, setTrackingDrawerNumber] = useState("");
  const [externalTracking, setExternalTracking] = useState(null);
  const [trackingResult, setTrackingResult] = useState(null);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingError, setTrackingError] = useState("");
  const [updatingWatchlistTrackingNumber, setUpdatingWatchlistTrackingNumber] =
    useState("");
  const trackingRequestIdRef = useRef(0);
  const [form] = Form.useForm();

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return orders.filter((order) => {
      const matchesCustomFilter = matchesCustomOrderFilter(
        order,
        activeCustomOrderFilter,
      );
      const matchesStatus =
        (selectedOrderStatuses.length === 0 ||
          selectedOrderStatuses.includes(order.orderStatus)) &&
        (selectedPaymentStatuses.length === 0 ||
          selectedPaymentStatuses.includes(order.paymentStatus));
      const matchesSearch =
        !query ||
        [
          order.orderNumber,
          order.trackingNumber,
          order.product,
          order.recipient,
          order.phone,
          order.distributor,
          order.receivedAddress,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLocaleLowerCase().includes(query));
      const matchesOrderDate = isWithinDateRange(
        order.orderDate,
        orderDateRange,
      );
      const matchesReceivedDate = isWithinDateRange(
        order.receivedDate,
        receivedDateRange,
      );
      const matchesSaleDate = isWithinDateRange(order.saleDate, saleDateRange);
      return (
        matchesCustomFilter &&
        matchesStatus &&
        matchesSearch &&
        matchesOrderDate &&
        matchesReceivedDate &&
        matchesSaleDate
      );
    });
  }, [
    orderDateRange,
    orders,
    activeCustomOrderFilter,
    receivedDateRange,
    saleDateRange,
    search,
    selectedOrderStatuses,
    selectedPaymentStatuses,
  ]);

  const financialTotals = useMemo(
    () =>
      filteredOrders.reduce(
        (totals, order) => {
          if (order.orderStatus === "Đã hủy") {
            return totals;
          }

          const cost = Number(order.cost) || 0;
          const sale = Number(order.salePrice) || 0;
          const isCollected = order.paymentStatus === "Đã thu tiền";
          const isSoldUncollected =
            order.orderStatus === "Đã bán ra" && !isCollected;
          const otherCosts = calculateAdditionalCostAdjustment(order);
          const isAmountToPay = ["Đang chuẩn bị", "Đang vận chuyển"].includes(
            order.orderStatus,
          );

          return {
            capital: totals.capital + cost,
            sales: totals.sales + sale,
            amountToPay: totals.amountToPay + (isAmountToPay ? cost : 0),
            amountPaid: totals.amountPaid + (!isAmountToPay ? cost : 0),
            otherCosts: totals.otherCosts + otherCosts,
            collected: totals.collected + (isCollected ? sale : 0),
            uncollected: totals.uncollected + (isCollected ? 0 : sale),
            soldUncollected:
              totals.soldUncollected + (isSoldUncollected ? sale : 0),
            estimatedProfit: totals.estimatedProfit + sale - cost + otherCosts,
            currentProfit:
              totals.currentProfit +
              (isCollected ? sale - cost + otherCosts : 0),
          };
        },
        {
          capital: 0,
          sales: 0,
          amountToPay: 0,
          amountPaid: 0,
          otherCosts: 0,
          collected: 0,
          uncollected: 0,
          soldUncollected: 0,
          estimatedProfit: 0,
          currentProfit: 0,
        },
      ),
    [filteredOrders],
  );
  const summaryValues = {
    capital: toVND(financialTotals.capital),
    sales: toVND(financialTotals.sales),
    amountToPay: toVND(financialTotals.amountToPay),
    amountPaid: toVND(financialTotals.amountPaid),
    profit: toVND(financialTotals.estimatedProfit),
    currentProfit: toVND(financialTotals.currentProfit),
    otherCosts: toVND(financialTotals.otherCosts),
    collected: toVND(financialTotals.collected),
    walletBalance: toVND(financialTotals.collected),
    uncollected: toVND(financialTotals.uncollected),
    soldUncollected: toVND(financialTotals.soldUncollected),
  };

  const loadCurrencySettings = useCallback(
    async ({ ownerId = activeOwnerId, globalOnly = false } = {}) => {
      if (!ownerId) return;
      if (globalOnly && (!user?.uid || activeOwnerId !== user.uid)) {
        return;
      }
      setLoadingCurrency(true);
      try {
        const currencyRef = doc(
          db,
          "users",
          ownerId,
          "accountSettings",
          "currencyUnitSettings",
        );
        const snapshot = await getDoc(currencyRef);
        const settings = snapshot.data();
        const currencyUnit =
          typeof settings?.currencyUnit === "number"
            ? settings.currencyUnit
            : 1;
        setCurrencyUnitGlobal(currencyUnit);
        return currencyUnit;
      } catch (error) {
        console.error("Failed to load currency settings:", error);
      } finally {
        setLoadingCurrency(false);
      }
    },
    [activeOwnerId, user?.uid, setLoadingCurrency, setCurrencyUnitGlobal],
  );

  useEffect(() => {
    const handleReloadCurrency = () => {
      loadCurrencySettings({ globalOnly: true });
    };

    window.addEventListener("reload-currency-global", handleReloadCurrency);

    return () => {
      window.removeEventListener(
        "reload-currency-global",
        handleReloadCurrency,
      );
    };
  }, [loadCurrencySettings]);

  useEffect(() => {
    if (!activeOwnerId) return;
    loadCurrencySettings();
  }, [activeOwnerId, loadCurrencySettings]);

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
      distributor: order.distributor ?? "",
      orderStatus: order.orderStatus ?? "Đang chuẩn bị",
      cost: order.cost ?? null,
      otherFees: Array.isArray(order.otherFees)
        ? order.otherFees
            .filter((fee) => fee?.amount != null)
            .map((fee) => ({
              ...fee,
              operator: fee.operator === "-" ? "-" : "+",
            }))
        : [],
      salePrice: order.salePrice ?? null,
      paymentStatus: order.paymentStatus ?? "Chưa thu tiền",
      recipient: order.recipient ?? "",
      phone: order.phone ?? "",
      receivedAddress: order.receivedAddress ?? "",
      orderDate: order.orderDate ? dayjs(order.orderDate) : null,
      receivedDate: order.receivedDate ? dayjs(order.receivedDate) : null,
      saleDate: order.saleDate ? dayjs(order.saleDate) : null,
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
        distributor: values.distributor?.trim() || null,
        orderStatus: values.orderStatus,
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
        receivedAddress: values.receivedAddress ?? "",
        orderDate: values.orderDate?.format("YYYY-MM-DD") ?? null,
        receivedDate: values.receivedDate?.format("YYYY-MM-DD") ?? null,
        saleDate: values.saleDate?.format("YYYY-MM-DD") ?? null,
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

  async function handleImportOrders(importedOrders) {
    if (!user?.uid || importedOrders.length === 0) {
      return false;
    }

    setImportingOrders(true);
    let importedCount = 0;
    try {
      const ordersCollection = collection(db, "users", user.uid, "orders");
      for (let offset = 0; offset < importedOrders.length; offset += 500) {
        const batch = writeBatch(db);
        const orderChunk = importedOrders.slice(offset, offset + 500);
        orderChunk.forEach((order) => {
          const orderRef = doc(ordersCollection);
          batch.set(orderRef, {
            ...order,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
        await batch.commit();
        importedCount += orderChunk.length;
      }

      message.success(`Đã nhập ${importedCount} đơn hàng`);
      return true;
    } catch (error) {
      console.error("Failed to import package orders:", error);
      if (importedCount > 0) {
        message.error(
          `Đã nhập ${importedCount} đơn hàng trước khi xảy ra lỗi. Vui lòng kiểm tra danh sách trước khi nhập lại.`,
        );
        setImportOrdersOpen(false);
        return true;
      }
      message.error("Không thể nhập đơn hàng. Vui lòng thử lại.");
      return false;
    } finally {
      setImportingOrders(false);
    }
  }

  async function handleDeleteSelectedOrders(orderIds) {
    if (!user?.uid || orderIds.length === 0) {
      return false;
    }

    setDeletingSelectedOrders(true);
    let deletedCount = 0;
    try {
      for (let offset = 0; offset < orderIds.length; offset += 500) {
        const batch = writeBatch(db);
        const idChunk = orderIds.slice(offset, offset + 500);
        idChunk.forEach((orderId) => {
          batch.delete(doc(db, "users", user.uid, "orders", orderId));
        });
        await batch.commit();
        deletedCount += idChunk.length;
      }

      message.success(`Đã xóa ${deletedCount} đơn hàng`);
      return true;
    } catch (error) {
      console.error("Failed to delete selected package orders:", error);
      if (deletedCount > 0) {
        message.error(
          `Đã xóa ${deletedCount} đơn hàng trước khi xảy ra lỗi. Hãy kiểm tra danh sách và thử lại với các đơn còn lại.`,
        );
        return true;
      }
      message.error("Không thể xóa các đơn hàng đã chọn. Vui lòng thử lại.");
      return false;
    } finally {
      setDeletingSelectedOrders(false);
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

  async function openTrackingDrawer(trackingNumber, external = null) {
    const requestId = ++trackingRequestIdRef.current;
    setTrackingDrawerNumber(trackingNumber);
    setExternalTracking(external);
    setTrackingDrawerOpen(true);
    setTrackingResult(null);
    setTrackingError("");
    if (external) {
      setTrackingLoading(false);
      return;
    }
    setTrackingLoading(true);

    try {
      const result = await fetchTracking(trackingNumber);
      if (requestId === trackingRequestIdRef.current) {
        setTrackingResult(result);
      }
    } catch (error) {
      console.error("Failed to fetch tracking detail:", error);
      if (requestId === trackingRequestIdRef.current) {
        setTrackingError("Không thể tải thông tin vận đơn.");
      }
    } finally {
      if (requestId === trackingRequestIdRef.current) {
        setTrackingLoading(false);
      }
    }
  }

  async function toggleTrackingWatchlist(trackingNumber, isWatching, latest) {
    const normalizedTrackingNumber = String(trackingNumber || "")
      .trim()
      .toUpperCase();
    if (!user?.uid || !/^SPX[A-Z0-9]{8,}$/.test(normalizedTrackingNumber)) {
      message.error("Không thể cập nhật mã vận đơn SPX trong watchlist");
      return;
    }

    const watchlistRef = doc(
      db,
      "users",
      user.uid,
      "watchlist",
      normalizedTrackingNumber,
    );
    setUpdatingWatchlistTrackingNumber(normalizedTrackingNumber);
    try {
      if (isWatching) {
        await deleteDoc(watchlistRef);
        message.success("Đã bỏ theo dõi đơn");
        return;
      }

      const alreadyWatching = watchlist.items.some(
        (item) =>
          String(item.trackingNumber || "").toUpperCase() ===
          normalizedTrackingNumber,
      );
      if (alreadyWatching) {
        message.info("Đơn này đã có trong watchlist");
        return;
      }

      await setDoc(
        watchlistRef,
        {
          trackingNumber: normalizedTrackingNumber,
          lastCheckpointTime: latest?.time ?? "",
          lastStatus: latest?.description ?? "",
          addedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
      message.success("Đã theo dõi đơn hàng");
    } catch (error) {
      console.error("Failed to update tracking watchlist:", error);
      message.error("Không thể cập nhật watchlist. Vui lòng thử lại.");
    } finally {
      setUpdatingWatchlistTrackingNumber("");
    }
  }

  function closeTrackingDrawer() {
    trackingRequestIdRef.current += 1;
    setTrackingDrawerOpen(false);
    setExternalTracking(null);
    setTrackingLoading(false);
  }

  async function handleCopyTrackingNumber(trackingNumber, text) {
    try {
      await navigator.clipboard?.writeText(trackingNumber);
      message.success(`Đã sao chép ${text}`);
    } catch (error) {
      console.error("Failed to copy tracking number:", error);
      message.error(`Không thể sao chép ${text}`);
    }
  }

  return (
    <div className="package-dashboard">
      <AccountBar hideComponent showHello />
      <DashboardSummary
        readOnly={readOnly}
        values={summaryValues}
        userId={user?.uid}
        sharingControl={
          !readOnly ? (
            <PackageTableSharing
              ownerId={user.uid}
              ownerName={user.displayName}
              ownerEmail={user.email}
            />
          ) : null
        }
        selectPackageTable={
          sharedTablesLoading ? (
            <Button loading icon={<Spin size="small" />}>
              Dashboard được chia sẻ
            </Button>
          ) : (
            canSelectTables && (
              <Space
                wrap
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                }}
              >
                {!sharedTablesLoading &&
                  !sharedTablesError &&
                  sharedTables.length > 0 && (
                    <Dropdown
                      trigger={["click"]}
                      placement="bottomRight"
                      menu={{
                        selectable: true,
                        selectedKeys: [activeOwnerId],
                        onClick: ({ key }) => selectPackageTable(key),
                        items: [
                          { key: user.uid, label: "Dashboard của tôi" },
                          ...sharedTables.map((share) => ({
                            key: share.ownerUid,
                            label: share.ownerName
                              ? `Dashboard của ${share.ownerName}`
                              : "Dashboard được chia sẻ",
                          })),
                        ],
                      }}
                    >
                      <Button aria-label="Chọn bảng đơn hàng">
                        {activeTableLabel}
                      </Button>
                    </Dropdown>
                  )}
              </Space>
            )
          )
        }
      />
      <OrderList
        userId={user?.uid}
        orders={orders}
        filteredOrders={filteredOrders}
        loading={ordersLoading}
        error={ordersError}
        search={search}
        onSearchChange={setSearch}
        selectedOrderStatuses={selectedOrderStatuses}
        selectedPaymentStatuses={selectedPaymentStatuses}
        orderDateRange={orderDateRange}
        receivedDateRange={receivedDateRange}
        saleDateRange={saleDateRange}
        onApplyFilters={(filters) => {
          setSelectedOrderStatuses(filters.selectedOrderStatuses);
          setSelectedPaymentStatuses(filters.selectedPaymentStatuses);
          setOrderDateRange(filters.orderDateRange);
          setReceivedDateRange(filters.receivedDateRange);
          setSaleDateRange(filters.saleDateRange);
        }}
        onAdd={openAddOrderModal}
        onImport={() => setImportOrdersOpen(true)}
        onCustomOrderFilterChange={setActiveCustomOrderFilter}
        onOpenTracking={openTrackingDrawer}
        onCopyTrackingNumber={handleCopyTrackingNumber}
        onToggleWatchlist={toggleTrackingWatchlist}
        watchlistItems={watchlist.items}
        watchlistLoading={watchlist.loading}
        updatingWatchlistTrackingNumber={updatingWatchlistTrackingNumber}
        onEdit={openEditOrderModal}
        onShare={handleShareOrder}
        onDelete={setOrderToDelete}
        summaryValues={summaryValues}
        onDeleteSelected={handleDeleteSelectedOrders}
        deletingSelectedOrders={deletingSelectedOrders}
        readOnly={readOnly}
      />
      <OrderFormDrawer
        form={form}
        open={addOrderOpen}
        editingOrder={editingOrder}
        orders={orders}
        saving={savingOrder}
        onClose={closeAddOrderModal}
        onSave={handleSaveOrder}
      />
      <ImportOrdersModal
        open={importOrdersOpen}
        saving={importingOrders}
        onClose={() => setImportOrdersOpen(false)}
        onImport={handleImportOrders}
      />
      <TrackingDrawer
        trackingNumber={trackingDrawerNumber}
        open={trackingDrawerOpen}
        loading={trackingLoading}
        error={trackingError}
        result={trackingResult}
        externalTracking={externalTracking}
        onClose={closeTrackingDrawer}
        watchlistItems={watchlist.items}
        watchlistLoading={watchlist.loading}
        updatingWatchlistTrackingNumber={updatingWatchlistTrackingNumber}
        onToggleWatchlist={toggleTrackingWatchlist}
      />
      <DeleteOrderModal
        order={orderToDelete}
        deleting={deletingOrder}
        onCancel={() => !deletingOrder && setOrderToDelete(null)}
        onConfirm={handleDeleteOrder}
      />
      <Modal
        title="Quyền xem đã bị thu hồi"
        open={requestedShareWasRevoked}
        closable={false}
        mask={{
          closable: false,
        }}
        keyboard={false}
        okCancel={false}
        okText="OK"
        onOk={() => {
          setRequestedOwnerId("");
        }}
        width={ModalSizes.small}
        centered
        footer={[
          <Button
            key="ok"
            type="primary"
            onClick={() => {
              setRequestedOwnerId("");
            }}
          >
            OK
          </Button>,
        ]}
      >
        Bạn không còn quyền xem bảng này.
      </Modal>
    </div>
  );
}
