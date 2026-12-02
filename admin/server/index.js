import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = path.join(__dirname, 'data')
const DB_FILE = path.join(DATA_DIR, 'admin.db')
const UPLOAD_DIR = path.join(__dirname, 'uploads')
const SEED_FILE = path.join(__dirname, 'seed', 'products.json')
const PORT = Number(process.env.PORT || 3001)

fs.mkdirSync(DATA_DIR, { recursive: true })
fs.mkdirSync(UPLOAD_DIR, { recursive: true })
const db = new DatabaseSync(DB_FILE)

db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    series TEXT DEFAULT '',
    price REAL,
    stock INTEGER DEFAULT 0,
    sales INTEGER DEFAULT 0,
    status TEXT DEFAULT '上架',
    image TEXT DEFAULT '',
    description TEXT DEFAULT '',
    world TEXT DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`)

const now = () => {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

const count = db.prepare('SELECT COUNT(*) AS n FROM products').get().n
if (count === 0 && fs.existsSync(SEED_FILE)) {
  const seed = JSON.parse(fs.readFileSync(SEED_FILE, 'utf8'))
  const insert = db.prepare(`
    INSERT INTO products (id, name, category, series, price, stock, sales, status, image, description, world, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  const ts = now()
  db.exec('BEGIN')
  for (const p of seed) {
    insert.run(
      p.id,
      p.name,
      p.platform,
      p.series || '',
      p.price ?? null,
      0,
      0,
      '上架',
      p.image || '',
      p.desc || '',
      p.world || '',
      ts,
      ts,
    )
  }
  db.exec('COMMIT')
  console.log(`[db] 已导入 ${seed.length} 条小程序商品`)
}

/* ------------------------------ 俱乐部打手 ------------------------------ */

const PLAYER_SEED_FILE = path.join(__dirname, 'seed', 'players.json')

db.exec(`
  CREATE TABLE IF NOT EXISTS players (
    no INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT DEFAULT '',
    level TEXT DEFAULT '',
    kd TEXT DEFAULT '',
    voice TEXT DEFAULT '',
    single TEXT DEFAULT '',
    play TEXT DEFAULT '',
    role TEXT DEFAULT '',
    remark TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    updated_at TEXT NOT NULL
  );
`)

// 兼容旧库：补充手机号字段
if (!db.prepare('PRAGMA table_info(players)').all().some((c) => c.name === 'phone')) {
  db.exec("ALTER TABLE players ADD COLUMN phone TEXT DEFAULT ''")
}

