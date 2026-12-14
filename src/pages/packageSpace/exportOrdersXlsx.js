import { strToU8, zipSync } from "fflate";
import { formatDate, toVND } from "../../utils/helpers";
import { summaryCards } from "./dashboardConfig";

const spreadsheetMimeType =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

function formatFirestoreDate(value) {
  const timestamp =
    typeof value?.toDate === "function" ? value.toDate() : value;
  return formatDate(timestamp);
}

const exportColumns = [
  { title: "Mã đơn hàng", value: (order) => order.orderNumber },
  { title: "Mã vận đơn", value: (order) => order.trackingNumber },
  { title: "Sản phẩm", value: (order) => order.product },
  { title: "Shop", value: (order) => order.distributor },
  { title: "Trạng thái đơn hàng", value: (order) => order.orderStatus },
  { title: "Trạng thái thu tiền", value: (order) => order.paymentStatus },
  {
    title: "Giá nhập (₫)",
    value: (order) => (order.cost == null ? "" : toVND(Number(order.cost))),
  },
  {
    title: "Giá bán (₫)",
    value: (order) =>
      order.salePrice == null ? "" : toVND(Number(order.salePrice)),
  },
  {
    title: "Chi phí khác",
    value: (order) =>
      (Array.isArray(order.otherFees) ? order.otherFees : [])
        .filter((fee) => fee?.amount != null)
        .map(
          (fee) =>
            `${fee.operator === "-" ? "-" : "+"}${toVND(Number(fee.amount) || 0)}`,
        )
        .join(" / "),
  },
  { title: "Người nhận", value: (order) => order.recipient },
  { title: "Số điện thoại", value: (order) => order.phone },
  { title: "Địa chỉ nhận hàng", value: (order) => order.receivedAddress },
  {
    title: "Ngày đặt hàng",
    value: (order) => formatDate(order.orderDate),
  },
  {
    title: "Ngày nhận hàng",
    value: (order) => formatDate(order.receivedDate),
  },
  {
    title: "Ngày bán hàng",
    value: (order) => formatDate(order.saleDate),
  },
  {
    title: "Ngày tạo",
    value: (order) => formatFirestoreDate(order.createdAt),
  },
  {
    title: "Cập nhật lần cuối",
    value: (order) => formatFirestoreDate(order.updatedAt),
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

export function mapOrdersForExport(orders, summaryValues) {
  return {
    sheets: [
      {
        name: "Đơn hàng",
        headers: exportColumns.map(({ title }) => title),
        rows: orders.map((order) =>
          exportColumns.map(({ value }) => value(order)),
        ),
      },
      {
        name: "Tổng quan",
        headers: ["Thẻ tổng quan", "Giá trị"],
        rows: summaryCards
          .filter(({ key }) => key !== "walletBalance")
          .map(({ key, label, detail }) => [
            detail ? `${label} (${detail})` : label,
            summaryValues[key] ?? "0 ₫",
          ]),
      },
    ],
  };
}

function buildWorksheetXml({ headers, rows }) {
  const sheetRows = [headers, ...rows];
  const lastColumn = columnName(Math.max(headers.length - 1, 0));
  const columnWidths = headers
    .map((_, columnIndex) => {
      const longestValue = sheetRows.reduce((longest, row) => {
        const cellValue = serializeValue(row[columnIndex]);
        const lineLengths = String(cellValue ?? "")
          .split(/\r?\n/)
          .map((line) => line.length);
        return Math.max(longest, ...lineLengths);
      }, 0);
      const width = Math.min(Math.max(longestValue + 2, 12), 80);
      return `<col min="${columnIndex + 1}" max="${columnIndex + 1}" width="${width}" bestFit="1" customWidth="1"/>`;
    })
    .join("");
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
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:${lastColumn}${sheetRows.length}"/><cols>${columnWidths}</cols><sheetData>${xmlRows}</sheetData></worksheet>`;
}

export function buildOrdersXlsx({ sheets }) {
  const contentTypeOverrides = sheets
    .map(
      (_, index) =>
        `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
    )
    .join("");
  const workbookSheets = sheets
    .map(
      (sheet, index) =>
        `<sheet name="${escapeXml(sheet.name)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`,
    )
    .join("");
  const workbookRelationships = sheets
    .map(
      (_, index) =>
        `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`,
    )
    .join("");
  const files = {
    "[Content_Types].xml": strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${contentTypeOverrides}</Types>`,
    ),
    "_rels/.rels": strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    ),
    "xl/workbook.xml": strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${workbookSheets}</sheets></workbook>`,
    ),
    "xl/_rels/workbook.xml.rels": strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${workbookRelationships}</Relationships>`,
    ),
  };
  sheets.forEach((sheet, index) => {
    files[`xl/worksheets/sheet${index + 1}.xml`] = strToU8(
      buildWorksheetXml(sheet),
    );
  });

  return new Blob([zipSync(files)], { type: spreadsheetMimeType });
}
