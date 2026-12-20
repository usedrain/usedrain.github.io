import initSqlJs from "sql.js";
import wasmBinary from "sql.js/dist/sql-wasm.wasm";

function display(value) {
  if (value === null) return "NULL";
  if (value instanceof Uint8Array) {
    const hex = Array.from(value.subarray(0, 498), (byte) => byte.toString(16).padStart(2, "0")).join("");
    return `X'${hex}${value.length > 498 ? "…" : ""}'`;
  }
  return String(value).slice(0, 1000);
}

self.onmessage = async ({data: {id, code}}) => {
  const result = {id, logs: []};
  let db;
  const log = (values) => {
    if (result.logs.length < 100) result.logs.push(values.map(display).join(" | ").slice(0, 1000));
  };
  try {
    const SQL = await initSqlJs({wasmBinary});
    db = new SQL.Database();
    for (const statement of db.iterateStatements(code)) {
      if (result.logs.length < 100) {
        const headers = statement.getColumnNames();
        if (headers.length) log(headers);
      }
      while (statement.step()) {
        if (result.logs.length < 100) log(statement.get(null, {useBigInt: true}));
      }
    }
  } catch (error) {
    result.error = String(error?.message ?? error).slice(0, 500);
  } finally {
    db?.close();
  }
  self.postMessage(result);
};
