window.__ModuleLoader__.load({
  id: 'dsh-host-monitor',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useRef } = React

    const SNAPSHOT_URL = '/host-monitor/api/snapshot'
    const HISTORY_URL = '/host-monitor/api/history'

    const DICT = {
      ru: {
        'menu.title': 'DSH-host monitor',
        'panel.title': 'Мониторинг хоста',
        'page.title': 'Мониторинг хоста',
        loading: 'Загрузка показателей…',
        loadingShort: 'Загрузка…',
        'error.title': 'Не удалось получить данные',
        'error.auth': 'Сессия истекла. Обновите страницу и войдите снова.',
        'error.timeout': 'Превышено время ожидания ответа.',
        'error.network': 'Нет связи с сервером мониторинга.',
        'error.stale': 'Показаны последние полученные данные.',
        retry: 'Повторить',
        pause: 'Пауза',
        resume: 'Продолжить',
        refresh: 'Обновить',
        paused: 'Пауза',
        updated: 'Обновлено',
        every: 'каждые {s} с',
        historyFor: 'История за {m} мин',
        readonlyNote: 'Только чтение: данные собираются из /proc, /sys и smartctl и не сохраняются на диск.',
        'status.ok': 'Норма',
        'status.warn': 'Внимание',
        'status.crit': 'Критично',
        'status.unknown': 'Нет данных',
        overall: 'Состояние',
        'status.partial': 'часть данных недоступна',
        'status.okHint': 'Все известные показатели в пределах порогов.',
        'reasons.title': 'Подробности состояния',
        'reasons.open': 'Показать причины',
        'reasons.more': 'ещё {n}',
        'reasons.noRates': 'нет интервала для расчёта',
        'reason.threshold.warn': '{metric} — {value}, выше порога {limit}',
        'reason.threshold.crit': '{metric} — {value}, выше критического порога {limit}',
        'reason.noData': '{metric} — нет данных',
        'reason.noDataDetail': '{metric} — нет данных: {detail}',
        'reason.metric.cpu.usage': 'Загрузка CPU',
        'reason.metric.cpu.temp': 'Температура CPU',
        'reason.metric.mem.usage': 'Использование памяти',
        'reason.metric.mem.swap': 'Использование swap',
        'reason.metric.disk.usage': 'Заполнение',
        'reason.metric.disk.temp': 'Температура',
        'reason.metric.disk.await': 'Задержка ввода-вывода',
        'reason.metric.disk.util': 'Активность диска',
        'reason.metric.net.util': 'Загрузка канала',
        'reason.metric.gpu.usage': 'Загрузка',
        'reason.metric.gpu.memory': 'Видеопамять',
        'reason.metric.gpu.temp': 'Температура',
        'reason.disk.health': 'SMART {target} — сбой',
        'reason.disk.io': 'Ввод-вывод {target} — нет данных',
        'reason.disk.data': 'Диск {target} — нет данных',
        'reason.net.down': 'Интерфейс {target} не активен',
        'reason.net.state': 'Состояние интерфейса {target} неизвестно',
        'reason.net.empty': 'Сетевые интерфейсы не найдены',
        'reason.net.errors': 'Ошибки/дропы {target} — {value}',
        'reason.gpu.pending': 'Проверка GPU…',
        'reason.gpu.recovery': '{target}: рекомендуется восстановление — {detail}',
        'reason.gpu.data': 'Данные GPU недоступны',
        'cpu.title': 'Процессор',
        'cpu.usage': 'Загрузка',
        'cpu.temp': 'Температура',
        'cpu.load': 'Load average',
        'cpu.loadHint': '1 / 5 / 15 мин',
        'cpu.freq': 'Частота',
        'cpu.cores': 'Ядра',
        'cpu.breakdown': 'Распределение',
        'cpu.user': 'user',
        'cpu.system': 'system',
        'cpu.iowait': 'iowait',
        'cpu.steal': 'steal',
        'cpu.idle': 'idle',
        'cpu.perCore': 'По ядрам',
        'mem.title': 'Память',
        'mem.used': 'Использовано',
        'mem.avail': 'Доступно',
        'mem.cache': 'Кэш',
        'mem.free': 'Свободно',
        'mem.of': 'из {v}',
        'mem.swap': 'Swap',
        'mem.swapNone': 'Swap не настроен',
        'mem.swapIn': 'Подкачка в',
        'mem.swapOut': 'Подкачка из',
        'disks.title': 'Диски',
        'disks.count': 'Накопителей: {n}',
        'net.count': 'Интерфейсов: {n}',
        'disks.empty': 'Накопители не найдены',
        'disks.type.nvme': 'NVMe',
        'disks.type.hdd': 'HDD',
        'disks.type.ssd': 'SSD',
        'disks.type.disk': 'Диск',
        'disks.temp': 'Температура',
        'disks.mounts': 'Тома',
        'disks.noMounts': 'Нет смонтированных томов',
        'disks.read': 'Чтение',
        'disks.write': 'Запись',
        'disks.iops': 'IOPS',
        'disks.iopsHint': 'чтение / запись',
        'disks.await': 'Задержка',
        'disks.util': 'Активность',
        'disks.health.failed': 'SMART: сбой',
        'disks.temp.checking': 'проверка…',
        'disks.temp.error.disabled': 'отключено',
        'disks.temp.error.unavailable': 'smartctl недоступен',
        'disks.temp.error.permission': 'нужны права (sudo)',
        'disks.temp.error.standby': 'диск в standby',
        'disks.temp.error.timeout': 'таймаут smartctl',
        'disks.temp.error.failed': 'ошибка smartctl',
        'disks.temp.error.no-temperature': 'нет датчика',
        'disks.temp.error.no-data': 'нет данных',
        'net.title': 'Сеть',
        'net.empty': 'Сетевые интерфейсы не найдены',
        'net.state.up': 'активен',
        'net.state.down': 'неактивен',
        'net.state.unknown': 'состояние неизвестно',
        'net.speed': 'Скорость',
        'net.mtu': 'MTU',
        'net.rx': 'Приём',
        'net.tx': 'Передача',
        'net.total': 'всего',
        'net.util': 'Загрузка канала',
        'net.errors': 'Ошибки / дропы',
        'net.noSpeed': 'скорость неизвестна',
        'net.noAddress': 'нет адреса',
        'gpu.title': 'GPU',
        'gpu.count': 'GPU: {n}',
        'gpu.usage': 'Загрузка',
        'gpu.memory': 'Видеопамять',
        'gpu.memoryUsed': 'Использовано',
        'gpu.memoryFree': 'Свободно',
        'gpu.io': 'Ввод-вывод',
        'gpu.pcie': 'PCIe',
        'gpu.pcieRx': 'PCIe RX',
        'gpu.pcieTx': 'PCIe TX',
        'gpu.memUtil': 'Шина памяти',
        'gpu.load': 'Нагрузка',
        'gpu.processes': 'Процессы: {n}',
        'gpu.noProcesses': 'Нет активных процессов',
        'gpu.procMem': 'Память процесса',
        'gpu.temp': 'Температура',
        'gpu.memTemp': 'Температура памяти',
        'gpu.power': 'Питание',
        'gpu.fan': 'Вентилятор',
        'gpu.pstate': 'P-state',
        'gpu.clock': 'Частота',
        'gpu.encoder': 'Кодер',
        'gpu.decoder': 'Декодер',
        'gpu.driver': 'Драйвер',
        'gpu.pciBus': 'Шина',
        'gpu.process': 'Процесс',
        'gpu.checking': 'Проверка GPU…',
        'gpu.disabled': 'Сбор данных о GPU отключён',
        'gpu.notFound': 'GPU NVIDIA не обнаружены',
        'gpu.error.unavailable': 'nvidia-smi недоступен',
        'gpu.error.no-gpu': 'GPU NVIDIA не обнаружены',
        'gpu.error.driver': 'Драйвер NVIDIA недоступен',
        'gpu.error.permission': 'Нет доступа к nvidia-smi',
        'gpu.error.timeout': 'nvidia-smi не ответил вовремя',
        'gpu.error.failed': 'Ошибка nvidia-smi',
        'hist.title': 'Динамика',
        'hist.cpuMem': 'CPU и память',
        'hist.gpu': 'GPU: загрузка и видеопамять',
        'hist.gpuIo': 'GPU: PCIe',
        'hist.temp': 'Температура',
        'hist.net': 'Сеть',
        'hist.disk': 'Диски',
        'chart.cpu': 'CPU',
        'chart.mem': 'Память',
        'chart.cpuTemp': 'CPU',
        'chart.diskTemp': 'Диски',
        'chart.gpu': 'GPU',
        'chart.gpuMem': 'Видеопамять',
        'chart.gpuTemp': 'GPU',
        'chart.gpuRx': 'RX',
        'chart.gpuTx': 'TX',
        'chart.rx': 'RX',
        'chart.tx': 'TX',
        'chart.read': 'Чтение',
        'chart.write': 'Запись',
        'chart.unitTemp': '°C',
        'chart.unitRate': 'МиБ/с',
        noData: 'Нет данных',
        'bar.open': 'Открыть мониторинг хоста',
        'bar.noData': 'нет данных',
        'bar.cpu': 'CPU',
        'bar.ram': 'RAM',
        'bar.gpu': 'GPU',
        'bar.temp': 'Темп',
        'bar.load': 'Load',
        'bar.net': 'Сеть',
        'bar.io': 'Диск',
        'bar.paused': 'пауза',
        'host.cores': 'Ядра: {n}',
        'host.uptime': 'Аптайм: {v}',
        'unit.mhz': 'МГц',
        'unit.ghz': 'ГГц',
        'unit.ms': 'мс',
        'unit.mbps': 'Мбит/с',
        'unit.gbps': 'Гбит/с',
        'unit.perSec': '/с',
        'unit.day': 'д',
        'unit.hour': 'ч',
        'unit.min': 'мин',
        'unit.c': '°C',
        'unit.w': 'Вт',
      },
      en: {
        'menu.title': 'DSH-host monitor',
        'panel.title': 'Host Monitor',
        'page.title': 'Host Monitor',
        loading: 'Loading metrics…',
        loadingShort: 'Loading…',
        'error.title': 'Could not load data',
        'error.auth': 'Session expired. Refresh the page and sign in again.',
        'error.timeout': 'The request timed out.',
        'error.network': 'Cannot reach the monitoring server.',
        'error.stale': 'Showing the last data received.',
        retry: 'Retry',
        pause: 'Pause',
        resume: 'Resume',
        refresh: 'Refresh',
        paused: 'Paused',
        updated: 'Updated',
        every: 'every {s} s',
        historyFor: 'History for {m} min',
        readonlyNote: 'Read-only: metrics are collected from /proc, /sys and smartctl and are not written to disk.',
        'status.ok': 'OK',
        'status.warn': 'Warning',
        'status.crit': 'Critical',
        'status.unknown': 'No data',
        overall: 'Status',
        'status.partial': 'some data unavailable',
        'status.okHint': 'All known metrics are within thresholds.',
        'reasons.title': 'Status details',
        'reasons.open': 'Show reasons',
        'reasons.more': '{n} more',
        'reasons.noRates': 'no interval to calculate',
        'reason.threshold.warn': '{metric}: {value}, above warning threshold {limit}',
        'reason.threshold.crit': '{metric}: {value}, above critical threshold {limit}',
        'reason.noData': '{metric}: no data',
        'reason.noDataDetail': '{metric}: no data ({detail})',
        'reason.metric.cpu.usage': 'CPU usage',
        'reason.metric.cpu.temp': 'CPU temperature',
        'reason.metric.mem.usage': 'Memory usage',
        'reason.metric.mem.swap': 'Swap usage',
        'reason.metric.disk.usage': 'Usage',
        'reason.metric.disk.temp': 'Temperature',
        'reason.metric.disk.await': 'I/O latency',
        'reason.metric.disk.util': 'Disk activity',
        'reason.metric.net.util': 'Link utilization',
        'reason.metric.gpu.usage': 'Usage',
        'reason.metric.gpu.memory': 'VRAM',
        'reason.metric.gpu.temp': 'Temperature',
        'reason.disk.health': 'SMART {target}: failure',
        'reason.disk.io': 'I/O {target}: no data',
        'reason.disk.data': 'Disk {target}: no data',
        'reason.net.down': 'Interface {target} is down',
        'reason.net.state': 'Interface {target} state is unknown',
        'reason.net.empty': 'No network interfaces found',
        'reason.net.errors': 'Errors/drops {target}: {value}',
        'reason.gpu.pending': 'Checking GPU…',
        'reason.gpu.recovery': '{target}: recovery action recommended — {detail}',
        'reason.gpu.data': 'GPU data unavailable',
        'cpu.title': 'Processor',
        'cpu.usage': 'Usage',
        'cpu.temp': 'Temperature',
        'cpu.load': 'Load average',
        'cpu.loadHint': '1 / 5 / 15 min',
        'cpu.freq': 'Frequency',
        'cpu.cores': 'Cores',
        'cpu.breakdown': 'Breakdown',
        'cpu.user': 'user',
        'cpu.system': 'system',
        'cpu.iowait': 'iowait',
        'cpu.steal': 'steal',
        'cpu.idle': 'idle',
        'cpu.perCore': 'Per core',
        'mem.title': 'Memory',
        'mem.used': 'Used',
        'mem.avail': 'Available',
        'mem.cache': 'Cache',
        'mem.free': 'Free',
        'mem.of': 'of {v}',
        'mem.swap': 'Swap',
        'mem.swapNone': 'Swap is not configured',
        'mem.swapIn': 'Swap in',
        'mem.swapOut': 'Swap out',
        'disks.title': 'Disks',
        'disks.count': 'Disks: {n}',
        'net.count': 'Interfaces: {n}',
        'disks.empty': 'No disks found',
        'disks.type.nvme': 'NVMe',
        'disks.type.hdd': 'HDD',
        'disks.type.ssd': 'SSD',
        'disks.type.disk': 'Disk',
        'disks.temp': 'Temperature',
        'disks.mounts': 'Mounts',
        'disks.noMounts': 'No mounted volumes',
        'disks.read': 'Read',
        'disks.write': 'Write',
        'disks.iops': 'IOPS',
        'disks.iopsHint': 'read / write',
        'disks.await': 'Latency',
        'disks.util': 'Busy',
        'disks.health.failed': 'SMART: failed',
        'disks.temp.checking': 'checking…',
        'disks.temp.error.disabled': 'disabled',
        'disks.temp.error.unavailable': 'smartctl unavailable',
        'disks.temp.error.permission': 'permission required (sudo)',
        'disks.temp.error.standby': 'disk in standby',
        'disks.temp.error.timeout': 'smartctl timed out',
        'disks.temp.error.failed': 'smartctl failed',
        'disks.temp.error.no-temperature': 'no sensor',
        'disks.temp.error.no-data': 'no data',
        'net.title': 'Network',
        'net.empty': 'No network interfaces found',
        'net.state.up': 'up',
        'net.state.down': 'down',
        'net.state.unknown': 'unknown state',
        'net.speed': 'Speed',
        'net.mtu': 'MTU',
        'net.rx': 'RX',
        'net.tx': 'TX',
        'net.total': 'total',
        'net.util': 'Link utilization',
        'net.errors': 'Errors / drops',
        'net.noSpeed': 'unknown speed',
        'net.noAddress': 'no address',
        'gpu.title': 'GPU',
        'gpu.count': 'GPUs: {n}',
        'gpu.usage': 'Usage',
        'gpu.memory': 'Video memory',
        'gpu.memoryUsed': 'Used',
        'gpu.memoryFree': 'Free',
        'gpu.io': 'I/O',
        'gpu.pcie': 'PCIe',
        'gpu.pcieRx': 'PCIe RX',
        'gpu.pcieTx': 'PCIe TX',
        'gpu.memUtil': 'Memory bus',
        'gpu.load': 'Load',
        'gpu.processes': 'Processes: {n}',
        'gpu.noProcesses': 'No active processes',
        'gpu.procMem': 'Process memory',
        'gpu.temp': 'Temperature',
        'gpu.memTemp': 'Memory temperature',
        'gpu.power': 'Power',
        'gpu.fan': 'Fan',
        'gpu.pstate': 'P-state',
        'gpu.clock': 'Clock',
        'gpu.encoder': 'Encoder',
        'gpu.decoder': 'Decoder',
        'gpu.driver': 'Driver',
        'gpu.pciBus': 'Bus',
        'gpu.process': 'Process',
        'gpu.checking': 'Checking GPU…',
        'gpu.disabled': 'GPU monitoring is disabled',
        'gpu.notFound': 'No NVIDIA GPUs found',
        'gpu.error.unavailable': 'nvidia-smi unavailable',
        'gpu.error.no-gpu': 'No NVIDIA GPUs found',
        'gpu.error.driver': 'NVIDIA driver unavailable',
        'gpu.error.permission': 'nvidia-smi permission required',
        'gpu.error.timeout': 'nvidia-smi timed out',
        'gpu.error.failed': 'nvidia-smi failed',
        'hist.title': 'History',
        'hist.cpuMem': 'CPU & memory',
        'hist.gpu': 'GPU: usage & video memory',
        'hist.gpuIo': 'GPU: PCIe',
        'hist.temp': 'Temperature',
        'hist.net': 'Network',
        'hist.disk': 'Disks',
        'chart.cpu': 'CPU',
        'chart.mem': 'Memory',
        'chart.cpuTemp': 'CPU',
        'chart.diskTemp': 'Disks',
        'chart.gpu': 'GPU',
        'chart.gpuMem': 'Video memory',
        'chart.gpuTemp': 'GPU',
        'chart.gpuRx': 'RX',
        'chart.gpuTx': 'TX',
        'chart.rx': 'RX',
        'chart.tx': 'TX',
        'chart.read': 'Read',
        'chart.write': 'Write',
        'chart.unitTemp': '°C',
        'chart.unitRate': 'MiB/s',
        noData: 'No data',
        'bar.open': 'Open host monitor',
        'bar.noData': 'no data',
        'bar.cpu': 'CPU',
        'bar.ram': 'RAM',
        'bar.gpu': 'GPU',
        'bar.temp': 'Temp',
        'bar.load': 'Load',
        'bar.net': 'Net',
        'bar.io': 'Disk',
        'bar.paused': 'paused',
        'host.cores': 'Cores: {n}',
        'host.uptime': 'Uptime: {v}',
        'unit.mhz': 'MHz',
        'unit.ghz': 'GHz',
        'unit.ms': 'ms',
        'unit.mbps': 'Mbps',
        'unit.gbps': 'Gbps',
        'unit.perSec': '/s',
        'unit.day': 'd',
        'unit.hour': 'h',
        'unit.min': 'm',
        'unit.c': '°C',
        'unit.w': 'W',
      },
    }

    function detectLang() {
      if (typeof document === 'undefined') return 'en'
      const raw = String(document.documentElement.lang || navigator.language || 'en').toLowerCase()
      return raw.indexOf('ru') === 0 ? 'ru' : 'en'
    }

    function translate(lang, key, vars) {
      const table = DICT[lang] || DICT.en
      let text = table[key] !== undefined ? table[key] : DICT.en[key] !== undefined ? DICT.en[key] : key
      if (vars) {
        const names = Object.keys(vars)
        for (let i = 0; i < names.length; i += 1) {
          text = text.split('{' + names[i] + '}').join(String(vars[names[i]]))
        }
      }
      return text
    }

    function makeT(lang) {
      return function t(key, vars) {
        return translate(lang, key, vars)
      }
    }

    function useLang() {
      const [lang, setLang] = useState(detectLang)
      useEffect(() => {
        if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return undefined
        const el = document.documentElement
        const observer = new MutationObserver(() => {
          const next = detectLang()
          setLang((prev) => (prev === next ? prev : next))
        })
        observer.observe(el, { attributes: true, attributeFilter: ['lang'] })
        return () => observer.disconnect()
      }, [])
      return lang
    }

    // ---- shared polling store ----
    const store = {
      listeners: new Set(),
      active: false,
      snap: null,
      history: [],
      error: null,
      paused: false,
      refreshing: false,
      inflight: false,
      timer: null,
      intervalMs: 2000,
      windowSec: 600,
      lastFetchAt: 0,
    }

    function notifyStore() {
      const listeners = Array.from(store.listeners)
      for (let i = 0; i < listeners.length; i += 1) {
        try {
          listeners[i]()
        } catch (e) {
          // ignore listener errors
        }
      }
    }

    function scheduleStore() {
      if (!store.active || store.paused) return
      if (store.timer) clearTimeout(store.timer)
      store.timer = null
      if (typeof document !== 'undefined' && document.hidden) return
      const delay = Math.max(1000, Number(store.intervalMs) || 2000)
      store.timer = setTimeout(() => {
        store.timer = null
        requestStore()
      }, delay)
    }

    async function requestStore() {
      if (store.inflight) return
      store.inflight = true
      store.refreshing = true
      notifyStore()
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 8000)
      try {
        const snapRes = await fetch(SNAPSHOT_URL, {
          credentials: 'same-origin',
          cache: 'no-store',
          signal: controller.signal,
        })
        if (!snapRes.ok) {
          throw new Error(snapRes.status === 401 || snapRes.status === 403 ? 'auth' : 'http-' + snapRes.status)
        }
        const snapJson = await snapRes.json()
        if (!snapJson || !snapJson.ok || !snapJson.data) throw new Error('bad-response')
        const data = snapJson.data
        if (data.ui && data.ui.intervalMs) store.intervalMs = data.ui.intervalMs
        if (data.historyWindowSec) store.windowSec = data.historyWindowSec
        let points = null
        try {
          const histRes = await fetch(HISTORY_URL + '?seconds=' + encodeURIComponent(store.windowSec), {
            credentials: 'same-origin',
            cache: 'no-store',
            signal: controller.signal,
          })
          if (histRes.ok) {
            const histJson = await histRes.json()
            if (histJson && histJson.ok && histJson.data && Array.isArray(histJson.data.points)) {
              points = histJson.data.points
            }
          }
        } catch (histError) {
          if (histError && histError.name === 'AbortError') throw histError
        }
        store.snap = data
        if (points !== null) store.history = points
        store.error = null
      } catch (err) {
        if (err && err.name === 'AbortError') store.error = 'timeout'
        else store.error = err && err.message ? err.message : 'network'
      } finally {
        clearTimeout(timeout)
        store.inflight = false
        store.refreshing = false
        store.lastFetchAt = Date.now()
        notifyStore()
        scheduleStore()
      }
    }

    function onVisibilityChange() {
      if (typeof document === 'undefined') return
      if (document.hidden) {
        if (store.timer) clearTimeout(store.timer)
        store.timer = null
        return
      }
      if (!store.active) return
      if (store.timer) {
        clearTimeout(store.timer)
        store.timer = null
      }
      if (!store.paused) requestStore()
    }

    function startStore() {
      if (store.active) return
      store.active = true
      store.paused = false
      if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibilityChange)
      requestStore()
    }

    function stopStore() {
      store.active = false
      if (store.timer) clearTimeout(store.timer)
      store.timer = null
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibilityChange)
    }

    function subscribeStore(listener) {
      store.listeners.add(listener)
      if (!store.active) startStore()
      return () => {
        store.listeners.delete(listener)
        if (!store.listeners.size) stopStore()
      }
    }

    function pauseStore() {
      if (store.paused) return
      store.paused = true
      if (store.timer) clearTimeout(store.timer)
      store.timer = null
      notifyStore()
    }

    function resumeStore() {
      if (!store.paused) return
      store.paused = false
      notifyStore()
      if (!store.active) {
        startStore()
        return
      }
      if (store.timer) {
        clearTimeout(store.timer)
        store.timer = null
      }
      if (!store.inflight) requestStore()
    }

    function refreshStore() {
      if (!store.active) return
      if (store.timer) {
        clearTimeout(store.timer)
        store.timer = null
      }
      if (!store.inflight) requestStore()
    }

    function useHostStore() {
      const [, setTick] = useState(0)
      useEffect(() => {
        let alive = true
        const onChange = () => {
          if (alive) setTick((v) => v + 1)
        }
        const unsubscribe = subscribeStore(onChange)
        return () => {
          alive = false
          unsubscribe()
        }
      }, [])
      return {
        snap: store.snap,
        history: store.history,
        error: store.error,
        paused: store.paused,
        refreshing: store.refreshing,
        pause: pauseStore,
        resume: resumeStore,
        refresh: refreshStore,
      }
    }

    // ---- formatting helpers ----
    const BYTE_UNITS = {
      ru: ['Б', 'КиБ', 'МиБ', 'ГиБ', 'ТиБ'],
      en: ['B', 'KiB', 'MiB', 'GiB', 'TiB'],
    }

    function fmtNumber(lang, value, maxDigits) {
      if (value == null || !Number.isFinite(value)) return '—'
      const digits = maxDigits == null ? 1 : maxDigits
      try {
        return new Intl.NumberFormat(lang === 'ru' ? 'ru-RU' : 'en-US', {
          maximumFractionDigits: digits,
        }).format(value)
      } catch (e) {
        return String(value)
      }
    }

    function fmtPct(lang, value, digits) {
      if (value == null || !Number.isFinite(value)) return '—'
      return fmtNumber(lang, value, digits == null ? 1 : digits) + '%'
    }

    function fmtBytes(lang, bytes, digits) {
      if (bytes == null || !Number.isFinite(bytes)) return '—'
      const units = BYTE_UNITS[lang] || BYTE_UNITS.en
      let value = Math.max(0, bytes)
      let index = 0
      while (value >= 1024 && index < units.length - 1) {
        value /= 1024
        index += 1
      }
      const d = digits != null ? digits : index === 0 ? 0 : 1
      return fmtNumber(lang, value, d) + ' ' + units[index]
    }

    function fmtRate(lang, bytesPerSec) {
      if (bytesPerSec == null || !Number.isFinite(bytesPerSec)) return '—'
      return fmtBytes(lang, Math.max(0, bytesPerSec), 1) + (lang === 'ru' ? '/с' : '/s')
    }

    function fmtTemp(lang, valueC) {
      if (valueC == null || !Number.isFinite(valueC)) return '—'
      return fmtNumber(lang, valueC, 1) + ' ' + translate(lang, 'unit.c')
    }

    function fmtSpeed(lang, mbps) {
      if (mbps == null || !Number.isFinite(mbps)) return '—'
      if (mbps >= 1000) return fmtNumber(lang, mbps / 1000, 2) + ' ' + translate(lang, 'unit.gbps')
      return fmtNumber(lang, mbps, 0) + ' ' + translate(lang, 'unit.mbps')
    }

    function fmtFreq(lang, mhz) {
      if (mhz == null || !Number.isFinite(mhz)) return '—'
      if (mhz >= 1000) return fmtNumber(lang, mhz / 1000, 2) + ' ' + translate(lang, 'unit.ghz')
      return fmtNumber(lang, mhz, 0) + ' ' + translate(lang, 'unit.mhz')
    }

    function fmtUptime(lang, seconds) {
      const total = Math.max(0, Math.floor(seconds || 0))
      const days = Math.floor(total / 86400)
      const hours = Math.floor((total % 86400) / 3600)
      const minutes = Math.floor((total % 3600) / 60)
      const d = translate(lang, 'unit.day')
      const hh = translate(lang, 'unit.hour')
      const mm = translate(lang, 'unit.min')
      if (days > 0) return days + ' ' + d + ' ' + hours + ' ' + hh
      if (hours > 0) return hours + ' ' + hh + ' ' + minutes + ' ' + mm
      return minutes + ' ' + mm
    }

    function fmtMs(lang, ms) {
      if (ms == null || !Number.isFinite(ms)) return '—'
      return fmtNumber(lang, ms, 2) + ' ' + translate(lang, 'unit.ms')
    }

    function fmtClock(timestamp) {
      if (!timestamp) return '—'
      try {
        return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
      } catch (e) {
        return '—'
      }
    }

    function clampPct(value) {
      if (value == null || !Number.isFinite(value)) return 0
      return Math.min(100, Math.max(0, value))
    }

    function localStatus(value, pair) {
      if (value == null || !Number.isFinite(value) || !Array.isArray(pair) || pair.length < 2) return 'unknown'
      if (value >= pair[1]) return 'crit'
      if (value >= pair[0]) return 'warn'
      return 'ok'
    }

    function valueTone(status) {
      return status === 'warn' || status === 'crit' ? 'hm-value-' + status : ''
    }

    function worstStatus(statuses) {
      let hasWarn = false
      let hasCrit = false
      let hasOk = false
      for (let i = 0; i < statuses.length; i += 1) {
        const s = statuses[i]
        if (s === 'crit') hasCrit = true
        else if (s === 'warn') hasWarn = true
        else if (s === 'ok') hasOk = true
      }
      if (hasCrit) return 'crit'
      if (hasWarn) return 'warn'
      if (hasOk) return 'ok'
      return 'unknown'
    }

    function errorText(error, t) {
      if (error === 'auth') return t('error.auth')
      if (error === 'timeout') return t('error.timeout')
      return t('error.network')
    }

    function tempNote(temp, t) {
      if (temp.valueC != null) return null
      if (temp.pending) return t('disks.temp.checking')
      if (temp.error) {
        const key = 'disks.temp.error.' + temp.error
        const text = t(key)
        return text === key ? t('disks.temp.error.no-data') : text
      }
      return t('disks.temp.error.no-data')
    }

    function gpuErrorText(gpu, t) {
      if (!gpu) return t('gpu.notFound')
      if (gpu.error) {
        const key = 'gpu.error.' + gpu.error
        const text = t(key)
        return text === key ? t('gpu.error.failed') : text
      }
      return t('gpu.notFound')
    }

    function maxOf(values) {
      let max = null
      if (!Array.isArray(values)) return null
      for (let i = 0; i < values.length; i += 1) {
        const v = values[i]
        if (v != null && Number.isFinite(v) && (max === null || v > max)) max = v
      }
      return max
    }

    function niceMax(value) {
      if (!(value > 0)) return 1
      const exponent = Math.floor(Math.log10(value))
      const base = Math.pow(10, exponent)
      const fraction = value / base
      let nice
      if (fraction <= 1) nice = 1
      else if (fraction <= 2) nice = 2
      else if (fraction <= 2.5) nice = 2.5
      else if (fraction <= 5) nice = 5
      else nice = 10
      return nice * base
    }

    function buildSeriesPath(values, width, height, pad, min, max) {
      const list = Array.isArray(values) ? values : []
      const range = max > min ? max - min : 1
      const n = list.length
      const points = []
      let started = false
      let line = ''
      for (let i = 0; i < n; i += 1) {
        const v = list[i]
        if (v == null || !Number.isFinite(v)) {
          started = false
          continue
        }
        const x = n === 1 ? width / 2 : (i / (n - 1)) * width
        const ratio = Math.min(1, Math.max(0, (v - min) / range))
        const y = pad + (1 - ratio) * (height - pad * 2)
        points.push([x, y])
        line += (started ? 'L' : 'M') + x.toFixed(2) + ' ' + y.toFixed(2) + ' '
        started = true
      }
      let area = ''
      if (points.length > 1) {
        const baseline = height - pad
        area = 'M' + points[0][0].toFixed(2) + ' ' + baseline
        for (let i = 0; i < points.length; i += 1) {
          area += ' L' + points[i][0].toFixed(2) + ' ' + points[i][1].toFixed(2)
        }
        area += ' L' + points[points.length - 1][0].toFixed(2) + ' ' + baseline + ' Z'
      }
      return { line: line.trim(), area, points, count: points.length }
    }

    // ---- UI primitives ----
    const REASON_ORDER = { unknown: 1, warn: 2, crit: 3 }

    function sortReasonList(reasons) {
      return (Array.isArray(reasons) ? reasons : [])
        .filter(Boolean)
        .map((reason, index) => ({ reason, index }))
        .sort((a, b) => {
          const bySeverity = (REASON_ORDER[b.reason.severity] || 0) - (REASON_ORDER[a.reason.severity] || 0)
          return bySeverity || a.index - b.index
        })
        .map((entry) => entry.reason)
    }

    function combineReasonLists(lists) {
      const merged = []
      for (const list of lists || []) {
        if (Array.isArray(list)) merged.push(...list)
      }
      return sortReasonList(merged)
    }

    function fmtReasonValue(lang, value, unit) {
      if (value == null || !Number.isFinite(value)) return '—'
      if (unit === 'pct') return fmtPct(lang, value, 1)
      if (unit === 'c') return fmtTemp(lang, value)
      if (unit === 'ms') return fmtMs(lang, value)
      if (unit === 'perSec') return fmtNumber(lang, value, 2) + translate(lang, 'unit.perSec')
      return fmtNumber(lang, value, 2)
    }

    function reasonDetailText(reason, t, lang) {
      const code = reason.code || ''
      if (code === 'disk.temp') {
        if (reason.detail === 'checking') return t('disks.temp.checking')
        const key = 'disks.temp.error.' + (reason.detail || 'no-data')
        const text = t(key)
        return text === key ? t('disks.temp.error.no-data') : text
      }
      if (code === 'net.util') {
        if (reason.detail === 'no-speed') return t('net.noSpeed')
        if (reason.detail === 'no-rates') return t('reasons.noRates')
        return reason.detail || t('noData')
      }
      if (code === 'gpu.error') {
        const key = 'gpu.error.' + (reason.detail || 'failed')
        const text = t(key)
        return text === key ? t('gpu.error.failed') : text
      }
      return reason.detail || t('noData')
    }

    function formatReason(reason, t, lang) {
      if (!reason) return ''
      const code = reason.code || ''
      if (code === 'gpu.error') return reasonDetailText(reason, t, lang)
      if (code === 'net.errors') {
        return t('reason.net.errors', {
          target: reason.target || '',
          value: fmtReasonValue(lang, reason.value, reason.unit || 'perSec'),
        })
      }
      if (code === 'gpu.pending' || code === 'net.empty' || code === 'gpu.data') {
        return t('reason.' + code)
      }
      if (code === 'disk.health' || code === 'net.down' || code === 'net.state') {
        return t('reason.' + code, { target: reason.target || '' })
      }
      if (code === 'disk.io' || code === 'disk.data') {
        return t('reason.' + code, { target: reason.target || '' })
      }
      if (code === 'gpu.recovery') {
        return t('reason.gpu.recovery', {
          target: reason.target || '',
          detail: reason.detail || '',
        })
      }
      const metricKey = 'reason.metric.' + code
      const metricText = t(metricKey)
      if (metricText === metricKey) return code || t('noData')
      const metric = metricText + (reason.target ? ' ' + reason.target : '')
      if (reason.severity === 'unknown') {
        const detail = reasonDetailText(reason, t, lang)
        return detail
          ? t('reason.noDataDetail', { metric, detail })
          : t('reason.noData', { metric })
      }
      if (reason.value != null && reason.limit != null) {
        const key = reason.severity === 'crit' ? 'reason.threshold.crit' : 'reason.threshold.warn'
        return t(key, {
          metric,
          value: fmtReasonValue(lang, reason.value, reason.unit),
          limit: fmtReasonValue(lang, reason.limit, reason.unit),
        })
      }
      return t('reason.noData', { metric })
    }

    function ReasonPanel({ reasons, t, lang }) {
      return h(
        'div',
        { className: 'hm-reason-panel', role: 'dialog', 'aria-label': t('reasons.title') },
        h('div', { className: 'hm-reason-title' }, t('reasons.title')),
        h(
          'ul',
          { className: 'hm-reason-list' },
          reasons.map((reason, index) =>
            h(
              'li',
              { className: 'hm-reason-item', key: index },
              h('span', {
                className: 'hm-dot hm-dot-' + (reason.severity || 'unknown'),
                'aria-hidden': true,
              }),
              h('span', { className: 'hm-reason-item-text' }, formatReason(reason, t, lang)),
            ),
          ),
        ),
      )
    }

    function StatusControl({
      status,
      reasons,
      incomplete,
      t,
      lang,
      label,
      showLine,
      className,
    }) {
      const s = status || 'unknown'
      const list = sortReasonList(reasons)
      const hasReasons = list.length > 0
      const partial = s === 'ok' && incomplete === true
      const clickable = hasReasons && (s !== 'ok' || partial)
      const [open, setOpen] = useState(false)
      const rootRef = useRef(null)

      useEffect(() => {
        if (!open || typeof document === 'undefined') return undefined
        const onPointerDown = (event) => {
          if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false)
        }
        const onKeyDown = (event) => {
          if (event.key === 'Escape') setOpen(false)
        }
        document.addEventListener('mousedown', onPointerDown)
        document.addEventListener('keydown', onKeyDown)
        return () => {
          document.removeEventListener('mousedown', onPointerDown)
          document.removeEventListener('keydown', onKeyDown)
        }
      }, [open])

      const tooltip = hasReasons
        ? list.map((reason) => formatReason(reason, t, lang)).join('\n')
        : s === 'ok'
          ? t('status.okHint')
          : ''
      const labelText = label || t('status.' + s)
      const dot = h('span', { className: 'hm-dot hm-dot-' + s, 'aria-hidden': true })
      const pill = clickable
        ? h(
            'button',
            {
              type: 'button',
              className: 'hm-pill hm-pill-button hm-pill-' + s,
              onClick: () => setOpen((value) => !value),
              'aria-expanded': open,
              'aria-haspopup': 'dialog',
              title: tooltip || t('reasons.open'),
            },
            dot,
            labelText,
            h('span', { className: 'hm-pill-caret', 'aria-hidden': true }, '▾'),
          )
        : h(
            'span',
            { className: 'hm-pill hm-pill-' + s, title: tooltip || undefined },
            dot,
            labelText,
          )

      let line = null
      if (showLine !== false) {
        if (s !== 'ok' && hasReasons) {
          const primary = formatReason(list[0], t, lang)
          const more = list.length - 1
          line = h(
            'button',
            {
              type: 'button',
              className: 'hm-reason-line hm-reason-line-' + s,
              onClick: () => setOpen((value) => !value),
              'aria-expanded': open,
              'aria-haspopup': 'dialog',
              title: tooltip,
            },
            h('span', { className: 'hm-reason-text' }, primary),
            more > 0 ? ' ' : null,
            more > 0
              ? h('span', { className: 'hm-reason-more' }, t('reasons.more', { n: more }))
              : null,
          )
        } else if (partial) {
          line = h(
            'button',
            {
              type: 'button',
              className: 'hm-partial',
              onClick: () => setOpen((value) => !value),
              'aria-expanded': open,
              'aria-haspopup': 'dialog',
              title: tooltip,
            },
            t('status.partial'),
          )
        }
      }

      return h(
        'div',
        { className: 'hm-status' + (className ? ' ' + className : ''), ref: rootRef },
        h('div', { className: 'hm-status-head' }, pill),
        line,
        open ? h(ReasonPanel, { reasons: list, t, lang }) : null,
      )
    }

    function Meter({ value, status, label, lang, head }) {
      const pct = clampPct(value)
      const s = status || 'ok'
      const showHead = head !== false
      return h(
        'div',
        { className: 'hm-meter-block' },
        showHead
          ? h(
              'div',
              { className: 'hm-meter-head' },
              h('span', { className: 'hm-meter-label' }, label),
              h('span', { className: 'hm-meter-value' }, fmtPct(lang, value, 1)),
            )
          : null,
        h(
          'div',
          {
            className: 'hm-meter',
            role: 'progressbar',
            'aria-label': label || undefined,
            'aria-valuemin': 0,
            'aria-valuemax': 100,
            'aria-valuenow': value == null ? undefined : Math.round(pct),
          },
          h('div', { className: 'hm-meter-fill hm-fill-' + s, style: { width: pct + '%' } }),
        ),
      )
    }

    function Stat({ label, value, hint, tone, compact }) {
      return h(
        'div',
        { className: 'hm-stat' + (compact ? ' hm-stat-compact' : '') },
        h('div', { className: 'hm-stat-label' }, label),
        h('div', { className: 'hm-stat-value ' + (tone || '') }, value),
        hint ? h('div', { className: 'hm-stat-hint' }, hint) : null,
      )
    }

    function SummaryCard({ title, value, sub, status, t, lang, reasons, incomplete, children }) {
      return h(
        'div',
        { className: 'hm-summary' },
        h(
          'div',
          { className: 'hm-summary-head' },
          h('span', { className: 'hm-summary-title' }, title),
          h(StatusControl, { status, t, lang, reasons, incomplete, showLine: true }),
        ),
        h('div', { className: 'hm-summary-value', title: value }, value),
        children ? h('div', { className: 'hm-summary-spark' }, children) : null,
        sub ? h('div', { className: 'hm-summary-sub' }, sub) : null,
      )
    }

    function SectionCard({ title, status, t, lang, reasons, incomplete, meta, children, className }) {
      return h(
        'section',
        { className: 'hm-card ' + (className || '') },
        h(
          'div',
          { className: 'hm-card-head' },
          h(
            'div',
            { className: 'hm-card-head-left' },
            h('h2', { className: 'hm-card-title' }, title),
            meta || null,
          ),
          status
            ? h(StatusControl, { status, t, lang, reasons, incomplete, showLine: true })
            : null,
        ),
        children,
      )
    }

    function Sparkline({ values, tone, max, min, t }) {
      const W = 180
      const H = 40
      const pad = 3
      const peak = maxOf(values)
      const top = max != null ? max : niceMax(peak != null ? peak * 1.1 : 1)
      const path = buildSeriesPath(values, W, H, pad, min || 0, top)
      if (path.count === 0) return h('div', { className: 'hm-spark-empty' }, t('noData'))
      return h(
        'svg',
        {
          className: 'hm-spark',
          viewBox: '0 0 ' + W + ' ' + H,
          preserveAspectRatio: 'none',
          'aria-hidden': true,
        },
        path.area ? h('path', { d: path.area, className: 'hm-area hm-fill-' + (tone || 'brand') }) : null,
        h('path', {
          d: path.line,
          className: 'hm-line hm-stroke-' + (tone || 'brand'),
          vectorEffect: 'non-scaling-stroke',
          fill: 'none',
          strokeWidth: 1.8,
        }),
        path.count === 1
          ? h('circle', {
              cx: path.points[0][0],
              cy: path.points[0][1],
              r: 2.2,
              className: 'hm-point hm-fill-' + (tone || 'brand'),
            })
          : null,
      )
    }

    function LineChart({ title, series, t, lang, max, min, unit, format, axisLeft, axisRight }) {
      const W = 420
      const H = 96
      const pad = 4
      const all = []
      for (let i = 0; i < series.length; i += 1) {
        const values = series[i].values || []
        for (let j = 0; j < values.length; j += 1) all.push(values[j])
      }
      const peak = maxOf(all)
      const top = max != null ? max : niceMax(peak != null ? Math.max(0, peak) * 1.1 : 1)
      const lastValue = (values) => {
        if (!Array.isArray(values)) return null
        for (let i = values.length - 1; i >= 0; i -= 1) {
          if (values[i] != null && Number.isFinite(values[i])) return values[i]
        }
        return null
      }
      const hasData = all.some((v) => v != null && Number.isFinite(v))
      return h(
        'div',
        { className: 'hm-chart' },
        h(
          'div',
          { className: 'hm-chart-head' },
          h('div', { className: 'hm-chart-title' }, title),
          h(
            'div',
            { className: 'hm-chart-legend' },
            series.map((s) =>
              h(
                'span',
                { className: 'hm-legend-item', key: s.label },
                h('span', {
                  className: 'hm-legend-swatch hm-fill-' + (s.tone || 'brand'),
                  'aria-hidden': true,
                }),
                h('span', { className: 'hm-legend-label' }, s.label),
                h('span', { className: 'hm-legend-value' }, format(lastValue(s.values))),
              ),
            ),
          ),
        ),
        hasData
          ? h(
              'div',
              { className: 'hm-chart-canvas' },
              h(
                'div',
                { className: 'hm-chart-gridlines', 'aria-hidden': true },
                [0, 1, 2, 3].map((i) =>
                  h('span', {
                    key: i,
                    className: 'hm-grid-line',
                    style: { top: (i / 3) * 100 + '%' },
                  }),
                ),
              ),
              h(
                'svg',
                {
                  className: 'hm-chart-svg',
                  viewBox: '0 0 ' + W + ' ' + H,
                  preserveAspectRatio: 'none',
                  role: 'img',
                  'aria-label': title,
                },
                series.map((s) => {
                  const path = buildSeriesPath(s.values, W, H, pad, min || 0, top)
                  return h(
                    React.Fragment,
                    { key: s.label },
                    path.area
                      ? h('path', { d: path.area, className: 'hm-area hm-fill-' + (s.tone || 'brand') })
                      : null,
                    h('path', {
                      d: path.line,
                      className: 'hm-line hm-stroke-' + (s.tone || 'brand'),
                      vectorEffect: 'non-scaling-stroke',
                      fill: 'none',
                      strokeWidth: 1.8,
                    }),
                    path.count === 1
                      ? h('circle', {
                          cx: path.points[0][0],
                          cy: path.points[0][1],
                          r: 2.2,
                          className: 'hm-point hm-fill-' + (s.tone || 'brand'),
                        })
                      : null,
                  )
                }),
              ),
              h(
                'div',
                { className: 'hm-chart-top' },
                fmtNumber(lang, top, top < 10 ? 1 : 0) + (unit ? ' ' + unit : ''),
              ),
            )
          : h('div', { className: 'hm-chart-empty' }, t('noData')),
        h(
          'div',
          { className: 'hm-chart-axis' },
          h('span', null, axisLeft || ''),
          h('span', null, axisRight || ''),
        ),
      )
    }

    // ---- page sections ----
    function CpuSection({ cpu, t, lang }) {
      const load = cpu.load || {}
      const loadStr =
        load.load1 != null
          ? fmtNumber(lang, load.load1, 2) +
            ' / ' +
            fmtNumber(lang, load.load5, 2) +
            ' / ' +
            fmtNumber(lang, load.load15, 2)
          : '—'
      const sensorsText =
        cpu.sensors && cpu.sensors.length
          ? cpu.sensors.map((s) => s.label + ': ' + fmtTemp(lang, s.valueC)).join(' · ')
          : null
      const parts = [
        ['cpu.user', cpu.userPct],
        ['cpu.system', cpu.systemPct],
        ['cpu.iowait', cpu.iowaitPct],
        ['cpu.steal', cpu.stealPct],
        ['cpu.idle', cpu.idlePct],
      ].filter((item) => item[1] != null)
      const coreCount = cpu.coreCount || (cpu.cores && cpu.cores.length) || 0
      return h(
        SectionCard,
        {
          title: t('cpu.title'),
          status: cpu.status,
          t,
          lang,
          reasons: cpu.reasons,
          incomplete: cpu.incomplete,
        },
        h(
          'div',
          { className: 'hm-big-row' },
          h(
            'div',
            { className: 'hm-big-block' },
            h('div', { className: 'hm-big' }, fmtPct(lang, cpu.usagePct, 1)),
            h('div', { className: 'hm-big-label' }, t('cpu.usage')),
          ),
          h(
            'div',
            { className: 'hm-big-meter' },
            h(Meter, {
              value: cpu.usagePct,
              status: cpu.status,
              label: t('cpu.usage'),
              lang,
              head: false,
            }),
          ),
        ),
        h(
          'div',
          { className: 'hm-stats' },
          h(Stat, {
            label: t('cpu.temp'),
            value: fmtTemp(lang, cpu.temperatureC),
            hint: sensorsText,
            tone: valueTone(cpu.tempStatus),
          }),
          h(Stat, { label: t('cpu.load'), value: loadStr, hint: t('cpu.loadHint') }),
          h(Stat, { label: t('cpu.freq'), value: fmtFreq(lang, cpu.freqMHz) }),
          h(Stat, { label: t('cpu.cores'), value: coreCount ? String(coreCount) : '—' }),
        ),
        parts.length
          ? h(
              'div',
              { className: 'hm-breakdown' },
              parts.map((item) =>
                h(
                  'span',
                  { className: 'hm-chip', key: item[0] },
                  t(item[0]) + ' ' + fmtPct(lang, item[1], 1),
                ),
              ),
            )
          : null,
        cpu.cores && cpu.cores.length
          ? h(
              'div',
              { className: 'hm-subsection' },
              h('div', { className: 'hm-subtitle' }, t('cpu.perCore')),
              h(
                'div',
                { className: 'hm-cores' },
                cpu.cores.map((core) =>
                  h(
                    'div',
                    { className: 'hm-core', key: core.id, title: 'CPU ' + core.id },
                    h('span', { className: 'hm-core-id' }, '#' + core.id),
                    h(
                      'div',
                      { className: 'hm-core-bar' },
                      h('div', {
                        className: 'hm-core-fill',
                        style: { width: clampPct(core.usagePct) + '%' },
                      }),
                    ),
                    h('span', { className: 'hm-core-val' }, fmtPct(lang, core.usagePct, 0)),
                  ),
                ),
              ),
            )
          : null,
      )
    }

    function MemorySection({ memory, t, lang, thresholds }) {
      const th = thresholds || {}
      const swapTotal = memory.swapTotalBytes || 0
      const swapPct = memory.swapUsagePct
      const swapStatus = localStatus(swapPct, th.swapUsage)
      return h(
        SectionCard,
        {
          title: t('mem.title'),
          status: memory.status,
          t,
          lang,
          reasons: memory.reasons,
          incomplete: memory.incomplete,
        },
        h(
          'div',
          { className: 'hm-big-row' },
          h(
            'div',
            { className: 'hm-big-block' },
            h('div', { className: 'hm-big' }, fmtPct(lang, memory.usagePct, 1)),
            h('div', { className: 'hm-big-label' }, t('mem.used') + ' / ' + fmtBytes(lang, memory.totalBytes)),
          ),
          h(
            'div',
            { className: 'hm-big-meter' },
            h(Meter, {
              value: memory.usagePct,
              status: memory.status,
              label: t('mem.title'),
              lang,
              head: false,
            }),
          ),
        ),
        h(
          'div',
          { className: 'hm-stats' },
          h(Stat, {
            label: t('mem.used'),
            value: fmtBytes(lang, memory.usedBytes),
            hint: t('mem.of', { v: fmtBytes(lang, memory.totalBytes) }),
          }),
          h(Stat, { label: t('mem.avail'), value: fmtBytes(lang, memory.availableBytes) }),
          h(Stat, { label: t('mem.cache'), value: fmtBytes(lang, memory.cachedBytes) }),
          h(Stat, { label: t('mem.free'), value: fmtBytes(lang, memory.freeBytes) }),
        ),
        h(
          'div',
          { className: 'hm-swap-block' },
          swapTotal > 0
            ? h(
                React.Fragment,
                null,
                h(Meter, {
                  value: swapPct,
                  status: swapStatus,
                  label:
                    t('mem.swap') +
                    ' · ' +
                    fmtBytes(lang, memory.swapUsedBytes) +
                    ' / ' +
                    fmtBytes(lang, swapTotal),
                  lang,
                }),
                h(
                  'div',
                  { className: 'hm-stats hm-stats-2' },
                  h(Stat, { label: t('mem.swapIn'), value: fmtRate(lang, memory.swapInBps), compact: true }),
                  h(Stat, { label: t('mem.swapOut'), value: fmtRate(lang, memory.swapOutBps), compact: true }),
                ),
              )
            : h('div', { className: 'hm-muted' }, t('mem.swapNone')),
        ),
      )
    }

    function DisksSection({ disks, t, lang, thresholds }) {
      const th = thresholds || {}
      const status = worstStatus(disks.map((d) => d.status))
      const reasons = combineReasonLists(disks.map((d) => d.reasons))
      const incomplete = disks.some((d) => d.incomplete === true)
      return h(
        SectionCard,
        {
          title: t('disks.title'),
          status,
          t,
          lang,
          reasons,
          incomplete,
          meta: h('span', { className: 'hm-card-meta' }, t('disks.count', { n: disks.length })),
        },
        disks.length === 0
          ? h('div', { className: 'hm-muted' }, t('disks.empty'))
          : h(
              'div',
              { className: 'hm-disk-grid' },
              disks.map((disk) => {
                const temp = disk.temperature || { valueC: disk.temperatureC, status: 'unknown', error: null, pending: false, source: null }
                const note = tempNote(temp, t)
                const modelLine = [disk.model, fmtBytes(lang, disk.sizeBytes)]
                  .filter((v) => v != null && v !== '')
                  .join(' · ')
                const io = disk.io
                const awaitStatus = localStatus(io ? io.awaitMs : null, th.diskAwaitMs)
                const utilStatus = localStatus(io ? io.utilPct : null, th.diskUtil)
                return h(
                  'div',
                  { className: 'hm-disk', key: disk.name },
                  h(
                    'div',
                    { className: 'hm-disk-head' },
                    h(
                      'div',
                      { className: 'hm-disk-name' },
                      h('span', { className: 'hm-mono' }, disk.name),
                      h('span', { className: 'hm-badge' }, t('disks.type.' + disk.type)),
                    ),
                    h(StatusControl, {
                      status: disk.status,
                      t,
                      lang,
                      reasons: disk.reasons,
                      incomplete: disk.incomplete,
                    }),
                  ),
                  h('div', { className: 'hm-disk-model', title: disk.model || '' }, modelLine || t('noData')),
                  disk.health === 'failed'
                    ? h('div', { className: 'hm-temp-note hm-value-crit' }, t('disks.health.failed'))
                    : null,
                  h(
                    'div',
                    { className: 'hm-temp-block' },
                    h('div', { className: 'hm-stat-label' }, t('disks.temp')),
                    h(
                      'div',
                      { className: 'hm-temp-row' },
                      h(
                        'span',
                        {
                          className:
                            'hm-temp-value ' + valueTone(temp.valueC != null ? temp.status : 'unknown'),
                        },
                        fmtTemp(lang, temp.valueC),
                      ),
                      temp.source ? h('span', { className: 'hm-tag' }, temp.source) : null,
                      note ? h('span', { className: 'hm-temp-note' }, note) : null,
                    ),
                  ),
                  h(
                    'div',
                    { className: 'hm-mounts' },
                    disk.mounts && disk.mounts.length
                      ? disk.mounts.map((mount) => {
                          const mountStatus = localStatus(mount.usagePct, th.diskUsage)
                          const mountText =
                            mount.usagePct != null
                              ? fmtPct(lang, mount.usagePct, 1) +
                                ' · ' +
                                fmtBytes(lang, mount.usedBytes) +
                                ' / ' +
                                fmtBytes(lang, mount.totalBytes)
                              : '—'
                          return h(
                            'div',
                            { className: 'hm-mount', key: mount.mountPoint },
                            h(
                              'div',
                              { className: 'hm-mount-head' },
                              h('span', { className: 'hm-mount-path', title: mount.mountPoint }, mount.mountPoint),
                              h('span', { className: 'hm-mount-val' }, mountText),
                            ),
                            h(
                              'div',
                              { className: 'hm-mini-bar' },
                              h('div', {
                                className: 'hm-mini-fill hm-fill-' + mountStatus,
                                style: { width: clampPct(mount.usagePct) + '%' },
                              }),
                            ),
                          )
                        })
                      : h('div', { className: 'hm-muted' }, t('disks.noMounts')),
                  ),
                  h(
                    'div',
                    { className: 'hm-io-grid' },
                    h(Stat, {
                      compact: true,
                      label: t('disks.read'),
                      value: fmtRate(lang, io ? io.readBps : null),
                    }),
                    h(Stat, {
                      compact: true,
                      label: t('disks.write'),
                      value: fmtRate(lang, io ? io.writeBps : null),
                    }),
                    h(Stat, {
                      compact: true,
                      label: t('disks.iops'),
                      value:
                        io && io.readIops != null
                          ? fmtNumber(lang, io.readIops, 1) + ' / ' + fmtNumber(lang, io.writeIops, 1)
                          : '—',
                      hint: t('disks.iopsHint'),
                    }),
                    h(Stat, {
                      compact: true,
                      label: t('disks.await'),
                      value: fmtMs(lang, io ? io.awaitMs : null),
                      tone: valueTone(awaitStatus),
                    }),
                  ),
                  io
                    ? h(Meter, {
                        value: io.utilPct,
                        status: utilStatus,
                        label: t('disks.util'),
                        lang,
                      })
                    : null,
                )
              }),
            ),
      )
    }

    function NetworkSection({ network, t, lang, thresholds }) {
      const th = thresholds || {}
      const interfaces = network.interfaces || []
      const stateLabel = (state) => {
        if (state === 'up') return t('net.state.up')
        if (state === 'down' || state === 'lowerlayerdown' || state === 'dormant' || state === 'notpresent') {
          return t('net.state.down')
        }
        return t('net.state.unknown')
      }
      return h(
        SectionCard,
        {
          title: t('net.title'),
          status: network.status,
          t,
          lang,
          reasons: network.reasons,
          incomplete: network.incomplete,
          meta: h('span', { className: 'hm-card-meta' }, t('net.count', { n: interfaces.length })),
        },
        interfaces.length === 0
          ? h('div', { className: 'hm-muted' }, t('net.empty'))
          : h(
              'div',
              { className: 'hm-iface-grid' },
              interfaces.map((iface) => {
                const errors =
                  (iface.rxErrors || 0) + (iface.txErrors || 0) + (iface.rxDrops || 0) + (iface.txDrops || 0)
                const addresses = iface.addresses || []
                const utilStatus = localStatus(iface.utilPct, th.netUtil)
                return h(
                  'div',
                  { className: 'hm-iface', key: iface.name },
                  h(
                    'div',
                    { className: 'hm-iface-head' },
                    h(
                      'div',
                      { className: 'hm-iface-name' },
                      h('span', { className: 'hm-mono' }, iface.name),
                      h('span', { className: 'hm-badge' }, stateLabel(iface.state)),
                    ),
                    h(StatusControl, {
                      status: iface.status,
                      t,
                      lang,
                      reasons: iface.reasons,
                      incomplete: iface.incomplete,
                    }),
                  ),
                  h(
                    'div',
                    { className: 'hm-iface-addr', title: addresses.map((a) => a.address).join(' · ') },
                    addresses.length
                      ? addresses.map((a) => a.address).join(' · ')
                      : t('net.noAddress'),
                  ),
                  h(
                    'div',
                    { className: 'hm-iface-meta' },
                    t('net.speed') +
                      ': ' +
                      (iface.speedMbps != null ? fmtSpeed(lang, iface.speedMbps) : t('net.noSpeed')) +
                      (iface.mtu != null ? ' · ' + t('net.mtu') + ' ' + iface.mtu : ''),
                  ),
                  h(
                    'div',
                    { className: 'hm-net-rates' },
                    h(
                      'div',
                      { className: 'hm-rate' },
                      h('div', { className: 'hm-rate-label' }, t('net.rx')),
                      h('div', { className: 'hm-rate-value' }, fmtRate(lang, iface.rxBps)),
                      h(
                        'div',
                        { className: 'hm-rate-sub' },
                        t('net.total') + ' ' + fmtBytes(lang, iface.rxBytes),
                      ),
                    ),
                    h(
                      'div',
                      { className: 'hm-rate' },
                      h('div', { className: 'hm-rate-label' }, t('net.tx')),
                      h('div', { className: 'hm-rate-value' }, fmtRate(lang, iface.txBps)),
                      h(
                        'div',
                        { className: 'hm-rate-sub' },
                        t('net.total') + ' ' + fmtBytes(lang, iface.txBytes),
                      ),
                    ),
                  ),
                  iface.speedMbps != null && iface.utilPct != null
                    ? h(Meter, {
                        value: iface.utilPct,
                        status: utilStatus,
                        label: t('net.util'),
                        lang,
                      })
                    : null,
                  h(
                    'div',
                    { className: 'hm-net-errors' + (errors > 0 ? ' hm-value-warn' : '') },
                    t('net.errors') + ': ' + fmtNumber(lang, errors, 0),
                  ),
                )
              }),
            ),
      )
    }

    function GpuSection({ gpu, gpus, t, lang, thresholds }) {
      if (!gpu || gpu.enabled === false) return null
      const list = gpus || []
      const metaParts = []
      if (gpu.count) metaParts.push(t('gpu.count', { n: gpu.count }))
      if (gpu.driverVersion) metaParts.push(t('gpu.driver') + ' ' + gpu.driverVersion)
      const meta = metaParts.length
        ? h('span', { className: 'hm-card-meta' }, metaParts.join(' · '))
        : null
      const renderGpu = (info) => {
        const mem = info.memory || {}
        const io = info.io || {}
        const load = info.load || {}
        const usage = info.usage || {}
        const procs = load.processes || []
        const usageStatus = info.usageStatus || info.status || 'unknown'
        const memoryStatus = info.memoryStatus || 'unknown'
        const tempStatus = info.tempStatus || 'unknown'
        const draw = info.powerDrawW
        const limit = info.powerLimitW
        const powerText =
          draw == null
            ? '—'
            : fmtNumber(lang, draw, 1) +
              (limit != null ? ' / ' + fmtNumber(lang, limit, 0) : '') +
              ' ' +
              t('unit.w')
        const clockText =
          info.clockGraphicsMHz == null && info.clockMemoryMHz == null
            ? '—'
            : fmtFreq(lang, info.clockGraphicsMHz) + ' / ' + fmtFreq(lang, info.clockMemoryMHz)
        const clockHint =
          info.clockGraphicsMaxMHz != null || info.clockMemoryMaxMHz != null
            ? 'max ' +
              fmtFreq(lang, info.clockGraphicsMaxMHz) +
              ' / ' +
              fmtFreq(lang, info.clockMemoryMaxMHz)
            : null
        const gen =
          io.pcieGenCurrent != null || io.pcieGenMax != null
            ? 'Gen ' +
              (io.pcieGenCurrent != null ? io.pcieGenCurrent : '—') +
              (io.pcieGenMax != null && io.pcieGenMax !== io.pcieGenCurrent
                ? ' (max ' + io.pcieGenMax + ')'
                : '')
            : null
        const width =
          io.pcieWidthCurrent != null || io.pcieWidthMax != null
            ? 'x' +
              (io.pcieWidthCurrent != null ? io.pcieWidthCurrent : '—') +
              (io.pcieWidthMax != null && io.pcieWidthMax !== io.pcieWidthCurrent
                ? ' (max x' + io.pcieWidthMax + ')'
                : '')
            : null
        const pcieLink = [gen, width].filter(Boolean).join(' · ')
        const modelLine = [
          info.pciBusId ? t('gpu.pciBus') + ' ' + info.pciBusId : null,
          mem.totalBytes != null ? fmtBytes(lang, mem.totalBytes) : null,
        ]
          .filter(Boolean)
          .join(' · ')
        const engineItems = [
          { label: t('gpu.encoder'), value: usage.encoderPct },
          { label: t('gpu.decoder'), value: usage.decoderPct },
          { label: 'JPEG', value: usage.jpegPct },
          { label: 'OFA', value: usage.ofaPct },
        ].filter((item) => item.value != null)
        return h(
          'div',
          { className: 'hm-gpu', key: info.index + '-' + (info.uuid || info.pciBusId || 'gpu') },
          h(
            'div',
            { className: 'hm-disk-head' },
            h(
              'div',
              { className: 'hm-disk-name' },
              h(
                'span',
                { className: 'hm-gpu-name', title: info.name || '' },
                info.name || 'GPU ' + (info.index + 1),
              ),
              h('span', { className: 'hm-badge' }, 'NVIDIA'),
            ),
            h(StatusControl, {
              status: info.status,
              t,
              lang,
              reasons: info.reasons,
              incomplete: info.incomplete,
            }),
          ),
          h(
            'div',
            { className: 'hm-disk-model', title: modelLine },
            modelLine || t('noData'),
          ),
          h(
            'div',
            { className: 'hm-big-row' },
            h(
              'div',
              { className: 'hm-big-block' },
              h('div', { className: 'hm-big' }, fmtPct(lang, usage.gpuPct, 1)),
              h('div', { className: 'hm-big-label' }, t('gpu.usage')),
            ),
            h(
              'div',
              { className: 'hm-big-meter' },
              h(Meter, {
                value: usage.gpuPct,
                status: usageStatus,
                label: t('gpu.usage'),
                lang,
                head: false,
              }),
            ),
          ),
          h(
            'div',
            { className: 'hm-stats' },
            h(Stat, {
              label: t('gpu.temp'),
              value: fmtTemp(lang, info.temperatureC),
              hint:
                info.memoryTemperatureC != null
                  ? t('gpu.memTemp') + ': ' + fmtTemp(lang, info.memoryTemperatureC)
                  : null,
              tone: valueTone(tempStatus),
            }),
            h(Stat, {
              label: t('gpu.power'),
              value: powerText,
              hint: info.pstate || null,
            }),
            h(Stat, { label: t('gpu.fan'), value: fmtPct(lang, info.fanPct, 0) }),
            h(Stat, {
              label: t('gpu.clock'),
              value: clockText,
              hint: clockHint,
            }),
          ),
          h(
            'div',
            { className: 'hm-subsection' },
            h('div', { className: 'hm-subtitle' }, t('gpu.memory')),
            h(Meter, {
              value: mem.usagePct,
              status: memoryStatus,
              label:
                t('gpu.memory') +
                ' · ' +
                fmtBytes(lang, mem.usedBytes) +
                ' / ' +
                fmtBytes(lang, mem.totalBytes),
              lang,
            }),
            h(
              'div',
              { className: 'hm-stats hm-stats-2' },
              h(Stat, {
                compact: true,
                label: t('gpu.memoryUsed'),
                value: fmtBytes(lang, mem.usedBytes),
                hint: t('mem.of', { v: fmtBytes(lang, mem.totalBytes) }),
              }),
              h(Stat, {
                compact: true,
                label: t('gpu.memoryFree'),
                value: fmtBytes(lang, mem.freeBytes),
              }),
            ),
          ),
          h(
            'div',
            { className: 'hm-subsection' },
            h('div', { className: 'hm-subtitle' }, t('gpu.io')),
            h(
              'div',
              { className: 'hm-io-grid' },
              h(Stat, {
                compact: true,
                label: t('gpu.pcieRx'),
                value: fmtRate(lang, io.pcieRxBps),
              }),
              h(Stat, {
                compact: true,
                label: t('gpu.pcieTx'),
                value: fmtRate(lang, io.pcieTxBps),
              }),
              h(Stat, {
                compact: true,
                label: t('gpu.memUtil'),
                value: fmtPct(lang, io.memoryUtilPct, 1),
              }),
              h(Stat, {
                compact: true,
                label: t('gpu.pcie'),
                value: pcieLink || '—',
              }),
            ),
          ),
          h(
            'div',
            { className: 'hm-subsection' },
            h(
              'div',
              { className: 'hm-gpu-load-head' },
              h('div', { className: 'hm-subtitle' }, t('gpu.load')),
              h('span', { className: 'hm-card-meta' }, t('gpu.processes', { n: procs.length })),
            ),
            engineItems.length
              ? h(
                  'div',
                  { className: 'hm-breakdown' },
                  engineItems.map((item) =>
                    h(
                      'span',
                      { className: 'hm-chip', key: item.label },
                      item.label + ' ' + fmtPct(lang, item.value, 0),
                    ),
                  ),
                )
              : null,
            procs.length
              ? h(
                  'div',
                  { className: 'hm-gpu-procs' },
                  procs.map((proc, index) =>
                    h(
                      'div',
                      {
                        className: 'hm-gpu-proc',
                        key: (proc.pid != null ? proc.pid : '?') + '-' + index,
                      },
                      h(
                        'span',
                        { className: 'hm-gpu-proc-pid' },
                        proc.pid != null ? String(proc.pid) : '—',
                      ),
                      h(
                        'span',
                        { className: 'hm-gpu-proc-name', title: proc.name || '' },
                        proc.name || t('noData'),
                      ),
                      proc.type
                        ? h('span', { className: 'hm-tag' }, proc.type)
                        : h('span', { className: 'hm-gpu-proc-type' }, ''),
                      h(
                        'span',
                        { className: 'hm-gpu-proc-mem' },
                        fmtBytes(lang, proc.memoryBytes),
                      ),
                    ),
                  ),
                )
              : h('div', { className: 'hm-muted' }, t('gpu.noProcesses')),
          ),
        )
      }
      return h(
        SectionCard,
        {
          title: t('gpu.title'),
          status: gpu.status,
          t,
          lang,
          reasons: gpu.reasons,
          incomplete: gpu.incomplete,
          meta,
        },
        gpu.error && list.length
          ? h('div', { className: 'hm-temp-note hm-value-warn' }, gpuErrorText(gpu, t))
          : null,
        list.length === 0
          ? h(
              'div',
              { className: 'hm-muted' },
              gpu.pending ? t('gpu.checking') : gpuErrorText(gpu, t),
            )
          : h('div', { className: 'hm-gpu-grid' }, list.map(renderGpu)),
      )
    }

    function HistorySection({ history, snap, t, lang }) {
      const points = history || []
      const gpuAvailable = !!(snap.gpu && snap.gpu.enabled !== false && snap.gpu.available === true)
      const first = points.length ? points[0].t : null
      const lastT = points.length ? points[points.length - 1].t : null
      const axisLeft = first ? fmtClock(first) : ''
      const axisRight = lastT ? fmtClock(lastT) : ''
      const frame = (key, values) => values.map((p) => (p[key] == null ? null : p[key]))
      const pctFmt = (v) => fmtPct(lang, v, 1)
      const tempFmt = (v) => fmtTemp(lang, v)
      const rateFmt = (v) => (v == null ? '—' : fmtNumber(lang, v, 2) + ' ' + t('chart.unitRate'))
      const toMiB = (v) => (v == null ? null : v / 1048576)
      const minutes = Math.max(1, Math.round((snap.historyWindowSec || 600) / 60))
      return h(
        SectionCard,
        {
          title: t('hist.title'),
          t,
          meta: h('span', { className: 'hm-card-meta' }, t('historyFor', { m: minutes })),
        },
        h(
          'div',
          { className: 'hm-chart-grid' },
          h(LineChart, {
            title: t('hist.cpuMem'),
            t,
            lang,
            max: 100,
            unit: '%',
            format: pctFmt,
            axisLeft,
            axisRight,
            series: [
              { label: t('chart.cpu'), tone: 'brand', values: frame('cpu', points) },
              { label: t('chart.mem'), tone: 'success', values: frame('mem', points) },
            ],
          }),
          gpuAvailable
            ? h(LineChart, {
                title: t('hist.gpu'),
                t,
                lang,
                max: 100,
                unit: '%',
                format: pctFmt,
                axisLeft,
                axisRight,
                series: [
                  { label: t('chart.gpu'), tone: 'brand', values: frame('gpu', points) },
                  { label: t('chart.gpuMem'), tone: 'success', values: frame('gpuMem', points) },
                ],
              })
            : null,
          h(LineChart, {
            title: t('hist.temp'),
            t,
            lang,
            max: 100,
            unit: t('chart.unitTemp'),
            format: tempFmt,
            axisLeft,
            axisRight,
            series: [
              { label: t('chart.cpuTemp'), tone: 'warn', values: frame('temp', points) },
              { label: t('chart.diskTemp'), tone: 'brand', values: frame('diskTemp', points) },
              ...(gpuAvailable
                ? [{ label: t('chart.gpuTemp'), tone: 'success', values: frame('gpuTemp', points) }]
                : []),
            ],
          }),
          gpuAvailable
            ? h(LineChart, {
                title: t('hist.gpuIo'),
                t,
                lang,
                unit: t('chart.unitRate'),
                format: rateFmt,
                axisLeft,
                axisRight,
                series: [
                  { label: t('chart.gpuRx'), tone: 'brand', values: frame('gpuRx', points).map(toMiB) },
                  { label: t('chart.gpuTx'), tone: 'success', values: frame('gpuTx', points).map(toMiB) },
                ],
              })
            : null,
          h(LineChart, {
            title: t('hist.net'),
            t,
            lang,
            unit: t('chart.unitRate'),
            format: rateFmt,
            axisLeft,
            axisRight,
            series: [
              { label: t('chart.rx'), tone: 'brand', values: frame('netRx', points).map(toMiB) },
              { label: t('chart.tx'), tone: 'success', values: frame('netTx', points).map(toMiB) },
            ],
          }),
          h(LineChart, {
            title: t('hist.disk'),
            t,
            lang,
            unit: t('chart.unitRate'),
            format: rateFmt,
            axisLeft,
            axisRight,
            series: [
              { label: t('chart.read'), tone: 'brand', values: frame('diskRead', points).map(toMiB) },
              { label: t('chart.write'), tone: 'success', values: frame('diskWrite', points).map(toMiB) },
            ],
          }),
        ),
      )
    }

    function SummaryGrid({ snap, history, t, lang }) {
      const cpu = snap.cpu
      const memory = snap.memory
      const gpu = snap.gpu || { enabled: false }
      const gpuAvailable = gpu.available === true
      const showGpu = gpu.enabled !== false
      const disks = snap.disks || []
      const network = snap.network || { interfaces: [], totals: {} }
      const points = history || []
      const diskUsageValues = disks.map((d) => d.usagePct).filter((v) => v != null)
      const diskUsageMax = diskUsageValues.length ? Math.max(...diskUsageValues) : null
      const diskTempValues = disks.map((d) => d.temperatureC).filter((v) => v != null)
      const diskTempMax = diskTempValues.length ? Math.max(...diskTempValues) : null
      const diskRead = disks.reduce((sum, d) => sum + ((d.io && d.io.readBps) || 0), 0)
      const diskWrite = disks.reduce((sum, d) => sum + ((d.io && d.io.writeBps) || 0), 0)
      const disksStatus = worstStatus(disks.map((d) => d.status))
      const diskReasons = combineReasonLists(disks.map((d) => d.reasons)).filter(
        (reason) => reason && reason.severity !== 'unknown',
      )
      const netRx = network.totals ? network.totals.rxBps : null
      const netTx = network.totals ? network.totals.txBps : null
      const netCombined = netRx != null || netTx != null ? (netRx || 0) + (netTx || 0) : null
      const netTotal = (p) =>
        p.netRx != null || p.netTx != null ? (p.netRx || 0) + (p.netTx || 0) : null
      const cpuLoad1 = cpu.load && cpu.load.load1 != null ? fmtNumber(lang, cpu.load.load1, 2) : '—'
      return h(
        'div',
        { className: 'hm-summary-grid' },
        h(
          SummaryCard,
          {
            title: t('cpu.title'),
            value: fmtPct(lang, cpu.usagePct, 1),
            status: cpu.status,
            t,
            lang,
            reasons: cpu.reasons,
            incomplete: cpu.incomplete,
            sub: t('cpu.temp') + ': ' + fmtTemp(lang, cpu.temperatureC) + ' · ' + t('cpu.load') + ': ' + cpuLoad1,
          },
          h(Sparkline, { values: points.map((p) => p.cpu), tone: 'brand', max: 100, min: 0, t }),
        ),
        h(
          SummaryCard,
          {
            title: t('mem.title'),
            value: fmtPct(lang, memory.usagePct, 1),
            status: memory.status,
            t,
            lang,
            reasons: memory.reasons,
            incomplete: memory.incomplete,
            sub:
              fmtBytes(lang, memory.usedBytes) +
              ' / ' +
              fmtBytes(lang, memory.totalBytes) +
              ' · ' +
              t('mem.swap') +
              ' ' +
              fmtPct(lang, memory.swapUsagePct, 0),
          },
          h(Sparkline, { values: points.map((p) => p.mem), tone: 'success', max: 100, min: 0, t }),
        ),
        showGpu
          ? h(
              SummaryCard,
              {
                title: t('gpu.title'),
                value: gpuAvailable ? fmtPct(lang, gpu.usagePct, 1) : '—',
                status: gpuAvailable ? gpu.status : 'unknown',
                t,
                lang,
                reasons: gpu.reasons,
                incomplete: gpu.incomplete,
                sub: gpuAvailable
                  ? t('gpu.memory') +
                    ': ' +
                    fmtBytes(lang, gpu.memory ? gpu.memory.usedBytes : null) +
                    ' / ' +
                    fmtBytes(lang, gpu.memory ? gpu.memory.totalBytes : null) +
                    ' · ' +
                    fmtTemp(lang, gpu.temperatureC)
                  : gpu.pending
                    ? t('gpu.checking')
                    : gpuErrorText(gpu, t),
              },
              h(Sparkline, {
                values: points.map((p) => p.gpu),
                tone: 'brand',
                max: 100,
                min: 0,
                t,
              }),
            )
          : null,
        h(
          SummaryCard,
          {
            title: t('disks.title'),
            value: diskUsageMax != null ? fmtPct(lang, diskUsageMax, 1) : '—',
            status: disksStatus,
            t,
            lang,
            reasons: diskReasons,
            incomplete: false,
            sub:
              t('disks.temp') +
              ': ' +
              fmtTemp(lang, diskTempMax) +
              ' · ' +
              fmtRate(lang, diskRead) +
              ' / ' +
              fmtRate(lang, diskWrite),
          },
          h(Sparkline, { values: points.map((p) => p.diskUtil), tone: 'brand', max: 100, min: 0, t }),
        ),
        h(
          SummaryCard,
          {
            title: t('net.title'),
            value: netCombined != null ? fmtRate(lang, netCombined) : '—',
            status: network.status,
            t,
            lang,
            reasons: network.reasons,
            incomplete: network.incomplete,
            sub: 'RX ' + fmtRate(lang, netRx) + ' · TX ' + fmtRate(lang, netTx),
          },
          h(Sparkline, { values: points.map(netTotal), tone: 'success', t }),
        ),
      )
    }

    function MonitorPage() {
      const lang = useLang()
      const t = makeT(lang)
      const um = useHostStore()
      const snap = um.snap
      const ready = !!(snap && snap.ready)
      const history = um.history || []
      const generatedAt = snap && snap.generatedAt ? fmtClock(snap.generatedAt) : null
      const header = h(
        'header',
        { className: 'hm-head' },
        h(
          'div',
          { className: 'hm-head-main' },
          h('h1', { className: 'hm-title' }, t('page.title')),
          snap && snap.host
            ? h(
                'div',
                { className: 'hm-subtitle' },
                [snap.host.hostname, snap.host.osName, snap.host.kernel].filter(Boolean).join(' · '),
              )
            : null,
          ready
            ? h(
                'div',
                { className: 'hm-meta' },
                h('span', { className: 'hm-chip' }, t('host.cores', { n: snap.host.cores })),
                h(
                  'span',
                  { className: 'hm-chip' },
                  t('host.uptime', { v: fmtUptime(lang, snap.host.uptimeSec) }),
                ),
                h('span', { className: 'hm-chip' }, t('updated') + ' ' + generatedAt),
                h(
                  'span',
                  { className: 'hm-chip' },
                  t('every', { s: Math.round((snap.intervalMs || 2000) / 1000) }),
                ),
                um.paused ? h('span', { className: 'hm-chip hm-chip-warn' }, t('paused')) : null,
              )
            : null,
        ),
        h(
          'div',
          { className: 'hm-head-actions' },
          ready
            ? h(
                'span',
                { className: 'hm-overall' },
                h('span', { className: 'hm-overall-label' }, t('overall')),
                h(StatusControl, {
                  status: snap.overallStatus,
                  t,
                  lang,
                  reasons: snap.overallReasons,
                  incomplete: snap.incomplete,
                  showLine: false,
                }),
              )
            : null,
          h(
            'button',
            {
              type: 'button',
              className: 'hm-btn',
              onClick: um.paused ? um.resume : um.pause,
              disabled: !ready,
            },
            um.paused ? t('resume') : t('pause'),
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'hm-btn',
              onClick: um.refresh,
              disabled: um.refreshing || !ready,
            },
            t('refresh'),
          ),
        ),
      )

      let body
      if (!snap) {
        body = um.error
          ? h(
              'div',
              { className: 'hm-state' },
              h('div', { className: 'hm-state-title' }, t('error.title')),
              h('div', { className: 'hm-state-text' }, errorText(um.error, t)),
              h(
                'button',
                { type: 'button', className: 'hm-btn', onClick: um.refresh, disabled: um.refreshing },
                t('retry'),
              ),
            )
          : h('div', { className: 'hm-state' }, h('div', { className: 'hm-state-text' }, t('loading')))
      } else if (!ready) {
        body = h('div', { className: 'hm-state' }, h('div', { className: 'hm-state-text' }, t('loading')))
      } else {
        body = [
          um.error
            ? h(
                'div',
                { className: 'hm-banner', role: 'status', key: 'banner' },
                h('span', null, errorText(um.error, t) + ' ' + t('error.stale')),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'hm-btn hm-btn-small',
                    onClick: um.refresh,
                    disabled: um.refreshing,
                  },
                  t('retry'),
                ),
              )
            : null,
          h(SummaryGrid, { key: 'summary', snap, history, t, lang }),
          h(
            'div',
            { className: 'hm-vitals-grid', key: 'vitals' },
            h(CpuSection, { cpu: snap.cpu, t, lang }),
            h(MemorySection, { memory: snap.memory, t, lang, thresholds: snap.thresholds }),
            h(GpuSection, {
              key: 'gpu',
              gpu: snap.gpu,
              gpus: snap.gpus || [],
              t,
              lang,
              thresholds: snap.thresholds,
            }),
            h(NetworkSection, {
              key: 'network',
              network: snap.network || { interfaces: [] },
              t,
              lang,
              thresholds: snap.thresholds,
            }),
          ),
          h(DisksSection, {
            key: 'disks',
            disks: snap.disks || [],
            t,
            lang,
            thresholds: snap.thresholds,
          }),
          h(HistorySection, { key: 'history', history, snap, t, lang }),
          h('div', { className: 'hm-footer', key: 'footer' }, t('readonlyNote')),
        ]
      }

      return h('div', { className: 'hm-root' }, h('div', { className: 'hm-page' }, header, body))
    }

    function CompactBar({ ctx }) {
      const lang = useLang()
      const t = makeT(lang)
      const um = useHostStore()
      const snap = um.snap
      if (snap && snap.ui && snap.ui.compactBar === false) return null
      const ready = !!(snap && snap.ready)
      const open = () => {
        try {
          if (ctx && ctx.layout && typeof ctx.layout.selectPanel === 'function') {
            ctx.layout.selectPanel('host-monitor')
          }
        } catch (e) {
          // ignore navigation failure
        }
      }
      let items = null
      if (ready) {
        const cpu = snap.cpu
        const memory = snap.memory
        const gpu = snap.gpu
        const disks = snap.disks || []
        const net = snap.network || {}
        const netRx = net.totals ? net.totals.rxBps : null
        const netTx = net.totals ? net.totals.txBps : null
        const netCombined = netRx != null || netTx != null ? (netRx || 0) + (netTx || 0) : null
        const diskIo = disks.reduce(
          (sum, d) => sum + ((d.io && d.io.readBps) || 0) + ((d.io && d.io.writeBps) || 0),
          0,
        )
        const gpuItem =
          gpu && gpu.enabled !== false && gpu.available
            ? h(
                'span',
                { className: 'hm-bar-item', key: 'gpu' },
                h('span', { className: 'hm-bar-k' }, t('bar.gpu')),
                h('span', { className: 'hm-bar-v' }, fmtPct(lang, gpu.usagePct, 0)),
              )
            : null
        items = [
          h(
            'span',
            { className: 'hm-bar-item', key: 'cpu' },
            h('span', { className: 'hm-bar-k' }, t('bar.cpu')),
            h('span', { className: 'hm-bar-v' }, fmtPct(lang, cpu.usagePct, 0)),
          ),
          h(
            'span',
            { className: 'hm-bar-item', key: 'ram' },
            h('span', { className: 'hm-bar-k' }, t('bar.ram')),
            h('span', { className: 'hm-bar-v' }, fmtPct(lang, memory.usagePct, 0)),
          ),
          gpuItem,
          h(
            'span',
            { className: 'hm-bar-item hm-bar-opt1', key: 'temp' },
            h('span', { className: 'hm-bar-k' }, t('bar.temp')),
            h('span', { className: 'hm-bar-v' }, fmtTemp(lang, cpu.temperatureC)),
          ),
          h(
            'span',
            { className: 'hm-bar-item hm-bar-opt2', key: 'load' },
            h('span', { className: 'hm-bar-k' }, t('bar.load')),
            h(
              'span',
              { className: 'hm-bar-v' },
              cpu.load && cpu.load.load1 != null ? fmtNumber(lang, cpu.load.load1, 2) : '—',
            ),
          ),
          h(
            'span',
            { className: 'hm-bar-item hm-bar-opt2', key: 'net' },
            h('span', { className: 'hm-bar-k' }, t('bar.net')),
            h('span', { className: 'hm-bar-v' }, netCombined != null ? fmtRate(lang, netCombined) : '—'),
          ),
          h(
            'span',
            { className: 'hm-bar-item hm-bar-opt2', key: 'io' },
            h('span', { className: 'hm-bar-k' }, t('bar.io')),
            h('span', { className: 'hm-bar-v' }, fmtRate(lang, diskIo)),
          ),
        ]
      }
      const dotStatus = ready ? snap.overallStatus : um.error ? 'warn' : 'unknown'
      let barTitle = t('bar.open')
      if (ready) {
        const list = sortReasonList(snap.overallReasons)
        const statusLabel = t('status.' + (snap.overallStatus || 'unknown'))
        if (list.length) {
          const more = list.length - 1
          barTitle =
            t('bar.open') +
            '\n' +
            statusLabel +
            ': ' +
            formatReason(list[0], t, lang) +
            (more > 0 ? ' ' + t('reasons.more', { n: more }) : '')
        } else if (snap.incomplete) {
          barTitle = t('bar.open') + '\n' + statusLabel + ': ' + t('status.partial')
        }
      }
      return h(
        'button',
        {
          type: 'button',
          className: 'hm-bar',
          onClick: open,
          'aria-label': t('bar.open'),
          title: barTitle,
        },
        h(
          'span',
          { className: 'hm-bar-lead' },
          h('span', { className: 'hm-dot hm-dot-' + dotStatus, 'aria-hidden': true }),
          h(
            'span',
            { className: 'hm-bar-host' },
            snap && snap.host && snap.host.hostname ? snap.host.hostname : t('panel.title'),
          ),
        ),
        items || h('span', { className: 'hm-bar-item hm-bar-muted' }, um.error ? t('bar.noData') : t('loadingShort')),
        um.paused && ready ? h('span', { className: 'hm-bar-paused' }, t('bar.paused')) : null,
        h('span', { className: 'hm-bar-spacer' }),
        h('span', { className: 'hm-bar-open', 'aria-hidden': true }, '→'),
      )
    }

    function PanelIcon(props) {
      const size = props && props.size ? props.size : 18
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.7,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('rect', { x: 3, y: 4, width: 18, height: 12.5, rx: 2 }),
        h('path', { d: 'M8 20h8' }),
        h('path', { d: 'M12 16.5V20' }),
        h('path', { d: 'M6 10h3l1.5-2.8L13 13l1.5-3H18' }),
      )
    }

    const CSS = `
.hm-root { height: 100%; min-height: 0; display: flex; flex-direction: column; overflow: hidden; background: var(--hm-canvas, var(--dsw-alias-bg-base)); color: var(--dsw-alias-label-primary); }
body:not([data-ds-dark-theme]) .hm-root { --hm-canvas: var(--dsw-static-neutral-bluish-75); }
.hm-page { flex: 1; min-height: 0; width: 100%; box-sizing: border-box; overflow: auto; padding: 24px 28px 32px; display: flex; flex-direction: column; gap: 16px; container-type: inline-size; }
.hm-page > * { width: 100%; margin-left: auto; margin-right: auto; box-sizing: border-box; min-width: 0; }
.hm-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.hm-head-main { min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.hm-title { margin: 0; font-size: 20px; font-weight: 600; letter-spacing: -0.01em; line-height: 1.3; color: var(--dsw-alias-label-primary); }
.hm-subtitle { font-size: 12.5px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.hm-meta { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.hm-chip { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; font-size: 11.5px; line-height: 1.5; color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); white-space: nowrap; }
.hm-chip-warn { color: var(--dsw-alias-state-warn-label); }
.hm-head-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.hm-overall { display: flex; align-items: flex-start; gap: 8px; margin-right: 4px; }
.hm-overall-label { font-size: 12px; line-height: 1.45; color: var(--dsw-alias-label-secondary); }
.hm-btn { height: 30px; padding: 0 12px; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12.5px; cursor: pointer; }
.hm-btn:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
.hm-btn:disabled { opacity: 0.5; cursor: default; }
.hm-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.hm-btn-small { height: 26px; padding: 0 10px; font-size: 12px; }
.hm-pill { display: inline-flex; align-items: center; gap: 6px; padding: 2px 8px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); font-size: 11.5px; line-height: 1.45; color: var(--dsw-alias-label-secondary); white-space: nowrap; }
.hm-pill-ok { color: var(--dsw-alias-state-success-primary); }
.hm-pill-warn { color: var(--dsw-alias-state-warn-primary); }
.hm-pill-crit { color: var(--dsw-alias-state-error-primary); }
.hm-pill-unknown { color: var(--dsw-alias-label-tertiary); }
.hm-pill-button { font-family: inherit; cursor: pointer; }
.hm-pill-button:hover { border-color: var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); }
.hm-pill-button:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.hm-pill-caret { font-size: 9px; line-height: 1; opacity: 0.75; margin-left: -1px; }
.hm-status { position: relative; display: flex; flex-direction: column; align-items: flex-end; gap: 3px; min-width: 0; }
.hm-status-head { display: flex; align-items: center; justify-content: flex-end; gap: 6px; }
.hm-partial { padding: 0; border: 0; background: transparent; font: inherit; font-size: 11px; line-height: 1.35; color: var(--dsw-alias-label-tertiary); text-align: right; cursor: pointer; text-decoration: underline dotted; text-underline-offset: 2px; }
.hm-partial:hover { color: var(--dsw-alias-label-secondary); }
.hm-reason-line { display: block; max-width: 290px; padding: 0; border: 0; background: transparent; font-family: inherit; font-size: 11.5px; line-height: 1.4; text-align: right; cursor: pointer; color: var(--dsw-alias-label-secondary); }
.hm-reason-line:hover .hm-reason-text { text-decoration: underline; text-underline-offset: 2px; }
.hm-reason-line:focus-visible, .hm-partial:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; border-radius: 3px; }
.hm-reason-text { overflow-wrap: anywhere; }
.hm-reason-line-warn .hm-reason-text { color: var(--dsw-alias-state-warn-primary); }
.hm-reason-line-crit .hm-reason-text { color: var(--dsw-alias-state-error-primary); }
.hm-reason-more { margin-left: 2px; color: var(--dsw-alias-label-tertiary); white-space: nowrap; }
.hm-reason-panel { position: absolute; top: calc(100% + 6px); right: 0; z-index: 40; width: min(360px, calc(100vw - 40px)); max-height: 320px; overflow: auto; padding: 10px 12px; border-radius: 10px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18); text-align: left; white-space: normal; cursor: default; }
.hm-reason-title { margin-bottom: 7px; font-size: 11px; font-weight: 600; letter-spacing: 0.02em; text-transform: uppercase; color: var(--dsw-alias-label-secondary); }
.hm-reason-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 7px; }
.hm-reason-item { display: flex; align-items: flex-start; gap: 8px; font-size: 12px; line-height: 1.45; color: var(--dsw-alias-label-primary); }
.hm-reason-item .hm-dot { margin-top: 5px; }
.hm-reason-item-text { min-width: 0; overflow-wrap: anywhere; }
.hm-dot { width: 7px; height: 7px; border-radius: 50%; display: inline-block; flex: none; background: var(--dsw-alias-state-idle-primary); }
.hm-dot-ok { background: var(--dsw-alias-state-success-primary); }
.hm-dot-warn { background: var(--dsw-alias-state-warn-primary); }
.hm-dot-crit { background: var(--dsw-alias-state-error-primary); }
.hm-dot-unknown { background: var(--dsw-alias-state-idle-primary); }
.hm-fill-brand { background: var(--dsw-alias-brand-primary); fill: var(--dsw-alias-brand-primary); }
.hm-stroke-brand { stroke: var(--dsw-alias-brand-primary); }
.hm-fill-success { background: var(--dsw-alias-state-success-primary); fill: var(--dsw-alias-state-success-primary); }
.hm-stroke-success { stroke: var(--dsw-alias-state-success-primary); }
.hm-fill-warn { background: var(--dsw-alias-state-warn-primary); fill: var(--dsw-alias-state-warn-primary); }
.hm-stroke-warn { stroke: var(--dsw-alias-state-warn-primary); }
.hm-fill-error { background: var(--dsw-alias-state-error-primary); fill: var(--dsw-alias-state-error-primary); }
.hm-stroke-error { stroke: var(--dsw-alias-state-error-primary); }
.hm-fill-idle { background: var(--dsw-alias-state-idle-primary); fill: var(--dsw-alias-state-idle-primary); }
.hm-stroke-idle { stroke: var(--dsw-alias-state-idle-primary); }
.hm-fill-ok { background: var(--dsw-alias-brand-primary); }
.hm-fill-crit { background: var(--dsw-alias-state-error-primary); }
.hm-fill-unknown { background: var(--dsw-alias-state-idle-primary); }
.hm-summary-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 175px), 1fr)); gap: 12px; }
.hm-summary { display: flex; flex-direction: column; gap: 8px; padding: 14px 16px 12px; border-radius: 12px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); min-width: 0; }
.hm-summary-head { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; gap: 4px 8px; }
.hm-summary-head .hm-status { display: contents; }
.hm-summary-head .hm-status-head { grid-column: 2; grid-row: 1; justify-self: end; }
.hm-summary-head .hm-reason-line { grid-column: 1 / -1; grid-row: 2; justify-self: stretch; max-width: 100%; }
.hm-summary-head .hm-partial { grid-column: 1 / -1; grid-row: 2; justify-self: end; }
.hm-summary-head .hm-reason-panel { top: calc(100% + 6px); right: 0; }
.hm-summary-title { font-size: 11.5px; font-weight: 600; letter-spacing: 0.02em; text-transform: uppercase; color: var(--dsw-alias-label-secondary); }
.hm-summary-value { font-size: 25px; font-weight: 650; line-height: 1.1; letter-spacing: -0.02em; color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hm-summary-spark { height: 40px; }
.hm-summary-sub { font-size: 11.5px; line-height: 1.5; color: var(--dsw-alias-label-secondary); min-height: 17px; overflow-wrap: anywhere; }
.hm-spark { width: 100%; height: 40px; display: block; }
.hm-spark-empty { height: 40px; display: flex; align-items: center; font-size: 11.5px; color: var(--dsw-alias-label-tertiary); }
.hm-card { display: flex; flex-direction: column; gap: 14px; padding: 16px 18px; border-radius: 12px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); min-width: 0; }
body:not([data-ds-dark-theme]) .hm-summary, body:not([data-ds-dark-theme]) .hm-card { border-color: var(--dsw-alias-border-l2); box-shadow: var(--dsw-shadow-lv1), var(--dsw-shadow-lv1-blur); }
.hm-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.hm-card-head-left { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.hm-card-title { margin: 0; font-size: 14px; font-weight: 600; line-height: 1.4; color: var(--dsw-alias-label-primary); }
.hm-card-meta { font-size: 11.5px; color: var(--dsw-alias-label-tertiary); }
.hm-vitals-grid { display: grid; grid-template-columns: 1fr; gap: 16px; align-items: stretch; }
.hm-big-row { display: flex; align-items: flex-end; gap: 16px; }
.hm-big-block { display: flex; flex-direction: column; gap: 2px; flex: none; max-width: 60%; }
.hm-big { font-size: 30px; font-weight: 650; line-height: 1.05; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; color: var(--dsw-alias-label-primary); }
.hm-big-label { font-size: 11.5px; color: var(--dsw-alias-label-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hm-big-meter { flex: 1; min-width: 60px; padding-bottom: 6px; }
.hm-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 10px 14px; }
.hm-stats-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.hm-stat { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.hm-stat-label { font-size: 11.5px; color: var(--dsw-alias-label-secondary); line-height: 1.4; }
.hm-stat-value { font-size: 14px; font-weight: 550; color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.hm-stat-hint { font-size: 11px; color: var(--dsw-alias-label-tertiary); line-height: 1.45; overflow-wrap: anywhere; }
.hm-stat-compact .hm-stat-value { font-size: 12.5px; }
.hm-stat-compact .hm-stat-label { font-size: 11px; }
.hm-value-warn { color: var(--dsw-alias-state-warn-primary); }
.hm-value-crit { color: var(--dsw-alias-state-error-primary); }
.hm-breakdown { display: flex; flex-wrap: wrap; gap: 6px; }
.hm-subsection { display: flex; flex-direction: column; gap: 8px; border-top: 1px solid var(--dsw-alias-border-l1); padding-top: 12px; }
.hm-subtitle { font-size: 11.5px; font-weight: 600; color: var(--dsw-alias-label-secondary); letter-spacing: 0.02em; text-transform: uppercase; }
.hm-cores { display: grid; grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); gap: 6px 12px; }
.hm-core { display: grid; grid-template-columns: 26px 1fr auto; align-items: center; gap: 6px; font-size: 11px; color: var(--dsw-alias-label-secondary); }
.hm-core-id { font-variant-numeric: tabular-nums; }
.hm-core-bar { height: 4px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); overflow: hidden; }
.hm-core-fill { height: 100%; border-radius: 999px; background: var(--dsw-alias-brand-primary); transition: width 0.35s ease; }
.hm-core-val { font-variant-numeric: tabular-nums; color: var(--dsw-alias-label-primary); min-width: 30px; text-align: right; }
.hm-swap-block { display: flex; flex-direction: column; gap: 8px; border-top: 1px solid var(--dsw-alias-border-l1); padding-top: 12px; }
.hm-meter-block { display: flex; flex-direction: column; gap: 6px; width: 100%; }
.hm-meter-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.hm-meter-value { color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; }
.hm-meter { height: 7px; width: 100%; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); overflow: hidden; }
.hm-meter-fill { height: 100%; border-radius: 999px; transition: width 0.35s ease; min-width: 0; }
.hm-muted { font-size: 12px; color: var(--dsw-alias-label-tertiary); line-height: 1.5; }
.hm-disk-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 12px; }
.hm-disk { display: flex; flex-direction: column; gap: 10px; padding: 12px 14px; border-radius: 10px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base); min-width: 0; }
.hm-disk-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.hm-disk-name { display: flex; align-items: center; gap: 8px; min-width: 0; }
.hm-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hm-badge { display: inline-flex; align-items: center; padding: 1px 6px; border-radius: 5px; border: 1px solid var(--dsw-alias-border-l1); font-size: 10.5px; font-weight: 600; letter-spacing: 0.02em; color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-2); white-space: nowrap; }
.hm-disk-model { font-size: 11.5px; color: var(--dsw-alias-label-tertiary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hm-temp-block { display: flex; flex-direction: column; gap: 2px; }
.hm-temp-row { display: flex; align-items: baseline; flex-wrap: wrap; gap: 8px; }
.hm-temp-value { font-size: 16px; font-weight: 600; font-variant-numeric: tabular-nums; color: var(--dsw-alias-label-primary); }
.hm-tag { font-size: 10px; padding: 1px 5px; border-radius: 4px; border: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-tertiary); background: var(--dsw-alias-bg-layer-2); }
.hm-temp-note { font-size: 11px; color: var(--dsw-alias-label-tertiary); line-height: 1.4; }
.hm-mounts { display: flex; flex-direction: column; gap: 8px; }
.hm-mount { display: flex; flex-direction: column; gap: 4px; }
.hm-mount-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; font-size: 11.5px; }
.hm-mount-path { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; color: var(--dsw-alias-label-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
.hm-mount-val { color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; white-space: nowrap; }
.hm-mini-bar { height: 4px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); overflow: hidden; }
.hm-mini-fill { height: 100%; border-radius: 999px; transition: width 0.35s ease; }
.hm-io-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 12px; padding-top: 10px; border-top: 1px solid var(--dsw-alias-border-l1); }
.hm-iface-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 12px; }
.hm-iface { display: flex; flex-direction: column; gap: 9px; padding: 12px 14px; border-radius: 10px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base); min-width: 0; }
.hm-iface-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.hm-iface-name { display: flex; align-items: center; gap: 8px; min-width: 0; }
.hm-gpu-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); gap: 12px; }
.hm-gpu { display: flex; flex-direction: column; gap: 10px; padding: 12px 14px; border-radius: 10px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base); min-width: 0; }
.hm-gpu-name { font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hm-gpu .hm-io-grid { border-top: 0; padding-top: 0; }
.hm-gpu-load-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.hm-gpu-procs { display: flex; flex-direction: column; gap: 4px; max-height: 160px; overflow: auto; }
.hm-gpu-proc { display: grid; grid-template-columns: 52px minmax(0, 1fr) auto auto; align-items: center; gap: 8px; font-size: 11.5px; }
.hm-gpu-proc-pid { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hm-gpu-proc-name { color: var(--dsw-alias-label-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
.hm-gpu-proc-mem { color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; white-space: nowrap; }
.hm-iface-addr { font-size: 11.5px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; line-height: 1.5; }
.hm-iface-meta { font-size: 11.5px; color: var(--dsw-alias-label-tertiary); }
.hm-net-rates { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; padding-top: 8px; border-top: 1px solid var(--dsw-alias-border-l1); }
.hm-rate { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.hm-rate-label { font-size: 11px; color: var(--dsw-alias-label-secondary); letter-spacing: 0.02em; }
.hm-rate-value { font-size: 15px; font-weight: 600; font-variant-numeric: tabular-nums; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
.hm-rate-sub { font-size: 10.5px; color: var(--dsw-alias-label-tertiary); }
.hm-net-errors { font-size: 11px; color: var(--dsw-alias-label-tertiary); }
.hm-chart-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.hm-chart { display: flex; flex-direction: column; gap: 8px; padding: 12px 14px; border-radius: 10px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base); min-width: 0; }
.hm-chart-head { display: flex; flex-direction: column; gap: 4px; }
.hm-chart-title { font-size: 12px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.hm-chart-legend { display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: 11px; color: var(--dsw-alias-label-secondary); }
.hm-legend-item { display: inline-flex; align-items: center; gap: 5px; min-width: 0; }
.hm-legend-swatch { width: 12px; height: 2px; border-radius: 2px; flex: none; display: inline-block; }
.hm-legend-label { color: var(--dsw-alias-label-secondary); }
.hm-legend-value { color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; font-weight: 550; }
.hm-chart-canvas { position: relative; height: 104px; min-width: 0; }
.hm-chart-gridlines { position: absolute; inset: 0; pointer-events: none; }
.hm-grid-line { position: absolute; left: 0; right: 0; height: 1px; background: var(--dsw-alias-border-l1); opacity: 0.65; }
.hm-chart-svg { position: relative; width: 100%; height: 104px; display: block; overflow: visible; }
.hm-chart-top { position: absolute; top: -2px; right: 0; font-size: 10px; color: var(--dsw-alias-label-tertiary); background: var(--dsw-alias-bg-base); padding: 0 3px; border-radius: 3px; pointer-events: none; }
.hm-chart-empty { height: 104px; display: flex; align-items: center; justify-content: center; font-size: 12px; color: var(--dsw-alias-label-tertiary); border: 1px dashed var(--dsw-alias-border-l1); border-radius: 8px; }
.hm-chart-axis { display: flex; justify-content: space-between; gap: 8px; font-size: 10.5px; color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; }
.hm-line { fill: none; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.hm-area { opacity: 0.12; stroke: none; }
.hm-point { stroke: none; }
.hm-banner { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding: 10px 14px; border-radius: 10px; border: 1px solid var(--dsw-alias-border-l1); border-left: 3px solid var(--dsw-alias-state-warn-primary); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.5; }
.hm-state { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; min-height: 220px; margin-top: 24px; margin-bottom: 24px; padding: 32px 20px; border: 1px dashed var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); text-align: center; color: var(--dsw-alias-label-secondary); font-size: 13px; max-width: 520px; }
.hm-state-title { font-size: 15px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.hm-state-text { line-height: 1.6; }
.hm-footer { font-size: 11px; color: var(--dsw-alias-label-tertiary); line-height: 1.5; padding-top: 2px; }
.hm-bar { width: 100%; height: 34px; flex: none; display: flex; align-items: center; gap: 16px; box-sizing: border-box; padding: 0 14px; border: 0; border-top: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font-family: inherit; font-size: 11.5px; line-height: 1; white-space: nowrap; overflow: hidden; cursor: pointer; text-align: left; }
.hm-bar:hover { background: var(--dsw-alias-bg-layer-2); }
.hm-bar:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: -2px; }
.hm-bar-lead { display: inline-flex; align-items: center; gap: 6px; min-width: 0; color: var(--dsw-alias-label-primary); font-weight: 600; }
.hm-bar-host { overflow: hidden; text-overflow: ellipsis; max-width: 160px; }
.hm-bar-item { display: inline-flex; align-items: baseline; gap: 5px; }
.hm-bar-k { color: var(--dsw-alias-label-tertiary); }
.hm-bar-v { color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; font-weight: 550; }
.hm-bar-muted { color: var(--dsw-alias-label-tertiary); }
.hm-bar-paused { padding: 1px 6px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-state-warn-primary); font-size: 10.5px; }
.hm-bar-spacer { flex: 1; }
.hm-bar-open { color: var(--dsw-alias-label-tertiary); font-size: 13px; }
@container (min-width: 720px) { .hm-vitals-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@container (min-width: 1400px) { .hm-vitals-grid { grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); } }
@container (min-width: 1200px) { .hm-chart-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@container (max-width: 719.98px) { .hm-chart-grid { grid-template-columns: 1fr; } }
@media (max-width: 1100px) { .hm-bar-item.hm-bar-opt2 { display: none; } }
@media (max-width: 860px) { .hm-bar-item.hm-bar-opt1 { display: none; } .hm-bar { gap: 10px; padding: 0 10px; } .hm-bar-open { display: none; } }
@media (max-width: 720px) { .hm-page { padding: 16px 14px 24px; gap: 12px; } .hm-big { font-size: 26px; } .hm-summary-value { font-size: 22px; } .hm-card { padding: 14px; } .hm-head-actions { width: 100%; } }
@media (max-width: 560px) { .hm-summary-grid { grid-template-columns: 1fr; } .hm-disk-grid { grid-template-columns: 1fr; } .hm-iface-grid { grid-template-columns: 1fr; } .hm-gpu-grid { grid-template-columns: 1fr; } }
@media (max-width: 480px) { .hm-bar-host { max-width: 90px; } .hm-bar { font-size: 11px; gap: 8px; } }
`

    return {
      inject: ['slots', 'layout'],
      apply(ctx) {
        const styleEl = document.createElement('style')
        styleEl.setAttribute('data-dsh-plugin', 'host-monitor')
        styleEl.textContent = CSS
        document.head.appendChild(styleEl)
        ctx.effect(() => () => {
          styleEl.remove()
        })
        ctx.effect(() => () => {
          stopStore()
        })
        function register(name, options, component) {
          const once = () =>
            ctx.slots.register(Object.assign({ name: name }, options || {}), component)
          return typeof ctx.slots.inject === 'function' ? ctx.slots.inject(name, once) : once()
        }
        register(
          'sidebar.panellist',
          { id: 'host-monitor', order: 41, label: () => translate(detectLang(), 'menu.title') },
          (props) => h(PanelIcon, props || {}),
        )
        register('main', { key: 'host-monitor' }, () => h(MonitorPage))
        register('shell.bottom', {}, () => h(CompactBar, { ctx }))
      },
    }
  },
})
