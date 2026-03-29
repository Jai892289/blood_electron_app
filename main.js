const { app, BrowserWindow, ipcMain } = require("electron");
const fs = require("fs");
const path = require("path");

// MUST BE FIRST
app.disableHardwareAcceleration();
app.commandLine.appendSwitch("disable-crash-reporter");

// Load better-sqlite3 DB (from db.js)
let db = null;

/* -------------------------------------------
   CREATE MAIN WINDOW
-------------------------------------------- */
function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 750,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      enableRemoteModule: false,
      sandbox: false
    }
  });

  win.loadFile("pages/login.html");
}

/* -------------------------------------------
   APP READY
-------------------------------------------- */
app.whenReady().then(() => {
  db = require("./db");      // better-sqlite3 instance
  createWindow();
});

/* -------------------------------------------
   REGISTER USER
-------------------------------------------- */
ipcMain.handle("registerUser", (e, data) => {
  try {
    const row = db.prepare("SELECT COUNT(*) AS c FROM users").get();
    if (row.c >= 1) throw new Error("Only one admin user allowed.");
// if (row.c >= 50) {
//   throw new Error("Maximum 50 users allowed.");
// }

const stmt = db.prepare(`
      INSERT INTO users (name, email, password, counter, status)
      VALUES (?, ?, ?, ?, ?)
    `);

    stmt.run(data.name, data.email, data.password, data.counter, data.status);
    return "OK";

  } catch (err) {
    console.error("REGISTER ERROR:", err);
    throw err;
  }
});

/* -------------------------------------------
   LOGIN USER
-------------------------------------------- */
ipcMain.handle("loginUser", (e, { email, password }) => {
  try {
    const stmt = db.prepare(
      "SELECT * FROM users WHERE email = ? AND password = ?"
    );
    const row = stmt.get(email, password);

    return !!row;
  } catch (err) {
    console.error("LOGIN ERROR:", err);
    throw err;
  }
});

/* -------------------------------------------
   SAVE BILL
-------------------------------------------- */


// ipcMain.handle("saveBill", (event, bill) => {
//   try {

//     // ✅ 1. Get last serial from DB
//     const row = db.prepare(`
//       SELECT serial FROM bills 
//       ORDER BY id DESC LIMIT 1
//     `).get();

//     let nextSerial = 1;

//     if (row && row.serial) {
//       nextSerial = Number(row.serial) + 1;
//     }

    

//     // ✅ 2. FIXED SQL (NO EXTRA COMMA + ALL COLUMNS MATCH ALL VALUES)
//     const stmt = 
//     db.prepare(`
// INSERT INTO bills (
//   serial,
//   patientRegNo,
//   patientNo,
//   patientName,
//   patientMobile,
//   patientSex,
//   patientAge,
//   patientHospital,
//   patientCRN,
//   patientWard,
//   patientGName,
//   patientRefDr,
//   total,
//   paymentMethod,
//   paid,
//   createdAt,
//   details,
//   remark,
//   utr,
//   txn
// ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
// `).run(
//   bill.serial,
//   bill.patientRegNo,
//   bill.patientNo,
//   bill.patientName,
//   bill.patientMobile,
//   bill.patientSex,
//   bill.patientAge,
//   bill.patientHospital,
//   bill.patientCRN,
//   bill.patientWard,
//   bill.patientGName,
//   bill.patientRefDr,
//   bill.total,
//   bill.paymentMethod,
//   bill.paid,
//   new Date().toISOString(),
//   JSON.stringify(bill.details),  // ✅ FIX HERE
//   bill.remark || "",
//   bill.utr || "",
//   bill.txn || ""   // ⭐ THIS WAS MISSING / MISALIGNED
// );


// //     db.prepare(`
// //       INSERT INTO bills (
// //         serial,
// //         patientName,
// //         patientMobile,
// //         patientSex,
// //         patientAge,
// //         patientHospital,
// //         patientCRN,
// //         patientRegNo,
// // patientNo,
// //         patientWard,         
// //         patientGName,       
// //         patientRefDr,

// //         total,
// //         paymentMethod,
// //         paid,
// //         createdAt,
// //         details,
// //         remark,
// //          utr,
// //          txn
// //       )
// //       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
// //     `);

// //     // ✅ 3. FIXED VALUE MAPPING (READ FROM bill + bill.patient)
// //     const info = stmt.run(
// //       String(nextSerial).padStart(4, "0"),   // serial

// //       bill.patientName || "",
// //       bill.patientMobile || "",
// //       bill.patientSex || "",
// //       bill.patientAge || "",
// //       bill.patientHospital || "",
// //       bill.ipd || "",
// //       bill.patientRegNo || "",
// // bill.patientNo || "",
// //       bill.patient?.ward || "",
// //       bill.patient?.gname || "",
// //       bill.patient?.refdr || "",

