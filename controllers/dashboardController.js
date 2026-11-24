import pool from "../models/db.js";

export const getDashboardSummary = async (req, res) => {
  const landlord_id = req.landlord.id;

  try {
    const result = await pool.query(
      `SELECT
                properties.id AS property_id,
                properties.name AS property_name,
                units.id AS unit_id,
                units.house_number,
                units.rent_amount,
                tenants.id AS tenant_id,
                tenants.name AS tenant_name,
                tenants.phone AS tenant_phone,
                payments.id AS payment_id,
                payments.month,
                payments.status,
                payments.amount,
                payments.due_date,
                payments.paid_at
             FROM properties
             JOIN units ON units.property_id = properties.id
             LEFT JOIN tenants ON tenants.unit_id = units.tenant_id
             LEFT JOIN payments ON payments.tenant_id = tenants.id
                AND payments.month = trim (to_char(CURRENT_DATE, 'Month'))
             WHERE properties.landlord_id = $1
             ORDER BY properties.name, units.house_number`,
      [landlord_id],
    );

    const rows = result.rows;

    const summary = {
      totalUnits: rows.length,
      occupied: rows.filter((r) => r.tenant_id).length,
      vacant: rows.filter((r) => !r.tenant_id).length,
      paid: rows.filter((r) => r.status === "paid").length,
      unpaid: rows.filter((r) => r.tenant_id && r.status !== "paid").length,
      units: rows,
    };

    res.json(summary);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load dashboard summary" });
  }
};
