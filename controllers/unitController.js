import pool from "../models/db.js";

// helper: confirms the property belongs to this landlord before touching its units
const verifyPropertyOwnership = async (propertyId, landlordId) => {
  const result = await pool.query(
    "SELECT id FROM properties WHERE id = $1 AND landlord_id = $2",
    [propertyId, landlordId],
  );
  return result.rows.length > 0;
};

export const createUnit = async (req, res) => {
  const landlord_id = req.landlord.id;
  const { propertyId } = req.params;
  const { house_number, rent_amount } = req.body;

  try {
    // Verify property ownership
    const owns = await verifyPropertyOwnership(propertyId, landlord_id);

    if (!owns) {
      return res.status(403).json({ error: "Access denied" });
    }

    const result = await pool.query(
      `INSERT INTO units (property_id, house_number, rent_amount            )
            VALUES ($1, $2, $3)
            RETURNING *`,
      [propertyId, house_number, rent_amount],
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create unit" });
  }
};

export const getUnits = async (req, res) => {
  const landlord_id = req.landlord.id;
  const { propertyId } = req.params;

  try {
    // Verify property ownership
    const owns = await verifyPropertyOwnership(propertyId, landlord_id);

    if (!owns) {
      return res.status(403).json({ error: "Access denied" });
    }

    const result = await pool.query(
      "SELECT * FROM units WHERE property_id = $1",
      [propertyId],
    );
    res.status(200).json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to retrieve units" });
  }
};

export const getUnitById = async (req, res) => {
  const landlord_id = req.landlord.id;
  const { propertyId, unitId } = req.params;

  try {
    // Verify property ownership
    const owns = await verifyPropertyOwnership(propertyId, landlord_id);

    if (!owns) {
      return res.status(403).json({ error: "Access denied" });
    }

    const result = await pool.query(
      "SELECT * FROM units WHERE id = $1 AND property_id = $2",
      [unitId, propertyId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Unit not found" });
    }

    res.status(200).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to retrieve unit" });
  }
};

export const updateUnit = async (req, res) => {
  const landlord_id = req.landlord.id;
  const { propertyId, id } = req.params;
  const { house_number, rent_amount } = req.body;

  try {
    // Verify property ownership
    const owns = await verifyPropertyOwnership(propertyId, landlord_id);

    if (!owns) {
      return res.status(403).json({ error: "Access denied" });
    }

    const result = await pool.query(
      `UPDATE units SET house_number = $1, rent_amount = $2
                WHERE id = $3 AND property_id = $4
                RETURNING *`,
      [house_number, rent_amount, id, propertyId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Unit not found" });
    }

    res.status(200).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update unit" });
  }
};

export const deleteUnit = async (req, res) => {
  const landlord_id = req.landlord.id;
  const { propertyId, id } = req.params;

  try {
    // Verify property ownership
    const owns = await verifyPropertyOwnership(propertyId, landlord_id);

    if (!owns) {
      return res.status(403).json({ error: "Access denied" });
    }
    const history = await pool.query(
      `SELECT
     EXISTS (SELECT 1 FROM tenants WHERE unit_id = $1) AS has_tenants,
     EXISTS (SELECT 1 FROM payments WHERE unit_id = $1) AS has_payments`,
      [id],
    );

    if (history.rows[0].has_tenants || history.rows[0].has_payments) {
      return res.status(409).json({
        error:
          "This unit has tenant or payment history, so it can't be deleted.",
      });
    }

    const result = await pool.query(
      "DELETE FROM units WHERE id = $1 AND property_id = $2 RETURNING *",
      [id, propertyId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Unit not found" });
    }
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete unit" });
  }
};
