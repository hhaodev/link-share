import { strFromU8, unzipSync } from "fflate";

const columns = [
  "orderNumber",
  "trackingNumber",
  "product",
  "distributor",
  "cost",
  "salePrice",
  "otherFees",
  "recipient",
  "receivedAddress",
];

const headerAliases = {
  orderNumber: ["mã đơn hàng", "orderNumber", "mã đơn"],
  trackingNumber: ["mã vận đơn", "trackingNumber", "mvđ"],
  product: ["sản phẩm", "product", "tên linh kiện"],
  distributor: ["shop", "nhà phân phối", "nhà cung cấp", "distributor"],
  cost: ["giá nhập", "giá vốn", "vốn", "cost"],
  salePrice: ["giá bán", "giá thu", "sale price"],
  otherFees: ["chi phí khác", "phí", "otherFees"],
  recipient: ["người nhận", "order", "recipient"],
  receivedAddress: ["nơi nhận hàng", "nơi nhận", "receivedAddress"],
};

function normalizeHeader(value) {
  return String(value ?? "")
    .trim()
    .toLocaleLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]/g, "");
}

const normalizedHeaderAliases = Object.fromEntries(
  Object.entries(headerAliases).map(([field, aliases]) => [
    field,
    aliases.map(normalizeHeader),
  ]),
);

function getElementsByLocalName(element, name) {
  return Array.from(element.getElementsByTagNameNS("*", name));
}

function parseXml(xmlText, filePath) {
  const document = new DOMParser().parseFromString(xmlText, "application/xml");
  if (document.getElementsByTagName("parsererror").length) {
    throw new Error(`Tệp Excel bị lỗi ở ${filePath}.`);
  }
  return document;
}

function resolveWorkbookPath(target) {
  const path = target.startsWith("/") ? [] : ["xl"];
  target.split("/").forEach((part) => {
    if (!part || part === ".") return;
    if (part === "..") {
      path.pop();
      return;
    }
    path.push(part);
  });
  return path.join("/");
}

function columnIndexFromReference(reference) {
  const letters = reference.match(/^[A-Z]+/i)?.[0]?.toUpperCase();
  if (!letters) return -1;
  return (
    [...letters].reduce(
      (index, letter) => index * 26 + letter.charCodeAt(0) - 64,
      0,
    ) - 1
  );
}

function cellText(cell, sharedStrings) {
  const type = cell.getAttribute("t");
  if (type === "inlineStr") {
    return getElementsByLocalName(cell, "t")
      .map((node) => node.textContent ?? "")
      .join("");
  }

  const value = getElementsByLocalName(cell, "v")[0]?.textContent ?? "";
  if (type === "s") {
    return sharedStrings[Number(value)] ?? "";
  }
  return value;
}

export async function readXlsxRows(file) {
  if (file.size > 20 * 1024 * 1024) {
    throw new Error("Tệp Excel vượt quá giới hạn 20 MB.");
  }

  const files = unzipSync(new Uint8Array(await file.arrayBuffer()));
  const workbookBytes = files["xl/workbook.xml"];
  const relationshipsBytes = files["xl/_rels/workbook.xml.rels"];
  if (!workbookBytes || !relationshipsBytes) {
    throw new Error("Không tìm thấy cấu trúc workbook trong tệp.");
  }

  const workbook = parseXml(strFromU8(workbookBytes), "workbook");
  const relationships = parseXml(
    strFromU8(relationshipsBytes),
    "relationships",
  );
  const firstSheet = getElementsByLocalName(workbook, "sheet")[0];
  const relationshipId =
    firstSheet?.getAttribute("r:id") ||
    firstSheet?.getAttributeNS(
      "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
      "id",
    );
  if (!relationshipId) {
    throw new Error("Tệp Excel không có trang tính để nhập.");
  }

  const sheetRelationship = getElementsByLocalName(
    relationships,
    "Relationship",
  ).find((relationship) => relationship.getAttribute("Id") === relationshipId);
  const sheetPath = sheetRelationship
    ? resolveWorkbookPath(sheetRelationship.getAttribute("Target") || "")
    : "";
  const sheetBytes = files[sheetPath];
  if (!sheetBytes) {
    throw new Error("Không thể đọc trang tính đầu tiên trong tệp Excel.");
  }

  const sharedStrings = files["xl/sharedStrings.xml"]
    ? getElementsByLocalName(
        parseXml(strFromU8(files["xl/sharedStrings.xml"]), "shared strings"),
        "si",
      ).map((item) =>
        getElementsByLocalName(item, "t")
          .map((node) => node.textContent ?? "")
          .join(""),
      )
    : [];
  const worksheet = parseXml(strFromU8(sheetBytes), "worksheet");
  const sheetData = getElementsByLocalName(worksheet, "sheetData")[0];
  if (!sheetData) {
    throw new Error("Trang tính Excel không có dữ liệu.");
  }

  return getElementsByLocalName(sheetData, "row")
    .map((row) => {
      const values = [];
      getElementsByLocalName(row, "c").forEach((cell) => {
        const index = columnIndexFromReference(cell.getAttribute("r") || "");
        if (index >= 0) {
          values[index] = cellText(cell, sharedStrings).replace(
            /[\t\r\n]+/g,
            " ",
          );
        }
      });
      return values.map((value) => value ?? "").join("\t");
    })
    .join("\n");
}

