const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const { createClient } = require("@supabase/supabase-js");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_KEY = "admin";
const SUPABASE_URL = "https://buvryccfvnmlvbznmtcm.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_VmnXq_xDP1cqX7-pU3ZbtA_0yQHEMG7";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname)));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

async function selectSingle(table, filters, fields) {
  let query = supabase.from(table).select(fields || "*");
  Object.entries(filters || {}).forEach(([key, value]) => {
    query = query.eq(key, value);
  });
  const { data, error } = await query.maybeSingle();
  if (error) {
    throw error;
  }
  return data;
}

async function selectAll(table, filters, fields, orderBy) {
  let query = supabase.from(table).select(fields || "*");
  Object.entries(filters || {}).forEach(([key, value]) => {
    query = query.eq(key, value);
  });
  if (orderBy) {
    query = query.order(orderBy.column, { ascending: orderBy.ascending });
  }
  const { data, error } = await query;
  if (error) {
    throw error;
  }
  return data || [];
}

async function insertRow(table, payload) {
  const { data, error } = await supabase.from(table).insert(payload).select();
  if (error) {
    throw error;
  }
  return data && data[0] ? data[0] : null;
}

async function updateRow(table, payload, filters) {
  let query = supabase.from(table).update(payload);
  Object.entries(filters || {}).forEach(([key, value]) => {
    query = query.eq(key, value);
  });
  const { error } = await query;
  if (error) {
    throw error;
  }
}

function isValidRole(role) {
  return ["admin", "guidance", "parent", "student"].includes(role);
}

function isValidStatus(status) {
  return ["pending", "investigation", "solved"].includes(status);
}

app.post("/api/auth/register", async (req, res) => {
  try {
    const { role, name, email, password, idNumber, adminKey } = req.body;

    if (!role || !name || !email || !password) {
      res.status(400).json({ message: "Missing required fields." });
      return;
    }

    if (!isValidRole(role)) {
      res.status(400).json({ message: "Invalid role." });
      return;
    }

    if (role === "admin" && adminKey !== ADMIN_KEY) {
      res.status(403).json({ message: "Invalid admin key." });
      return;
    }

    const existing = await selectSingle("users", { email }, "id");

    if (existing) {
      res.status(409).json({ message: "Email already registered." });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const createdAt = new Date().toISOString();

    await insertRow("users", {
      role,
      name,
      email,
      password_hash: passwordHash,
      id_number: idNumber || null,
      created_at: createdAt
    });

    res.json({ role, name });
  } catch (err) {
    res.status(500).json({ message: "Server error." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { role, email, password, adminKey } = req.body;

    if (!role || !email || !password) {
      res.status(400).json({ message: "Missing required fields." });
      return;
    }

    if (!isValidRole(role)) {
      res.status(400).json({ message: "Invalid role." });
      return;
    }

    if (role === "admin" && adminKey !== ADMIN_KEY) {
      res.status(403).json({ message: "Invalid admin key." });
      return;
    }

    const user = await selectSingle(
      "users",
      { email, role },
      "id, role, name, email, password_hash"
    );

    if (!user) {
      res.status(401).json({ message: "Invalid credentials." });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      res.status(401).json({ message: "Invalid credentials." });
      return;
    }

    res.json({ role: user.role, name: user.name });
  } catch (err) {
    res.status(500).json({ message: "Server error." });
  }
});

app.get("/api/incidents", async (req, res) => {
  try {
    const view = req.query.view || "public";
    const rows = await selectAll(
      "incidents",
      {},
      "id, reporter_name, student_name, grade_section, incident_type, description, date, status",
      { column: "id", ascending: false }
    );

    if (view === "public") {
      const sanitized = rows.map((row) => ({
        id: row.id,
        anonId: `Student-${row.id}`,
        gradeSection: row.grade_section,
        incidentType: row.incident_type,
        description: row.description,
        date: row.date
      }));
      res.json(sanitized);
      return;
    }

    res.json(
      rows.map((row) => ({
        id: row.id,
        reporterName: row.reporter_name,
        studentName: row.student_name,
        gradeSection: row.grade_section,
        incidentType: row.incident_type,
        description: row.description,
        date: row.date,
        status: row.status
      }))
    );
  } catch (err) {
    res.status(500).json({ message: "Server error." });
  }
});

app.post("/api/incidents", async (req, res) => {
  try {
    const {
      reporterName,
      studentName,
      gradeSection,
      incidentType,
      description,
      date
    } = req.body;

    if (!reporterName || !studentName || !gradeSection || !incidentType || !description) {
      res.status(400).json({ message: "Missing required fields." });
      return;
    }

    const incidentDate = date || new Date().toISOString().slice(0, 10);
    const status = "pending";

    const row = await insertRow("incidents", {
      reporter_name: reporterName,
      student_name: studentName,
      grade_section: gradeSection,
      incident_type: incidentType,
      description,
      date: incidentDate,
      status
    });

    res.json({ id: row ? row.id : null });
  } catch (err) {
    res.status(500).json({ message: "Server error." });
  }
});

app.patch("/api/incidents/:id/status", async (req, res) => {
  try {
    const incidentId = Number(req.params.id);
    const { status } = req.body;

    if (!incidentId || !isValidStatus(status)) {
      res.status(400).json({ message: "Invalid status." });
      return;
    }

    await updateRow("incidents", { status }, { id: incidentId });

    res.json({ id: incidentId, status });
  } catch (err) {
    res.status(500).json({ message: "Server error." });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
