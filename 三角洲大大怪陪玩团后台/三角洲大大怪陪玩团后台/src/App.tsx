import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

type Row = Record<string, any>

type FieldDef = {
  key: string
  label: string
  type?: 'input' | 'select' | 'date'
  options?: string[]
  field?: string
  op?: 'gte' | 'lte'
  placeholder?: string
}

type ColDef = {
  key: string
  label: string
  width?: number
  render?: (row: Row) => ReactNode
}

type PageDef = {
  title: string
  crumb: string[]
  fields: FieldDef[]
  cols: ColDef[]
  rows: Row[]
  keyField: string
  addLabel?: string
}

const ICONS: Record<string, ReactNode> = {
  home: (
    <>
      <path d="M3 10.5 12 3l9 7.5V21H3z" />
      <path d="M9 21v-6h6v6" />
    </>
  ),
  order: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M8 8h8M8 12h8M8 16h5" />
    </>
  ),
  game: (
    <>
      <rect x="2.5" y="7" width="19" height="10" rx="4" />
      <path d="M7 10v4M5 12h4" />
      <circle cx="16" cy="11" r="1" />
      <circle cx="18" cy="14" r="1" />
    </>
  ),
  player: (
    <>
      <circle cx="12" cy="7.5" r="3.5" />
      <path d="M4.5 20c.8-3.6 3.8-5.5 7.5-5.5s6.7 1.9 7.5 5.5" />
    </>
  ),
  product: (
    <>
      <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z" />
      <path d="m4 7.5 8 4.5 8-4.5M12 12v9" />
    </>
  ),
  card: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 10h18M7 15h4" />
    </>
  ),
  member: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M2.5 20c.6-3.2 3.2-5 6.5-5s5.9 1.8 6.5 5" />
      <path d="M16 5.5a3 3 0 0 1 0 5.6M18 15.2c1.8.6 3 2.2 3.5 4.8" />
    </>
  ),
  chart: (
    <>
      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
    </>
  ),
  store: (
    <>
      <path d="M4 9h16v11H4z" />
      <path d="M3 9l2-5h14l2 5" />
      <path d="M9 20v-5h6v5" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c.8-4 4-6 8-6s7.2 2 8 6" />
    </>
  ),
  dispatch: (
    <>
      <path d="M4 6h13M4 12h9M4 18h13" />
      <path d="m16 9 3 3-3 3" />
    </>
  ),
  bell: (
    <>
      <path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </>
  ),
  chevron: <path d="m9 6 6 6-6 6" />,
  collapse: <path d="m14 7-5 5 5 5" />,
}

function Icon({ name, size = 16 }: { name: string; size?: number }) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {ICONS[name]}
    </svg>
  )
}

const tagType = (status: string) => {
  if (['已完成', '已上架', '上架', '已认证', '在线'].includes(status)) return 'success'
  if (['进行中', '接单中', '审核中'].includes(status)) return 'primary'
  if (['待接单', '待处理', '休息'].includes(status)) return 'warning'
  if (['已取消', '已下架', '下架', '封禁', '已过期'].includes(status)) return 'danger'
  return 'info'
}

function Tag({ text }: { text: string }) {
  return <span className={`tag tag-${tagType(text)}`}>{text}</span>
}

/* --------------------------- 列表数据暂时留空 ---------------------------- */

/* -------------------------------- pages --------------------------------- */