function parseAmount(value, rowNumber, field, errors) {
  const text = String(value ?? "").trim();
  if (!text) return null;

  const digits = text.replace(/[^\d-]/g, "");
  const amount = Number(digits);
  if (!digits || !Number.isSafeInteger(amount) || amount < 0) {
    errors.push(`Dòng ${rowNumber}: ${field} không hợp lệ.`);
    return null;
  }
  return amount;
}

function mapHeaders(headerRow) {
  const headerIndexes = new Map();
  headerRow.forEach((value, index) => {
    const normalized = normalizeHeader(value);
    for (const [field, aliases] of Object.entries(normalizedHeaderAliases)) {
      if (aliases.includes(normalized) && !headerIndexes.has(field)) {
        headerIndexes.set(field, index);
      }
    }
  });

  return headerIndexes.size > 0 ? headerIndexes : null;
}

export function parsePastedOrders(text) {
  const rows = String(text ?? "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.split(/\t|\s*\|\s*| {2}/).map((cell) => cell.trim()));
  while (rows.length && rows[rows.length - 1].every((cell) => !cell)) {
    rows.pop();
  }

  if (!rows.length || rows.every((row) => row.every((cell) => !cell))) {
    return { orders: [], errors: [], headerDetected: false };
  }

  const headerIndexes = mapHeaders(rows[0]);
  const dataRows = headerIndexes ? rows.slice(1) : rows;
  const errors = [];
  const orders = [];

  dataRows.forEach((row, index) => {
    if (row.every((cell) => !cell)) return;
    const rowNumber = index + (headerIndexes ? 2 : 1);
    const valueFor = (field) => {
      const columnIndex = headerIndexes
        ? headerIndexes.get(field)
        : columns.indexOf(field);
      return columnIndex == null ? "" : (row[columnIndex] ?? "");
    };
    const rowErrors = [];
    const order = {
      orderNumber: valueFor("orderNumber") || null,
      trackingNumber: valueFor("trackingNumber") || null,
      product: valueFor("product") || null,
      distributor: valueFor("distributor") || null,
      cost: parseAmount(valueFor("cost"), rowNumber, "giá nhập", rowErrors),
      salePrice: parseAmount(
        valueFor("salePrice"),
        rowNumber,
        "giá bán",
        rowErrors,
      ),
      orderStatus: "Đang chuẩn bị",
      paymentStatus: "Chưa thu tiền",
      otherFees: valueFor("otherFees")
        ? [
            {
              operator: "-",
              amount: valueFor("otherFees"),
            },
          ]
        : [],
      recipient: valueFor("recipient") || null,
      phone: null,
      receivedAddress: valueFor("receivedAddress") || null,
      orderDate: null,
      receivedDate: null,
    };

    if (rowErrors.length) {
      errors.push(...rowErrors);
    } else {
      orders.push(order);
    }
  });

  return { orders, errors, headerDetected: Boolean(headerIndexes) };
}
