import {
  readFileSync,
  readdirSync,
  statfsSync,
  existsSync,
  realpathSync,
} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFile } from 'node:child_process'

const SECTOR_SIZE = 512
const PAGE_SIZE = 4096
const CPU_CHIP_RE = /^(k10temp|coretemp|zenpower|k8temp|cpu_thermal|cpu-thermal|soc_thermal|x86_pkg_temp)$/i
const PHYSICAL_DISK_RE = /^(sd[a-z]+|hd[a-z]+|vd[a-z]+|xvd[a-z]+|nvme\d+n\d+|mmcblk\d+|bcache\d+)$/

const DEFAULT_THRESHOLDS = Object.freeze({
  cpuUsage: [80, 92],
  memoryUsage: [80, 90],
  swapUsage: [80, 95],
  cpuTemp: [80, 90],
  gpuUsage: [85, 95],
  gpuMemoryUsage: [85, 95],
  gpuTemp: [80, 90],
  diskUsage: [80, 90],
  diskTemp: [55, 70],
  diskAwaitMs: [50, 200],
  diskUtil: [85, 97],
  netUtil: [80, 95],
})

const RANK = { ok: 0, unknown: 1, warn: 2, crit: 3 }

function readText(file) {
  try {
    return readFileSync(file, 'utf8')
  } catch {
    return null
  }
}

function readNumber(file) {
  const text = readText(file)
  if (text == null) return null
  const value = Number(text.trim())
  return Number.isFinite(value) ? value : null
}

function safeRealpath(target) {
  try {
    return realpathSync(target)
  } catch {
    return null
  }
}

