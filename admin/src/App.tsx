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

type AddFieldDef = {
  key: string
  label: string
  type?: 'input' | 'select' | 'number' | 'textarea' | 'image'
  options?: string[]
  placeholder?: string
  required?: boolean
  default?: string
}

type PageDef = {
  title: string
  crumb: string[]
  fields: FieldDef[]
  cols: ColDef[]
  rows: Row[]
  keyField: string
  addLabel?: string
  fetchRows?: () => Promise<Row[]>
  removeRow?: (row: Row) => Promise<void>
  addFields?: AddFieldDef[]
  createRow?: (data: Record<string, string>) => Promise<void>
  toggleStatus?: (row: Row, status: string) => Promise<void>
  editFields?: AddFieldDef[]
  updateRow?: (row: Row, data: Record<string, string>) => Promise<void>
  stream?: string
  streamEvent?: string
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
  if (['进行中', '接单中', '审核中', '忙碌'].includes(status)) return 'primary'
  if (['待接单', '待处理', '休息'].includes(status)) return 'warning'
  if (['已取消', '已下架', '下架', '封禁', '已过期', '离线'].includes(status)) return 'danger'
  return 'info'
}

function Tag({ text }: { text: string }) {
  return <span className={`tag tag-${tagType(text)}`}>{text}</span>
}

/* --------------------------- 列表数据暂时留空 ---------------------------- */

/* ------------------------------ 商品接口 -------------------------------- */

const fetchProducts = async (): Promise<Row[]> => {
  const res = await fetch('/api/products')
  if (!res.ok) throw new Error('接口请求失败')
  const json = await res.json()
  return json.data
}

const deleteProduct = async (row: Row) => {
  const res = await fetch(`/api/products/${encodeURIComponent(String(row.id))}`, { method: 'DELETE' })
  if (!res.ok) throw new Error('删除失败')
}

const createProduct = async (data: Record<string, string>) => {
  const res = await fetch('/api/products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: data.name?.trim(),
      category: data.category,
      series: data.series,
      price: data.price === '' || data.price == null ? null : Number(data.price),
      image: data.image,
      description: data.description,
      status: data.status,
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || '新增失败')
  }
}

const updateProductStatus = async (row: Row, status: string) => {
  const res = await fetch(`/api/products/${encodeURIComponent(String(row.id))}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  })
  if (!res.ok) throw new Error('操作失败')
}

const fetchPlayers = async (): Promise<Row[]> => {
  const res = await fetch('/api/players')
  if (!res.ok) throw new Error('接口请求失败')
  return (await res.json()).data
}

const updatePlayer = async (row: Row, data: Record<string, string>) => {
  const res = await fetch(`/api/players/${Number(row.no)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: data.name?.trim(),
      category: data.category,
      level: data.level,
      kd: data.kd,
      voice: data.voice,
      single: data.single,
      play: data.play,
      role: data.role,
      remark: data.remark,
      phone: data.phone,
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || '保存失败')
  }
}

const deletePlayer = async (row: Row) => {
  const res = await fetch(`/api/players/${Number(row.no)}`, { method: 'DELETE' })
  if (!res.ok) throw new Error('删除失败')
}

const fetchOrders = async (): Promise<Row[]> => {
  const res = await fetch('/api/orders')
  if (!res.ok) throw new Error('接口请求失败')
  return (await res.json()).data
}

