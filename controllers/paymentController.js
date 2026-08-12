import crypto from "crypto";
import pool from "../models/db.js";

// ownership check chained three levels: tenant -> unit -> property -> landlord
const verifyTenantOwnership = async (
  tenantId,
  unitId,
  propertyId,
  landlordId,
) => {
  const result = await pool.query(
    `SELECT tenants.id FROM tenants
         JOIN units ON tenants.unit_id = units.id
         JOIN properties ON units.property_id = properties.id
         WHERE tenants.id = $1 AND units.id = $2
           AND properties.id = $3 AND properties.landlord_id = $4`,
    [tenantId, unitId, propertyId, landlordId],
  );
  return result.rows.length > 0;
};

export const createPayment = async (req, res) => {
  const landlord_id = req.landlord.id;
  const { propertyId, unitId, tenantId } = req.params;
  const { month, due_date, amount } = req.body;

  try {
    const owns = await verifyTenantOwnership(
      tenantId,
      unitId,
      propertyId,
      landlord_id,
    );
    if (!owns) {
      return res.status(404).json({ error: "Tenant not found" });
    }

    // fall back to the unit's rent_amount if no override amount given
    let finalAmount = amount;
    if (!finalAmount) {
      const unitResult = await pool.query(
        "SELECT rent_amount FROM units WHERE id = $1",
        [unitId],
      );
      finalAmount = unitResult.rows[0].rent_amount;
    }

    const pay_token = crypto.randomBytes(32).toString("hex");
    const pay_token_expires_at = new Date(due_date);
    pay_token_expires_at.setDate(pay_token_expires_at.getDate() + 14); // valid 2 weeks past due date

    const result = await pool.query(
      `INSERT INTO payments
                (tenant_id, unit_id, amount, month, due_date, pay_token, pay_token_expires_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING *`,
      [
        tenantId,
        unitId,
        finalAmount,
        month,
        due_date,
        pay_token,
        pay_token_expires_at,
      ],
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create payment" });
  }
};

export const getPayments = async (req, res) => {
  const landlord_id = req.landlord.id;
  const { propertyId, unitId, tenantId } = req.params;

  try {
    const owns = await verifyTenantOwnership(
      tenantId,
      unitId,
      propertyId,
      landlord_id,
    );
    if (!owns) {
      return res.status(404).json({ error: "Tenant not found" });
    }

    const result = await pool.query(
      "SELECT * FROM payments WHERE tenant_id = $1 ORDER BY due_date DESC",
      [tenantId],
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch payments" });
  }
};

export const markPaidManually = async (req, res) => {
  const landlord_id = req.landlord.id;
  const { propertyId, unitId, tenantId, id } = req.params;

  try {
    const owns = await verifyTenantOwnership(
      tenantId,
      unitId,
      propertyId,
      landlord_id,
    );
    if (!owns) {
      return res.status(404).json({ error: "Tenant not found" });
    }

    const result = await pool.query(
      `UPDATE payments
             SET status = 'paid', method = 'manual', paid_at = now()
             WHERE id = $1 AND tenant_id = $2
             RETURNING *`,
      [id, tenantId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Payment not found" });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update payment" });
  }
};
