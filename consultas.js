const express = require("express");

const { pool } = require("./conexion/conexcion");

const router = express.Router();

function sanitizeLimit(value, fallback = 25) {
  const parsed = Number.parseInt(value, 10);

  if (Number.isNaN(parsed) || parsed <= 0) {
    return fallback;
  }

  return Math.min(parsed, 100);
}

function parseOptionalLimit(value) {
  const hasLimit = value !== undefined && String(value).trim() !== "";
  return {
    hasLimit,
    limit: hasLimit ? sanitizeLimit(value) : null
  };
}

router.get("/login", async (req, res, next) => {
  try {
    const { hasLimit, limit } = parseOptionalLimit(req.query.limit);
    const estado = req.query.estado;
    const search = String(req.query.search || "").trim();
    const filters = [];
    const params = [];

    if (estado !== undefined && estado !== "") {
      filters.push("estado = ?");
      params.push(Number.parseInt(estado, 10) || 0);
    }

    if (search) {
      filters.push("(username LIKE ? OR nombre LIKE ? OR correo LIKE ?)");
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const whereClause = filters.length > 0 ? `WHERE ${filters.join(" AND ")}` : "";
    const sql = `
      SELECT
        id,
        username,
        privilege,
        nombre,
        nodo,
        correo,
        chat,
        estado,
        timeout,
        mail,
        api,
        color_avatar,
        movil,
        comision_cobro,
        dia_acceso,
        inicio_acceso,
        fin_acceso,
        twofactor
      FROM login
      ${whereClause}
      ORDER BY id ASC
      ${hasLimit ? "LIMIT ?" : ""}
    `;

    const sqlParams = hasLimit ? [...params, limit] : params;

    const [data] = await pool.query(sql, sqlParams);
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM login ${whereClause}`,
      params
    );

    res.json({
      ok: true,
      table: "login",
      total,
      returned: data.length,
      filters: {
        limit,
        estado: estado ?? null,
        search: search || null
      },
      data
    });
  } catch (error) {
    next(error);
  }
});

router.get("/login/usuario/:username", async (req, res, next) => {
  try {
    const username = String(req.params.username || "").trim();

    if (!username) {
      return res.status(400).json({
        ok: false,
        error: "username es requerido"
      });
    }

    const [data] = await pool.query(
      `
        SELECT
          id,
          username,
          privilege,
          nombre,
          nodo,
          correo,
          chat,
          estado,
          timeout,
          mail,
          api,
          color_avatar,
          movil,
          comision_cobro,
          dia_acceso,
          inicio_acceso,
          fin_acceso,
          twofactor
        FROM login
        WHERE username = ?
        LIMIT 1
      `,
      [username]
    );

    if (data.length === 0) {
      return res.status(404).json({
        ok: false,
        error: "Usuario no encontrado",
        username
      });
    }

    res.json({
      ok: true,
      table: "login",
      row: data[0]
    });
  } catch (error) {
    next(error);
  }
});

router.post("/login/id", async (req, res, next) => {
  try {
    const id = Number.parseInt(req.body?.id, 10);

    if (Number.isNaN(id) || id <= 0) {
      return res.status(400).json({
        ok: false,
        error: "id es requerido y debe ser un numero valido"
      });
    }

    const [data] = await pool.query(
      `
        SELECT
          id,
          username,
          nombre
        FROM login
        WHERE id = ?
        LIMIT 1
      `,
      [id]
    );

    if (data.length === 0) {
      return res.status(404).json({
        ok: false,
        error: "Registro no encontrado en login",
        id
      });
    }

    res.json({
      ok: true,
      table: "login",
      row: data[0]
    });
  } catch (error) {
    next(error);
  }
});

router.get("/usuarios", async (req, res, next) => {
  try {
    const { hasLimit, limit } = parseOptionalLimit(req.query.limit);
    const search = String(req.query.search || "").trim();
    const filters = [];
    const params = [];

    if (search) {
      filters.push("(nombre LIKE ? OR email LIKE ? OR usuario LIKE ? OR cedula LIKE ?)");
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }

    const whereClause = filters.length > 0 ? `WHERE ${filters.join(" AND ")}` : "";
    const sql = `
      SELECT *
      FROM usuarios
      ${whereClause}
      ORDER BY id ASC
      ${hasLimit ? "LIMIT ?" : ""}
    `;

    const sqlParams = hasLimit ? [...params, limit] : params;

    const [data] = await pool.query(sql, sqlParams);
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM usuarios ${whereClause}`,
      params
    );

    res.json({
      ok: true,
      table: "usuarios",
      total,
      returned: data.length,
      filters: {
        limit,
        search: search || null
      },
      data
    });
  } catch (error) {
    next(error);
  }
});