const playerCount = db.prepare('SELECT COUNT(*) AS n FROM players').get().n
if (playerCount === 0 && fs.existsSync(PLAYER_SEED_FILE)) {
  const seed = JSON.parse(fs.readFileSync(PLAYER_SEED_FILE, 'utf8'))
  const insert = db.prepare(`
    INSERT INTO players (no, name, category, level, kd, voice, single, play, role, remark, phone, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  const ts = now()
  db.exec('BEGIN')
  for (const p of seed) {
    insert.run(p.no, p.name, p.category || '', p.level || '', p.kd || '', p.voice || '', p.single || '', p.play || '', p.role || '', p.remark || '', p.phone || '', ts)
  }
  db.exec('COMMIT')
  console.log(`[db] 已导入 ${seed.length} 位打手`)
}

const toPlayer = (r) => ({
  no: r.no,
  name: r.name,
  category: r.category,
  level: r.level,
  kd: r.kd,
  voice: r.voice,
  single: r.single,
  play: r.play,
  role: r.role,
  remark: r.remark,
  phone: r.phone,
  updatedAt: r.updated_at,
})

const toRow = (r) => ({
  id: r.id,
  name: r.name,
  category: r.category,
  series: r.series,
  price: r.price,
  stock: r.stock,
  sales: r.sales,
  status: r.status,
  image: r.image,
  description: r.description,
  world: r.world,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
})

/* ------------------------------ 订单同步 ------------------------------ */

db.exec(`
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    no TEXT NOT NULL UNIQUE,
    order_id TEXT DEFAULT '',
    shop TEXT DEFAULT '',
    user_id TEXT DEFAULT '',
    name TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    address TEXT DEFAULT '',
    detail TEXT DEFAULT '',
    remark TEXT DEFAULT '',
    deliver_at TEXT DEFAULT '',
    coupon TEXT DEFAULT '',
    discount REAL DEFAULT 0,
    game TEXT DEFAULT '',
    service TEXT DEFAULT '',
    player TEXT DEFAULT '',
    amount REAL DEFAULT 0,
    account TEXT DEFAULT '',
    contact TEXT DEFAULT '',
    platform TEXT DEFAULT '',
    status TEXT DEFAULT '待接单',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`)

// 兼容旧库：补充平台字段
if (!db.prepare('PRAGMA table_info(orders)').all().some((c) => c.name === 'platform')) {
  db.exec("ALTER TABLE orders ADD COLUMN platform TEXT DEFAULT ''")
}
// 兼容旧库：补充游戏订单字段（区服 / 数量 / 下单备注）
const orderCols = db.prepare('PRAGMA table_info(orders)').all().map((c) => c.name)
if (!orderCols.includes('server')) db.exec("ALTER TABLE orders ADD COLUMN server TEXT DEFAULT ''")
if (!orderCols.includes('quantity')) db.exec('ALTER TABLE orders ADD COLUMN quantity INTEGER DEFAULT 1')
if (!orderCols.includes('order_note')) db.exec("ALTER TABLE orders ADD COLUMN order_note TEXT DEFAULT ''")
// 历史订单补平台：航天一日游等端游玩法记为端游，其余记为手游
db.exec(`
  UPDATE orders SET platform = CASE
    WHEN service LIKE '%航天一日游%' OR address LIKE '%端游%' THEN '端游'
    ELSE '手游'
  END
  WHERE platform IS NULL OR platform = ''
`)

const toOrder = (r) => ({
  id: r.id,
  no: r.no,
  orderId: r.order_id,
  shop: r.shop,
  userId: r.user_id,
  name: r.name,
  phone: r.phone,
  address: r.address,
  detail: r.detail,
  remark: r.remark,
  deliverAt: r.deliver_at,
  coupon: r.coupon,
  discount: r.discount,
  game: r.game,
  service: r.service,
  player: r.player,
  amount: r.amount,
  account: r.account,
  contact: r.contact,
  server: r.server,
  quantity: r.quantity,
  orderNote: r.order_note,
  platform: r.platform,
  status: r.status,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
})

const makeOrderNo = () => {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return (
    'DF' +
    d.getFullYear() +
    p(d.getMonth() + 1) +
    p(d.getDate()) +
    p(d.getHours()) +
    p(d.getMinutes()) +
    p(d.getSeconds()) +
    String(Math.floor(Math.random() * 900 + 100))
  )
}

const listOrders = (userId = '') => {
  if (userId) {
    return db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC').all(userId).map(toOrder)
  }
  return db.prepare('SELECT * FROM orders ORDER BY id DESC').all().map(toOrder)
}

/* ------------------------------ 企业微信同步 ------------------------------ */

db.exec(`
  CREATE TABLE IF NOT EXISTS wecom_config (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    corp_id TEXT DEFAULT '',
    secret TEXT DEFAULT '',
    department_ids TEXT DEFAULT '',
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS wecom_users (
    userid TEXT PRIMARY KEY,
    name TEXT DEFAULT '',
    department TEXT DEFAULT '',
    email TEXT DEFAULT '',
    avatar TEXT DEFAULT '',
    status INTEGER DEFAULT 0,
    status_text TEXT DEFAULT '',
    updated_at TEXT NOT NULL
  );
`)

const getWecomConfig = () => {
  const row = db.prepare('SELECT * FROM wecom_config WHERE id = 1').get()
  return (
    row || {
      id: 1,
      corp_id: '',
      secret: '',
      department_ids: '',
      updated_at: '',
    }
  )
}

const maskSecret = (s) => {
  if (!s) return ''
  if (s.length <= 6) return '******'
  return s.slice(0, 3) + '****' + s.slice(-3)
}

const WECOM_STATUS = {
  1: '已激活',
  2: '已禁用',
  4: '未激活',
  5: '退出企业',
}

const wecomApi = async (path, params = {}) => {
  const qs = new URLSearchParams(params).toString()
  const res = await fetch(`https://qyapi.weixin.qq.com${path}${qs ? '?' + qs : ''}`, {
    signal: AbortSignal.timeout(15000),
  })
  const json = await res.json()
  if (json.errcode && json.errcode !== 0) {
    throw new Error(`企业微信接口错误 ${json.errcode}: ${json.errmsg}`)
  }
  return json
}

