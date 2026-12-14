const {coordinates}=require('../utils/location');
const pool = require('../config/database');

// ─── IMAGE HELPER ───────────────────────────────────────────────────────────

const attachImageUrl = (row, req) => {
  if (!row.image) {
    return row;
  }

  const uploadsMatch = row.image.match(/(\/uploads\/.+)$/);

  if (!uploadsMatch) {
    // External URL
    return row;
  }

  const path = uploadsMatch[1];
  const baseUrl = process.env.PUBLIC_API_ORIGIN || `${process.env.VERCEL ? 'https' : req.protocol}://${req.get('host')}`;

  return {
    ...row,
    image: `${baseUrl}${path}`,
  };
};

// ─── GET ALL EQUIPMENT ──────────────────────────────────────────────────────

const getEquipment = async (req, res, next) => {
  try {
    const {
      category,
      location,
      minPrice,
      maxPrice,
      availability,
    } = req.query;

    const conditions = [];
    const values = [];
    let idx = 1;

    // Category filter
    if (category) {
      conditions.push(`e.category ILIKE $${idx++}`);
      values.push(`%${category}%`);
    }

    // Location filter
    if (location) {
      conditions.push(`e.location ILIKE $${idx++}`);
      values.push(`%${location}%`);
    }

    // Minimum price
    if (minPrice) {
      conditions.push(`e.price >= $${idx++}`);
      values.push(Number(minPrice));
    }

    // Maximum price
    if (maxPrice) {
      conditions.push(`e.price <= $${idx++}`);
      values.push(Number(maxPrice));
    }

    // Availability
    if (
      availability !== undefined &&
      availability !== ''
    ) {
      conditions.push(`e.availability = $${idx++}`);
      values.push(availability === 'true');
    }

    if (req.query.district) {
      conditions.push(`e.district ILIKE $${idx++}`); values.push('%'+String(req.query.district).trim()+'%');
    }
    let distanceSQL='NULL::double precision';
    const point=coordinates(req.query.latitude,req.query.longitude);
    if(point.latitude!==null) {
      const lat=idx++, lng=idx++; values.push(point.latitude,point.longitude);
      distanceSQL=`6371 * acos(least(1.0,greatest(-1.0,
        sin(radians($${lat}::double precision))*sin(radians(e.latitude))+
        cos(radians($${lat}::double precision))*cos(radians(e.latitude))*
        cos(radians(e.longitude-$${lng}::double precision)))))`;
      conditions.push('e.latitude IS NOT NULL AND e.longitude IS NOT NULL');
      if(req.query.radius_km) {
        const radius=Number(req.query.radius_km);
        if(!Number.isFinite(radius)||radius<=0||radius>500) throw Object.assign(new Error('Radius must be between 0 and 500 km.'),{status:400});
        conditions.push(`(${distanceSQL}) <= $${idx++}`); values.push(radius);
      }
    }
    if(req.query.q){
      conditions.push(`concat_ws(' ',e.name,e.category,e.location) ILIKE $${idx++}`); values.push('%'+String(req.query.q).trim()+'%');
    }
    let pageSQL='';
    let pageSize;
    if(req.query.limit!==undefined){
      pageSize=Number(req.query.limit); const offset=Number(req.query.offset||0);
      if(!Number.isInteger(pageSize)||pageSize<1||pageSize>100||!Number.isSafeInteger(offset)||offset<0)throw Object.assign(new Error('Invalid page.'),{status:400});
      pageSQL=`LIMIT $${idx++} OFFSET $${idx++}`;
      values.push(pageSize+1,offset);
    }
    const whereClause =
      conditions.length > 0
        ? `WHERE ${conditions.join(' AND ')}`
        : '';

    const query = `
      SELECT
        e.*,
        ${distanceSQL} AS distance_km,
        u.name AS owner_name,
        u.provider_verified,
        (SELECT avg(b.feedback_rating)::numeric(3,2) FROM bookings b WHERE b.equipment_id=e.id AND b.feedback_rating IS NOT NULL) AS review_rating,
        (SELECT count(*)::int FROM bookings b WHERE b.equipment_id=e.id AND b.feedback_rating IS NOT NULL) AS review_count,
        u.phone AS owner_phone, u.email AS owner_email
      FROM equipment e
      JOIN users u
        ON e.owner_id = u.id
      ${whereClause}
      ORDER BY distance_km ASC NULLS LAST, e.created_at DESC, e.id DESC ${pageSQL}
    `;

    const result = await pool.query(query, values);

    const data = (pageSize?result.rows.slice(0,pageSize):result.rows).map((row) =>
      attachImageUrl(row, req)
    );

    return res.json({
      success: true,
      count: data.length,has_more: Boolean(pageSize && result.rows.length>pageSize),
      data,
    });
  } catch (err) {
    next(err);
  }
};

