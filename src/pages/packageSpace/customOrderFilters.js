import {
  orderStatusOptions,
  paymentStatusOptions,
} from "./dashboardConfig";

export const customOrderFilterFields = [
  { key: "product", label: "Sản phẩm", type: "text" },
  { key: "distributor", label: "Nhà phân phối", type: "text" },
  { key: "trackingNumber", label: "Mã vận đơn", type: "text" },
  { key: "orderNumber", label: "Mã đơn hàng", type: "text" },
  { key: "recipient", label: "Người nhận", type: "text" },
  { key: "phone", label: "Số điện thoại", type: "text" },
  { key: "receivedAddress", label: "Địa chỉ nhận hàng", type: "text" },
  { key: "orderMonth", label: "Tháng đặt hàng", type: "month" },
  {
    key: "orderStatus",
    label: "Trạng thái đơn hàng",
    type: "select",
    options: orderStatusOptions,
  },
  {
    key: "paymentStatus",
    label: "Trạng thái thu tiền",
    type: "select",
    options: paymentStatusOptions,
  },
  { key: "cost", label: "Giá nhập", type: "number" },
  { key: "salePrice", label: "Giá bán", type: "number" },
];

export const customFilterOperators = {
  text: [
    { value: "contains", label: "có chứa" },
    { value: "equals", label: "bằng" },
    { value: "notEquals", label: "khác" },
  ],
  select: [
    { value: "equals", label: "bằng" },
    { value: "notEquals", label: "khác" },
  ],
  month: [{ value: "equals", label: "là" }],
  number: [
    { value: "equals", label: "bằng" },
    { value: "greaterThan", label: "lớn hơn" },
    { value: "greaterThanOrEqual", label: "lớn hơn hoặc bằng" },
    { value: "lessThan", label: "nhỏ hơn" },
    { value: "lessThanOrEqual", label: "nhỏ hơn hoặc bằng" },
  ],
};

export function getOrderMonth(order) {
  const value = order?.orderDate;
  if (!value) return null;
  const text = String(value);
  const match = text.match(/^(\d{4})-(\d{2})/);
  if (match) return `${match[1]}-${match[2]}`;

  const date =
    typeof value?.toDate === "function"
      ? value.toDate()
      : value instanceof Date
        ? value
        : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function matchesRule(order, rule) {
  const field = customOrderFilterFields.find(
    ({ key }) => key === rule.field,
  );
  if (!field || rule.value == null || rule.value === "") return false;

  if (field.type === "month") {
    return getOrderMonth(order) === rule.value;
  }

  const actual = order[rule.field];
  if (actual == null) return false;

  if (field.type === "number") {
    const actualNumber = Number(actual);
    const expectedNumber = Number(rule.value);
    if (!Number.isFinite(actualNumber) || !Number.isFinite(expectedNumber)) {
      return false;
    }
    switch (rule.operator) {
      case "equals":
        return actualNumber === expectedNumber;
      case "greaterThan":
        return actualNumber > expectedNumber;
      case "greaterThanOrEqual":
        return actualNumber >= expectedNumber;
      case "lessThan":
        return actualNumber < expectedNumber;
      case "lessThanOrEqual":
        return actualNumber <= expectedNumber;
      default:
        return false;
    }
  }

  const actualText = String(actual).toLocaleLowerCase();
  const expectedText = String(rule.value).trim().toLocaleLowerCase();
  switch (rule.operator) {
    case "contains":
      return actualText.includes(expectedText);
    case "equals":
      return actualText === expectedText;
    case "notEquals":
      return actualText !== expectedText;
    default:
      return false;
  }
}

export function matchesCustomOrderFilter(order, filter) {
  if (!filter?.rules?.length) return true;
  const results = filter.rules.map((rule) => matchesRule(order, rule));
  return filter.logic === "or" ? results.some(Boolean) : results.every(Boolean);
}