function num(value) {
  if (value === null || value === undefined || value === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function round(value, digits = 1) {
  if (value == null || !Number.isFinite(value)) return null
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

function statusFrom(value, [warn, crit]) {
  if (value == null || !Number.isFinite(value)) return 'unknown'
  if (value >= crit) return 'crit'
  if (value >= warn) return 'warn'
  return 'ok'
}

function combineStatus(statuses, ignoreUnknown = true) {
  let best = null
  let sawUnknown = false
  for (const raw of statuses) {
    if (raw == null) continue
    const status = RANK[raw] === undefined ? 'unknown' : raw
    if (status === 'unknown') {
      sawUnknown = true
      if (!ignoreUnknown && (best === null || RANK.unknown > RANK[best])) best = 'unknown'
      continue
    }
    if (best === null || RANK[status] > RANK[best]) best = status
  }
  if (best !== null) return best
  return sawUnknown ? 'unknown' : 'unknown'
}

const REASON_RANK = { unknown: 1, warn: 2, crit: 3 }

function makeReason(severity, code, extra) {
  return Object.assign({ severity, code }, extra || {})
}

function thresholdReason(value, pair, code, options) {
  const opts = options || {}
  const target = opts.target == null ? null : opts.target
  const unit = opts.unit || null
  const base = { target, unit }
  if (value == null || !Number.isFinite(value)) {
    if (opts.unknown === false) return null
    const extra = Object.assign({}, base, { severity: 'unknown', value: null, limit: null })
    if (opts.detail) extra.detail = opts.detail
    if (opts.transient) extra.transient = true
    return makeReason('unknown', code, extra)
  }
  if (!Array.isArray(pair) || pair.length < 2) return null
  if (value >= pair[1]) {
    return makeReason('crit', code, Object.assign({}, base, { value, limit: pair[1] }))
  }
  if (value >= pair[0]) {
    return makeReason('warn', code, Object.assign({}, base, { value, limit: pair[0] }))
  }
  return null
}

function sortReasons(reasons) {
  return (reasons || [])
    .filter(Boolean)
    .map((reason, index) => ({ reason, index }))
    .sort((a, b) => {
      const bySeverity = (REASON_RANK[b.reason.severity] || 0) - (REASON_RANK[a.reason.severity] || 0)
      return bySeverity || a.index - b.index
    })
    .map((entry) => entry.reason)
}

function flattenReasons(groups) {
  const out = []
  for (const group of groups || []) {
    if (Array.isArray(group)) out.push(...group)
  }
  return sortReasons(out)
}

function hasIncompleteData(reasons) {
  return (reasons || []).some((reason) => reason.severity === 'unknown' && !reason.transient)
}

function pairThreshold(value, fallback) {
  if (!Array.isArray(value) || value.length < 2) return fallback
  const a = Number(value[0])
  const b = Number(value[1])
  if (!Number.isFinite(a) || !Number.isFinite(b)) return fallback
  return [Math.min(a, b), Math.max(a, b)]
}

function normalizeConfig(raw) {
  const c = raw && typeof raw === 'object' ? raw : {}
  const intervalMs = clamp(Math.round(num(c.intervalMs) ?? 2000), 500, 60000)
  const historyPoints = clamp(Math.round(num(c.historyPoints) ?? 300), 10, 3600)
  let diskTemperature = c.diskTemperature ?? 'auto'
  if (diskTemperature === true) diskTemperature = 'smartctl'
  else if (diskTemperature === false) diskTemperature = 'off'
  if (!['auto', 'hwmon', 'smartctl', 'off'].includes(diskTemperature)) diskTemperature = 'auto'
  const thresholdsIn = c.thresholds && typeof c.thresholds === 'object' ? c.thresholds : {}
  const thresholds = {}
  for (const key of Object.keys(DEFAULT_THRESHOLDS)) {
    thresholds[key] = pairThreshold(thresholdsIn[key], DEFAULT_THRESHOLDS[key])
  }
  const mounts = Array.isArray(c.mounts)
    ? c.mounts.filter((item) => typeof item === 'string' && item.startsWith('/'))
    : 'auto'
  const interfaces = Array.isArray(c.interfaces)
    ? c.interfaces.filter((item) => typeof item === 'string' && item.length > 0)
    : 'auto'
  return {
    intervalMs,
    historyPoints,
    mounts,
    interfaces,
    diskTemperature,
    smartctlCommand:
      typeof c.smartctlCommand === 'string' && c.smartctlCommand.trim()
        ? c.smartctlCommand.trim()
        : 'smartctl',
    smartctlViaSudo: c.smartctlViaSudo === true,
    smartctlIntervalMs: clamp(Math.round(num(c.smartctlIntervalMs) ?? 30000), 5000, 3600000),
    smartctlDeviceType:
      typeof c.smartctlDeviceType === 'string' ? c.smartctlDeviceType.trim() : '',
    gpuEnabled: c.gpuEnabled !== false,
    gpuCommand:
      typeof c.gpuCommand === 'string' && c.gpuCommand.trim()
        ? c.gpuCommand.trim()
        : 'nvidia-smi',
    gpuIntervalMs: clamp(Math.round(num(c.gpuIntervalMs) ?? 2000), 1000, 60000),
    compactBar: c.compactBar !== false,
    includeVirtualInterfaces: c.includeVirtualInterfaces === true,
    thresholds,
  }
}

function readOsName() {
  const text = readText('/etc/os-release')
  if (text) {
    const match = /^PRETTY_NAME=(.*)$/m.exec(text)
    if (match) return match[1].trim().replace(/^"|"$/g, '')
  }
  return `${os.type()} ${os.release()}`
}

function readCpuModel() {
  const text = readText('/proc/cpuinfo') || ''
  const match = /^model name\s*:\s*(.+)$/mi.exec(text)
  if (match) return match[1].trim()
  return os.cpus()?.[0]?.model || null
}

function readCpuStats() {
  const text = readText('/proc/stat')
  if (!text) return null
  let aggregate = null
  const cores = []
  for (const line of text.split('\n')) {
    if (!line.startsWith('cpu')) continue
    const parts = line.trim().split(/\s+/)
    const key = parts[0]
    if (key !== 'cpu' && !/^cpu\d+$/.test(key)) continue
    const values = parts.slice(1, 9).map(Number)
    if (values.length < 8 || values.some((v) => !Number.isFinite(v))) continue
    const [user, nice, system, idle, iowait, irq, softirq, steal] = values
    const total = values.reduce((sum, v) => sum + v, 0)
    const record = { user, nice, system, idle, iowait, irq, softirq, steal, total }
    if (key === 'cpu') aggregate = record
    else cores.push({ id: Number(key.slice(3)), ...record })
  }
  if (!aggregate) return null
  cores.sort((a, b) => a.id - b.id)
  return { agg: aggregate, cores }
}

function readCpuFreqMHz() {
  let sum = 0
  let count = 0
  try {
    for (const entry of readdirSync('/sys/devices/system/cpu')) {
      if (!/^cpu\d+$/.test(entry)) continue
      const khz = readNumber(`/sys/devices/system/cpu/${entry}/cpufreq/scaling_cur_freq`)
      if (khz != null && khz > 0) {
        sum += khz / 1000
        count += 1
      }
    }
  } catch {
    // ignore missing cpufreq
  }
  if (count > 0) return round(sum / count, 0)
  const text = readText('/proc/cpuinfo') || ''
  const re = /cpu MHz\s*:\s*([\d.]+)/g
  let match
  while ((match = re.exec(text))) {
    const mhz = Number(match[1])
    if (Number.isFinite(mhz)) {
      sum += mhz
      count += 1
    }
  }
  return count > 0 ? round(sum / count, 0) : null
}

function readLoadavg() {
  const parts = (readText('/proc/loadavg') || '').trim().split(/\s+/)
  if (parts.length < 4) return null
  const [load1, load5, load15] = parts.slice(0, 3).map(Number)
  const [running, processes] = parts[3].split('/').map(Number)
  return {
    load1: Number.isFinite(load1) ? load1 : null,
    load5: Number.isFinite(load5) ? load5 : null,
    load15: Number.isFinite(load15) ? load15 : null,
    running: Number.isFinite(running) ? running : null,
    processes: Number.isFinite(processes) ? processes : null,
  }
}

function readMeminfo() {
  const text = readText('/proc/meminfo') || ''
  const map = {}
  for (const line of text.split('\n')) {
    const match = /^(\w+):\s+(\d+)/.exec(line)
    if (match) map[match[1]] = Number(match[2]) * 1024
  }
  return map
}

function readVmstat() {
  const text = readText('/proc/vmstat') || ''
  const out = {}
  for (const line of text.split('\n')) {
    const parts = line.trim().split(/\s+/)
    if (parts.length !== 2) continue
    if (parts[0] === 'pswpin' || parts[0] === 'pswpout') {
      const value = Number(parts[1])
      if (Number.isFinite(value)) out[parts[0]] = value
    }
  }
  return out
}

function readPsi(resource) {
  const text = readText(`/proc/pressure/${resource}`)
  if (!text) return null
  const out = {}
  for (const line of text.split('\n')) {
    const parts = line.trim().split(/\s+/)
    if (!parts.length) continue
    const kind = parts[0]
    if (kind !== 'some' && kind !== 'full') continue
    const entry = {}
    for (const token of parts.slice(1)) {
      const [key, value] = token.split('=')
      if (!key || value === undefined) continue
      const n = Number(value)
      if (Number.isFinite(n)) entry[key] = n
    }
    out[kind] = entry
  }
  return Object.keys(out).length ? out : null
}

function readHwmonTemps() {
  const out = []
  let entries
  try {
    entries = readdirSync('/sys/class/hwmon')
  } catch {
    return out
  }
  for (const entry of entries) {
    if (!/^hwmon\d+$/.test(entry)) continue
    const base = `/sys/class/hwmon/${entry}`
    const chip = (readText(`${base}/name`) || '').trim()
    if (!chip) continue
    const devicePath = safeRealpath(`${base}/device`)
    let files
    try {
      files = readdirSync(base)
    } catch {
      continue
    }
    for (const file of files) {
      const match = /^(temp\d+)_input$/.exec(file)
      if (!match) continue
      const rawValue = readNumber(`${base}/${file}`)
      if (rawValue == null) continue
      const label = (readText(`${base}/${match[1]}_label`) || '').trim() || match[1]
      out.push({
        chip,
        label,
        valueC: round(rawValue / 1000, 1),
        devicePath: devicePath || null,
      })
    }
  }
  return out
}

function readDisks() {
  let entries
  try {
    entries = readdirSync('/sys/block')
  } catch {
    return []
  }
  const disks = []
  for (const name of entries) {
    if (!PHYSICAL_DISK_RE.test(name)) continue
    const base = `/sys/block/${name}`
    if (!existsSync(`${base}/device`) && !/^nvme/.test(name)) {
      // keep virtual block devices that still look physical, but skip missing sysfs
      if (!existsSync(base)) continue
    }
    const sizeSectors = readNumber(`${base}/size`)
    const rotational = readNumber(`${base}/queue/rotational`)
    const devicePath = safeRealpath(`${base}/device`)
    let model = (readText(`${base}/device/model`) || readText(`${base}/device/vendor`) || '')
      .trim()
    if (!model) model = (readText(`${base}/device/name`) || '').trim()
    let type = 'disk'
    if (/^nvme/.test(name)) type = 'nvme'
    else if (rotational === 1) type = 'hdd'
    else if (rotational === 0) type = 'ssd'
    disks.push({
      name,
      model: model || null,
      type,
      rotational: rotational === 1 ? true : rotational === 0 ? false : null,
      sizeBytes: sizeSectors != null ? sizeSectors * SECTOR_SIZE : null,
      devicePath: devicePath || null,
    })
  }
  disks.sort((a, b) => {
    if (a.name.startsWith('nvme') !== b.name.startsWith('nvme')) {
      return a.name.startsWith('nvme') ? -1 : 1
    }
    return a.name.localeCompare(b.name)
  })
  return disks
}

function parseProcMounts() {
  const text = readText('/proc/self/mounts') || readText('/proc/mounts') || ''
  const out = []
  for (const line of text.split('\n')) {
    if (!line.trim()) continue
    const parts = line.split(/\s+/)
    if (parts.length < 4) continue
    const device = parts[0].replace(/\\([0-7]{3})/g, (_, o) => String.fromCharCode(parseInt(o, 8)))
    const mountPoint = parts[1].replace(/\\([0-7]{3})/g, (_, o) => String.fromCharCode(parseInt(o, 8)))
    if (!device.startsWith('/dev/')) continue
    out.push({ device, mountPoint, fsType: parts[2], options: parts[3] })
  }
  return out
}

function blockNameFromDevice(devicePath) {
  const real = safeRealpath(devicePath)
  if (!real) return null
  const base = path.basename(real)
  const sys = `/sys/class/block/${base}`
  if (!existsSync(sys)) return null
  try {
    if (existsSync(`${sys}/partition`)) {
      const resolved = realpathSync(sys)
      return path.basename(path.dirname(resolved))
    }
    return base
  } catch {
    return null
  }
}

function readMountUsage(mountPoint) {
  try {
    const s = statfsSync(mountPoint)
    const bsize = num(s.bsize)
    const blocks = num(s.blocks)
    const bfree = num(s.bfree)
    const bavail = num(s.bavail)
    if (bsize == null || blocks == null || bfree == null) return null
    const totalBytes = blocks * bsize
    const usedBytes = Math.max(0, (blocks - bfree) * bsize)
    const availBytes = bavail != null ? Math.max(0, bavail * bsize) : Math.max(0, totalBytes - usedBytes)
    const denom = usedBytes + availBytes
    return {
      totalBytes,
      usedBytes,
      availBytes,
      usagePct: denom > 0 ? round((usedBytes / denom) * 100, 1) : null,
    }
  } catch {
    return null
  }
}

function readSelectedMounts(disks, cfg) {
  const diskNames = new Set(disks.map((d) => d.name))
  const selected =
    cfg.mounts === 'auto'
      ? parseProcMounts()
      : parseProcMounts().filter((m) => cfg.mounts.includes(m.mountPoint))
  const out = []
  const seen = new Set()
  for (const entry of selected) {
    const parent = blockNameFromDevice(entry.device)
    if (!parent || !diskNames.has(parent)) continue
    const key = `${parent}|${entry.mountPoint}`
    if (seen.has(key)) continue
    seen.add(key)
    const usage = readMountUsage(entry.mountPoint)
    if (!usage) continue
    out.push({
      parent,
      device: entry.device,
      mountPoint: entry.mountPoint,
      fsType: entry.fsType,
      ...usage,
    })
  }
  return out
}

function readDiskstats() {
  const text = readText('/proc/diskstats') || ''
  const map = new Map()
  for (const line of text.split('\n')) {
    const parts = line.trim().split(/\s+/)
    if (parts.length < 14) continue
    const name = parts[2]
    if (!PHYSICAL_DISK_RE.test(name)) continue
    const reads = Number(parts[3])
    const readSectors = Number(parts[5])
    const readMs = Number(parts[6])
    const writes = Number(parts[7])
    const writeSectors = Number(parts[9])
    const writeMs = Number(parts[10])
    const inflight = Number(parts[11])
    const ioMs = Number(parts[12])
    if ([reads, readSectors, readMs, writes, writeSectors, writeMs, ioMs].some((v) => !Number.isFinite(v))) {
      continue
    }
    map.set(name, {
      reads,
      readSectors,
      readMs,
      writes,
      writeSectors,
      writeMs,
      inflight: Number.isFinite(inflight) ? inflight : null,
      ioMs,
    })
  }
  return map
}

function readNetDev() {
  const text = readText('/proc/net/dev') || ''
  const map = new Map()
  for (const line of text.split('\n')) {
    const colon = line.indexOf(':')
    if (colon < 0) continue
    const name = line.slice(0, colon).trim()
    if (!name || name === 'Inter-|' || name === 'face') continue
    const fields = line.slice(colon + 1).trim().split(/\s+/).map(Number)
    if (fields.length < 16 || fields.some((v) => !Number.isFinite(v))) continue
    map.set(name, {
      rxBytes: fields[0],
      rxPackets: fields[1],
      rxErrors: fields[2],
      rxDrops: fields[3],
      txBytes: fields[8],
      txPackets: fields[9],
      txErrors: fields[10],
      txDrops: fields[11],
    })
  }
  return map
}

function readNetDetails(names) {
  const out = new Map()
  for (const name of names) {
    const base = `/sys/class/net/${name}`
    const state = (readText(`${base}/operstate`) || '').trim() || 'unknown'
    let carrier = readNumber(`${base}/carrier`)
    if (carrier !== 0 && carrier !== 1) carrier = null
    let speedMbps = readNumber(`${base}/speed`)
    if (speedMbps != null && speedMbps <= 0) speedMbps = null
    const mtu = readNumber(`${base}/mtu`)
    const mac = (readText(`${base}/address`) || '').trim() || null
    out.set(name, { state, carrier, speedMbps, mtu, mac })
  }
  return out
}

function collectNetworkAddresses() {
  const out = new Map()
  const all = os.networkInterfaces()
  for (const [name, list] of Object.entries(all)) {
    const addresses = []
    for (const item of list || []) {
      if (item.internal) continue
      addresses.push({ family: item.family, address: item.address })
      if (addresses.length >= 6) break
    }
    out.set(name, addresses)
  }
  return out
}

function selectNetNames(netdev, cfg) {
  const names = [...netdev.keys()]
  if (Array.isArray(cfg.interfaces)) {
    const wanted = new Set(cfg.interfaces)
    return names.filter((name) => wanted.has(name))
  }
  if (cfg.includeVirtualInterfaces) return names.filter((name) => name !== 'lo')
  return names.filter(
    (name) =>
      name !== 'lo' &&
      !/^(veth|docker|br-|virbr|dummy|ifb|nlmon|sit|ip6tnl|tunl|wg-)/.test(name),
  )
}

function deltaCounters(cur, old) {
  const d = {
    user: Math.max(0, cur.user - old.user),
    nice: Math.max(0, cur.nice - old.nice),
    system: Math.max(0, cur.system - old.system),
    idle: Math.max(0, cur.idle - old.idle),
    iowait: Math.max(0, cur.iowait - old.iowait),
    irq: Math.max(0, cur.irq - old.irq),
    softirq: Math.max(0, cur.softirq - old.softirq),
    steal: Math.max(0, cur.steal - old.steal),
  }
  d.total = d.user + d.nice + d.system + d.idle + d.iowait + d.irq + d.softirq + d.steal
  return d
}

function computeDiskIo(cur, old, elapsedMs) {
  if (!cur) return null
  const io = {
    readBps: null,
    writeBps: null,
    readIops: null,
    writeIops: null,
    awaitMs: null,
    utilPct: null,
    inflight: cur.inflight ?? null,
  }
  if (!old) return io
  const sec = Math.max(0.001, elapsedMs / 1000)
  const dReads = Math.max(0, cur.reads - old.reads)
  const dWrites = Math.max(0, cur.writes - old.writes)
  const dReadBytes = Math.max(0, cur.readSectors - old.readSectors) * SECTOR_SIZE
  const dWriteBytes = Math.max(0, cur.writeSectors - old.writeSectors) * SECTOR_SIZE
  const dReadMs = Math.max(0, cur.readMs - old.readMs)
  const dWriteMs = Math.max(0, cur.writeMs - old.writeMs)
  const dIoMs = Math.max(0, cur.ioMs - old.ioMs)
  const ops = dReads + dWrites
  io.readBps = Math.round(dReadBytes / sec)
  io.writeBps = Math.round(dWriteBytes / sec)
  io.readIops = round(dReads / sec, 1)
  io.writeIops = round(dWrites / sec, 1)
  io.awaitMs = ops > 0 ? round((dReadMs + dWriteMs) / ops, 2) : 0
  io.utilPct = round(clamp((dIoMs / Math.max(1, elapsedMs)) * 100, 0, 100), 1)
  return io
}

function extractSmartInfo(json) {
  const info = { valueC: null, model: null, serial: null, health: null }
  if (!json || typeof json !== 'object') return info
  const top = num(json.temperature?.current)
  if (top != null) info.valueC = round(top, 1)
  if (info.valueC == null) {
    const nvme = json.nvme_smart_health_information_log
    const kelvin = num(nvme?.temperature)
    if (kelvin != null) {
      const celsius = kelvin > 200 && kelvin < 500 ? kelvin - 273.15 : kelvin
      info.valueC = round(celsius, 1)
    }
  }
  if (info.valueC == null) {
    const table = json.ata_smart_attributes?.table
    if (Array.isArray(table)) {
      for (const row of table) {
        if (!row) continue
        const isTemp = row.id === 194 || row.id === 190 || /temperature/i.test(String(row.name || ''))
        if (!isTemp) continue
        const raw = num(row.raw?.value ?? row.value)
        if (raw != null && raw > -100 && raw < 200) {
          info.valueC = round(raw, 1)
          break
        }
        const match = String(row.raw?.string ?? '').match(/-?\d+(?:\.\d+)?/)
        if (match) {
          const value = Number(match[0])
          if (Number.isFinite(value) && value > -100 && value < 200) {
            info.valueC = round(value, 1)
            break
          }
        }
      }
    }
  }
  if (info.valueC == null) {
    const scsi = json.scsi_temperature
    const value = num(scsi?.current)
    if (value != null) info.valueC = round(value, 1)
  }
  if (typeof json.model_name === 'string') info.model = json.model_name.trim() || null
  if (typeof json.serial_number === 'string') info.serial = json.serial_number.trim() || null
  if (typeof json.smart_status?.passed === 'boolean') {
    info.health = json.smart_status.passed ? 'passed' : 'failed'
  }
  return info
}

function classifySmartError(text) {
  const lower = String(text || '').toLowerCase()
  if (/standby|sleep mode|low-power|low power/.test(lower)) return 'standby'
  if (/permission denied|operation not permitted|must be root|root privileges/.test(lower)) {
    return 'permission'
  }
  if (/no such file|no such device|not found/.test(lower)) return 'unavailable'
  return 'failed'
}

function smartMessages(json) {
  const messages = json?.smartctl?.messages
  if (!Array.isArray(messages)) return ''
  return messages
    .map((m) => (m && typeof m.string === 'string' ? m.string : ''))
    .filter(Boolean)
    .join('; ')
}

function classifyNvidiaError(text) {
  const lower = String(text || '').toLowerCase()
  if (/no devices were found|no nvidia gpus?|no gpu found|found no nvidia/.test(lower)) {
    return 'no-gpu'
  }
  if (/permission denied|operation not permitted|insufficient permissions/.test(lower)) {
    return 'permission'
  }
  if (
    /couldn'?t communicate with the nvidia driver|could not communicate with the nvidia driver|cannot open \/dev\/nvidia|driver not loaded|nvidia driver.*not/.test(
      lower,
    )
  ) {
    return 'driver'
  }
  return 'failed'
}

function nvsmiNumber(value) {
  if (value == null) return null
  const match = /-?\d+(?:\.\d+)?/.exec(String(value).replace(/,/g, ''))
  if (!match) return null
  const n = Number(match[0])
  return Number.isFinite(n) ? n : null
}

const NVIDIA_BYTE_FACTORS = {
  B: 1,
  KB: 1024,
  KIB: 1024,
  MB: 1024 ** 2,
  MIB: 1024 ** 2,
  GB: 1024 ** 3,
  GIB: 1024 ** 3,
  TB: 1024 ** 4,
  TIB: 1024 ** 4,
}

function nvsmiBytes(value) {
  if (value == null) return null
  const text = String(value).trim()
  if (!text || /^n\/a$/i.test(text)) return null
  const match = /^([\d.]+)\s*([kmgt]?i?b)(?:\/s)?$/i.exec(text)
  if (!match) return null
  const n = Number(match[1])
  const factor = NVIDIA_BYTE_FACTORS[match[2].toUpperCase()]
  if (!Number.isFinite(n) || !factor) return null
  return Math.round(n * factor)
}

function nvsmiTree(lines) {
  const root = {}
  const stack = [{ indent: -1, node: root }]
  for (const raw of lines) {
    if (!raw.trim()) continue
    const indent = raw.length - raw.trimStart().length
    const content = raw.trim()
    while (stack.length > 1 && stack[stack.length - 1].indent >= indent) stack.pop()
    const parent = stack[stack.length - 1].node
    const colon = content.indexOf(':')
    if (colon > 0) {
      const key = content.slice(0, colon).trim()
      const value = content.slice(colon + 1).trim()
      if (!key) continue
      if (value === '') {
        let child = parent[key]
        if (!child || typeof child !== 'object') {
          child = {}
          parent[key] = child
        }
        stack.push({ indent, node: child })
      } else {
        parent[key] = value
      }
    } else {
      const key = content
      if (!key) continue
      let child = parent[key]
      if (!child || typeof child !== 'object') {
        child = {}
        parent[key] = child
      }
      stack.push({ indent, node: child })
    }
  }
  return root
}

function nvsmiProcesses(block) {
  const out = []
  const markerRe = /^ {4}Processes\s*:\s*(.+?)\s*$/gm
  const markers = []
  let match
  while ((match = markerRe.exec(block))) {
    markers.push({ value: match[1].trim(), index: match.index })
  }
  for (let i = 0; i < markers.length; i += 1) {
    const marker = markers[i]
    if (/^none$/i.test(marker.value)) continue
    const segment = block.slice(marker.index, i + 1 < markers.length ? markers[i + 1].index : block.length)
    let pid = /^\d+$/.test(marker.value) ? Number(marker.value) : null
    let type = null
    let name = null
    let memoryBytes = null
    for (const rawLine of segment.split('\n')) {
      const line = rawLine.trim()
      const field = /^([^:]+?)\s*:\s*(.*)$/.exec(line)
      if (!field) continue
      const key = field[1].trim().toLowerCase()
      const value = field[2].trim()
      if (key === 'process id') pid = Number(value)
      else if (key === 'type') type = value || null
      else if (key === 'process name') name = value || null
      else if (key === 'gpu memory usage') memoryBytes = nvsmiBytes(value)
    }
    if (pid == null || !Number.isFinite(pid)) continue
    out.push({ pid, type, name, memoryBytes })
  }
  return out
}

function parseNvidiaSmi(text) {
  const source = String(text || '')
  const driverMatch =
    /^Driver Version\s*:\s*(\S+)/m.exec(source) || /^KMD Version\s*:\s*(\S+)/m.exec(source)
  const driverVersion = driverMatch ? driverMatch[1] : null
  const headerRe = /^GPU\s+([0-9A-Fa-f:.]+)\s*$/gm
  const headers = []
  let match
  while ((match = headerRe.exec(source))) {
    headers.push({ busId: match[1], index: match.index, end: match.index + match[0].length })
  }
  const gpus = []
  for (let i = 0; i < headers.length; i += 1) {
    const header = headers[i]
    const block = source.slice(header.end, i + 1 < headers.length ? headers[i + 1].index : source.length)
    const processes = nvsmiProcesses(block)
    const filtered = []
    let skipIndent = null
    for (const rawLine of block.split('\n')) {
      const indent = rawLine.length - rawLine.trimStart().length
      const content = rawLine.trim()
      if (skipIndent != null) {
        if (indent > skipIndent) continue
        skipIndent = null
      }
      if (indent === 4 && /^Processes\s*:/.test(content)) {
        skipIndent = 4
        continue
      }
      filtered.push(rawLine)
    }
    const node = nvsmiTree(filtered)
    const pci = node.PCI && typeof node.PCI === 'object' ? node.PCI : {}
    const linkInfo =
      pci['GPU Link Info'] && typeof pci['GPU Link Info'] === 'object' ? pci['GPU Link Info'] : {}
    const gen =
      linkInfo['PCIe Generation'] && typeof linkInfo['PCIe Generation'] === 'object'
        ? linkInfo['PCIe Generation']
        : {}
    const width =
      linkInfo['Link Width'] && typeof linkInfo['Link Width'] === 'object'
        ? linkInfo['Link Width']
        : {}
    const utilization =
      node.Utilization && typeof node.Utilization === 'object' ? node.Utilization : {}
    const fb = node['FB Memory Usage'] && typeof node['FB Memory Usage'] === 'object' ? node['FB Memory Usage'] : {}
    const temp = node.Temperature && typeof node.Temperature === 'object' ? node.Temperature : {}
    const power =
      node['GPU Power Readings'] && typeof node['GPU Power Readings'] === 'object'
        ? node['GPU Power Readings']
        : {}
    const ceiling =
      power['GPU Ceiling Power Limit'] && typeof power['GPU Ceiling Power Limit'] === 'object'
        ? power['GPU Ceiling Power Limit']
        : {}
    const clocks = node.Clocks && typeof node.Clocks === 'object' ? node.Clocks : {}
    const maxClocks =
      node['Max Clocks'] && typeof node['Max Clocks'] === 'object' ? node['Max Clocks'] : {}
    const totalBytes = nvsmiBytes(fb.Total)
    const usedBytes = nvsmiBytes(fb.Used)
    const freeBytes = nvsmiBytes(fb.Free)
    const processMemoryBytes = processes.reduce((sum, p) => sum + (p.memoryBytes || 0), 0)
    gpus.push({
      index: i,
      name: typeof node['Product Name'] === 'string' ? node['Product Name'].trim() : null,
      vendor: 'nvidia',
      source: 'nvidia-smi',
      pciBusId: typeof pci['Bus Id'] === 'string' && pci['Bus Id'].trim() ? pci['Bus Id'].trim() : header.busId,
      uuid: typeof node['GPU UUID'] === 'string' ? node['GPU UUID'].trim() : null,
      driverVersion,
      usage: {
        gpuPct: nvsmiNumber(utilization.GPU),
        memoryPct: nvsmiNumber(utilization.Memory),
        encoderPct: nvsmiNumber(utilization.Encoder),
        decoderPct: nvsmiNumber(utilization.Decoder),
        jpegPct: nvsmiNumber(utilization.JPEG),
        ofaPct: nvsmiNumber(utilization.OFA),
      },
      memory: {
        totalBytes,
        usedBytes,
        freeBytes,
        usagePct:
          totalBytes != null && totalBytes > 0 && usedBytes != null
            ? round(clamp((usedBytes / totalBytes) * 100, 0, 100), 1)
            : null,
      },
      io: {
        memoryUtilPct: nvsmiNumber(utilization.Memory),
        pcieRxBps: nvsmiBytes(pci['Rx Throughput']),
        pcieTxBps: nvsmiBytes(pci['Tx Throughput']),
        pcieGenCurrent: nvsmiNumber(gen.Current),
        pcieGenMax: nvsmiNumber(gen.Max),
        pcieWidthCurrent: nvsmiNumber(width.Current),
        pcieWidthMax: nvsmiNumber(width.Max),
      },
      load: {
        processCount: processes.length,
        processMemoryBytes: processes.length ? processMemoryBytes : 0,
        processes,
      },
      temperatureC: nvsmiNumber(temp['GPU Current Temp']),
      memoryTemperatureC: nvsmiNumber(temp['Memory Current Temp']),
      powerDrawW:
        nvsmiNumber(power['Instantaneous Power Draw']) ?? nvsmiNumber(power['Average Power Draw']),
      powerLimitW: nvsmiNumber(ceiling['Current Power Limit']),
      fanPct: nvsmiNumber(node['Fan Speed']),
      pstate: typeof node['Performance State'] === 'string' ? node['Performance State'].trim() : null,
      computeMode: typeof node['Compute Mode'] === 'string' ? node['Compute Mode'].trim() : null,
      recoveryAction:
        typeof node['GPU Recovery Action'] === 'string' ? node['GPU Recovery Action'].trim() : null,
      clockGraphicsMHz: nvsmiNumber(clocks.Graphics),
      clockGraphicsMaxMHz: nvsmiNumber(maxClocks.Graphics),
      clockMemoryMHz: nvsmiNumber(clocks.Memory),
      clockMemoryMaxMHz: nvsmiNumber(maxClocks.Memory),
    })
  }
  return { driverVersion, gpus }
}

function runNvidiaSmi(cfg) {
  return new Promise((resolve) => {
    execFile(
      cfg.gpuCommand,
      ['-q'],
      { timeout: 5000, maxBuffer: 8 * 1024 * 1024, windowsHide: true },
      (error, stdout, stderr) => {
        if (error) {
          const code = typeof error.code === 'string' ? error.code : null
          if (code === 'ENOENT') return resolve({ error: 'unavailable' })
          if (code === 'EACCES' || code === 'EPERM') return resolve({ error: 'permission' })
          if (error.killed || code === 'ETIMEDOUT') return resolve({ error: 'timeout' })
          return resolve({ error: classifyNvidiaError(`${stderr || ''} ${stdout || ''} ${error.message || ''}`) })
        }
        const out = String(stdout || '')
        const parsed = parseNvidiaSmi(out)
        if (!parsed.gpus.length) {
          const classified = classifyNvidiaError(`${stderr || ''} ${out}`)
          return resolve({ error: classified === 'failed' ? 'no-gpu' : classified })
        }
        resolve({ gpus: parsed.gpus, driverVersion: parsed.driverVersion })
      },
    )
  })
}

function runSmartctl(cfg, disk) {
  return new Promise((resolve) => {
    const args = ['-n', 'standby', '-j', '-A']
    if (cfg.smartctlDeviceType) args.push('-d', cfg.smartctlDeviceType)
    args.push(`/dev/${disk.name}`)
    let command = cfg.smartctlCommand
    let finalArgs = args
    if (cfg.smartctlViaSudo) {
      command = 'sudo'
      finalArgs = ['-n', cfg.smartctlCommand, ...args]
    }
    execFile(
      command,
      finalArgs,
      { timeout: 5000, maxBuffer: 1024 * 1024, windowsHide: true },
      (error, stdout, stderr) => {
        const errCode = error && typeof error.code === 'string' ? error.code : null
        if (errCode === 'ENOENT') return resolve({ error: 'unavailable' })
        if (errCode === 'EACCES' || errCode === 'EPERM') return resolve({ error: 'permission' })
        if (error && (error.killed || errCode === 'ETIMEDOUT')) return resolve({ error: 'timeout' })
        const out = String(stdout || '').trim()
        const errText = String(stderr || '')
        let json = null
        if (out.startsWith('{')) {
          try {
            json = JSON.parse(out)
          } catch {
            json = null
          }
        }
        const info = extractSmartInfo(json)
        if (json && info.valueC != null) return resolve({ info })
        const messages = `${smartMessages(json)} ${errText} ${out} ${error?.message || ''}`.trim()
        const exitStatus = json?.smartctl?.exit_status
        if (
          (typeof exitStatus === 'number' && exitStatus === 2) ||
          (info.valueC == null && error)
        ) {
          const errorKey = classifySmartError(messages)
          if (errorKey === 'failed' && /standby/i.test(messages)) return resolve({ error: 'standby' })
          return resolve({ error: errorKey, detail: messages.slice(0, 300) })
        }
        if (json && info.valueC == null) {
          return resolve({ info, error: 'no-temperature' })
        }
        const errorKey = classifySmartError(messages || (error ? String(error.code || error.message) : ''))
        resolve({ error: errorKey, detail: messages.slice(0, 300) })
      },
    )
  })
}

class HostMonitor {
  constructor(config) {
    this.cfg = normalizeConfig(config)
    this.hostInfo = null
    this.prev = null
    this.history = []
    this.snapshot = null
    this.smartCache = new Map()
    this.smartPending = false
    this.smartLastAttempt = 0
    this.gpuData = null
    this.gpuError = null
    this.gpuPending = false
    this.gpuLastAttempt = 0
    this.gpuRetryAt = 0
    this.timer = null
    this.firstTimer = null
    this.running = false
  }

  historyWindowSec() {
    return Math.max(1, Math.round((this.cfg.intervalMs * (this.cfg.historyPoints - 1)) / 1000))
  }

  uiConfig() {
    return {
      compactBar: this.cfg.compactBar,
      intervalMs: this.cfg.intervalMs,
      historyPoints: this.cfg.historyPoints,
      historyWindowSec: this.historyWindowSec(),
      diskTemperature: this.cfg.diskTemperature,
      gpuEnabled: this.cfg.gpuEnabled,
      gpuIntervalMs: this.cfg.gpuIntervalMs,
    }
  }

  start() {
    if (this.running) return
    this.running = true
    this.hostInfo = {
      hostname: os.hostname(),
      osName: readOsName(),
      kernel: os.release(),
      platform: os.platform(),
      arch: os.arch(),
      cpuModel: readCpuModel(),
      cores: os.cpus()?.length || 0,
    }
    this.prime()
    this.maybeRefreshGpu(Date.now())
    this.firstTimer = setTimeout(() => this.tick(), 300)
    if (typeof this.firstTimer.unref === 'function') this.firstTimer.unref()
    this.timer = setInterval(() => this.tick(), this.cfg.intervalMs)
    if (typeof this.timer.unref === 'function') this.timer.unref()
  }

  stop() {
    this.running = false
    if (this.firstTimer) clearTimeout(this.firstTimer)
    if (this.timer) clearInterval(this.timer)
    this.firstTimer = null
    this.timer = null
  }

  collectRaw(now) {
    const disks = readDisks()
    const netdev = readNetDev()
    const netNames = selectNetNames(netdev, this.cfg)
    return {
      time: now,
      cpu: readCpuStats(),
      freqMHz: readCpuFreqMHz(),
      load: readLoadavg(),
      meminfo: readMeminfo(),
      vmstat: readVmstat(),
      psi: {
        cpu: readPsi('cpu'),
        memory: readPsi('memory'),
        io: readPsi('io'),
      },
      hwmonTemps: readHwmonTemps(),
      disks,
      mounts: readSelectedMounts(disks, this.cfg),
      diskstats: readDiskstats(),
      netdev,
      netNames,
      netDetails: readNetDetails(netNames),
      netAddrs: collectNetworkAddresses(),
      uptimeSec: Math.round(os.uptime()),
    }
  }

  prime() {
    this.prev = this.collectRaw(Date.now())
  }

  tick() {
    if (!this.running) return
    try {
      const now = Date.now()
      const prev = this.prev
      const raw = this.collectRaw(now)
      if (!prev) {
        this.prev = raw
        return
      }
      const elapsedMs = Math.min(60000, Math.max(1, now - prev.time))
      this.maybeRefreshSmart(raw, now)
      this.maybeRefreshGpu(now)
      const snapshot = this.buildSnapshot(raw, prev, elapsedMs, now)
      this.snapshot = snapshot
      this.prev = raw
    } catch (error) {
      this.snapshot = {
        ...(this.snapshot || {}),
        ready: false,
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }

  maybeRefreshSmart(raw, now) {
    const mode = this.cfg.diskTemperature
    if (mode === 'off' || mode === 'hwmon' || this.smartPending) return
    const hwmonDiskNames = new Set()
    for (const temp of raw.hwmonTemps) {
      if (!temp.devicePath) continue
      for (const disk of raw.disks) {
        if (disk.devicePath && disk.devicePath === temp.devicePath) hwmonDiskNames.add(disk.name)
      }
    }
    const needs = []
    for (const disk of raw.disks) {
      if (mode === 'auto' && hwmonDiskNames.has(disk.name)) continue
      const cached = this.smartCache.get(disk.name)
      if (!cached) {
        needs.push(disk)
        continue
      }
      if (cached.retryAt && now < cached.retryAt) continue
      if (cached.at && now - cached.at < this.cfg.smartctlIntervalMs) continue
      needs.push(disk)
    }
    if (!needs.length) return
    if (now - this.smartLastAttempt < this.cfg.smartctlIntervalMs && this.smartLastAttempt > 0) return
    this.smartLastAttempt = now
    this.smartPending = true
    Promise.all(
      needs.map(async (disk) => ({
        name: disk.name,
        result: await runSmartctl(this.cfg, disk),
      })),
    )
      .then((results) => {
        const at = Date.now()
        for (const { name, result } of results) {
          if (result.info) {
            const error = result.info.valueC == null ? result.error || 'no-temperature' : null
            this.smartCache.set(name, {
              at,
              valueC: result.info.valueC,
              model: result.info.model,
              serial: result.info.serial,
              health: result.info.health,
              error,
              updatedAt: at,
            })
          } else {
            const error = result.error || 'failed'
            const retryDelay =
              error === 'permission' || error === 'unavailable'
                ? Math.max(this.cfg.smartctlIntervalMs * 4, 120000)
                : this.cfg.smartctlIntervalMs
            this.smartCache.set(name, {
              at,
              valueC: null,
              error,
              detail: result.detail || null,
              updatedAt: at,
              retryAt: at + retryDelay,
            })
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        this.smartPending = false
      })
  }

  maybeRefreshGpu(now) {
    if (!this.cfg.gpuEnabled || this.gpuPending) return
    if (now < this.gpuRetryAt) return
    if (this.gpuLastAttempt > 0 && now - this.gpuLastAttempt < this.cfg.gpuIntervalMs) return
    this.gpuLastAttempt = now
    this.gpuPending = true
    runNvidiaSmi(this.cfg)
      .then((result) => {
        const at = Date.now()
        if (result.gpus && result.gpus.length) {
          this.gpuData = {
            at,
            gpus: result.gpus,
            driverVersion: result.driverVersion || null,
          }
          this.gpuError = null
          this.gpuRetryAt = 0
        } else {
          const error = result.error || 'failed'
          this.gpuError = error
          const slowRetry = ['unavailable', 'no-gpu', 'driver', 'permission'].includes(error)
          this.gpuRetryAt =
            at + (slowRetry ? 60000 : Math.max(10000, Math.round(this.cfg.gpuIntervalMs * 3)))
        }
      })
      .catch(() => {
        const at = Date.now()
        this.gpuError = 'failed'
        this.gpuRetryAt = at + Math.max(10000, Math.round(this.cfg.gpuIntervalMs * 3))
      })
      .finally(() => {
        this.gpuPending = false
      })
  }

  buildSnapshot(raw, prev, elapsedMs, now) {
    const th = this.cfg.thresholds
    const sec = Math.max(0.001, elapsedMs / 1000)

    const diskByPath = new Map()
    for (const disk of raw.disks) {
      if (disk.devicePath) diskByPath.set(disk.devicePath, disk.name)
    }
    const cpuSensors = []
    const diskTemps = new Map()
    const otherTemps = []
    for (const temp of raw.hwmonTemps) {
      if (CPU_CHIP_RE.test(temp.chip)) {
        cpuSensors.push({ chip: temp.chip, label: temp.label, valueC: temp.valueC })
      } else if (temp.devicePath && diskByPath.has(temp.devicePath)) {
        const name = diskByPath.get(temp.devicePath)
        if (!diskTemps.has(name)) diskTemps.set(name, [])
        diskTemps.get(name).push({ chip: temp.chip, label: temp.label, valueC: temp.valueC })
      } else {
        otherTemps.push({ chip: temp.chip, label: temp.label, valueC: temp.valueC })
      }
    }
    const cpuTempC = cpuSensors.length
      ? Math.max(...cpuSensors.map((sensor) => sensor.valueC))
      : null

    // CPU usage and per-core load
    let cpuUsageRaw = null
    let cpuBreakdown = {
      userPct: null,
      systemPct: null,
      iowaitPct: null,
      stealPct: null,
      idlePct: null,
    }
    let coreUsage = null
    const curCpu = raw.cpu
    const oldCpu = prev.cpu
    if (curCpu && oldCpu) {
      const aggDelta = deltaCounters(curCpu.agg, oldCpu.agg)
      if (aggDelta.total > 0) {
        const idlePct = (aggDelta.idle / aggDelta.total) * 100
        const iowaitPct = (aggDelta.iowait / aggDelta.total) * 100
        cpuUsageRaw = clamp(100 - idlePct - iowaitPct, 0, 100)
        cpuBreakdown = {
          userPct: round(clamp(((aggDelta.user + aggDelta.nice) / aggDelta.total) * 100, 0, 100), 1),
          systemPct: round(
            clamp(((aggDelta.system + aggDelta.irq + aggDelta.softirq) / aggDelta.total) * 100, 0, 100),
            1,
          ),
          iowaitPct: round(clamp(iowaitPct, 0, 100), 1),
          stealPct: round(clamp((aggDelta.steal / aggDelta.total) * 100, 0, 100), 1),
          idlePct: round(clamp(idlePct, 0, 100), 1),
        }
        const oldCores = new Map(oldCpu.cores.map((core) => [core.id, core]))
        coreUsage = curCpu.cores.map((core) => {
          const previous = oldCores.get(core.id)
          if (!previous) return { id: core.id, usagePct: null }
          const d = deltaCounters(core, previous)
          if (!(d.total > 0)) return { id: core.id, usagePct: null }
          return {
            id: core.id,
            usagePct: round(clamp(100 - ((d.idle + d.iowait) / d.total) * 100, 0, 100), 1),
          }
        })
      }
    }
    const cpuLoad = raw.load
      ? {
          load1: round(raw.load.load1, 2),
          load5: round(raw.load.load5, 2),
          load15: round(raw.load.load15, 2),
          running: raw.load.running,
          processes: raw.load.processes,
        }
      : { load1: null, load5: null, load15: null, running: null, processes: null }
    const cpuTempStatus = statusFrom(cpuTempC, th.cpuTemp)
    const cpuStatus = combineStatus([
      statusFrom(cpuUsageRaw, th.cpuUsage),
      cpuTempStatus,
    ])
    const cpuReasons = sortReasons([
      thresholdReason(cpuUsageRaw, th.cpuUsage, 'cpu.usage', { unit: 'pct' }),
      thresholdReason(cpuTempC, th.cpuTemp, 'cpu.temp', { unit: 'c' }),
    ])
    const cpu = {
      usagePct: round(cpuUsageRaw, 1),
      ...cpuBreakdown,
      cores: coreUsage || [],
      coreCount: this.hostInfo?.cores || curCpu?.cores?.length || 0,
      freqMHz: raw.freqMHz,
      load: cpuLoad,
      temperatureC: cpuTempC,
      tempStatus: cpuTempStatus,
      sensors: cpuSensors,
      psi: raw.psi?.cpu || null,
      status: cpuStatus,
      reasons: cpuReasons,
      incomplete: hasIncompleteData(cpuReasons),
    }

    // Memory and swap
    const mi = raw.meminfo || {}
    const memTotal = mi.MemTotal ?? 0
    const memAvailable =
      mi.MemAvailable ?? (mi.MemFree ?? 0) + (mi.Buffers ?? 0) + (mi.Cached ?? 0)
    const memUsed = Math.max(0, memTotal - memAvailable)
    const memUsageRaw = memTotal > 0 ? (memUsed / memTotal) * 100 : null
    const swapTotal = mi.SwapTotal ?? 0
    const swapFree = mi.SwapFree ?? 0
    const swapUsed = Math.max(0, swapTotal - swapFree)
    const swapUsageRaw = swapTotal > 0 ? (swapUsed / swapTotal) * 100 : null
    let swapInBps = null
    let swapOutBps = null
    if (prev.vmstat && raw.vmstat) {
      const dIn = Math.max(0, (raw.vmstat.pswpin ?? 0) - (prev.vmstat.pswpin ?? 0))
      const dOut = Math.max(0, (raw.vmstat.pswpout ?? 0) - (prev.vmstat.pswpout ?? 0))
      swapInBps = Math.round((dIn * PAGE_SIZE) / sec)
      swapOutBps = Math.round((dOut * PAGE_SIZE) / sec)
    }
    const cachedBytes = Math.max(
      0,
      (mi.Cached ?? 0) + (mi.SReclaimable ?? 0) - (mi.Shmem ?? 0),
    )
    const memoryReasons = sortReasons([
      thresholdReason(memUsageRaw, th.memoryUsage, 'mem.usage', { unit: 'pct' }),
      swapTotal > 0
        ? thresholdReason(swapUsageRaw, th.swapUsage, 'mem.swap', { unit: 'pct' })
        : null,
    ])
    const memory = {
      totalBytes: memTotal,
      usedBytes: memUsed,
      availableBytes: memAvailable,
      freeBytes: mi.MemFree ?? 0,
      cachedBytes,
      buffersBytes: mi.Buffers ?? 0,
      usagePct: round(memUsageRaw, 1),
      swapTotalBytes: swapTotal,
      swapUsedBytes: swapUsed,
      swapFreeBytes: swapFree,
      swapUsagePct: round(swapUsageRaw, 1),
      swapInBps,
      swapOutBps,
      psi: raw.psi?.memory || null,
      status: combineStatus([
        statusFrom(memUsageRaw, th.memoryUsage),
        swapTotal > 0 ? statusFrom(swapUsageRaw, th.swapUsage) : null,
      ]),
      reasons: memoryReasons,
      incomplete: hasIncompleteData(memoryReasons),
    }

    // Disks: usage, temperature, I/O
    const mountsByDisk = new Map()
    for (const mount of raw.mounts) {
      if (!mountsByDisk.has(mount.parent)) mountsByDisk.set(mount.parent, [])
      mountsByDisk.get(mount.parent).push({
        device: mount.device,
        mountPoint: mount.mountPoint,
        fsType: mount.fsType,
        totalBytes: mount.totalBytes,
        usedBytes: mount.usedBytes,
        availBytes: mount.availBytes,
        usagePct: mount.usagePct,
      })
    }
    const disks = raw.disks.map((disk) => {
      const mounts = mountsByDisk.get(disk.name) || []
      const usageValues = mounts
        .map((m) => m.usagePct)
        .filter((v) => v != null && Number.isFinite(v))
      const usagePct = usageValues.length ? Math.max(...usageValues) : null
      const usageStatus = statusFrom(usagePct, th.diskUsage)
      const usageMount =
        usagePct == null
          ? null
          : mounts.find((m) => m.usagePct != null && m.usagePct === usagePct) || null
      const io = computeDiskIo(
        raw.diskstats.get(disk.name),
        prev.diskstats?.get(disk.name),
        elapsedMs,
      )
      const ioStatus = io
        ? combineStatus([
            statusFrom(io.utilPct, th.diskUtil),
            statusFrom(io.awaitMs, th.diskAwaitMs),
          ])
        : 'unknown'
      const hwList = (diskTemps.get(disk.name) || []).slice().sort((a, b) => b.valueC - a.valueC)
      const hwMax = hwList.length ? hwList[0].valueC : null
      const cache = this.smartCache.get(disk.name)
      let temp
      if (this.cfg.diskTemperature === 'off') {
        temp = {
          valueC: null,
          status: 'unknown',
          source: null,
          error: 'disabled',
          pending: false,
          updatedAt: null,
          sensors: [],
        }
      } else if (this.cfg.diskTemperature === 'hwmon') {
        temp = {
          valueC: hwMax,
          status: statusFrom(hwMax, th.diskTemp),
          source: hwMax != null ? 'hwmon' : null,
          error: hwMax != null ? null : 'unavailable',
          pending: false,
          updatedAt: null,
          sensors: hwList,
        }
      } else if (this.cfg.diskTemperature === 'auto' && hwMax != null) {
        temp = {
          valueC: hwMax,
          status: statusFrom(hwMax, th.diskTemp),
          source: 'hwmon',
          error: null,
          pending: false,
          updatedAt: null,
          sensors: hwList,
        }
      } else {
        const valueC = cache ? cache.valueC : null
        temp = {
          valueC,
          status: statusFrom(valueC, th.diskTemp),
          source: 'smartctl',
          error: cache ? cache.error || null : null,
          pending: !cache && this.smartPending,
          updatedAt: cache ? cache.updatedAt : null,
          sensors: hwList,
        }
      }
      const healthFailed = cache?.health === 'failed'
      const status = combineStatus([
        usageStatus,
        temp.status,
        ioStatus,
        healthFailed ? 'crit' : null,
      ])
      const diskReasons = sortReasons([
        thresholdReason(usagePct, th.diskUsage, 'disk.usage', {
          target: usageMount ? usageMount.mountPoint : disk.name,
          unit: 'pct',
          unknown: mounts.length > 0,
        }),
        this.cfg.diskTemperature === 'off'
          ? null
          : thresholdReason(temp.valueC, th.diskTemp, 'disk.temp', {
              target: disk.name,
              unit: 'c',
              detail: temp.pending ? 'checking' : temp.error || 'no-data',
              transient: temp.pending && temp.valueC == null,
            }),
        io
          ? thresholdReason(io.awaitMs, th.diskAwaitMs, 'disk.await', {
              target: disk.name,
              unit: 'ms',
              unknown: false,
            })
          : null,
        io
          ? thresholdReason(io.utilPct, th.diskUtil, 'disk.util', {
              target: disk.name,
              unit: 'pct',
              unknown: false,
            })
          : null,
        !io
          ? makeReason('unknown', 'disk.io', { target: disk.name })
          : io.awaitMs == null && io.utilPct == null
            ? makeReason('unknown', 'disk.io', { target: disk.name, transient: true })
            : null,
        healthFailed ? makeReason('crit', 'disk.health', { target: disk.name }) : null,
      ])
      if (status === 'unknown' && diskReasons.length === 0) {
        diskReasons.push(makeReason('unknown', 'disk.data', { target: disk.name }))
      }
      return {
        name: disk.name,
        type: disk.type,
        model: disk.model || cache?.model || null,
        serial: cache?.serial || null,
        health: cache?.health || null,
        sizeBytes: disk.sizeBytes,
        rotational: disk.rotational,
        usagePct,
        mounts,
        io,
        temperatureC: temp.valueC,
        temperature: temp,
        status,
        reasons: diskReasons,
        incomplete: hasIncompleteData(diskReasons),
      }
    })

    // Network interface rates and utilization
    const interfaces = raw.netNames.map((name) => {
      const info = raw.netDetails.get(name) || {
        state: 'unknown',
        carrier: null,
        speedMbps: null,
        mtu: null,
        mac: null,
      }
      const cur = raw.netdev.get(name)
      const old = prev.netdev?.get(name)
      let rxBps = null
      let txBps = null
      let rxPps = null
      let txPps = null
      let errorRate = null
      if (cur && old) {
        const d = (a, b) => Math.max(0, (a ?? 0) - (b ?? 0))
        const dRx = d(cur.rxBytes, old.rxBytes)
        const dTx = d(cur.txBytes, old.txBytes)
        const dRxPk = d(cur.rxPackets, old.rxPackets)
        const dTxPk = d(cur.txPackets, old.txPackets)
        const dErrors =
          d(cur.rxErrors, old.rxErrors) +
          d(cur.txErrors, old.txErrors) +
          d(cur.rxDrops, old.rxDrops) +
          d(cur.txDrops, old.txDrops)
        rxBps = Math.round(dRx / sec)
        txBps = Math.round(dTx / sec)
        rxPps = round(dRxPk / sec, 1)
        txPps = round(dTxPk / sec, 1)
        errorRate = round(dErrors / sec, 2)
      }
      const speedMbps = info.speedMbps
      let utilPct = null
      if (speedMbps && rxBps != null && txBps != null && speedMbps > 0) {
        const peak = Math.max(rxBps, txBps)
        utilPct = round(clamp((peak * 8 * 100) / (speedMbps * 1e6), 0, 100), 1)
      }
      let baseStatus = 'ok'
      const isDown =
        info.state === 'down' ||
        info.state === 'lowerlayerdown' ||
        info.state === 'dormant' ||
        info.state === 'notpresent' ||
        info.carrier === 0
      if (isDown) {
        baseStatus = 'warn'
      }
      const status = combineStatus([
        baseStatus,
        statusFrom(utilPct, th.netUtil),
        errorRate != null && errorRate > 0 ? 'warn' : null,
      ])
      const ifaceReasons = sortReasons([
        isDown ? makeReason('warn', 'net.down', { target: name }) : null,
        !isDown && (info.state === 'unknown' || info.state == null)
          ? makeReason('unknown', 'net.state', { target: name })
          : null,
        thresholdReason(utilPct, th.netUtil, 'net.util', {
          target: name,
          unit: 'pct',
          unknown: false,
        }),
        !isDown && utilPct == null
          ? makeReason('unknown', 'net.util', {
              target: name,
              detail: speedMbps ? 'no-rates' : 'no-speed',
              transient: Boolean(speedMbps && !old),
            })
          : null,
        errorRate != null && errorRate > 0
          ? makeReason('warn', 'net.errors', { target: name, value: errorRate, unit: 'perSec' })
          : null,
      ])
      if (status === 'unknown' && ifaceReasons.length === 0) {
        ifaceReasons.push(makeReason('unknown', 'net.state', { target: name }))
      }
      return {
        name,
        state: info.state,
        carrier: info.carrier,
        speedMbps,
        mtu: info.mtu,
        mac: info.mac,
        addresses: raw.netAddrs.get(name) || [],
        rxBps,
        txBps,
        rxPps,
        txPps,
        rxBytes: cur?.rxBytes ?? null,
        txBytes: cur?.txBytes ?? null,
        rxErrors: cur?.rxErrors ?? null,
        txErrors: cur?.txErrors ?? null,
        rxDrops: cur?.rxDrops ?? null,
        txDrops: cur?.txDrops ?? null,
        errorRate,
        utilPct,
        status,
        reasons: ifaceReasons,
        incomplete: hasIncompleteData(ifaceReasons),
      }
    })
    const netTotals = {
      rxBps: interfaces.some((i) => i.rxBps != null)
        ? interfaces.reduce((sum, i) => sum + (i.rxBps || 0), 0)
        : null,
      txBps: interfaces.some((i) => i.txBps != null)
        ? interfaces.reduce((sum, i) => sum + (i.txBps || 0), 0)
        : null,
    }
    const networkReasons = interfaces.length
      ? flattenReasons(interfaces.map((i) => i.reasons))
      : [makeReason('unknown', 'net.empty', {})]
    const network = {
      interfaces,
      totals: netTotals,
      psi: raw.psi?.io || null,
      status: interfaces.length
        ? combineStatus(interfaces.map((i) => i.status))
        : 'unknown',
      reasons: networkReasons,
      incomplete: interfaces.length
        ? interfaces.some((i) => i.incomplete)
        : true,
    }

    // GPUs reported by nvidia-smi (asynchronously sampled and cached)
    let gpus = []
    if (this.cfg.gpuEnabled && this.gpuData && Array.isArray(this.gpuData.gpus)) {
      gpus = this.gpuData.gpus.map((gpuInfo) => {
        const target = 'GPU ' + (gpuInfo.index != null ? gpuInfo.index : 0)
        const usageStatus = statusFrom(gpuInfo.usage?.gpuPct, th.gpuUsage)
        const memoryStatus = statusFrom(gpuInfo.memory?.usagePct, th.gpuMemoryUsage)
        const tempStatus = statusFrom(gpuInfo.temperatureC, th.gpuTemp)
        const recoveryAction = gpuInfo.recoveryAction
        const recoveryStatus =
          recoveryAction &&
          !/^(none|n\/a|no action required|no action needed)$/i.test(recoveryAction)
            ? 'warn'
            : null
        const gpuReasons = sortReasons([
          thresholdReason(gpuInfo.usage?.gpuPct, th.gpuUsage, 'gpu.usage', {
            target,
            unit: 'pct',
          }),
          thresholdReason(gpuInfo.memory?.usagePct, th.gpuMemoryUsage, 'gpu.memory', {
            target,
            unit: 'pct',
          }),
          thresholdReason(gpuInfo.temperatureC, th.gpuTemp, 'gpu.temp', {
            target,
            unit: 'c',
          }),
          recoveryStatus
            ? makeReason('warn', 'gpu.recovery', { target, detail: recoveryAction })
            : null,
        ])
        return {
          ...gpuInfo,
          usageStatus,
          memoryStatus,
          tempStatus,
          status: combineStatus([usageStatus, memoryStatus, tempStatus, recoveryStatus]),
          updatedAt: this.gpuData.at,
          reasons: gpuReasons,
          incomplete: hasIncompleteData(gpuReasons),
        }
      })
    }
    const gpuProcesses = []
    for (const gpuInfo of gpus) {
      for (const proc of gpuInfo.load?.processes || []) {
        gpuProcesses.push({ ...proc, gpuIndex: gpuInfo.index })
      }
    }
    const gpuMemoryTotals = gpus.map((g) => g.memory?.totalBytes).filter((v) => v != null)
    const gpuMemoryUsed = gpus.map((g) => g.memory?.usedBytes).filter((v) => v != null)
    const gpuMemoryFree = gpus.map((g) => g.memory?.freeBytes).filter((v) => v != null)
    const gpuMemTotalBytes =
      gpus.length > 0 && gpuMemoryTotals.length === gpus.length
        ? gpuMemoryTotals.reduce((a, b) => a + b, 0)
        : null
    const gpuMemUsedBytes =
      gpus.length > 0 && gpuMemoryUsed.length === gpus.length
        ? gpuMemoryUsed.reduce((a, b) => a + b, 0)
        : null
    const gpuMemFreeBytes =
      gpus.length > 0 && gpuMemoryFree.length === gpus.length
        ? gpuMemoryFree.reduce((a, b) => a + b, 0)
        : null
    const gpuMemUsagePct =
      gpuMemTotalBytes != null && gpuMemTotalBytes > 0 && gpuMemUsedBytes != null
        ? round(clamp((gpuMemUsedBytes / gpuMemTotalBytes) * 100, 0, 100), 1)
        : null
    const maxOf = (items, getter) => {
      const values = items.map(getter).filter((v) => v != null && Number.isFinite(v))
      return values.length ? Math.max(...values) : null
    }
    const sumKnown = (items, getter) => {
      const values = items.map(getter).filter((v) => v != null && Number.isFinite(v))
      return values.length ? values.reduce((a, b) => a + b, 0) : null
    }
    const gpuPending = Boolean(this.gpuPending && !gpus.length)
    const gpuReasons = !this.cfg.gpuEnabled
      ? []
      : gpus.length
        ? flattenReasons(gpus.map((item) => item.reasons))
        : gpuPending
          ? [makeReason('unknown', 'gpu.pending', { transient: true })]
          : [makeReason('unknown', 'gpu.error', { detail: this.gpuError || 'no-gpu' })]
    const gpu = {
      enabled: this.cfg.gpuEnabled,
      available: gpus.length > 0,
      count: gpus.length,
      vendor: gpus.length ? 'nvidia' : null,
      updatedAt: this.gpuData?.at ?? null,
      error: this.gpuError || null,
      pending: gpuPending,
      driverVersion: this.gpuData?.driverVersion || null,
      name: gpus.length === 1 ? gpus[0].name : gpus.length > 1 ? `${gpus.length} × ${gpus[0].name}` : null,
      usagePct: maxOf(gpus, (g) => g.usage?.gpuPct),
      memory: {
        totalBytes: gpuMemTotalBytes,
        usedBytes: gpuMemUsedBytes,
        freeBytes: gpuMemFreeBytes,
        usagePct: gpuMemUsagePct,
      },
      io: {
        memoryUtilPct: maxOf(gpus, (g) => g.io?.memoryUtilPct),
        pcieRxBps: sumKnown(gpus, (g) => g.io?.pcieRxBps),
        pcieTxBps: sumKnown(gpus, (g) => g.io?.pcieTxBps),
      },
      load: {
        processCount: gpuProcesses.length,
        processMemoryBytes: gpuProcesses.length
          ? gpuProcesses.reduce((sum, p) => sum + (p.memoryBytes || 0), 0)
          : 0,
        processes: gpuProcesses,
        encoderPct: maxOf(gpus, (g) => g.usage?.encoderPct),
        decoderPct: maxOf(gpus, (g) => g.usage?.decoderPct),
        jpegPct: maxOf(gpus, (g) => g.usage?.jpegPct),
        ofaPct: maxOf(gpus, (g) => g.usage?.ofaPct),
      },
      temperatureC: maxOf(gpus, (g) => g.temperatureC),
      memoryTemperatureC: maxOf(gpus, (g) => g.memoryTemperatureC),
      powerDrawW: sumKnown(gpus, (g) => g.powerDrawW),
      powerLimitW: sumKnown(gpus, (g) => g.powerLimitW),
      fanPct: maxOf(gpus, (g) => g.fanPct),
      pstate: gpus.length ? gpus[0].pstate : null,
      status: gpus.length ? combineStatus(gpus.map((g) => g.status)) : 'unknown',
      reasons: gpuReasons,
      incomplete: hasIncompleteData(gpuReasons),
    }

    // History point
    const diskReadBps = disks.reduce((sum, d) => sum + (d.io?.readBps || 0), 0)
    const diskWriteBps = disks.reduce((sum, d) => sum + (d.io?.writeBps || 0), 0)
    const diskUtilMaxValues = disks
      .map((d) => d.io?.utilPct)
      .filter((v) => v != null && Number.isFinite(v))
    const diskTempValues = disks
      .map((d) => d.temperatureC)
      .filter((v) => v != null && Number.isFinite(v))
    const point = {
      t: now,
      cpu: cpu.usagePct,
      mem: memory.usagePct,
      temp: cpu.temperatureC,
      diskTemp: diskTempValues.length ? Math.max(...diskTempValues) : null,
      load1: cpu.load.load1,
      netRx: netTotals.rxBps,
      netTx: netTotals.txBps,
      diskRead: diskReadBps,
      diskWrite: diskWriteBps,
      diskUtil: diskUtilMaxValues.length ? Math.max(...diskUtilMaxValues) : null,
      gpu: gpu.usagePct,
      gpuMem: gpu.memory.usagePct,
      gpuTemp: gpu.temperatureC,
      gpuRx: gpu.io.pcieRxBps,
      gpuTx: gpu.io.pcieTxBps,
    }
    this.history.push(point)
    while (this.history.length > this.cfg.historyPoints) this.history.shift()

    const overallStatus = combineStatus([
      cpu.status,
      memory.status,
      ...disks.map((d) => d.status),
      network.status,
      this.cfg.gpuEnabled ? gpu.status : null,
      ...gpus.map((g) => g.status),
    ])
    const overallReasons = flattenReasons([
      cpu.reasons,
      memory.reasons,
      ...disks.map((d) => d.reasons),
      network.reasons,
      this.cfg.gpuEnabled ? gpu.reasons : null,
    ])
    const overallIncomplete = Boolean(
      cpu.incomplete ||
        memory.incomplete ||
        disks.some((d) => d.incomplete) ||
        network.incomplete ||
        (this.cfg.gpuEnabled && gpu.incomplete),
    )

    return {
      ready: true,
      generatedAt: now,
      host: {
        ...this.hostInfo,
        uptimeSec: raw.uptimeSec,
        bootAt: now - raw.uptimeSec * 1000,
      },
      ui: this.uiConfig(),
      intervalMs: this.cfg.intervalMs,
      historyWindowSec: this.historyWindowSec(),
      cpu,
      memory,
      disks,
      network,
      gpus,
      gpu,
      otherTemps,
      overallStatus,
      overallReasons,
      incomplete: overallIncomplete,
      thresholds: th,
    }
  }

  getSnapshot() {
    if (!this.snapshot) {
      return {
        ok: true,
        data: {
          ready: false,
          generatedAt: Date.now(),
          host: this.hostInfo || {
            hostname: os.hostname(),
            osName: readOsName(),
            kernel: os.release(),
            platform: os.platform(),
            arch: os.arch(),
            cpuModel: readCpuModel(),
            cores: os.cpus()?.length || 0,
            uptimeSec: Math.round(os.uptime()),
            bootAt: Date.now() - Math.round(os.uptime()) * 1000,
          },
          ui: this.uiConfig(),
          intervalMs: this.cfg.intervalMs,
          historyWindowSec: this.historyWindowSec(),
        },
      }
    }
    return { ok: true, data: this.snapshot }
  }

  getHistory(seconds) {
    const maxWindow = Math.max(60, Math.floor((this.cfg.intervalMs * this.cfg.historyPoints) / 1000))
    const windowSec = clamp(Math.round(seconds || this.historyWindowSec()), 1, maxWindow)
    const cutoff = Date.now() - windowSec * 1000
    const points = this.history.filter((point) => point.t >= cutoff)
    return {
      ok: true,
      data: {
        points,
        intervalMs: this.cfg.intervalMs,
        historyPoints: this.cfg.historyPoints,
        historyWindowSec: this.historyWindowSec(),
        windowSec,
      },
    }
  }
}

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}

export function apply(ctx, config) {
  const monitor = new HostMonitor(config)

  ctx.effect(() => {
    monitor.start()
    return () => monitor.stop()
  })

  ctx.inject(['webServer'], (scoped) => {
    const snapshotRoute = scoped.webServer.register({
      kind: 'exact',
      path: '/host-monitor/api/snapshot',
      resource: () => jsonResponse(monitor.getSnapshot()),
    })
    const historyRoute = scoped.webServer.register({
      kind: 'exact',
      path: '/host-monitor/api/history',
      resource: (request) => {
        try {
          const url = new URL(request.url)
          const seconds = Number(url.searchParams.get('seconds') || 0)
          return jsonResponse(monitor.getHistory(Number.isFinite(seconds) ? seconds : 0))
        } catch {
          return jsonResponse({ ok: false, error: 'bad-request' }, 400)
        }
      },
    })
    return () => {
      snapshotRoute?.()
      historyRoute?.()
    }
  })
}

export const internals = { normalizeConfig, HostMonitor, parseNvidiaSmi }