const PAGES: Record<string, PageDef> = {
  orders: {
    title: '订单列表',
    crumb: ['首页', '订单管理', '订单列表'],
    keyField: 'no',
    fields: [
      { key: 'no', label: '订单编号', placeholder: '订单编号' },
      { key: 'orderId', label: '订单ID', placeholder: '订单ID' },
      { key: 'shop', label: '店铺名称', type: 'select', options: ['三角洲大大怪俱乐部'] },
      { key: 'start', label: '开始时间', type: 'date', field: 'createdAt', op: 'gte' },
      { key: 'end', label: '结束时间', type: 'date', field: 'createdAt', op: 'lte' },
      { key: 'status', label: '订单状态', type: 'select', field: 'status', options: ['待接单', '进行中', '已完成', '已取消'] },
      { key: 'userId', label: '用户id', placeholder: '用户id' },
      { key: 'name', label: '昵称', placeholder: '昵称' },
      { key: 'phone', label: '电话/单号', placeholder: '电话/单号' },
    ],
    cols: [
      { key: 'no', label: '订单编号', width: 150 },
      { key: 'orderId', label: '订单ID', width: 110 },
      { key: 'shop', label: '店铺名称', width: 140 },
      { key: 'userId', label: '用户ID', width: 90 },
      { key: 'name', label: '姓名', width: 80 },
      { key: 'phone', label: '电话', width: 120 },
      { key: 'address', label: '配送地址', width: 210 },
      { key: 'detail', label: '订单详情', width: 160 },
      { key: 'remark', label: '备注', width: 110 },
      { key: 'deliverAt', label: '要求送达时间', width: 150 },
      { key: 'coupon', label: '是否使用优惠券', width: 120 },
      { key: 'discount', label: '优惠金额', width: 90 },
    ],
    rows: [],
    addLabel: '新增订单',
  },
  games: {
    title: '游戏订单',
    crumb: ['首页', '游戏订单'],
    keyField: 'no',
    fields: [
      { key: 'no', label: '订单编号', placeholder: '订单编号' },
      { key: 'game', label: '游戏名称', type: 'select', options: ['三角洲行动', '无畏契约', '英雄联盟'] },
      { key: 'player', label: '打手', placeholder: '打手昵称' },
      { key: 'status', label: '接单状态', type: 'select', options: ['待接单', '进行中', '已完成', '已取消'] },
      { key: 'start', label: '开始时间', type: 'date', field: 'createdAt', op: 'gte' },
      { key: 'end', label: '结束时间', type: 'date', field: 'createdAt', op: 'lte' },
    ],
    cols: [
      { key: 'no', label: '订单编号', width: 150 },
      { key: 'game', label: '游戏名称', width: 110 },
      { key: 'service', label: '服务类型', width: 150 },
      { key: 'player', label: '打手', width: 100 },
      { key: 'boss', label: '老板', width: 90 },
      { key: 'amount', label: '订单金额', width: 100 },
      { key: 'status', label: '状态', width: 90, render: (r) => <Tag text={r.status} /> },
      { key: 'createdAt', label: '下单时间', width: 150 },
    ],
    rows: [],
    addLabel: '新增游戏订单',
  },
  players: {
    title: '俱乐部打手',
    crumb: ['首页', '俱乐部打手'],
    keyField: 'pid',
    fields: [
      { key: 'pid', label: '打手ID', placeholder: '打手ID' },
      { key: 'nick', label: '昵称', placeholder: '昵称' },
      { key: 'game', label: '主打游戏', type: 'select', options: ['三角洲行动', '无畏契约', '英雄联盟'] },
      { key: 'verified', label: '认证状态', type: 'select', options: ['已认证', '审核中', '未认证'] },
      { key: 'status', label: '在线状态', type: 'select', options: ['在线', '接单中', '休息'] },
    ],
    cols: [
      { key: 'pid', label: '打手ID', width: 100 },
      { key: 'nick', label: '昵称', width: 110 },
      { key: 'game', label: '主打游戏', width: 110 },
      { key: 'rank', label: '段位', width: 100 },
      { key: 'verified', label: '认证状态', width: 100, render: (r) => <Tag text={r.verified} /> },
      { key: 'orders', label: '累计接单', width: 90 },
      { key: 'score', label: '评分', width: 80 },
      { key: 'joinedAt', label: '入驻时间', width: 120 },
      { key: 'status', label: '状态', width: 90, render: (r) => <Tag text={r.status} /> },
    ],
    rows: [],
    addLabel: '新增打手',
  },
  products: {
    title: '商品管理',
    crumb: ['首页', '商品管理'],
    keyField: 'pid',
    fields: [
      { key: 'pid', label: '商品ID', placeholder: '商品ID' },
      { key: 'name', label: '商品名称', placeholder: '商品名称' },
      { key: 'category', label: '商品分类', type: 'select', options: ['护航服务', '老板局', '周边商品', '优惠券'] },
      { key: 'status', label: '上架状态', type: 'select', options: ['上架', '下架'] },
    ],
    cols: [
      { key: 'pid', label: '商品ID', width: 100 },
      { key: 'name', label: '商品名称', width: 230 },
      { key: 'category', label: '分类', width: 110 },
      { key: 'price', label: '价格', width: 100 },
      { key: 'stock', label: '库存', width: 90 },
      { key: 'sales', label: '销量', width: 90 },
      { key: 'status', label: '状态', width: 90, render: (r) => <Tag text={r.status} /> },
      { key: 'updatedAt', label: '更新时间', width: 150 },
    ],
    rows: [],
    addLabel: '新增商品',
  },
  dispatch: {
    title: '订单派单',
    crumb: ['首页', '订单管理', '订单派单'],
    keyField: 'no',
    fields: [
      { key: 'no', label: '订单编号', placeholder: '订单编号' },
      { key: 'player', label: '打手', placeholder: '打手昵称' },
    ],
    cols: [
      { key: 'no', label: '订单编号', width: 160 },
      { key: 'game', label: '游戏', width: 120 },
      { key: 'service', label: '服务类型', width: 160 },
      { key: 'player', label: '打手', width: 110 },
      { key: 'status', label: '派单状态', width: 100, render: (r) => <Tag text={r.status} /> },
      { key: 'createdAt', label: '派单时间', width: 150 },
    ],
    rows: [],
  },
  cards: {
    title: '客服卡管理',
    crumb: ['首页', '客服卡管理'],
    keyField: 'no',
    fields: [{ key: 'no', label: '卡号', placeholder: '卡号' }],
    cols: [
      { key: 'no', label: '卡号', width: 160 },
      { key: 'bindUser', label: '绑定用户', width: 140 },
      { key: 'amount', label: '面额', width: 100 },
      { key: 'left', label: '剩余次数', width: 100 },
      { key: 'status', label: '状态', width: 100 },
      { key: 'createdAt', label: '发放时间', width: 150 },
    ],
    rows: [],
  },
  members: {
    title: '会员商单',
    crumb: ['首页', '会员商单'],
    keyField: 'name',
    fields: [
      { key: 'name', label: '会员名称', placeholder: '会员名称' },
      { key: 'phone', label: '手机号', placeholder: '手机号' },
    ],
    cols: [
      { key: 'name', label: '会员名称', width: 150 },
      { key: 'phone', label: '手机号', width: 140 },
      { key: 'level', label: '等级', width: 100 },
      { key: 'total', label: '累计消费', width: 120 },
      { key: 'expire', label: '到期时间', width: 140 },
      { key: 'status', label: '状态', width: 100 },
    ],
    rows: [],
  },
  stats: {
    title: '统计管理',
    crumb: ['首页', '统计管理'],
    keyField: 'date',
    fields: [
      { key: 'start', label: '开始时间', type: 'date', field: 'date', op: 'gte' },
      { key: 'end', label: '结束时间', type: 'date', field: 'date', op: 'lte' },
    ],
    cols: [
      { key: 'date', label: '统计日期', width: 140 },
      { key: 'newUsers', label: '新增用户', width: 120 },
      { key: 'gameOrders', label: '游戏订单', width: 120 },
      { key: 'amount', label: '订单金额', width: 140 },
      { key: 'visits', label: '访问量', width: 120 },
    ],
    rows: [],
  },
  shops: {
    title: '店铺管理',
    crumb: ['首页', '店铺管理'],
    keyField: 'id',
    fields: [{ key: 'name', label: '店铺名称', placeholder: '店铺名称' }],
    cols: [
      { key: 'id', label: '店铺ID', width: 100 },
      { key: 'name', label: '店铺名称', width: 200 },
      { key: 'owner', label: '负责人', width: 120 },
      { key: 'phone', label: '联系电话', width: 140 },
      { key: 'players', label: '打手数', width: 100 },
      { key: 'status', label: '状态', width: 100 },
      { key: 'createdAt', label: '创建时间', width: 150 },
    ],
    rows: [],
  },
  users: {
    title: '用户管理',
    crumb: ['首页', '用户管理'],
    keyField: 'id',
    fields: [
      { key: 'id', label: '用户ID', placeholder: '用户ID' },
      { key: 'nick', label: '昵称', placeholder: '昵称' },
      { key: 'phone', label: '手机号', placeholder: '手机号' },
    ],
    cols: [
      { key: 'id', label: '用户ID', width: 120 },
      { key: 'nick', label: '昵称', width: 140 },
      { key: 'phone', label: '手机号', width: 140 },
      { key: 'orders', label: '订单数', width: 100 },
      { key: 'total', label: '消费金额', width: 120 },
      { key: 'createdAt', label: '注册时间', width: 150 },
      { key: 'status', label: '状态', width: 100 },
    ],
    rows: [],
  },
}

