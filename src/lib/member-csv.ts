export type MemberCsvRow = { email: string; role: "resident" | "guard"; unit_label: string };
export type MemberCsvResult = { rows: MemberCsvRow[]; errors: string[] };

/** Splits CSV text into records, honouring quoted fields ("Block A, 4") and escaped quotes. */
export function parseCsvRecords(text: string): string[][] {
  const records: string[][] = [];
  let field = "";
  let record: string[] = [];
  let quoted = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]!;
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ",") {
      record.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      record.push(field);
      records.push(record);
      record = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (field !== "" || record.length > 0) {
    record.push(field);
    records.push(record);
  }
  return records.map((r) => r.map((c) => c.trim())).filter((r) => r.some((c) => c !== ""));
}

/** Reads an `email,role,unit` CSV. Unknown roles are reported, not silently changed. */
export function parseMemberCsv(text: string): MemberCsvResult {
  const records = parseCsvRecords(text);
  if (records.length < 2)
    return { rows: [], errors: ["Add a header row and at least one person."] };
  const headers = records[0]!.map((h) => h.toLowerCase());
  const emailIdx = headers.indexOf("email");
  const roleIdx = headers.indexOf("role");
  const unitIdx = headers.findIndex((h) => h === "unit" || h === "unit_label");
  if (emailIdx < 0) return { rows: [], errors: ["The header row needs an email column."] };

  const rows: MemberCsvRow[] = [];
  const errors: string[] = [];
  records.slice(1).forEach((cols, i) => {
    const line = i + 2;
    const email = (cols[emailIdx] ?? "").toLowerCase();
    const role = (roleIdx >= 0 ? cols[roleIdx] : "")?.toLowerCase() || "resident";
    if (!email) {
      errors.push(`Line ${line}: missing email.`);
      return;
    }
    if (role !== "resident" && role !== "guard") {
      errors.push(`Line ${line}: role "${role}" must be resident or guard.`);
      return;
    }
    rows.push({ email, role, unit_label: (unitIdx >= 0 ? cols[unitIdx] : "") || "—" });
  });
  return { rows, errors };
}
