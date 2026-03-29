const { createClient } = require("@supabase/supabase-js");

// Leave empty if not using cloud sync
const SUPABASE_URL = "";
const SUPABASE_KEY = "";

let supabase = null;

if (SUPABASE_URL && SUPABASE_KEY) {
  supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
}

async function syncBillToCloud(bill) {
  if (!supabase) {
    console.log("Cloud sync disabled.");
    return false;
  }

  try {
    await supabase.from("bills").insert({
      patient_name: bill.patient.pname,
      total: bill.total,
      details: bill,
      date: new Date().toISOString()
    });

    console.log("Synced to cloud");
    return true;

  } catch (e) {
    console.log("Cloud sync failed:", e.message);
    return false;
  }
}

module.exports = { syncBillToCloud };