/* -------------------------------- sidebar -------------------------------- */

type MenuNode = {
  key: string
  label: string
  icon: string
  children?: { key: string; label: string }[]
}

const MENU: MenuNode[] = [
  { key: 'home', label: '首页', icon: 'home' },
  {
    key: 'group-order',
    label: '订单管理',
    icon: 'order',
    children: [
      { key: 'orders', label: '订单列表' },
      { key: 'dispatch', label: '订单派单' },
    ],
  },
  { key: 'games', label: '游戏订单', icon: 'game' },
  { key: 'players', label: '俱乐部打手', icon: 'player' },
  { key: 'products', label: '商品管理', icon: 'product' },
  { key: 'cards', label: '客服卡管理', icon: 'card' },
  { key: 'members', label: '会员商单', icon: 'member' },
  { key: 'stats', label: '统计管理', icon: 'chart' },
  { key: 'shops', label: '店铺管理', icon: 'store' },
  { key: 'users', label: '用户管理', icon: 'user' },
]

/* ------------------------------- components ------------------------------ */

function FilterBar({
  fields,
  values,
  onChange,
  onSearch,
  onReset,
}: {
  fields: FieldDef[]
  values: Record<string, string>
  onChange: (key: string, value: string) => void
  onSearch: () => void
  onReset: () => void
}) {
  return (
    <div className="card filter-card">
      <div className="filter-row">
        {fields.map((f) => (
          <div className="field" key={f.key}>
            <label>{f.label}</label>
            {f.type === 'select' ? (
              <select
                value={values[f.key] ?? ''}
                onChange={(e) => onChange(f.key, e.target.value)}
              >
                <option value="">{f.placeholder ?? '请选择'}</option>
                {f.options?.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type={f.type === 'date' ? 'date' : 'text'}
                value={values[f.key] ?? ''}
                placeholder={f.placeholder ?? '请输入'}
                onChange={(e) => onChange(f.key, e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onSearch()
                }}
              />
            )}
          </div>
        ))}
        <div className="filter-actions">
          <button className="btn btn-primary" onClick={onSearch}>
            搜索
          </button>
          <button className="btn" onClick={onReset}>
            重置
          </button>
        </div>
      </div>
    </div>
  )
}

function TablePage({ def, notify }: { def: PageDef; notify: (msg: string) => void }) {
  const [values, setValues] = useState<Record<string, string>>({})
  const [query, setQuery] = useState<Record<string, string>>({})
  const [rows, setRows] = useState<Row[]>(def.rows)
  const [selected, setSelected] = useState<string[]>([])

  const filtered = useMemo(() => {
    return rows.filter((row) =>
      def.fields.every((f) => {
        const v = query[f.key]
        if (!v || v === '' || v.startsWith('全部')) return true
        const key = f.field ?? f.key
        const cell = String(row[key] ?? '')
        if (f.type === 'date') {
          const day = cell.slice(0, 10)
          return f.op === 'gte' ? day >= v : day <= v
        }
        if (f.type === 'select') return cell === v
        return cell.toLowerCase().includes(v.toLowerCase())
      }),
    )
  }, [rows, query, def.fields])

  const allChecked = filtered.length > 0 && filtered.every((r) => selected.includes(String(r[def.keyField])))
  const colCount = def.cols.length + 2

  const toggleRow = (key: string) => {
    setSelected((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))
  }

  const toggleAll = () => {
    if (allChecked) {
      setSelected((prev) => prev.filter((k) => !filtered.some((r) => String(r[def.keyField]) === k)))
    } else {
      setSelected((prev) => Array.from(new Set([...prev, ...filtered.map((r) => String(r[def.keyField]))])))
    }
  }

  const removeRow = (row: Row) => {
    const key = String(row[def.keyField])
    setRows((prev) => prev.filter((r) => String(r[def.keyField]) !== key))
    setSelected((prev) => prev.filter((k) => k !== key))
    notify(`已删除 ${key}`)
  }

  return (
    <div className="page">
      <FilterBar
        fields={def.fields}
        values={values}
        onChange={(k, v) => setValues((prev) => ({ ...prev, [k]: v }))}
        onSearch={() => setQuery(values)}
        onReset={() => {
          setValues({})
          setQuery({})
        }}
      />

      <div className="card table-card">
        <div className="table-toolbar">
          <div className="toolbar-left">
            <button className="btn btn-primary" onClick={() => notify('原型页面：新增功能待接入接口')}>
              + {def.addLabel ?? '新增'}
            </button>
            <button className="btn" onClick={() => notify('列表已刷新')}>
              刷新
            </button>
          </div>
          <div className="toolbar-right">
            已选中项目：<b>{selected.length}</b>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th className="col-check">
                  <input type="checkbox" checked={allChecked} onChange={toggleAll} />
                </th>
                {def.cols.map((c) => (
                  <th key={c.key} style={c.width ? { width: c.width, minWidth: c.width } : undefined}>
                    {c.label}
                  </th>
                ))}
                <th className="col-op">操作</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={colCount}>
                    暂无数据
                  </td>
                </tr>
              ) : (
                filtered.map((row) => {
                  const key = String(row[def.keyField])
                  return (
                    <tr key={key}>
                      <td className="col-check">
                        <input type="checkbox" checked={selected.includes(key)} onChange={() => toggleRow(key)} />
                      </td>
                      {def.cols.map((c) => (
                        <td key={c.key}>{c.render ? c.render(row) : (row[c.key] ?? '—')}</td>
                      ))}
                      <td className="col-op">
                        <a className="link" onClick={() => notify(`查看详情：${key}`)}>
                          详情
                        </a>
                        <span className="op-divider" />
                        <a className="link link-danger" onClick={() => removeRow(row)}>
                          删除
                        </a>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <span className="total-text">共 {filtered.length} 条</span>
          <div className="pager">
            <button className="pager-btn" disabled>
              上一页
            </button>
            <button className="pager-btn active">1</button>
            <button className="pager-btn" disabled>
              下一页
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function Dashboard() {
  const stats = [
    { label: '今日订单', value: '—' },
    { label: '在线打手', value: '—' },
    { label: '待处理订单', value: '—' },
    { label: '今日成交额', value: '—' },
  ]
  const cols: ColDef[] = [
    { key: 'no', label: '订单编号' },
    { key: 'game', label: '游戏' },
    { key: 'service', label: '服务类型' },
    { key: 'amount', label: '金额' },
    { key: 'status', label: '状态', render: (r) => <Tag text={r.status} /> },
    { key: 'createdAt', label: '下单时间' },
  ]
  return (
    <div className="page">
      <div className="stat-grid">
        {stats.map((s) => (
          <div className="card stat-card" key={s.label}>
            <div className="stat-label">{s.label}</div>
            <div className="stat-value">{s.value}</div>
          </div>
        ))}
      </div>
      <div className="card table-card">
        <div className="table-toolbar">
          <div className="toolbar-left">
            <span className="panel-title">最近订单</span>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {cols.map((c) => (
                  <th key={c.key}>{c.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="empty-cell" colSpan={cols.length}>
                  暂无数据
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

/* ---------------------------------- app ---------------------------------- */

export default function App() {
  const [active, setActive] = useState('orders')
  const [expanded, setExpanded] = useState<string[]>(['group-order'])
  const [collapsed, setCollapsed] = useState(false)
  const [toast, setToast] = useState('')

  const notify = (msg: string) => {
    setToast(msg)
  }

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 2200)
    return () => clearTimeout(timer)
  }, [toast])

  const page = PAGES[active]

  const crumb = active === 'home' ? ['首页'] : page?.crumb ?? ['首页']

  const toggleGroup = (key: string) => {
    setExpanded((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))
  }

  const goHome = () => setActive('home')

  return (
    <div className="app">
      <aside className={`sidebar${collapsed ? ' collapsed' : ''}`}>
        <div className="logo" onClick={goHome}>
          <span className="logo-mark">大</span>
          <span className="logo-text">大大怪陪玩团</span>
        </div>

        <nav className="menu">
          {MENU.map((item) => {
            if (item.children) {
              const isOpen = expanded.includes(item.key)
              const hasActiveChild = item.children.some((c) => c.key === active)
              return (
                <div className="menu-group" key={item.key}>
                  <div
                    className={`menu-item group-header${hasActiveChild ? ' has-active' : ''}`}
                    title={item.label}
                    onClick={() => {
                      if (collapsed) {
                        setActive(item.children![0].key)
                        return
                      }
                      toggleGroup(item.key)
                    }}
                  >
                    <Icon name={item.icon} />
                    <span className="menu-label">{item.label}</span>
                    <span className={`menu-arrow${isOpen ? ' open' : ''}`}>
                      <Icon name="chevron" size={13} />
                    </span>
                  </div>
                  {isOpen && !collapsed && (
                    <div className="submenu">
                      {item.children.map((child) => (
                        <div
                          key={child.key}
                          className={`submenu-item${active === child.key ? ' active' : ''}`}
                          onClick={() => setActive(child.key)}
                        >
                          {child.label}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            }
            return (
              <div
                key={item.key}
                className={`menu-item${active === item.key ? ' active' : ''}`}
                title={item.label}
                onClick={() => setActive(item.key)}
              >
                <Icon name={item.icon} />
                <span className="menu-label">{item.label}</span>
              </div>
            )
          })}
        </nav>

        <div className="sidebar-bottom">
          <button className="collapse-btn" onClick={() => setCollapsed((v) => !v)}>
            <span className={collapsed ? 'flip' : ''}>
              <Icon name="collapse" size={15} />
            </span>
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="header">
          <div className="breadcrumb">
            {crumb.map((c, i) => (
              <span key={`${c}-${i}`} className={i === crumb.length - 1 ? 'current' : ''}>
                {c}
                {i < crumb.length - 1 && <i className="sep">/</i>}
              </span>
            ))}
          </div>
          <div className="header-right">
            <span className="icon-btn">
              <Icon name="bell" size={17} />
            </span>
            <span className="header-divider" />
            <span className="avatar">管</span>
            <span className="admin-name">超级管理员</span>
          </div>
        </header>

        <main className="content">
          {active === 'home' ? (
            <Dashboard />
          ) : page ? (
            <TablePage key={active} def={page} notify={notify} />
          ) : null}
        </main>
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
