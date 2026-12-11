import {
  BadgeCheck,
  Banknote,
  Clock3,
  Receipt,
  TrendingUp,
  Wallet,
} from "lucide-react";

export const summaryCards = [
  {
    key: "capital",
    label: "Tiền vốn",
    value: "0 ₫",
    icon: Wallet,
    tone: "blue",
    detail: "Đã mua",
  },
  {
    key: "sales",
    label: "Tiền bán",
    value: "0 ₫",
    icon: Banknote,
    tone: "amber",
    detail: "Giá thu",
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
  {
    key: "soldUncollected",
    label: "Bên thu còn nợ",
    value: "0 ₫",
    icon: Clock3,
    tone: "red",
  },
  {
    key: "amountPaid",
    label: "Tiền hàng đã trả",
    value: "0 ₫",
    icon: Banknote,
    tone: "amber",
  },
  {
    key: "amountToPay",
    label: "Tiền hàng cần trả",
    value: "0 ₫",
    detail: "Đang chuẩn bị / vận chuyển",
    icon: Banknote,
    tone: "amber",
  },
  {
    key: "walletBalance",
    label: "Ví",
    value: "0 ₫",
    detail: "Số dư theo tiền đã thu",
    icon: Wallet,
    tone: "green",
  },
];

export const orderStatuses = [
  "Tất cả",
  "Đang chuẩn bị",
  "Đang chuẩn bị (đã thanh toán)",
  "Đang vận chuyển",
  "Đang vận chuyển (đã thanh toán)",
  "Đã nhận kho",
  "Đã bán ra",
  "Đã hủy",
];

export const orderStatusOptions = orderStatuses
  .filter((status) => status !== "Tất cả" && status !== "Chưa thu tiền")
  .map((status) => ({ label: status, value: status }));

export const orderStatusColors = {
  "Đang chuẩn bị": "#cf5300",
  "Đang chuẩn bị (đã thanh toán)": "#a16207",
  "Đang vận chuyển": "#1d4ed8",
  "Đang vận chuyển (đã thanh toán)": "#008c91",
  "Đã nhận kho": "#7e22ce",
  "Đã bán ra": "#15803d",
  "Đã hủy": "#b91c1c",
};

export const paymentStatusOptions = [
  { label: "Chưa thu tiền", value: "Chưa thu tiền" },
  { label: "Đã thu tiền", value: "Đã thu tiền" },
];

export function formatCurrencyInput(value) {
  return String(value ?? "").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function parseCurrencyInput(value) {
  return value?.replace(/\./g, "") ?? "";
}

export function getAdditionalCosts(order) {
  return Array.isArray(order?.otherFees) ? order?.otherFees : [];
}

export function calculateAdditionalCostAdjustment(order) {
  return getAdditionalCosts(order).reduce((total, cost) => {
    const amount = Number(cost?.amount) || 0;
    return total + (cost?.operator === "-" ? -amount : amount);
  }, 0);
}

export function countOrdersByStatus(orders, status) {
  if (status === "Tất cả") {
    return orders.length;
  }

  return orders.filter(
    (order) =>
      order.orderStatus === status ||
      order.shippingStatus === status ||
      order.paymentStatus === status,
  ).length;
}
