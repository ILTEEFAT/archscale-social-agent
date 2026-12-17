import * as XLSX from "xlsx";

const HEADER_MAP = {
  postedAt: ["date", "created date", "posted at", "publish date", "post date"],
  text: [
    "post title",
    "post text",
    "content",
    "update",
    "text",
    "post",
    "title",
  ],
  format: ["content type", "post type", "format", "type", "media type"],
  impressions: ["impressions", "views", "reach"],
  clicks: ["clicks", "link clicks"],
  reactions: ["reactions", "likes", "total reactions"],
  comments: ["comments", "total comments"],
  reposts: ["reposts", "shares", "reshares"],
  engagementRate: ["engagement rate", "engagement %", "er"],
};

const toNumber = (val) => {
  if (typeof val === "number") return Number.isFinite(val) ? val : 0;
  if (!val) return 0;
  const cleaned = String(val).replace(/[%,\s]/g, "");
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
};

const findHeaderRowIndex = (rows) => {
  const allKeywords = Object.values(HEADER_MAP).flat();
  const limit = Math.min(rows.length, 6);
  for (let i = 0; i < limit; i++) {
    const row = rows[i] || [];
    const matches = row.filter((cell) =>
      allKeywords.includes(
        String(cell || "")
          .trim()
          .toLowerCase(),
      ),
    );
    if (matches.length >= 2) return i;
  }
  return 0;
};

const matchField = (rawHeader) => {
  const normalized = String(rawHeader || "")
    .trim()
    .toLowerCase();
  for (const [field, aliases] of Object.entries(HEADER_MAP)) {
    if (
      aliases.some(
        (alias) => normalized === alias || normalized.includes(alias),
      )
    ) {
      return field;
    }
  }
  return null;
};

export const parseAnalyticsFile = (fileBuffer) => {
  const workbook = XLSX.read(fileBuffer, { type: "buffer" });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];

  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
  if (!rawRows.length) return [];

  const headerIdx = findHeaderRowIndex(rawRows);
  const headers = rawRows[headerIdx] || [];
  const dataRows = rawRows.slice(headerIdx + 1);

  const metrics = [];

  for (const row of dataRows) {
    if (!row || row.every((cell) => String(cell || "").trim() === "")) continue;

    const record = {
      postedAt: "",
      text: "",
      format: "unknown",
      impressions: 0,
      clicks: 0,
      reactions: 0,
      comments: 0,
      reposts: 0,
      engagementRate: 0,
    };

    headers.forEach((header, colIdx) => {
      const field = matchField(header);
      if (!field) return;
      const cellVal = row[colIdx];
      if (["postedAt", "text", "format"].includes(field)) {
        record[field] = String(cellVal || "").trim();
      } else {
        record[field] = toNumber(cellVal);
      }
    });

    // Keep row if it has either text or at least one metric
    if (record.text || record.impressions > 0 || record.reactions > 0) {
      metrics.push(record);
    }
  }

  // Sort by engagement/impressions descending and cap at top 50 rows for clean LLM context
  return metrics
    .sort(
      (a, b) =>
        b.impressions + b.reactions * 10 - (a.impressions + a.reactions * 10),
    )
    .slice(0, 50);
};
