const { AsyncLocalStorage } = require("node:async_hooks");
const { loadEnv } = require("./config");
loadEnv();

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL é obrigatório. O SalaON utiliza exclusivamente PostgreSQL (Supabase).");
}

const contexts = new AsyncLocalStorage();
const { Pool, types } = require("pg");
types.setTypeParser(20, (value) => Number(value));
types.setTypeParser(1700, (value) => Number(value));

let connectionString = process.env.DATABASE_URL;
let ssl;
if (process.env.PGSSL === "disable") {
  ssl = false;
} else if (process.env.PGSSL_CA_CERT) {
  const databaseUrl = new URL(connectionString);
  databaseUrl.searchParams.delete("sslmode");
  databaseUrl.searchParams.delete("sslrootcert");
  connectionString = databaseUrl.toString();
  ssl = { ca: process.env.PGSSL_CA_CERT.replace(/\\n/g, "\n"), rejectUnauthorized: true };
} else {
  ssl = { rejectUnauthorized: process.env.PGSSL_REJECT_UNAUTHORIZED !== "false" };
}

const pool = new Pool({
  connectionString,
  allowExitOnIdle: true,
  max: Number(process.env.DB_POOL_MAX || 5),
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
  ssl,
});
pool.on("error", (error) => console.error("Erro inesperado no pool PostgreSQL:", error));

function toPostgres(sql) {
  let output = "";
  let parameter = 0;
  let quote = null;
  for (let i = 0; i < sql.length; i += 1) {
    const char = sql[i];
    if (quote) {
      output += char;
      if (char === quote) {
        if (sql[i + 1] === quote) output += sql[++i];
        else quote = null;
      }
      continue;
    }
    if (char === "'" || char === '"') {
      quote = char;
      output += char;
      continue;
    }
    if (char === "?") output += "$" + (++parameter);
    else output += char;
  }
  return output
    .replace(/GROUP_CONCAT\(([^(),]+),\s*'([^']*)'\)/gi, "string_agg($1, '$2')")
    .replace(/\bLIKE\b/gi, "ILIKE")
    .replace(/HAVING\s+last_visit\s*<\s*\$(\d+)/gi, (_, number) => "HAVING MAX(substr(a.starts_at,1,10)) < $" + number)
    .replace(/\bCURRENT_TIMESTAMP\b/gi, "CURRENT_TIMESTAMP::TEXT");
}

function normalizePostgresError(error) {
  if (error && error.code === "23505") error.message = "UNIQUE constraint failed: " + (error.constraint || "registro");
  return error;
}

async function query(sql, args = []) {
  const context = contexts.getStore();
  try {
    return await (context && context.client ? context.client.query(sql, args) : pool.query(sql, args));
  } catch (error) {
    throw normalizePostgresError(error);
  }
}

const db = {
  prepare(sql) {
    return {
      async get(...args) {
        const result = await query(toPostgres(sql), args);
        return result.rows[0];
      },
      async all(...args) {
        const result = await query(toPostgres(sql), args);
        return result.rows;
      },
      async run(...args) {
        let statement = toPostgres(sql);
        if (/^\s*INSERT\s+INTO\s+(salons|users|professionals|clients|categories|payment_methods|services|appointments|appointment_items|financial_transactions|commissions|cash_sessions|audit_logs|professional_services|ai_conversations|client_saved_cards|client_payment_profiles|appointment_payments|auth_identities)\b/i.test(statement) && !/\bRETURNING\b/i.test(statement)) {
          statement += " RETURNING id";
        }
        const result = await query(statement, args);
        return {
          changes: result.rowCount,
          lastInsertRowid: result.rows && result.rows[0] ? Number(result.rows[0].id) : undefined,
        };
      },
    };
  },
  async exec(sql) {
    const command = sql.trim().toUpperCase();
    const context = contexts.getStore();
    if (command === "BEGIN") {
      if (!context) throw new Error("A transação requer contexto de requisição.");
      if (context.client) throw new Error("Transações aninhadas não são suportadas.");
      context.client = await pool.connect();
      try {
        await context.client.query("BEGIN");
      } catch (error) {
        context.client.release();
        context.client = null;
        throw normalizePostgresError(error);
      }
      return;
    }
    if (command === "COMMIT" || command === "ROLLBACK") {
      if (!context || !context.client) throw new Error("Não há transação aberta.");
      const client = context.client;
      try {
        await client.query(command);
      } catch (error) {
        throw normalizePostgresError(error);
      } finally {
        context.client = null;
        client.release();
      }
      return;
    }
    try {
      const client = context && context.client;
      if (client) await client.query(sql);
      else await pool.query(sql);
    } catch (error) {
      throw normalizePostgresError(error);
    }
  },
  withContext(callback) {
    return contexts.run({ client: null }, callback);
  },
};

async function initDb() {
  await pool.query("SELECT 1");
  const result = await pool.query("SELECT to_regclass('public.salons') AS table_name");
  if (!result.rows[0].table_name) {
    throw new Error("O schema ainda não foi criado. Execute database/schema.sql no SQL Editor do Supabase antes de iniciar o SalaON.");
  }
}

async function closeDb() {
  await pool.end();
}

module.exports = { db, initDb, closeDb };
