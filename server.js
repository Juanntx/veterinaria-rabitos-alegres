require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const QRCode = require('qrcode');
const { OpenAI } = require('openai');
const cors = require('cors');
const fs = require('fs');
const bcrypt = require('bcryptjs');

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

let Database;
let useSql = false;  // Usar fallback JSON por defecto (sin mejor-sqlite3)

let db = null;
const jsonDbPath = path.join(__dirname, 'db.json');
let jsonDb = null;
if (useSql) {
  db = new Database(path.join(__dirname, 'db.sqlite3'));

  // Inicializar tablas si no existen
  db.exec(`
  CREATE TABLE IF NOT EXISTS services (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    description TEXT,
    price REAL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS appointments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    phone TEXT,
    pet_name TEXT,
    service_id INTEGER,
    date TEXT,
    time TEXT,
    paid INTEGER DEFAULT 0,
    qr_payload TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    appointment_id INTEGER,
    amount REAL,
    method TEXT,
    confirmed INTEGER DEFAULT 0,
    proof TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  `);
} else {
  function loadJsonDb(){
    if(fs.existsSync(jsonDbPath)){
      try { return JSON.parse(fs.readFileSync(jsonDbPath,'utf8')); } catch(e){ }
    }
    return { users: [], services: [], appointments: [], payments: [], nextIds: {users:1, services:1, appointments:1, payments:1} };
  }
  function saveJsonDb(){ fs.writeFileSync(jsonDbPath, JSON.stringify(jsonDb, null, 2), 'utf8'); }
  jsonDb = loadJsonDb();
}

// (Admin authentication removed)

// helpers de hashing para usuarios
async function hashPassword(password){
  return await bcrypt.hash(password, 10);
}

async function comparePassword(password, hash){
  return await bcrypt.compare(password, hash);
}

// OpenAI setup (if key present)
let openai = null;
if (process.env.OPENAI_API_KEY) {
  openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

// ----------------- RUTAS PÚBLICAS -----------------

// obtener servicios
app.get('/api/services', (req, res) => {
  if (useSql) {
    const rows = db.prepare('SELECT * FROM services ORDER BY id DESC').all();
    res.json(rows);
  } else {
    res.json(jsonDb.services);
  }
});

// crear cita (cliente)
app.post('/api/appointments', async (req, res) => {
  const { name, phone, pet_name, service_id, date, time, tipoQR='simple', amount } = req.body;

  // Crear payload QR según tipo
  let payload = '';
  if (tipoQR === 'simple') {
    payload = `BOLIVIA QR SIMPLE\nComercio: Veterinaria Rabitos Alegres\nCliente: ${name}\nMascota: ${pet_name}\nMonto: Bs ${amount || '0.00'}\nFecha cita: ${date} ${time}`;
  } else {
    payload = `${tipoQR.toUpperCase()} QR\nRabitos Alegres\nCliente:${name}\nMonto:${amount || '0.00'}`;
  }

  if (useSql) {
    const stmt = db.prepare(`INSERT INTO appointments 
      (name, phone, pet_name, service_id, date, time, qr_payload) VALUES (?,?,?,?,?,?,?)`);
    const info = stmt.run(name, phone, pet_name, service_id, date, time, payload);

    // Crear registro de pago asociado (opcional)
    const apptId = info.lastInsertRowid;
    db.prepare('INSERT INTO payments (appointment_id, amount, method, confirmed) VALUES (?,?,?,0)')
      .run(apptId, amount || 0, tipoQR);

    res.json({ ok: true, appointmentId: apptId, qrPayload: payload });
  } else {
    const apptId = jsonDb.nextIds.appointments++;
    jsonDb.appointments.push({ id: apptId, name, phone, pet_name, service_id, date, time, paid:0, qr_payload: payload, created_at: new Date().toISOString() });
    const payId = jsonDb.nextIds.payments++;
    jsonDb.payments.push({ id: payId, appointment_id: apptId, amount: amount || 0, method: tipoQR, confirmed:0, created_at: new Date().toISOString() });
    saveJsonDb();
    res.json({ ok: true, appointmentId: apptId, qrPayload: payload });
  }
});

// generar imagen QR (data-url) a partir de payload
app.post('/api/generate-qr', async (req, res) => {
  const { payload } = req.body;
  try {
    const dataUrl = await QRCode.toDataURL(payload || 'Rabitos Alegres');
    res.json({ ok: true, dataUrl });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Chat IA (proxy) - requiere OPENAI_API_KEY
app.post('/api/chat', async (req, res) => {
  if (!openai) return res.status(500).json({ ok: false, error: 'OpenAI no configurado' });
  const { message, system } = req.body;
  try {
    const messages = [];
    if(system) messages.push({ role: 'system', content: system });
    messages.push({ role: 'user', content: message });

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages,
      max_tokens: 400
    });
    const text = completion.choices?.[0]?.message?.content || 'No hay respuesta';
    res.json({ ok: true, answer: text });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

// ----------------- RUTAS USUARIOS -----------------

// Registrar usuario (name, email, password)
app.post('/api/users/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ ok:false, error: 'Faltan datos' });

  // verificar existencia
  const exists = (jsonDb.users || []).find(u => u.email === email);
  if (exists) return res.status(400).json({ ok:false, error: 'Usuario ya existe' });

  try {
    const hash = await hashPassword(password);
    const id = jsonDb.nextIds.users++;
    const user = { id, name, email, password_hash: hash, created_at: new Date().toISOString() };
    jsonDb.users.push(user);
    saveJsonDb();
    const safe = { id: user.id, name: user.name, email: user.email, created_at: user.created_at };
    res.json({ ok:true, user: safe });
  } catch(err){
    res.status(500).json({ ok:false, error: err.message });
  }
});

// Login usuario
app.post('/api/users/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ ok:false, error: 'Faltan datos' });
  const user = (jsonDb.users || []).find(u => u.email === email);
  if (!user) return res.status(404).json({ ok:false, error: 'Usuario no encontrado' });
  const match = await comparePassword(password, user.password_hash);
  if (!match) return res.status(401).json({ ok:false, error: 'Contraseña incorrecta' });
  const safe = { id: user.id, name: user.name, email: user.email, created_at: user.created_at };
  res.json({ ok:true, user: safe });
});

// Obtener usuarios (requiere ADMIN_SECRET en env o denegado)
app.get('/api/users', (req, res) => {
  const secret = process.env.ADMIN_SECRET;
  if (!secret) return res.status(403).json({ ok:false, error: 'Endpoint protegido no configurado' });
  const provided = req.headers['x-admin-secret'] || req.query.secret;
  if (!provided || provided !== secret) return res.status(401).json({ ok:false, error: 'No autorizado' });
  const list = (jsonDb.users || []).map(u => ({ id:u.id, name:u.name, email:u.email, created_at:u.created_at }));
  res.json(list);
});

// Admin routes removed as requested

// poner para servir frontend SPA
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// puerto
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server en http://localhost:${PORT}`));
