import pool from "../models/db.js";

// ownership verification helper function

const verifyUnitOwnership = async (unitId, propertyId, landlordId) => {
  const result = await pool.query(
    `SELECT units.id FROM units
        JOIN properties ON units.property_id = properties.id
        WHERE units.id = $1 AND units.property_id = $2 AND properties.landlord_id = $3`,
    [unitId, propertyId, landlordId],
  );
  return result.rows.length > 0;
};

export const createTenant = async (req, res) => {
  const landlord_id = req.landlord.id;
  const { propertyId, unitId } = req.params;
  const { name, phone, email } = req.body;

  const client = await pool.connect();
  try {
    const owns = await verifyUnitOwnership(unitId, propertyId, landlord_id);
    if (!owns) {
      return res.status(403).json({ error: "Access denied" });
    }
    const unit = await pool.query("SELECT tenant_id FROM units WHERE id = $1", [
      unitId,
    ]);
    if (unit.rows[0]?.tenant_id) {
      return res.status(409).json({ error: "Unit already has a tenant" });
    }
    await client.query("BEGIN");

    const tenantResult = await client.query(
      `INSERT INTO tenants (unit_id, name, phone, email)
            VALUES ($1, $2, $3, $4)
            RETURNING *`,
      [unitId, name, phone, email],
    );

    const tenant = tenantResult.rows[0];

    await client.query("UPDATE units SET tenant_id = $1 WHERE id = $2", [
      tenant.id,
      unitId,
    ]);

    await client.query("COMMIT");
    res.status(201).json(tenant);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    res.status(500).json({ error: "Failed to create tenant" });
  } finally {
    client.release();
  }
};

export const getTenant = async (req, res) => {
  const landlord_id = req.landlord.id;
  const { propertyId, unitId } = req.params;

  try {
    const owns = await verifyUnitOwnership(unitId, propertyId, landlord_id);
    if (!owns) {
      return res.status(403).json({ error: "Access denied" });
    }
    const result = await pool.query(
      "SELECT * FROM tenants WHERE unit_id = $1 AND moved_out_at IS NULL",
      [unitId],
    );
    res.json(result.rows);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to retrieve tenants" });
  }
};

export const deleteTenant = async (req, res) => {
  const landlord_id = req.landlord.id;
  const { propertyId, unitId, id } = req.params;

  const client = await pool.connect();

  try {
    const owns = await verifyUnitOwnership(unitId, propertyId, landlord_id);
    if (!owns) {
      return res.status(403).json({ error: "Access denied" });
    }
    const payments = await pool.query(
      "SELECT 1 FROM payments WHERE tenant_id = $1 LIMIT 1",
      [id],
    );
    if (payments.rows.length > 0) {
      return res.status(409).json({
        error: "This tenant has payment records, so they can't be deleted.",
      });
    }
    await client.query("BEGIN");

    await client.query(
      "UPDATE units SET tenant_id = NULL where id = $1 AND tenant_id = $2",
      [unitId, id],
    );
    const result = await client.query(
      "DELETE FROM tenants WHERE id = $1 AND unit_id = $2 RETURNING id",
      [id, unitId],
    );

    if (result.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Tenant not found" });
    }

    await client.query("COMMIT");
    res.status(204).send();
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    res.status(500).json({ error: "Failed to delete tenant" });
  } finally {
    client.release();
  }
};

export const moveOutTenant = async (req, res) => {
  const landlord_id = req.landlord.id;
  const { propertyId, unitId, id } = req.params;

  const client = await pool.connect();

  try {
    const owns = await verifyUnitOwnership(unitId, propertyId, landlord_id);
    if (!owns) {
      return res.status(403).json({ error: "Access denied" });
    }

    await client.query("BEGIN");

    const result = await client.query(
      `UPDATE tenants SET moved_out_at = now()
       WHERE id = $1 AND unit_id = $2 AND moved_out_at IS NULL
       RETURNING *`,
      [id, unitId],
    );

    if (result.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Current tenant not found" });
    }

    await client.query(
      "UPDATE units SET tenant_id = NULL WHERE id = $1 AND tenant_id = $2",
      [unitId, id],
    );

    await client.query("COMMIT");
    res.json(result.rows[0]);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    res.status(500).json({ error: "Failed to move tenant out" });
  } finally {
    client.release();
  }
};