// //       Number(bill.total) || 0,
// //       bill.paymentMethod || "",
// //       bill.paid ? 1 : 0,
// //       new Date().toISOString(),
// //       JSON.stringify(bill.items || []),
// //       bill.remark || "",
// //       bill.utr || "",
// //       bill.txn || ""

// //     );

//     return { ok: true, id: info.lastInsertRowid, serial: nextSerial };

//   } catch (err) {
//     console.error("SAVE BILL ERROR:", err);
//     throw err;
//   }
// });

ipcMain.handle("saveBill", (event, bill) => {
  try {
    // -------------------------------------------
    // GET NEXT SERIAL
    // -------------------------------------------
    const row = db
      .prepare(`SELECT serial FROM bills ORDER BY id DESC LIMIT 1`)
      .get();

    let nextSerial = 1;
    if (row && row.serial) {
      nextSerial = Number(row.serial) + 1;
    }

    // -------------------------------------------
    // ✅ NORMALIZE DATA (FIX FOR YOUR ISSUE)
    // -------------------------------------------

    // Handle nested patient object (old + new support)
    const patient = bill.patient || {};

    const patientWard = bill.patientWard ?? patient.ward ?? "";
    const patientGName = bill.patientGName ?? patient.gname ?? "";
    const patientRefDr = bill.patientRefDr ?? patient.refdr ?? "";

    // Handle details (string OR array)
    let details = bill.details;

    if (typeof details === "string") {
      try {
        details = JSON.parse(details);
      } catch {
        details = [];
      }
    }

    if (!Array.isArray(details)) {
      details = [];
    }

    // -------------------------------------------
    // INSERT INTO DB
    // -------------------------------------------
    const stmt = db.prepare(`
      INSERT INTO bills (
        serial,
        patientRegNo,
        patientNo,
        patientName,
        patientMobile,
        patientSex,
        patientAge,
        patientHospital,
        patientCRN,
        patientWard,
        patientGName,
        patientRefDr,
        total,
        paymentMethod,
        paid,
        createdAt,
        details,
        remark,
        utr,
        txn
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const info = stmt.run(
      String(nextSerial).padStart(4, "0"),

      bill.patientRegNo || "",
      bill.patientNo || "",
      bill.patientName || "",
      bill.patientMobile || "",
      bill.patientSex || "",
      bill.patientAge || "",
      bill.patientHospital || "",
      bill.patientCRN || "",

      patientWard,
      patientGName,
      patientRefDr,

      Number(bill.total) || 0,
      bill.paymentMethod || "",
      bill.paid ? 1 : 0,

      new Date().toISOString(),

      JSON.stringify(details),

      bill.remark || "",
      bill.utr || "",
      bill.txn || ""
    );

    // -------------------------------------------
    // RETURN RESPONSE
    // -------------------------------------------
    return {
      ok: true,
      id: info.lastInsertRowid,
      serial: nextSerial,
    };

  } catch (err) {
    console.error("SAVE BILL ERROR:", err);
    throw err;
  }
});

ipcMain.handle("getNextSerial", () => {
  try {
    const row = db
      .prepare("SELECT serial FROM bills ORDER BY id DESC LIMIT 1")
      .get();

    let nextSerial = 1;

    if (row && row.serial) {
      nextSerial = Number(row.serial) + 1;
    }

    return String(nextSerial).padStart(4, "0");
  } catch (err) {
    console.error("GET NEXT SERIAL ERROR:", err);
    return "0001";
  }
});


/* -------------------------------------------
   GET ALL BILLS
-------------------------------------------- */
ipcMain.handle("getBills", () => {
  try {
    const stmt = db.prepare("SELECT * FROM bills ORDER BY id DESC");
    return stmt.all();
  } catch (err) {
    console.error("GET BILLS ERROR:", err);
    throw err;
  }
});

/* -------------------------------------------
   PRINT RECEIPT TO PDF
-------------------------------------------- */
ipcMain.handle("print-receipt", async (event, html) => {
  try {
    const win = new BrowserWindow({
      show: false,
      webPreferences: { offscreen: true }
    });

    await win.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(html));

    const pdf = await win.webContents.printToPDF({});
    const pdfPath = path.join(app.getPath("desktop"), "receipt.pdf");

    fs.writeFileSync(pdfPath, pdf);

    return pdfPath;

  } catch (err) {
    console.error("PRINT ERROR:", err);
    throw err;
  }
});

/* -------------------------------------------
   CLOSE APP
-------------------------------------------- */
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