const updateOrder = async (row: Row, data: Record<string, string>) => {
  const res = await fetch(`/api/orders/${Number(row.id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      status: data.status,
      player: data.player,
      remark: data.remark,
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || '保存失败')
  }
}

const deleteOrder = async (row: Row) => {
  const res = await fetch(`/api/orders/${Number(row.id)}`, { method: 'DELETE' })
  if (!res.ok) throw new Error('删除失败')
}

const uploadImage = async (file: File): Promise<string> => {
  if (!file.type.startsWith('image/')) throw new Error('请选择图片文件')
  if (file.size > 5 * 1024 * 1024) throw new Error('图片不能超过 5MB')
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('读取图片失败'))
    reader.readAsDataURL(file)
  })
  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: file.name, dataUrl }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || '图片上传失败')
  }
  return (await res.json()).url
}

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
      { key: 'amount', label: '订单金额', width: 90 },
      { key: 'status', label: '订单状态', width: 100, render: (r) => <Tag text={r.status} /> },
    ],
    rows: [],
    addLabel: '新增订单',
    fetchRows: fetchOrders,
    removeRow: deleteOrder,
    editFields: [
      { key: 'status', label: '订单状态', type: 'select', options: ['待接单', '进行中', '已完成', '已取消'] },
      { key: 'player', label: '打手', placeholder: '打手昵称' },
      { key: 'remark', label: '备注', type: 'textarea', placeholder: '备注信息' },
    ],
    updateRow: updateOrder,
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
      { key: 'no', label: '订单编号', width: 180 },
      { key: 'game', label: '游戏名称', width: 110 },
      { key: 'service', label: '服务类型', width: 200 },
      { key: 'account', label: '游戏ID', width: 140, render: (r) => r.account || '—' },
      { key: 'server', label: '游戏区服', width: 110, render: (r) => r.server || (r.address || '').split('·')[0].trim() || '—' },
      { key: 'contact', label: '联系方式', width: 130, render: (r) => r.contact || r.phone || '—' },
      {
        key: 'quantity',
        label: '下单数量',
        width: 90,
        render: (r) => {
          const m = String(r.detail || '').match(/×(\d+)/)
          return Number(r.quantity) > 1 ? r.quantity : m ? m[1] : r.quantity || 1
        },
      },
      { key: 'orderNote', label: '下单备注', width: 160, render: (r) => r.orderNote || r.remark || '—' },
      { key: 'player', label: '打手', width: 100 },
      { key: 'name', label: '老板', width: 110 },
      { key: 'amount', label: '订单金额', width: 110, render: (r) => `¥${r.amount ?? 0}` },
      { key: 'status', label: '状态', width: 90, render: (r) => <Tag text={r.status} /> },
      { key: 'createdAt', label: '下单时间', width: 160 },
    ],
    rows: [],
    addLabel: '新增游戏订单',
    fetchRows: fetchOrders,
    stream: '/api/orders/stream',
    streamEvent: 'orders',
  },
  players: {
    title: '俱乐部打手',
    crumb: ['首页', '俱乐部打手'],
    keyField: 'no',
    fields: [
      { key: 'name', label: '名字', placeholder: '名字' },
      {
        key: 'category',
        label: '分类',
        type: 'select',
        options: ['魔王', '金牌', '娱乐', '普通打手', '其他'],
      },
      { key: 'role', label: '文官/武将', type: 'select', options: ['文官', '武将', '文武双全', '其他'] },
      { key: 'single', label: '单身状态', type: 'select', options: ['单身', '有对象'] },
    ],
    cols: [
      { key: 'no', label: '序号', width: 70 },
      { key: 'name', label: '名字', width: 170 },
      { key: 'category', label: '分类', width: 100 },
      { key: 'level', label: '目前水平', width: 190 },
      { key: 'kd', label: '目前KD', width: 110 },
      { key: 'voice', label: '声线', width: 120 },
      { key: 'single', label: '单身状态', width: 90 },
      { key: 'play', label: '喜欢的打法', width: 200 },
      { key: 'role', label: '文官/武将', width: 100 },
      { key: 'phone', label: '手机号', width: 140 },
    ],
    rows: [
      { no: 1, name: 'KIki', category: '其他', level: '—', kd: '—', voice: '—', single: '单身', play: '—', role: '其他', remark: '仅报名，未填资料' },
      { no: 2, name: '小y.', category: '金牌', level: '金牌', kd: '3KD', voice: '青年吧', single: '有对象', play: '都会', role: '武将', remark: '' },
      { no: 3, name: '名誉小五（小五）', category: '魔王', level: '魔王', kd: '5.20KD', voice: '开朗', single: '有对象', play: '欧美', role: '文武双全', remark: '' },
      { no: 4, name: 'dma', category: '金牌', level: '金牌', kd: '3.1KD', voice: '极品辣条音', single: '有对象', play: '什么都可以接受', role: '文武双全', remark: '' },
      { no: 5, name: '情绪', category: '魔王', level: '魔王', kd: '5KD', voice: '不知道', single: '有对象', play: '欧美', role: '武将', remark: '' },
      { no: 6, name: '小泽', category: '普通打手', level: '普通打手', kd: '不确定', voice: '极品青年音', single: '有对象', play: '稳妥打', role: '文武双全', remark: '' },
      { no: 7, name: '小7', category: '金牌', level: '金牌', kd: '4KD', voice: '不知道', single: '有对象', play: '欧美', role: '文武双全', remark: '暂退' },
      { no: 8, name: '时肆', category: '魔王', level: '魔王', kd: '4-8KD', voice: '不清楚', single: '有对象', play: '欧美', role: '武将', remark: '' },
      { no: 9, name: '小晴大王', category: '娱乐', level: '娱乐', kd: '1.1KD', voice: '不确定', single: '有对象', play: '欧美', role: '文官', remark: '' },
      { no: 10, name: '例如依旧', category: '金牌', level: '金牌', kd: '3.5KD', voice: '忧郁青叔音', single: '单身', play: '随机应变', role: '文武双全', remark: '' },
      { no: 11, name: '阿澈', category: '魔王', level: '魔王', kd: '6KD', voice: '极品青叔音', single: '有对象', play: '欧美', role: '文武双全', remark: '' },
      { no: 12, name: '江北', category: '金牌', level: '金牌打手', kd: '2.5KD', voice: '不知道', single: '单身', play: '配合', role: '武将', remark: '' },
      { no: 13, name: '大大怪莓果', category: '金牌', level: '金牌', kd: '0.0001KD', voice: '侯爷', single: '单身', play: '侯爷', role: '文武双全', remark: '' },
      { no: 14, name: '蚂蚁', category: '魔王', level: '魔王（不怎么打洲，水平下滑）', kd: '3KD', voice: '极品辣条音', single: '单身', play: '都可以，听老板', role: '文武双全', remark: '' },
      { no: 15, name: '荷', category: '金牌', level: '金牌', kd: '3KD', voice: '不懂', single: '单身', play: '都可以', role: '文官', remark: '' },
      { no: 16, name: '大大怪 小菜（老菜）', category: '魔王', level: '魔王', kd: '不知道', voice: '不知道', single: '有对象', play: '欧美', role: '文武双全', remark: '' },
      { no: 17, name: '渐欲', category: '魔王', level: '魔王（最低阶魔王）', kd: '3KD', voice: '普通', single: '单身', play: '欧美思路', role: '武将', remark: '未填写单身状态' },
      { no: 18, name: '大大怪 小五', category: '魔王', level: '魔王', kd: '3KD', voice: '开朗', single: '有对象', play: '欧美', role: '文武双全', remark: '混渐欲宝宝单' },
      { no: 19, name: '小军', category: '金牌', level: '金牌', kd: '3KD', voice: '不知', single: '单身', play: '全部兼备', role: '文官', remark: '' },
      { no: 20, name: '（未填写）', category: '魔王', level: '魔王/金牌/娱乐/普通打手', kd: '2.6KD', voice: '不知', single: '单身', play: '全部兼备', role: '文官', remark: '未填写名字' },
      { no: 21, name: '大大怪记忆', category: '魔王', level: '魔王', kd: '3KD', voice: '不知道', single: '单身', play: '欧美', role: '武将', remark: '' },
      { no: 22, name: 'cc', category: '魔王', level: '魔王', kd: '5KD', voice: '不知道', single: '有对象', play: '猛攻', role: '武将', remark: '' },
      { no: 23, name: '星陨', category: '魔王', level: '魔王', kd: '4KD', voice: '不知道', single: '单身', play: '老板喜欢的打法', role: '文武双全', remark: '' },
      { no: 24, name: '谣苏.', category: '魔王', level: '魔王', kd: '4KD', voice: '不知道', single: '单身', play: '缓打慢打有规划的打（老板喜欢别的打法也可以）', role: '文官', remark: '' },
    ],
    addLabel: '新增打手',
    fetchRows: fetchPlayers,
    updateRow: updatePlayer,
    removeRow: deletePlayer,
    editFields: [
      { key: 'name', label: '名字', required: true, placeholder: '名字' },
      { key: 'category', label: '分类', type: 'select', options: ['魔王', '金牌', '娱乐', '普通打手', '其他'] },
      { key: 'level', label: '目前水平', placeholder: '如：魔王' },
      { key: 'kd', label: '目前KD', placeholder: '如：3KD' },
      { key: 'voice', label: '声线', placeholder: '如：极品青年音' },
      { key: 'single', label: '单身状态', type: 'select', options: ['单身', '有对象'] },
      { key: 'play', label: '喜欢的打法', placeholder: '如：欧美' },
      { key: 'role', label: '文官/武将', type: 'select', options: ['文官', '武将', '文武双全', '其他'] },
      { key: 'phone', label: '手机号', placeholder: '手机号' },
    ],
  },
  products: {
    title: '商品管理',
    crumb: ['首页', '商品管理'],
    keyField: 'id',
    fields: [
      { key: 'id', label: '商品ID', placeholder: '商品ID' },
      { key: 'name', label: '商品名称', placeholder: '商品名称' },
      { key: 'category', label: '商品分类', type: 'select', options: ['手游商品', '端游商品'] },
      { key: 'status', label: '上架状态', type: 'select', options: ['上架', '下架'] },
    ],
    cols: [
      { key: 'id', label: '商品ID', width: 100 },
      { key: 'name', label: '商品名称', width: 260 },
      { key: 'category', label: '分类', width: 110 },
      { key: 'series', label: '套餐系列', width: 140 },
      { key: 'price', label: '价格', width: 100, render: (r) => (r.price == null ? '面议' : `¥${r.price}`) },
      { key: 'status', label: '状态', width: 90, render: (r) => <Tag text={r.status} /> },
      { key: 'updatedAt', label: '更新时间', width: 160 },
    ],
    rows: [],
    addLabel: '新增商品',
    fetchRows: fetchProducts,
    removeRow: deleteProduct,
    createRow: createProduct,
    toggleStatus: updateProductStatus,
    addFields: [
      { key: 'name', label: '商品名称', required: true, placeholder: '如：航天/巴克保底单' },
      {
        key: 'category',
        label: '分类',
        type: 'select',
        options: ['手游商品', '端游商品'],
        required: true,
        default: '手游商品',
      },
      { key: 'series', label: '套餐系列', placeholder: '如：金弹单' },
      { key: 'price', label: '价格（元）', type: 'number', placeholder: '如：398' },
      { key: 'image', label: '商品图片', type: 'image' },
      { key: 'status', label: '状态', type: 'select', options: ['上架', '下架'], default: '上架' },
      { key: 'description', label: '商品描述', type: 'textarea', placeholder: '保底、规则等说明' },
    ],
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
    title: '客服管理',
    crumb: ['首页', '客服管理'],
    keyField: 'id',
    fields: [
      { key: 'id', label: '客服ID', placeholder: '客服ID' },
      { key: 'name', label: '客服名称', placeholder: '客服名称' },
      { key: 'phone', label: '联系电话', placeholder: '联系电话' },
      { key: 'status', label: '在线状态', type: 'select', options: ['在线', '忙碌', '离线'] },
    ],
    cols: [
      { key: 'id', label: '客服ID', width: 100 },
      { key: 'name', label: '客服名称', width: 130 },
      { key: 'phone', label: '联系电话', width: 140 },
      { key: 'shop', label: '所属店铺', width: 180 },
      { key: 'orders', label: '接待订单', width: 110 },
      { key: 'status', label: '状态', width: 100, render: (r) => <Tag text={r.status} /> },
      { key: 'createdAt', label: '创建时间', width: 150 },
    ],
    rows: [],
    addLabel: '新增客服',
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
  customers: {
    title: '客户管理',
    crumb: ['首页', '客户管理'],
    keyField: 'id',
    fields: [
      { key: 'id', label: '客户ID', placeholder: '客户ID' },
      { key: 'name', label: '客户名称', placeholder: '客户名称' },
      { key: 'phone', label: '手机号', placeholder: '手机号' },
      { key: 'level', label: '客户等级', type: 'select', options: ['普通客户', 'VIP客户', '大客户'] },
    ],
    cols: [
      { key: 'id', label: '客户ID', width: 100 },
      { key: 'name', label: '客户名称', width: 140 },
      { key: 'phone', label: '手机号', width: 140 },
      { key: 'level', label: '客户等级', width: 110 },
      { key: 'shop', label: '所属店铺', width: 180 },
      { key: 'orders', label: '订单数', width: 90 },
      { key: 'total', label: '累计消费', width: 120 },
      { key: 'createdAt', label: '加入时间', width: 150 },
      { key: 'status', label: '状态', width: 100 },
    ],
    rows: [],
    addLabel: '新增客户',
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
  { key: 'cards', label: '客服管理', icon: 'card' },
  { key: 'members', label: '会员商单', icon: 'member' },
  { key: 'stats', label: '统计管理', icon: 'chart' },
  { key: 'shops', label: '店铺管理', icon: 'store' },
  { key: 'users', label: '用户管理', icon: 'user' },
  { key: 'customers', label: '客户管理', icon: 'member' },
  { key: 'wecom', label: '企业微信', icon: 'member' },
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

function AddModal({
  title,
  fields,
  initial,
  submitText,
  onSubmit,
  onClose,
}: {
  title: string
  fields: AddFieldDef[]
  initial?: Record<string, string>
  submitText: string
  onSubmit: (data: Record<string, string>) => Promise<void>
  onClose: () => void
}) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((f) => [f.key, initial?.[f.key] ?? f.default ?? ''])),
  )
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  const setValue = (key: string, value: string) => setValues((prev) => ({ ...prev, [key]: value }))

  const handleFile = async (key: string, file?: File | null) => {
    if (!file) return
    setError('')
    setUploading(true)
    try {
      const url = await uploadImage(file)
      setValue(key, url)
    } catch (err) {
      setError(err instanceof Error ? err.message : '图片上传失败')
    } finally {
      setUploading(false)
    }
  }

  const submit = async () => {
    const missing = fields.find((f) => f.required && !String(values[f.key] ?? '').trim())
    if (missing) {
      setError(`请填写${missing.label}`)
      return
    }
    setError('')
    setSaving(true)
    try {
      await onSubmit(values)
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败')
      setSaving(false)
    }
  }

  return (
    <div className="modal-mask" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <span>{title}</span>
          <button className="modal-close" onClick={onClose} aria-label="关闭">
            ×
          </button>
        </div>
        <div className="modal-body">
          {fields.map((f) => (
            <div className="modal-field" key={f.key}>
              <label>
                {f.label}
                {f.required && <i className="required">*</i>}
              </label>
              {f.type === 'select' ? (
                <select value={values[f.key] ?? ''} onChange={(e) => setValue(f.key, e.target.value)}>
                  {f.options?.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              ) : f.type === 'textarea' ? (
                <textarea
                  rows={3}
                  value={values[f.key] ?? ''}
                  placeholder={f.placeholder}
                  onChange={(e) => setValue(f.key, e.target.value)}
                />
              ) : f.type === 'image' ? (
                <div className="upload-field">
                  {values[f.key] ? (
                    <img className="upload-preview" src={values[f.key]} alt="商品图片预览" />
                  ) : (
                    <div className="upload-preview upload-empty">暂无图片</div>
                  )}
                  <div className="upload-actions">
                    <label className={`btn upload-btn${uploading ? ' disabled' : ''}`}>
                      {uploading ? '上传中…' : values[f.key] ? '更换图片' : '上传图片'}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml"
                        hidden
                        disabled={uploading}
                        onChange={(e) => {
                          handleFile(f.key, e.target.files?.[0])
                          e.target.value = ''
                        }}
                      />
                    </label>
                    {values[f.key] && (
                      <button type="button" className="btn" onClick={() => setValue(f.key, '')}>
                        移除
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <input
                  type={f.type === 'number' ? 'number' : 'text'}
                  value={values[f.key] ?? ''}
                  placeholder={f.placeholder}
                  onChange={(e) => setValue(f.key, e.target.value)}
                />
              )}
            </div>
          ))}
          {error && <div className="modal-error">{error}</div>}
        </div>
        <div className="modal-foot">
          <button className="btn" onClick={onClose} disabled={saving}>
            取消
          </button>
          <button className="btn btn-primary" onClick={submit} disabled={saving}>
            {saving ? '保存中…' : submitText}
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
  const [showAdd, setShowAdd] = useState(false)
  const [editing, setEditing] = useState<Row | null>(null)

  const load = () => {
    if (!def.fetchRows) return
    def.fetchRows()
      .then((data) => setRows(data))
      .catch(() => notify('加载失败，请确认后端服务已启动'))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [def])

  // 实时同步：订阅后端 SSE，有变更时重新拉取列表
  useEffect(() => {
    if (!def.stream) return
    const es = new EventSource(def.stream)
    const handler = () => load()
    if (def.streamEvent) es.addEventListener(def.streamEvent, handler)
    else es.onmessage = handler
    return () => es.close()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [def])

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

  const removeRow = async (row: Row) => {
    const key = String(row[def.keyField])
    if (def.removeRow) {
      try {
        await def.removeRow(row)
      } catch {
        notify('删除失败，请稍后重试')
        return
      }
    }
    setRows((prev) => prev.filter((r) => String(r[def.keyField]) !== key))
    setSelected((prev) => prev.filter((k) => k !== key))
    notify(`已删除 ${key}`)
  }

  const toggleStatus = async (row: Row) => {
    if (!def.toggleStatus) return
    const next = row.status === '上架' ? '下架' : '上架'
    const key = String(row[def.keyField])
    try {
      await def.toggleStatus(row, next)
    } catch {
      notify('操作失败，请稍后重试')
      return
    }
    setRows((prev) => prev.map((r) => (String(r[def.keyField]) === key ? { ...r, status: next } : r)))
    notify(`已${next}：${row.name ?? key}`)
  }

  return (
    <div className="page">
      <FilterBar
        fields={def.fields}
        values={values}
        onChange={(k, v) => {
          setValues((prev) => ({ ...prev, [k]: v }))
          // 下拉选择（如商品分类）即时生效，无需再点搜索
          const field = def.fields.find((f) => f.key === k)
          if (field?.type === 'select') {
            setQuery((prev) => ({ ...prev, [k]: v }))
          }
        }}
        onSearch={() => setQuery(values)}
        onReset={() => {
          setValues({})
          setQuery({})
        }}
      />

      <div className="card table-card">
        <div className="table-toolbar">
          <div className="toolbar-left">
            <button
              className="btn btn-primary"
              onClick={() => {
                if (def.createRow && def.addFields) setShowAdd(true)
                else notify('原型页面：新增功能待接入接口')
              }}
            >
              + {def.addLabel ?? '新增'}
            </button>
            <button
              className="btn"
              onClick={() => {
                if (def.fetchRows) load()
                notify('列表已刷新')
              }}
            >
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
                        {def.toggleStatus && (
                          <>
                            <a className="link" onClick={() => toggleStatus(row)}>
                              {row.status === '上架' ? '下架' : '上架'}
                            </a>
                            <span className="op-divider" />
                          </>
                        )}
                        {def.updateRow && def.editFields && (
                          <>
                            <a className="link" onClick={() => setEditing(row)}>
                              编辑
                            </a>
                            <span className="op-divider" />
                          </>
                        )}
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

      {showAdd && def.createRow && def.addFields && (
        <AddModal
          title={def.addLabel ?? '新增'}
          fields={def.addFields}
          submitText="保存并同步"
          onClose={() => setShowAdd(false)}
          onSubmit={async (data) => {
            await def.createRow!(data)
            setShowAdd(false)
            load()
            notify('新增成功，已同步到小程序')
          }}
        />
      )}

      {editing && def.updateRow && def.editFields && (
        <AddModal
          title={`编辑：${editing.name ?? ''}`}
          fields={def.editFields}
          initial={Object.fromEntries(def.editFields.map((f) => [f.key, String(editing[f.key] ?? '')]))}
          submitText="保存修改"
          onClose={() => setEditing(null)}
          onSubmit={async (data) => {
            await def.updateRow!(editing, data)
            setEditing(null)
            load()
            notify('修改已保存')
          }}
        />
      )}
    </div>
  )
}

function WecomPage({ notify }: { notify: (msg: string) => void }) {
  const [corpId, setCorpId] = useState('')
  const [departmentIds, setDepartmentIds] = useState('')
  const [secret, setSecret] = useState('')
  const [hasSecret, setHasSecret] = useState(false)
  const [secretMask, setSecretMask] = useState('')
  const [users, setUsers] = useState<Row[]>([])
  const [saving, setSaving] = useState(false)
  const [syncing, setSyncing] = useState(false)

  const loadUsers = () => {
    fetch('/api/wecom/users')
      .then((r) => r.json())
      .then((j) => setUsers(j.data || []))
      .catch(() => notify('读取企业微信成员失败'))
  }

  useEffect(() => {
    fetch('/api/wecom/config')
      .then((r) => r.json())
      .then((j) => {
        setCorpId(j.corpId || '')
        setDepartmentIds(j.departmentIds || '')
        setHasSecret(Boolean(j.hasSecret))
        setSecretMask(j.secretMask || '')
      })
      .catch(() => notify('读取企业微信配置失败'))
    loadUsers()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const saveConfig = async () => {
    setSaving(true)
    try {
      const res = await fetch('/api/wecom/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ corpId, secret, departmentIds }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error || '保存失败')
      setHasSecret(Boolean(json.hasSecret))
      setSecretMask(json.secretMask || '')
      setSecret('')
      notify('企业微信配置已保存')
    } catch (err) {
      notify(err instanceof Error ? err.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }

  const syncNow = async () => {
    setSyncing(true)
    try {
      const res = await fetch('/api/wecom/sync', { method: 'POST' })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error || '同步失败')
      notify(`同步完成：${json.total} 位成员（${json.departments} 个部门）`)
      loadUsers()
    } catch (err) {
      notify(err instanceof Error ? err.message : '同步失败')
    } finally {
      setSyncing(false)
    }
  }

  return (
    <div className="page">
      <div className="card filter-card">
        <div className="panel-title" style={{ padding: '14px 16px 0' }}>
          企业微信配置
        </div>
        <div className="wecom-form">
          <div className="field">
            <label>企业 ID</label>
            <input
              value={corpId}
              placeholder="如 ww1234567890abcdef"
              onChange={(e) => setCorpId(e.target.value)}
            />
          </div>
          <div className="field">
            <label>Secret</label>
            <input
              type="password"
              value={secret}
              placeholder={hasSecret ? `已配置 ${secretMask}，留空不修改` : '通讯录同步 Secret'}
              onChange={(e) => setSecret(e.target.value)}
            />
          </div>
          <div className="field">
            <label>要同步的部门 ID</label>
            <input
              value={departmentIds}
              placeholder="多个用逗号分隔，如 1,3,5"
              onChange={(e) => setDepartmentIds(e.target.value)}
            />
          </div>
        </div>
        <div className="wecom-actions">
          <button className="btn btn-primary" onClick={saveConfig} disabled={saving}>
            {saving ? '保存中…' : '保存配置'}
          </button>
          <button className="btn" onClick={syncNow} disabled={syncing}>
            {syncing ? '同步中…' : '立即同步'}
          </button>
        </div>
      </div>

      <div className="card table-card">
        <div className="table-toolbar">
          <div className="toolbar-left">
            <span className="panel-title">企业微信成员</span>
          </div>
          <div className="toolbar-right">
            共 <b>{users.length}</b> 位
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: 70 }}>头像</th>
                <th style={{ width: 140 }}>姓名</th>
                <th style={{ width: 200 }}>部门</th>
                <th style={{ width: 220 }}>邮箱</th>
                <th style={{ width: 110 }}>状态</th>
                <th style={{ width: 160 }}>更新时间</th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={6}>
                    暂无数据，先填写配置并点击「立即同步」
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={String(u.userid)}>
                    <td>
                      {u.avatar ? (
                        <img
                          className="wecom-avatar"
                          src={u.avatar}
                          alt={u.name}
                          onError={(e) => {
                            ;(e.currentTarget as HTMLImageElement).style.visibility = 'hidden'
                          }}
                        />
                      ) : (
                        <span className="wecom-avatar wecom-avatar-empty" />
                      )}
                    </td>
                    <td>{u.name || '—'}</td>
                    <td>{u.department || '—'}</td>
                    <td>{u.email || '—'}</td>
                    <td>
                      <Tag text={u.statusText || '未知'} />
                    </td>
                    <td>{u.updatedAt || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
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
          ) : active === 'wecom' ? (
            <WecomPage notify={notify} />
          ) : page ? (
            <TablePage key={active} def={page} notify={notify} />
          ) : null}
        </main>
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
