import { strToU8, zipSync } from "fflate";

const spreadsheetMimeType =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const moneyFormatter = new Intl.NumberFormat("vi-VN");
const dateFormatter = new Intl.DateTimeFormat("vi-VN");
const dateTimeFormatter = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "short",
  timeStyle: "short",
});

function formatExportDate(value, includeTime = false) {
  if (!value) return null;
  if (typeof value === "string") {
    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      return `${match[3]}/${match[2]}/${match[1]}`;
    }
  }

  const date =
    typeof value?.toDate === "function"
      ? value.toDate()
      : value instanceof Date
        ? value
        : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return includeTime
    ? dateTimeFormatter.format(date)
    : dateFormatter.format(date);
}

const exportColumns = [
  { title: "Mã đơn hàng", value: (order) => order.orderNumber },
  { title: "Mã vận đơn", value: (order) => order.trackingNumber },
  { title: "Sản phẩm", value: (order) => order.product },
  { title: "Shop", value: (order) => order.distributor },
  { title: "Trạng thái đơn hàng", value: (order) => order.orderStatus },
  { title: "Trạng thái thu tiền", value: (order) => order.paymentStatus },
  { title: "Giá nhập (₫)", value: (order) => order.cost },
  { title: "Giá bán (₫)", value: (order) => order.salePrice },
  {
    title: "Chi phí khác",
    value: (order) =>
      (Array.isArray(order.otherFees) ? order.otherFees : [])
        .filter((fee) => fee?.amount != null)
        .map(
          (fee) =>
            `${fee.operator === "-" ? "-" : "+"}${moneyFormatter.format(Number(fee.amount) || 0)} ₫`,
        )
        .join(" / "),
  },
  { title: "Người nhận", value: (order) => order.recipient },
  { title: "Số điện thoại", value: (order) => order.phone },
  { title: "Địa chỉ nhận hàng", value: (order) => order.receivedAddress },
  {
    title: "Ngày đặt hàng",
    value: (order) => formatExportDate(order.orderDate),
  },
  {
    title: "Ngày nhận hàng",
    value: (order) => formatExportDate(order.receivedDate),
  },
  {
    title: "Ngày tạo",
    value: (order) => formatExportDate(order.createdAt, true),
  },
  {
    title: "Cập nhật lần cuối",
    value: (order) => formatExportDate(order.updatedAt, true),
  },
];

function columnName(index) {
  let name = "";
  let value = index + 1;
  while (value > 0) {
    const remainder = (value - 1) % 26;
    name = String.fromCharCode(65 + remainder) + name;
    value = Math.floor((value - 1) / 26);
  }
  return name;
}

function escapeXml(value) {
  return String(value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/[&<>"']/g, (character) => {
      const entities = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
      };
      return entities[character];
    });
}

function serializeValue(value) {
  if (value == null) return "";
  if (typeof value?.toDate === "function") {
    return value.toDate().toISOString();
  }
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) {
    return JSON.stringify(
      value.map((item) => JSON.parse(serializeNested(item))),
    );
  }
  if (typeof value === "object") return serializeNested(value);
  return value;
}

function serializeNested(value) {
  if (value == null) return "null";
  if (typeof value?.toDate === "function") {
    return JSON.stringify(value.toDate().toISOString());
  }
  if (value instanceof Date) return JSON.stringify(value.toISOString());
  if (Array.isArray(value)) {
    return `[${value.map(serializeNested).join(",")}]`;
  }
  if (typeof value === "object") {
    return `{${Object.entries(value)
      .map(
        ([key, nestedValue]) =>
          `${JSON.stringify(key)}:${serializeNested(nestedValue)}`,
      )
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

function createCell(value, reference) {
  if (value == null) return "";
  const serializedValue = serializeValue(value);

  if (typeof serializedValue === "number" && Number.isFinite(serializedValue)) {
    return `<c r="${reference}"><v>${serializedValue}</v></c>`;
  }
  if (typeof serializedValue === "boolean") {
    return `<c r="${reference}" t="b"><v>${serializedValue ? 1 : 0}</v></c>`;
  }
  return `<c r="${reference}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(serializedValue)}</t></is></c>`;
}

export function mapOrdersForExport(orders) {
  return {
    headers: exportColumns.map(({ title }) => title),
    rows: orders.map((order) => exportColumns.map(({ value }) => value(order))),
  };
}

export function buildOrdersXlsx({ headers, rows }) {
  const sheetRows = [headers, ...rows];
  const lastColumn = columnName(Math.max(headers.length - 1, 0));
  const xmlRows = sheetRows
    .map(
      (row, rowIndex) =>
        `<row r="${rowIndex + 1}">${row
          .map((value, columnIndex) =>
            createCell(value, `${columnName(columnIndex)}${rowIndex + 1}`),
          )
          .join("")}</row>`,
    )
    .join("");
  const worksheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:${lastColumn}${sheetRows.length}"/><sheetData>${xmlRows}</sheetData></worksheet>`;
  const files = {
    "[Content_Types].xml": strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    ),
    "_rels/.rels": strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    ),
    "xl/workbook.xml": strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Orders" sheetId="1" r:id="rId1"/></sheets></workbook>',
    ),
    "xl/_rels/workbook.xml.rels": strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
    ),
    "xl/worksheets/sheet1.xml": strToU8(worksheet),
  };

  return new Blob([zipSync(files)], { type: spreadsheetMimeType });
}