router.get("/usuarios/:id", async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);

    if (Number.isNaN(id) || id <= 0) {
      return res.status(400).json({
        ok: false,
        error: "ID debe ser un número válido"
      });
    }

    const [data] = await pool.query(
      "SELECT * FROM usuarios WHERE id = ? LIMIT 1",
      [id]
    );

    if (data.length === 0) {
      return res.status(404).json({
        ok: false,
        error: "Usuario no encontrado",
        id
      });
    }

    res.json({
      ok: true,
      table: "usuarios",
      row: data[0]
    });
  } catch (error) {
    next(error);
  }
});

router.get("/facturas", async (req, res, next) => {
  try {
    const { hasLimit, limit } = parseOptionalLimit(req.query.limit);
    const search = String(req.query.search || "").trim();
    const estado = req.query.estado;
    const filters = [];
    const params = [];

    if (search) {
      filters.push("(id LIKE ? OR empresa_codigo LIKE ?)");
      params.push(`%${search}%`, `%${search}%`);
    }

    if (estado !== undefined && estado !== "") {
      filters.push("estado LIKE ?");
      params.push(`%${estado}%`);
    }

    const whereClause = filters.length > 0 ? `WHERE ${filters.join(" AND ")}` : "";
    const sql = `
      SELECT *
      FROM facturas
      ${whereClause}
      ORDER BY id DESC
      ${hasLimit ? "LIMIT ?" : ""}
    `;

    const sqlParams = hasLimit ? [...params, limit] : params;

    const [data] = await pool.query(sql, sqlParams);
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM facturas ${whereClause}`,
      params
    );

    res.json({
      ok: true,
      table: "facturas",
      total,
      returned: data.length,
      filters: {
        limit,
        search: search || null,
        estado: estado || null
      },
      data
    });
  } catch (error) {
    next(error);
  }
});

router.get("/facturas/:id", async (req, res, next) => {
  try {
    const id = String(req.params.id || "").trim();

    if (!id) {
      return res.status(400).json({
        ok: false,
        error: "ID de factura es requerido"
      });
    }

    const [data] = await pool.query(
      "SELECT * FROM facturas WHERE id = ? LIMIT 1",
      [id]
    );

    if (data.length === 0) {
      return res.status(404).json({
        ok: false,
        error: "Factura no encontrada",
        id
      });
    }

    res.json({
      ok: true,
      table: "facturas",
      row: data[0]
    });
  } catch (error) {
    next(error);
  }
});

router.get("/reporte", async (req, res, next) => {
  try {
    const { hasLimit, limit } = parseOptionalLimit(req.query.limit);
    const estado = String(req.query.estado || "").trim();
    const estado_factura = String(req.query.estado_factura || "").trim();
    const dias_para_vencer = Number.parseInt(req.query.dias_para_vencer, 10);
    const vencido = req.query.vencido === "true";
    
    const filters = [];
    const params = [];

    // Filtro por estado del cliente
    if (estado) {
      filters.push("u.estado = ?");
      params.push(estado);
    }

    // Por defecto excluye facturas pagadas para priorizar cartera pendiente
    if (estado_factura) {
      filters.push("LOWER(f.estado) = LOWER(?)");
      params.push(estado_factura);
    } else {
      filters.push("LOWER(COALESCE(f.estado, '')) NOT IN ('pagado', 'pago', 'paid')");
    }

    // Filtro por días para vencer
    if (!Number.isNaN(dias_para_vencer) && dias_para_vencer > 0) {
      filters.push(
        `f.vencimiento <= DATE_ADD(NOW(), INTERVAL ? DAY) AND f.vencimiento > NOW()`
      );
      params.push(dias_para_vencer);
    } else if (vencido) {
      // Mostrar solo facturas vencidas
      filters.push("f.vencimiento < NOW()");
    }

    const whereClause = filters.length > 0 ? `WHERE ${filters.join(" AND ")}` : "";
    
    const sql = `
      SELECT
        u.id,
        u.nombre,
        u.telefono,
        u.movil,
        u.cedula,
        u.estado,
        u.correo,
        f.id AS factura_id,
        f.vencimiento AS fecha_corte,
        f.estado AS estado_factura,
        f.total AS monto_adeudado,
        CASE
          WHEN f.vencimiento >= NOW() THEN DATEDIFF(f.vencimiento, NOW())
          ELSE 0
        END AS dias_para_vencer,
        CASE
          WHEN f.vencimiento < NOW() THEN ABS(DATEDIFF(f.vencimiento, NOW()))
          ELSE 0
        END AS dias_vencido
      FROM facturas f
      INNER JOIN usuarios u ON u.id = f.idcliente
      ${whereClause}
      ORDER BY (f.vencimiento < NOW()) DESC, f.vencimiento ASC, u.nombre ASC, f.id DESC
      ${hasLimit ? "LIMIT ?" : ""}
    `;

    const sqlParams = hasLimit ? [...params, limit] : params;

    const [data] = await pool.query(sql, sqlParams);
    
    const countSql = `
      SELECT COUNT(*) AS total
      FROM facturas f
      INNER JOIN usuarios u ON u.id = f.idcliente
      ${whereClause}
    `;
    
    const [[{ total }]] = await pool.query(countSql, params);

    res.json({
      ok: true,
      report: "reportmikrosp",
      total,
      returned: data.length,
      filters: {
        limit,
        estado: estado || null,
        estado_factura: estado_factura || null,
        dias_para_vencer: !Number.isNaN(dias_para_vencer) ? dias_para_vencer : null,
        vencido: vencido || null
      },
      description: "Reporte de clientes con facturas pendientes/vencidas y datos de contacto",
      data: data
    });
  } catch (error) {
    next(error);
  }
});

router.get("/reporte/activos", async (req, res, next) => {
  try {
    const { hasLimit, limit } = parseOptionalLimit(req.query.limit);
    
    const sql = `
      SELECT
        u.id,
        u.nombre,
        u.telefono,
        u.movil,
        u.cedula,
        u.estado,
        u.correo,
        MAX(f.vencimiento) AS proximo_corte,
        MAX(f.estado) AS ultimo_estado_factura,
        MAX(f.total) AS ultimo_monto,
        DATEDIFF(MAX(f.vencimiento), NOW()) AS dias_para_vencer
      FROM facturas f
      INNER JOIN usuarios u ON u.id = f.idcliente
      WHERE u.estado = 'ACTIVO'
      GROUP BY u.id
      ORDER BY MAX(f.vencimiento) ASC
      ${hasLimit ? "LIMIT ?" : ""}
    `;

    const sqlParams = hasLimit ? [limit] : [];
    const [data] = await pool.query(sql, sqlParams);
    const [[{ total }]] = await pool.query(
      `
      SELECT COUNT(DISTINCT u.id) AS total
      FROM facturas f
      INNER JOIN usuarios u ON u.id = f.idcliente
      WHERE u.estado = 'ACTIVO'
      `
    );

    res.json({
      ok: true,
      report: "clientes_activos",
      total,
      returned: data.length,
      filters: { limit },
      description: "Clientes ACTIVOS con próximo corte de factura",
      data
    });
  } catch (error) {
    next(error);
  }
});

router.get("/reporte/suspendidos", async (req, res, next) => {
  try {
    const { hasLimit, limit } = parseOptionalLimit(req.query.limit);
    
    const sql = `
      SELECT
        u.id,
        u.nombre,
        u.telefono,
        u.movil,
        u.cedula,
        u.estado,
        u.correo,
        MAX(f.vencimiento) AS ultimo_corte,
        MAX(f.estado) AS ultimo_estado_factura,
        DATEDIFF(NOW(), MAX(f.vencimiento)) AS dias_desde_vencimiento
      FROM facturas f
      INNER JOIN usuarios u ON u.id = f.idcliente
      WHERE u.estado = 'SUSPENDIDO'
      GROUP BY u.id
      ORDER BY MAX(f.vencimiento) DESC
      ${hasLimit ? "LIMIT ?" : ""}
    `;

    const sqlParams = hasLimit ? [limit] : [];
    const [data] = await pool.query(sql, sqlParams);
    const [[{ total }]] = await pool.query(
      `
      SELECT COUNT(DISTINCT u.id) AS total
      FROM facturas f
      INNER JOIN usuarios u ON u.id = f.idcliente
      WHERE u.estado = 'SUSPENDIDO'
      `
    );

    res.json({
      ok: true,
      report: "clientes_suspendidos",
      total,
      returned: data.length,
      filters: { limit },
      description: "Clientes SUSPENDIDOS",
      data
    });
  } catch (error) {
    next(error);
  }
});

router.get("/reporte/por-caducar", async (req, res, next) => {
  try {
    const { hasLimit, limit } = parseOptionalLimit(req.query.limit);
    const diasInput = Number.parseInt(req.query.dias, 10);
    const dias = !Number.isNaN(diasInput) && diasInput > 0 ? diasInput : 5;

    const sql = `
      SELECT
        u.id,
        u.nombre,
        u.telefono,
        u.movil,
        u.cedula,
        u.estado,
        u.correo,
        f.id AS factura_id,
        f.vencimiento AS fecha_corte,
        f.estado AS estado_factura,
        f.total AS monto_adeudado,
        DATEDIFF(f.vencimiento, NOW()) AS dias_para_vencer
      FROM usuarios u
      INNER JOIN (
        SELECT
          idcliente,
          MIN(vencimiento) AS proximo_corte
        FROM facturas
        WHERE vencimiento >= NOW()
          AND LOWER(COALESCE(estado, '')) NOT IN ('pagado', 'pago', 'paid')
        GROUP BY idcliente
      ) fx ON fx.idcliente = u.id
      INNER JOIN facturas f
        ON f.idcliente = fx.idcliente
       AND f.vencimiento = fx.proximo_corte
      WHERE u.estado = 'ACTIVO'
        AND fx.proximo_corte <= DATE_ADD(NOW(), INTERVAL ? DAY)
      ORDER BY fx.proximo_corte ASC, u.nombre ASC
      ${hasLimit ? "LIMIT ?" : ""}
    `;

    const sqlParams = hasLimit ? [dias, limit] : [dias];
    const [data] = await pool.query(sql, sqlParams);

    const [[{ total }]] = await pool.query(
      `
      SELECT COUNT(*) AS total
      FROM usuarios u
      INNER JOIN (
        SELECT
          idcliente,
          MIN(vencimiento) AS proximo_corte
        FROM facturas
        WHERE vencimiento >= NOW()
          AND LOWER(COALESCE(estado, '')) NOT IN ('pagado', 'pago', 'paid')
        GROUP BY idcliente
      ) fx ON fx.idcliente = u.id
      WHERE u.estado = 'ACTIVO'
        AND fx.proximo_corte <= DATE_ADD(NOW(), INTERVAL ? DAY)
      `,
      [dias]
    );

    res.json({
      ok: true,
      report: "clientes_activos_por_caducar",
      total,
      returned: data.length,
      filters: {
        limit,
        dias
      },
      description: "Clientes ACTIVOS con corte de servicio en los proximos dias",
      data
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
