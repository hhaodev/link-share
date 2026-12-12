import { Button, DatePicker, Drawer, Select } from "antd";
import { useState } from "react";
import { Filter } from "lucide-react";
import {
  countOrdersByStatus,
  orderStatuses,
  paymentStatusOptions,
} from "../dashboardConfig";
import { DrawerSizes } from "../../../contants";

export default function OrderFilterPanel({
  orders,
  selectedOrderStatuses,
  selectedPaymentStatuses,
  orderDateRange,
  receivedDateRange,
  saleDateRange,
  onApply,
}) {
  const [open, setOpen] = useState(false);
  const [draftOrderStatuses, setDraftOrderStatuses] = useState(
    selectedOrderStatuses,
  );
  const [draftPaymentStatuses, setDraftPaymentStatuses] = useState(
    selectedPaymentStatuses,
  );
  const [draftOrderDateRange, setDraftOrderDateRange] =
    useState(orderDateRange);
  const [draftReceivedDateRange, setDraftReceivedDateRange] =
    useState(receivedDateRange);
  const [draftSaleDateRange, setDraftSaleDateRange] =
    useState(saleDateRange);

  function openPanel() {
    setDraftOrderStatuses(selectedOrderStatuses);
    setDraftPaymentStatuses(selectedPaymentStatuses);
    setDraftOrderDateRange(orderDateRange);
    setDraftReceivedDateRange(receivedDateRange);
    setDraftSaleDateRange(saleDateRange);
    setOpen(true);
  }

  function applyFilters() {
    onApply({
      selectedOrderStatuses: draftOrderStatuses,
      selectedPaymentStatuses: draftPaymentStatuses,
      orderDateRange: draftOrderDateRange,
      receivedDateRange: draftReceivedDateRange,
      saleDateRange: draftSaleDateRange,
    });
    setOpen(false);
  }

  function clearFilters() {
    const clearedFilters = {
      selectedOrderStatuses: [],
      selectedPaymentStatuses: [],
      orderDateRange: null,
      receivedDateRange: null,
      saleDateRange: null,
    };
    setDraftOrderStatuses(clearedFilters.selectedOrderStatuses);
    setDraftPaymentStatuses(clearedFilters.selectedPaymentStatuses);
    setDraftOrderDateRange(clearedFilters.orderDateRange);
    setDraftReceivedDateRange(clearedFilters.receivedDateRange);
    setDraftSaleDateRange(clearedFilters.saleDateRange);
    onApply(clearedFilters);
    setOpen(false);
  }

  const orderStatusOptions = orderStatuses
    .filter((status) => status !== "Tất cả")
    .map((status) => ({
      label: `${status} (${countOrdersByStatus(orders, status)})`,
      value: status,
    }));
  const paymentOptions = paymentStatusOptions.map(({ label, value }) => ({
    label: `${label} (${countOrdersByStatus(orders, value)})`,
    value,
  }));
  const activeFilterCount =
    selectedOrderStatuses.length +
    selectedPaymentStatuses.length +
    (orderDateRange?.[0] && orderDateRange?.[1] ? 1 : 0) +
    (receivedDateRange?.[0] && receivedDateRange?.[1] ? 1 : 0) +
    (saleDateRange?.[0] && saleDateRange?.[1] ? 1 : 0);

  return (
    <>
      <Button
        size="large"
        className={`package-order-filter-trigger${activeFilterCount ? " is-active" : ""}`}
        icon={<Filter size={16} aria-hidden="true" />}
        aria-label="Mở bộ lọc đơn hàng"
        onClick={openPanel}
      >
        {activeFilterCount ? ` (${activeFilterCount})` : ""}
      </Button>
      <Drawer
        title="Bộ lọc đơn hàng"
        open={open}
        onClose={() => setOpen(false)}
        size={DrawerSizes.middle}
        closable={!false}
        mask={{ closable: !false }}
        keyboard={!false}
        destroyOnHidden
        footer={
          <div className="package-order-filter-footer">
            <Button size="large" onClick={clearFilters}>
              Xóa bộ lọc
            </Button>
            <Button size="large" type="primary" onClick={applyFilters}>
              Áp dụng
            </Button>
          </div>
        }
      >
        <div className="package-order-filter-drawer">
          <label
            className="package-order-filter-label"
            htmlFor="order-status-filter"
          >
            Trạng thái đơn hàng
          </label>
          <Select
            id="order-status-filter"
            mode="multiple"
            allowClear
            placeholder="Chọn trạng thái đơn hàng"
            options={orderStatusOptions}
            value={draftOrderStatuses}
            onChange={setDraftOrderStatuses}
            size="large"
          />
          <label
            className="package-order-filter-label"
            htmlFor="payment-status-filter"
          >
            Trạng thái thu tiền
          </label>
          <Select
            id="payment-status-filter"
            mode="multiple"
            allowClear
            placeholder="Chọn trạng thái thu tiền"
            options={paymentOptions}
            value={draftPaymentStatuses}
            onChange={setDraftPaymentStatuses}
            size="large"
          />
          <label className="package-order-filter-label">Ngày đặt hàng</label>
          <DatePicker.RangePicker
            className="package-order-filter-date-range"
            popupClassName="package-order-filter-date-range-popup"
            format="DD/MM/YYYY"
            placeholder={["Từ ngày", "Đến ngày"]}
            value={draftOrderDateRange}
            onChange={setDraftOrderDateRange}
            size="large"
            placement="bottomLeft"
          />
          <label className="package-order-filter-label">Ngày nhận hàng</label>
          <DatePicker.RangePicker
            className="package-order-filter-date-range"
            popupClassName="package-order-filter-date-range-popup"
            format="DD/MM/YYYY"
            placeholder={["Từ ngày", "Đến ngày"]}
            value={draftReceivedDateRange}
            onChange={setDraftReceivedDateRange}
            size="large"
            placement="bottomLeft"
          />
          <label className="package-order-filter-label">Ngày bán hàng</label>
          <DatePicker.RangePicker
            className="package-order-filter-date-range"
            popupClassName="package-order-filter-date-range-popup"
            format="DD/MM/YYYY"
            placeholder={["Từ ngày", "Đến ngày"]}
            value={draftSaleDateRange}
            onChange={setDraftSaleDateRange}
            size="large"
            placement="bottomLeft"
          />
        </div>
      </Drawer>
    </>
  );
}
