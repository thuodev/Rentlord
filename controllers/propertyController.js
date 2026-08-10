import pool from "../models/db.js";

export const createProperty = async (req, res) => {
  const { name, address } = req.body;
  const landlord_id = req.landlord.id;

  try {
    const result = await pool.query(
      `INSERT INTO properties (landlord_id, name, address)
            VALUES ($1,$2,$3)
            RETURNING *`,
      [landlord_id, name, address],
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to create property" });
  }
};

export const getProperties = async (req, res) => {
  const landlord_id = req.landlord.id;

  try {
    const result = await pool.query(
      "SELECT * FROM properties WHERE landlord_id = $1",
      [landlord_id],
    );
    res.status(200).json(result.rows);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to retrieve properties" });
  }
};

export const getPropertyById = async (req, res) => {
  const landlord_id = req.landlord.id;
  const { id } = req.params;

  try {
    const result = await pool.query(
      "SELECT * FROM properties WHERE id = $1 AND landlord_id = $2",
      [id, landlord_id],
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Property not found" });
    }
    res.status(200).json(result.rows[0]);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to retrieve property" });
  }
};

export const updateProperty = async (req, res) => {
  const landlord_id = req.landlord.id;
  const { id } = req.params;
  const { name, address } = req.body;

  try {
    const result = await pool.query(
      `UPDATE properties SET name  = $1, address = $2
                WHERE id = $3 AND landlord_id = $4
                RETURNING *`,
      [name, address, id, landlord_id],
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Property not found" });
    }
    res.status(200).json(result.rows[0]);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to update property" });
  }
};

export const deleteProperty = async (req, res) => {
  const landlord_id = req.landlord.id;
  const { id } = req.params;

  try {
    const result = await pool.query(
      `DELETE FROM properties WHERE id = $1 AND landlord_id = $2 RETURNING id`,
      [id, landlord_id],
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Property not found" });
    }
    res.status(204).send();
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to delete property" });
  }
};