// ─── GET EQUIPMENT BY ID ────────────────────────────────────────────────────

const getEquipmentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
      SELECT
        e.*,
        u.name AS owner_name,
        u.provider_verified,
        (SELECT avg(b.feedback_rating)::numeric(3,2) FROM bookings b WHERE b.equipment_id=e.id AND b.feedback_rating IS NOT NULL) AS review_rating,
        (SELECT count(*)::int FROM bookings b WHERE b.equipment_id=e.id AND b.feedback_rating IS NOT NULL) AS review_count,
        u.phone AS owner_phone, u.email AS owner_email
      FROM equipment e
      JOIN users u
        ON e.owner_id = u.id
      WHERE e.id = $1
      `,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Equipment not found.',
      });
    }

    const reviews = await pool.query(
      'SELECT feedback_rating,feedback_text,feedback_at FROM bookings WHERE equipment_id=$1 AND feedback_rating IS NOT NULL ORDER BY feedback_at DESC NULLS LAST,id DESC LIMIT 30',[id]);
    result.rows[0].reviews=reviews.rows;
    const data = attachImageUrl(
      result.rows[0],
      req
    );

    return res.json({
      success: true,
      data,
    });
  } catch (err) {
    next(err);
  }
};

// ─── CREATE EQUIPMENT ───────────────────────────────────────────────────────

const createEquipment = async (req, res, next) => {
  try {
    if (req.user.role !== 'provider') {
      return res.status(403).json({
        success: false,
        message: 'Only providers can add equipment.',
      });
    }

    const {
      name,
      category,
      description,
      image,
      price,
      pricing_type,
      location,
      availability = true,
    } = req.body;

    const owner_id = req.user.id;
    const point=coordinates(req.body.latitude,req.body.longitude);

    if (!name || !price) {
      return res.status(400).json({
        success: false,
        message: 'name and price are required.',
      });
    }

    const numericPrice = Number(price);

    if (
      Number.isNaN(numericPrice) ||
      numericPrice <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Price must be a valid positive number.',
      });
    }

    if (!['per_acre', 'per_day', 'per_hour'].includes(pricing_type)) {
      return res.status(400).json({
        success: false,
        message:
          'Choose per_acre, per_day or per_hour.',
      });
    }

    const result = await pool.query(
      `
      INSERT INTO equipment (
        name,
        category,
        description,
        image,
        price,
        pricing_type,
        location,
        availability,
        owner_id, latitude, longitude, district, state, model, horsepower, operator_included
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
      RETURNING *
      `,
      [
        name.trim(),
        category || null,
        description || null,
        image || null,
        numericPrice,
        pricing_type,
        location || null,
        availability,
        owner_id, point.latitude, point.longitude, req.body.district || null, req.body.state || null, req.body.model || null, req.body.horsepower || null, req.body.operator_included === true,
      ]
    );

    const data = attachImageUrl(
      result.rows[0],
      req
    );

    return res.status(201).json({
      success: true,
      data,
    });
  } catch (err) {
    next(err);
  }
};

// ─── UPDATE EQUIPMENT ───────────────────────────────────────────────────────

const updateEquipment = async (req, res, next) => {
  try {
    if (req.user.role !== 'provider') {
      return res.status(403).json({
        success: false,
        message: 'Only providers can manage equipment.',
      });
    }

    const { id } = req.params;
    const userId = req.user.id;

    const ownerCheck = await pool.query(
      `
      SELECT owner_id
      FROM equipment
      WHERE id = $1
      `,
      [id]
    );

    if (ownerCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Equipment not found.',
      });
    }

    if (ownerCheck.rows[0].owner_id !== userId) {
      return res.status(403).json({
        success: false,
        message:
          'Not authorised to update this equipment.',
      });
    }

    const {
      name,
      category,
      description,
      image,
      price,
      pricing_type,
      location,
      availability,
    } = req.body;

    const hasPoint='latitude' in req.body || 'longitude' in req.body;
    const point=coordinates(req.body.latitude,req.body.longitude);
    // Validate price if supplied
    if (price !== undefined) {
      const numericPrice = Number(price);

      if (
        Number.isNaN(numericPrice) ||
        numericPrice <= 0
      ) {
        return res.status(400).json({
          success: false,
          message:
            'Price must be a valid positive number.',
        });
      }
    }

    // Validate pricing type if supplied
    if (
      pricing_type !== undefined &&
      !['per_acre', 'per_day', 'per_hour'].includes(pricing_type)
    ) {
      return res.status(400).json({
        success: false,
        message:
          'Choose per_acre, per_day or per_hour.',
      });
    }

    const result = await pool.query(
      `
      UPDATE equipment
      SET
        name = COALESCE($1, name),
        category = COALESCE($2, category),
        description = COALESCE($3, description),
        image = COALESCE($4, image),
        price = COALESCE($5, price),
        pricing_type = COALESCE($6, pricing_type),
        location = COALESCE($7, location),
        availability = COALESCE($8, availability),
        latitude=CASE WHEN $10 THEN $11 ELSE latitude END,
        longitude=CASE WHEN $10 THEN $12 ELSE longitude END,
        district=COALESCE($13,district), state=COALESCE($14,state),
        model=COALESCE($15,model), horsepower=COALESCE($16,horsepower),
        operator_included=COALESCE($17,operator_included)
      WHERE id = $9
      RETURNING *
      `,
      [
        name !== undefined
          ? name.trim()
          : null,

        category !== undefined
          ? category
          : null,

        description !== undefined
          ? description
          : null,

        image !== undefined
          ? image
          : null,

        price !== undefined
          ? Number(price)
          : null,

        pricing_type !== undefined
          ? pricing_type
          : null,

        location !== undefined
          ? location
          : null,

        availability !== undefined
          ? availability
          : null,

        id, hasPoint, point.latitude, point.longitude, req.body.district ?? null, req.body.state ?? null, req.body.model ?? null, req.body.horsepower || null, req.body.operator_included ?? null,
      ]
    );

    const data = attachImageUrl(
      result.rows[0],
      req
    );

    return res.json({
      success: true,
      data,
    });
  } catch (err) {
    next(err);
  }
};

// ─── DELETE EQUIPMENT ───────────────────────────────────────────────────────

const deleteEquipment = async (req, res, next) => {
  try {
    if (req.user.role !== 'provider') {
      return res.status(403).json({
        success: false,
        message:
          'Only providers can delete equipment.',
      });
    }

    const { id } = req.params;
    const userId = req.user.id;

    const ownerCheck = await pool.query(
      `
      SELECT owner_id
      FROM equipment
      WHERE id = $1
      `,
      [id]
    );

    if (ownerCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Equipment not found.',
      });
    }

    if (ownerCheck.rows[0].owner_id !== userId) {
      return res.status(403).json({
        success: false,
        message:
          'Not authorised to delete this equipment.',
      });
    }

    await pool.query('UPDATE equipment SET availability=false WHERE id=$1 AND owner_id=$2',[id,userId]);

    return res.json({
      success: true,
      message:
        'Equipment retired from new bookings. History preserved.',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getEquipment,
  getEquipmentById,
  createEquipment,
  updateEquipment,
  deleteEquipment,
};