const send = (res, code, payload) => {
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  })
  res.end(code === 204 ? '' : JSON.stringify(payload))
}

const readBody = (req, limit = 1e6) =>
  new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', (c) => {
      raw += c
      if (raw.length > limit) reject(new Error('请求体过大'))
    })
    req.on('end', () => {
      if (!raw) return resolve({})
      try {
        resolve(JSON.parse(raw))
      } catch {
        reject(new Error('JSON 解析失败'))
      }
    })
    req.on('error', reject)
  })

const nextId = () => {
  const rows = db.prepare('SELECT id FROM products').all()
  let max = 0
  for (const r of rows) {
    const n = Number(String(r.id).replace(/\D/g, ''))
    if (n > max) max = n
  }
  return 'SP' + String(max + 1).padStart(4, '0')
}

/* ------------------------- 商品列表与实时推送 ------------------------- */

const listProducts = (category = '', keyword = '') => {
  let sql = 'SELECT * FROM products WHERE 1=1'
  const params = []
  if (category) {
    sql += ' AND category = ?'
    params.push(category)
  }
  if (keyword) {
    sql += ' AND (name LIKE ? OR series LIKE ? OR id LIKE ?)'
    params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`)
  }
  sql += ' ORDER BY category DESC, series ASC, price ASC, id ASC'
  return db.prepare(sql).all(...params).map(toRow)
}

const sseClients = new Set()
const sseOrderClients = new Set()

// 向所有订阅端推送最新商品全量数据
const broadcastProducts = () => {
  if (sseClients.size === 0) return
  const payload = JSON.stringify({ data: listProducts() })
  for (const res of sseClients) {
    try {
      res.write(`event: products\ndata: ${payload}\n\n`)
    } catch {
      sseClients.delete(res)
    }
  }
}

// 向所有订阅端推送最新订单全量数据
const broadcastOrders = () => {
  if (sseOrderClients.size === 0) return
  const payload = JSON.stringify({ data: listOrders() })
  for (const res of sseOrderClients) {
    try {
      res.write(`event: orders\ndata: ${payload}\n\n`)
    } catch {
      sseOrderClients.delete(res)
    }
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`)
  const { pathname } = url

  if (req.method === 'OPTIONS') return send(res, 204, null)

  try {
    if (pathname === '/api/health' && req.method === 'GET') {
      return send(res, 200, { ok: true, count: db.prepare('SELECT COUNT(*) AS n FROM products').get().n })
    }

    if (pathname === '/api/products' && req.method === 'GET') {
      const category = url.searchParams.get('category') || ''
      const keyword = url.searchParams.get('keyword') || ''
      const rows = listProducts(category, keyword)
      return send(res, 200, { data: rows, total: rows.length })
    }

    // SSE：商品变更实时推送（管理端 / 小程序同步）
    if (pathname === '/api/products/stream' && req.method === 'GET') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'Access-Control-Allow-Origin': '*',
      })
      res.write('retry: 3000\n\n')
      res.write(`event: products\ndata: ${JSON.stringify({ data: listProducts() })}\n\n`)
      sseClients.add(res)
      const timer = setInterval(() => {
        try {
          res.write(': ping\n\n')
        } catch {
          /* ignore */
        }
      }, 25000)
      req.on('close', () => {
        clearInterval(timer)
        sseClients.delete(res)
      })
      return
    }

    // 商品图片上传（base64 -> 保存到 server/uploads）
    if (pathname === '/api/upload' && req.method === 'POST') {
      const body = await readBody(req, 10e6)
      const matched = /^data:(image\/(?:png|jpeg|jpg|gif|webp|svg\+xml));base64,([A-Za-z0-9+/=]+)$/.exec(
        body.dataUrl || '',
      )
      if (!matched) return send(res, 400, { error: '仅支持 png / jpg / gif / webp / svg 图片' })
      const extMap = {
        'image/png': 'png',
        'image/jpeg': 'jpg',
        'image/jpg': 'jpg',
        'image/gif': 'gif',
        'image/webp': 'webp',
        'image/svg+xml': 'svg',
      }
      const buf = Buffer.from(matched[2], 'base64')
      if (buf.length > 5 * 1024 * 1024) return send(res, 400, { error: '图片不能超过 5MB' })
      const base =
        String(body.name || 'img')
          .replace(/\.[^.]+$/, '')
          .replace(/[^\w\u4e00-\u9fa5-]+/g, '_')
          .slice(0, 40) || 'img'
      const filename = `${base}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${extMap[matched[1]]}`
      fs.writeFileSync(path.join(UPLOAD_DIR, filename), buf)
      return send(res, 200, { url: `/uploads/${filename}` })
    }

    // 输出已上传图片
    if (pathname.startsWith('/uploads/') && req.method === 'GET') {
      const file = path.join(UPLOAD_DIR, path.basename(pathname))
      if (!fs.existsSync(file)) return send(res, 404, { error: '文件不存在' })
      const ext = path.extname(file).slice(1).toLowerCase()
      const type =
        { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml' }[
          ext
        ] || 'application/octet-stream'
      res.writeHead(200, {
        'Content-Type': type,
        'Content-Length': fs.statSync(file).size,
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=31536000',
      })
      return fs.createReadStream(file).pipe(res)
    }

    if (pathname === '/api/products' && req.method === 'POST') {
      const body = await readBody(req, 10e6)
      if (!body.name) return send(res, 400, { error: '商品名称不能为空' })
      const ts = now()
      const id = body.id || nextId()
      db.prepare(`
        INSERT INTO products (id, name, category, series, price, stock, sales, status, image, description, world, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        body.name,
        body.category || '手游商品',
        body.series || '',
        body.price ?? null,
        body.stock ?? 0,
        body.sales ?? 0,
        body.status || '上架',
        body.image || '',
        body.description || '',
        body.world || '',
        ts,
        ts,
      )
      const row = db.prepare('SELECT * FROM products WHERE id = ?').get(id)
      broadcastProducts()
      return send(res, 201, { data: toRow(row) })
    }

    const match = pathname.match(/^\/api\/products\/([^/]+)$/)
    if (match) {
      const id = decodeURIComponent(match[1])
      if (req.method === 'DELETE') {
        const info = db.prepare('DELETE FROM products WHERE id = ?').run(id)
        if (info.changes === 0) return send(res, 404, { error: '商品不存在' })
        broadcastProducts()
        return send(res, 200, { ok: true })
      }
      if (req.method === 'PUT') {
        const body = await readBody(req)
        const old = db.prepare('SELECT * FROM products WHERE id = ?').get(id)
        if (!old) return send(res, 404, { error: '商品不存在' })
        db.prepare(`
          UPDATE products SET name=?, category=?, series=?, price=?, stock=?, sales=?, status=?, image=?, description=?, world=?, updated_at=?
          WHERE id=?
        `).run(
          body.name ?? old.name,
          body.category ?? old.category,
          body.series ?? old.series,
          body.price ?? old.price,
          body.stock ?? old.stock,
          body.sales ?? old.sales,
          body.status ?? old.status,
          body.image ?? old.image,
          body.description ?? old.description,
          body.world ?? old.world,
          now(),
          id,
        )
        const updated = toRow(db.prepare('SELECT * FROM products WHERE id = ?').get(id))
        broadcastProducts()
        return send(res, 200, { data: updated })
      }
    }

    // 俱乐部打手：列表 / 编辑 / 删除
    if (pathname === '/api/players' && req.method === 'GET') {
      const rows = db.prepare('SELECT * FROM players ORDER BY no ASC').all().map(toPlayer)
      return send(res, 200, { data: rows, total: rows.length })
    }

    const playerMatch = pathname.match(/^\/api\/players\/(\d+)$/)
    if (playerMatch) {
      const no = Number(playerMatch[1])
      if (req.method === 'DELETE') {
        const info = db.prepare('DELETE FROM players WHERE no = ?').run(no)
        if (info.changes === 0) return send(res, 404, { error: '打手不存在' })
        return send(res, 200, { ok: true })
      }
      if (req.method === 'PUT') {
        const body = await readBody(req)
        const old = db.prepare('SELECT * FROM players WHERE no = ?').get(no)
        if (!old) return send(res, 404, { error: '打手不存在' })
        db.prepare(`
          UPDATE players SET name=?, category=?, level=?, kd=?, voice=?, single=?, play=?, role=?, remark=?, phone=?, updated_at=?
          WHERE no=?
        `).run(
          body.name ?? old.name,
          body.category ?? old.category,
          body.level ?? old.level,
          body.kd ?? old.kd,
          body.voice ?? old.voice,
          body.single ?? old.single,
          body.play ?? old.play,
          body.role ?? old.role,
          body.remark ?? old.remark,
          body.phone ?? old.phone,
          now(),
          no,
        )
        return send(res, 200, { data: toPlayer(db.prepare('SELECT * FROM players WHERE no = ?').get(no)) })
      }
    }

    // 订单：小程序下单 -> 后台订单列表
    if (pathname === '/api/orders' && req.method === 'GET') {
      const userId = url.searchParams.get('user_id') || ''
      const status = url.searchParams.get('status') || ''
      let rows = listOrders(userId)
      if (status) rows = rows.filter((o) => o.status === status)
      return send(res, 200, { data: rows, total: rows.length })
    }

    // SSE：订单变更实时推送
    if (pathname === '/api/orders/stream' && req.method === 'GET') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'Access-Control-Allow-Origin': '*',
      })
      res.write('retry: 3000\n\n')
      res.write(`event: orders\ndata: ${JSON.stringify({ data: listOrders() })}\n\n`)
      sseOrderClients.add(res)
      const timer = setInterval(() => {
        try {
          res.write(': ping\n\n')
        } catch {
          /* ignore */
        }
      }, 25000)
      req.on('close', () => {
        clearInterval(timer)
        sseOrderClients.delete(res)
      })
      return
    }

    if (pathname === '/api/orders' && req.method === 'POST') {
      const body = await readBody(req)
      if (!body.service && !body.detail) return send(res, 400, { error: '订单内容不能为空' })
      const ts = now()
      const no = String(body.no || makeOrderNo())
      const info = db
        .prepare(
          `INSERT INTO orders
            (no, order_id, shop, user_id, name, phone, address, detail, remark, deliver_at, coupon, discount, game, service, player, amount, account, contact, server, quantity, order_note, platform, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          no,
          String(body.orderId || ''),
          String(body.shop || '三角洲大大怪俱乐部'),
          String(body.userId || ''),
          String(body.name || ''),
          String(body.phone || ''),
          String(body.address || ''),
          String(body.detail || ''),
          String(body.remark || ''),
          String(body.deliverAt || ts),
          String(body.coupon || '否'),
          Number(body.discount || 0),
          String(body.game || '三角洲行动'),
          String(body.service || ''),
          String(body.player || ''),
          Number(body.amount || 0),
          String(body.account || body.gameId || ''),
          String(body.contact || body.phone || ''),
          String(body.server || ''),
          Number(body.quantity || 1),
          String(body.orderNote || ''),
          String(body.platform || ''),
          String(body.status || '待接单'),
          ts,
          ts,
        )
      const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(info.lastInsertRowid)
      broadcastOrders()
      return send(res, 201, { data: toOrder(row) })
    }

    const orderMatch = pathname.match(/^\/api\/orders\/(\d+)$/)
    if (orderMatch) {
      const id = Number(orderMatch[1])
      const old = db.prepare('SELECT * FROM orders WHERE id = ?').get(id)
      if (!old) return send(res, 404, { error: '订单不存在' })
      if (req.method === 'DELETE') {
        db.prepare('DELETE FROM orders WHERE id = ?').run(id)
        broadcastOrders()
        return send(res, 200, { ok: true })
      }
      if (req.method === 'PUT') {
        const body = await readBody(req)
        db.prepare(
          `UPDATE orders SET
            no=?, order_id=?, shop=?, user_id=?, name=?, phone=?, address=?, detail=?, remark=?, deliver_at=?,
            coupon=?, discount=?, game=?, service=?, player=?, amount=?, account=?, contact=?, server=?, quantity=?, order_note=?, platform=?, status=?, updated_at=?
           WHERE id=?`,
        ).run(
          body.no ?? old.no,
          body.orderId ?? old.order_id,
          body.shop ?? old.shop,
          body.userId ?? old.user_id,
          body.name ?? old.name,
          body.phone ?? old.phone,
          body.address ?? old.address,
          body.detail ?? old.detail,
          body.remark ?? old.remark,
          body.deliverAt ?? old.deliver_at,
          body.coupon ?? old.coupon,
          body.discount ?? old.discount,
          body.game ?? old.game,
          body.service ?? old.service,
          body.player ?? old.player,
          body.amount ?? old.amount,
          body.account ?? old.account,
          body.contact ?? old.contact,
          body.server ?? old.server,
          body.quantity ?? old.quantity,
          body.orderNote ?? old.order_note,
          body.platform ?? old.platform,
          body.status ?? old.status,
          now(),
          id,
        )
        broadcastOrders()
        return send(res, 200, { data: toOrder(db.prepare('SELECT * FROM orders WHERE id = ?').get(id)) })
      }
    }

    // 企业微信：配置读取
    if (pathname === '/api/wecom/config' && req.method === 'GET') {
      const cfg = getWecomConfig()
      return send(res, 200, {
        corpId: cfg.corp_id,
        departmentIds: cfg.department_ids,
        hasSecret: Boolean(cfg.secret),
        secretMask: maskSecret(cfg.secret),
        updatedAt: cfg.updated_at,
      })
    }

    // 企业微信：保存配置（secret 留空表示不修改）
    if (pathname === '/api/wecom/config' && req.method === 'PUT') {
      const body = await readBody(req)
      const old = getWecomConfig()
      const secret = body.secret === undefined || body.secret === '' ? old.secret : String(body.secret).trim()
      const departmentIds = Array.isArray(body.departmentIds)
        ? body.departmentIds.join(',')
        : String(body.departmentIds ?? old.department_ids)
      db.prepare(`
        INSERT INTO wecom_config (id, corp_id, secret, department_ids, updated_at)
        VALUES (1, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET corp_id=excluded.corp_id, secret=excluded.secret,
          department_ids=excluded.department_ids, updated_at=excluded.updated_at
      `).run(String(body.corpId ?? old.corp_id).trim(), secret, departmentIds, now())
      const cfg = getWecomConfig()
      return send(res, 200, {
        corpId: cfg.corp_id,
        departmentIds: cfg.department_ids,
        hasSecret: Boolean(cfg.secret),
        secretMask: maskSecret(cfg.secret),
        updatedAt: cfg.updated_at,
      })
    }

    // 企业微信：已同步成员
    if (pathname === '/api/wecom/users' && req.method === 'GET') {
      const rows = db.prepare('SELECT * FROM wecom_users ORDER BY department ASC, name ASC').all()
      return send(res, 200, {
        data: rows.map((r) => ({
          userid: r.userid,
          name: r.name,
          department: r.department,
          email: r.email,
          avatar: r.avatar,
          status: r.status,
          statusText: r.status_text,
          updatedAt: r.updated_at,
        })),
        total: rows.length,
      })
    }

    // 企业微信：执行同步（拉取指定部门成员写入数据库）
    if (pathname === '/api/wecom/sync' && req.method === 'POST') {
      const cfg = getWecomConfig()
      if (!cfg.corp_id || !cfg.secret) return send(res, 400, { error: '请先配置企业ID与Secret' })
      const deptIds = String(cfg.department_ids || '')
        .split(/[,，\s]+/)
        .map((s) => s.trim())
        .filter(Boolean)
      if (!deptIds.length) return send(res, 400, { error: '请先配置要同步的部门ID' })

      let token
      try {
        const t = await wecomApi('/cgi-bin/gettoken', {
          corpid: cfg.corp_id,
          corpsecret: cfg.secret,
        })
        token = t.access_token
      } catch (e) {
        return send(res, 502, { error: '获取 access_token 失败：' + e.message })
      }

      let depMap = {}
      try {
        const dep = await wecomApi('/cgi-bin/department/list', { access_token: token })
        for (const d of dep.department || []) depMap[d.id] = d.name
      } catch {
        /* 部门名获取失败不阻断，后续用部门ID展示 */
      }

      const merged = new Map()
      try {
        for (const id of deptIds) {
          const r = await wecomApi('/cgi-bin/user/list', {
            access_token: token,
            department_id: id,
            fetch_child: 1,
          })
          for (const u of r.userlist || []) {
            if (!u.userid) continue
            merged.set(u.userid, u)
          }
        }
      } catch (e) {
        return send(res, 502, { error: '拉取成员失败：' + e.message })
      }

      const ts = now()
      const insert = db.prepare(`
        INSERT INTO wecom_users (userid, name, department, email, avatar, status, status_text, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `)
      db.exec('BEGIN')
      try {
        db.exec('DELETE FROM wecom_users')
        for (const u of merged.values()) {
          const depNames = (u.department || []).map((id) => depMap[id] || `部门${id}`).join('/')
          insert.run(
            String(u.userid),
            String(u.name || ''),
            depNames,
            String(u.email || ''),
            String(u.avatar || ''),
            Number(u.status || 0),
            WECOM_STATUS[u.status] || '未知',
            ts,
          )
        }
        db.exec('COMMIT')
      } catch (e) {
        db.exec('ROLLBACK')
        return send(res, 500, { error: '写入数据库失败：' + e.message })
      }

      return send(res, 200, {
        ok: true,
        total: merged.size,
        departments: deptIds.length,
        syncedAt: ts,
      })
    }

    return send(res, 404, { error: '接口不存在' })
  } catch (err) {
    return send(res, 500, { error: err.message || '服务器内部错误' })
  }
})

/* --------------------- 同时托管小程序静态前端（根目录） --------------------- */

const ROOT_DIR = path.resolve(__dirname, '..', '..')
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
}

const staticServer = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`)
  let pathname = decodeURIComponent(url.pathname)
  if (pathname === '/' || pathname === '') pathname = '/index.html'
  const isUpload = pathname.startsWith('/uploads/')
  const filePath = isUpload
    ? path.join(UPLOAD_DIR, path.basename(pathname))
    : path.join(ROOT_DIR, path.normalize(pathname))
  const baseDir = isUpload ? UPLOAD_DIR : ROOT_DIR
  if (!filePath.startsWith(baseDir)) return send(res, 403, { error: '禁止访问' })
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) return send(res, 404, { error: '文件不存在' })
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Content-Length': stat.size,
      'Access-Control-Allow-Origin': '*',
    })
    fs.createReadStream(filePath).pipe(res)
  })
})

staticServer.listen(PORT + 1, () => {
  console.log(`[static] 小程序前端: http://localhost:${PORT + 1}/`)
})

server.listen(PORT, () => {
  console.log(`[server] 管理端接口已启动: http://localhost:${PORT}`)
})
