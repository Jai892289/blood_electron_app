const { app } = require("electron");
const path = require("path");
const Database = require("better-sqlite3");

// -------------------------------------------
// DATABASE PATH
// -------------------------------------------
const dbPath = path.join(app.getPath("userData"), "local.db");
console.log("📌 Using SQLite DB:", dbPath);

// -------------------------------------------
// OPEN DATABASE (better-sqlite3)
// -------------------------------------------
const db = new Database(dbPath);

// Improve performance
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// -------------------------------------------
// UTILITY: Add missing column safely
// -------------------------------------------
function addColumnIfMissing(table, column, definition) {
  const info = db.pragma(`table_info(${table})`);
  const exists = info.some(c => c.name === column);

  if (!exists) {
    console.log(`🛠 Adding missing column: ${table}.${column}`);
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

// -------------------------------------------
// USERS TABLE
// -------------------------------------------
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT UNIQUE,
    password TEXT,
    counter TEXT DEFAULT '',
    status TEXT DEFAULT 'Active'
  )
`);

addColumnIfMissing("users", "counter", "TEXT DEFAULT ''");
addColumnIfMissing("users", "status", "TEXT DEFAULT 'Active'");

// -------------------------------------------
// BILLS TABLE
// -------------------------------------------
// db.exec(`
//   CREATE TABLE IF NOT EXISTS bills (
//     id INTEGER PRIMARY KEY AUTOINCREMENT,
//     patientName TEXT,
//     patientMobile TEXT,
//     patientSex TEXT,
//     patientAge TEXT,
//     patientHospital TEXT,
//     patientCRN TEXT,
//     total REAL,
//     paymentMethod TEXT,
//     paid INTEGER,
//     createdAt TEXT,
//     details TEXT
//   )
// `);


db.exec(`
  CREATE TABLE IF NOT EXISTS bills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    serial TEXT,
    patientRegNo TEXT,
    patientNo TEXT,
    patientName TEXT,
    patientMobile TEXT,
    patientSex TEXT,
    patientAge TEXT,
    patientHospital TEXT,
    patientCRN TEXT,
    total REAL,
    paymentMethod TEXT,
    paid INTEGER,
    createdAt TEXT,
    details TEXT,
    txn TEXT
  )
`);


const billColumns = {
  serial: "TEXT",    
  patientRegNo:"TEXT",             // ✅ NEW
  patientNo:"TEXT",
  patientMobile: "TEXT",
  patientSex: "TEXT",
  patientAge: "TEXT",
  patientHospital: "TEXT",
  patientCRN: "TEXT",
  paymentMethod: "TEXT",
    patientWard: "TEXT",
  patientGName: "TEXT",
  patientRefDr: "TEXT",
  paid: "INTEGER",
  createdAt: "TEXT",
  remark: "TEXT",
  patientRegNo:"TEXT",
  patientNo:"TEXT",
  utr: "TEXT",
  txn: "TEXT"
};


// Add missing columns
Object.entries(billColumns).forEach(([col, type]) => {
  addColumnIfMissing("bills", col, type);
});

console.log("✅ Database tables verified and updated.");

// -------------------------------------------
// EXPORT DB
// -------------------------------------------
module.exports = db;
