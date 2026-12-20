# DSH Host Monitor

Host resource monitor for the DeepSeek Harness Web UI: CPU, memory, disks and network — status, usage, I/O, load average and temperature. It adds a dedicated page to the left sidebar and a compact live status bar at the bottom of the window.

[Русская версия](#русская-версия)

![DSH Host Monitor page](docs/screenshot-page.png)

## Features

- **DSH-host monitor** page in the left sidebar:
  - summary cards for CPU, RAM, disks and network with status, usage and sparkline;
  - processor: usage, frequency, load average, temperature (`Tctl` / `Tccd1`), per-core utilization;
  - memory: used, available, cache, free, swap and swap in/out;
  - disks: model, type, temperature and source (`hwmon` / `smartctl` / `—`), mount points, space usage, read/write throughput, IOPS, latency, busy time;
  - network: interfaces, addresses, speed/MTU, RX/TX, link utilization, errors and drops;
  - 10-minute history charts: CPU/RAM, temperature, network RX/TX, disk read/write.
- **Compact bottom bar**: host name, CPU, RAM, temperature, load average, network and disk throughput. Click it to open the monitor page.
- **Languages**: Russian and English, following the web interface language.
- **Read-only**: reads `/proc`, `/sys`, `/proc/net/dev`, `/etc/os-release` and other system files; HDD temperature via `smartctl` is optional. Nothing is written to disk and nothing is sent over the network.
- **Sampling**: every 2 seconds; 300 history points (about 10 minutes) are kept in memory.
- No external npm dependencies.

![Compact bottom bar](docs/screenshot-compact.png)

## Requirements

- DSH with the Web UI profile on Linux (`/proc` and `/sys` are required).
- Optional: `smartmontools` and a `sudo` rule for HDD temperatures through `smartctl`.

## Install

### From the plugin catalog

After the plugin is listed in your DSH plugin catalog, open its card and install it.

### Directly from GitHub

1. Open the DSH Web UI.
2. Go to **Plugins** → **Add plugin**.
3. Enter `https://github.com/rusrisotto/dsh-host-monitor`, install and enable the plugin.
4. Refresh the page if the new menu item is not shown yet.

The plugin manager installs the bundle and enables it automatically. For a local checkout, install the directory itself through **Add plugin** → local path.

## Configuration

The defaults are declared by the bundle. To override them, add a row with the same Loader id (`host-monitor`) to the active profile's `cordis.patch.yml`. The override replaces the complete `config`, so keep every value you want to set:

```yaml
- id: host-monitor
  name: dsh-host-monitor
  config:
    intervalMs: 2000
    historyPoints: 300
    diskTemperature: auto
    smartctlViaSudo: false
    smartctlIntervalMs: 30000
    compactBar: true
```

| Key | Default | Description |
| --- | --- | --- |
| `intervalMs` | `2000` | Sampling interval in ms (500–60000) |
| `historyPoints` | `300` | Number of history points kept in memory (10–3600) |
| `diskTemperature` | `auto` | `auto` (hwmon, then smartctl), `hwmon`, `smartctl`, `off` |
| `smartctlCommand` | `smartctl` | Path to `smartctl` |
| `smartctlViaSudo` | `false` | Run `smartctl` through `sudo -n` |
| `smartctlIntervalMs` | `30000` | How often to poll `smartctl` for HDDs, in ms (5000–3600000) |
| `smartctlDeviceType` | `""` | `-d` argument for `smartctl` (for example `sat` or `megaraid,0`) |
| `compactBar` | `true` | Show the compact bottom bar |
| `includeVirtualInterfaces` | `false` | Show virtual interfaces (veth, docker, etc.) |
| `mounts` | `auto` | List of mount points to display, or `auto` |
| `interfaces` | `auto` | List of network interfaces to display, or `auto` |
| `thresholds` | built-in | Status thresholds: `[warn, crit]` per metric |

The built-in thresholds are `cpuUsage: [80, 92]`, `memoryUsage: [80, 90]`, `swapUsage: [80, 95]`, `cpuTemp: [80, 90]`, `diskUsage: [80, 90]`, `diskTemp: [55, 70]`, `diskAwaitMs: [50, 200]`, `diskUtil: [85, 97]`, `netUtil: [80, 95]`.

## HDD temperature via smartctl

NVMe/SSD temperature is usually available via `hwmon` without privileges. HDDs require `smartctl` from `smartmontools` and permission to access the disks. Without permission the disk card shows a `permission` error for temperature; all other metrics keep working.

1. Install `smartmontools` if it is not installed yet.
2. Allow the user running DSH to run `smartctl` without a password, for example in `/etc/sudoers.d/dsh-smartctl`:

```sudoers
<dsh-user> ALL=(root) NOPASSWD: /usr/sbin/smartctl
```

3. Set the options in the profile's `cordis.patch.yml`:

```yaml
- id: host-monitor
  name: dsh-host-monitor
  config:
    diskTemperature: smartctl
    smartctlViaSudo: true
    smartctlCommand: /usr/sbin/smartctl
```

4. Reload the DSH profile or restart DSH.

The plugin never writes to disks and never changes disk settings; `smartctl` is called read-only (`-n standby -j -A`).

## API

Both routes require DSH Web authentication, like the rest of the Web UI:

- `GET /host-monitor/api/snapshot` — current snapshot.
- `GET /host-monitor/api/history?seconds=600` — history for the requested window.

## Development

The plugin has no build step and no dependencies.

- Host entry: `index.js` (ES module; reads `/proc`, `/sys`, `/etc/os-release`, and optionally calls `smartctl`).
- Client entry: `client.js` (browser UI, loaded by the DSH module loader).
- Bundle manifest: `cordis.patch.yml` plus `dsh.bundle` in `package.json`.

## License

MIT — see [LICENSE](LICENSE).

---

<a id="русская-версия"></a>

# Русская версия

Плагин мониторинга хоста для DeepSeek Harness. Показывает состояние CPU, RAM, дисков и сети: статус, загрузку, I/O, load average и температуру. Добавляет отдельную страницу в левое меню и компактную строку внизу окна.

## Что отображается

- **Страница «Мониторинг хоста»** (пункт «DSH-host monitor» в левом меню):
  - сводные карточки CPU / RAM / Disks / Network со статусом, значением и спарклайном;
  - процессор: загрузка, частота, load average, температура (`Tctl` / `Tccd1`), распределение по ядрам;
  - память: used / available / cache / free, swap, потоки swap in/out;
  - диски: модель, тип, температура с источником (`hwmon` / `smartctl` / `—`), точки монтирования, заполненность, чтение/запись, IOPS, задержка, активность;
  - сеть: интерфейсы, адреса, скорость/MTU, RX/TX, заполнение канала, ошибки/дропы;
  - графики истории за 10 минут: CPU/RAM, температура, сеть RX/TX, диски чтение/запись.
- **Компактная строка внизу** окна: имя хоста, CPU, RAM, температура, load average, сеть, диски. Клик открывает страницу мониторинга.
- **Языки**: русский и английский (следует языку интерфейса).
- **Только чтение**: плагин читает `/proc`, `/sys`, `/proc/net/dev`, `/etc/os-release` и другие системные файлы; `smartctl` для температуры HDD вызывается только по необходимости. На диск ничего не пишется, данные никуда не отправляются.
- **Периодичность**: опрос каждые 2 с, история 300 точек (~10 мин) хранится в памяти.
- Внешних npm-зависимостей нет.

## Установка

1. Откройте DSH Web UI.
2. Перейдите в **Плагины** → **Добавить плагин**.
3. Укажите `https://github.com/rusrisotto/dsh-host-monitor`, установите и включите плагин.
4. Обновите страницу, если новый пункт меню ещё не появился.

Также плагин можно установить из карточки в каталоге плагинов DSH. Для локальной копии репозитория укажите путь к её директории в окне **Добавить плагин**.

## Конфигурация

Значения по умолчанию заданы в самом бандле. Чтобы их изменить, добавьте запись с тем же id (`host-monitor`) в `cordis.patch.yml` активного профиля. Переопределение заменяет `config` целиком, поэтому перечислите в нём все нужные параметры:

```yaml
- id: host-monitor
  name: dsh-host-monitor
  config:
    intervalMs: 2000
    historyPoints: 300
    diskTemperature: auto
    smartctlViaSudo: false
    smartctlIntervalMs: 30000
    compactBar: true
```

| Ключ | По умолчанию | Описание |
| --- | --- | --- |
| `intervalMs` | `2000` | Интервал опроса, мс (500–60000) |
| `historyPoints` | `300` | Число точек истории в памяти (10–3600) |
| `diskTemperature` | `auto` | `auto` (hwmon, затем smartctl), `hwmon`, `smartctl`, `off` |
| `smartctlCommand` | `smartctl` | Путь к `smartctl` |
| `smartctlViaSudo` | `false` | Запускать `smartctl` через `sudo -n` |
| `smartctlIntervalMs` | `30000` | Как часто опрашивать `smartctl` для HDD, мс (5000–3600000) |
| `smartctlDeviceType` | `""` | Аргумент `-d` для `smartctl` (например, `sat` или `megaraid,0`) |
| `compactBar` | `true` | Показывать компактную строку внизу |
| `includeVirtualInterfaces` | `false` | Показывать виртуальные интерфейсы (veth, docker и т.п.) |
| `mounts` | `auto` | Список точек монтирования для отображения или `auto` |
| `interfaces` | `auto` | Список сетевых интерфейсов или `auto` |
| `thresholds` | встроенные | Пороги статусов: `[warn, crit]` по метрикам |

Встроенные пороги: `cpuUsage: [80, 92]`, `memoryUsage: [80, 90]`, `swapUsage: [80, 95]`, `cpuTemp: [80, 90]`, `diskUsage: [80, 90]`, `diskTemp: [55, 70]`, `diskAwaitMs: [50, 200]`, `diskUtil: [85, 97]`, `netUtil: [80, 95]`.

## Температура HDD через smartctl

Температура NVMe/SSD обычно доступна через `hwmon` без привилегий. Для HDD нужны `smartctl` (`smartmontools`) и права доступа к дискам. Если прав нет, в карточке диска будет ошибка `permission`; остальные метрики продолжат работать.

1. Установите `smartmontools`, если он ещё не установлен.
2. Разрешите пользователю, от которого запущен DSH, запускать `smartctl` без пароля, например через `/etc/sudoers.d/dsh-smartctl`:

```sudoers
<dsh-user> ALL=(root) NOPASSWD: /usr/sbin/smartctl
```

3. Укажите параметры в `cordis.patch.yml` профиля:

```yaml
- id: host-monitor
  name: dsh-host-monitor
  config:
    diskTemperature: smartctl
    smartctlViaSudo: true
    smartctlCommand: /usr/sbin/smartctl
```

4. Перезагрузите конфигурацию профиля или перезапустите DSH.

Плагин никогда не выполняет запись на диск и не изменяет настройки дисков; `smartctl` вызывается только в режиме чтения (`-n standby -j -A`).

## API

Оба маршрута требуют авторизации DSH Web:

- `GET /host-monitor/api/snapshot` — текущий снимок.
- `GET /host-monitor/api/history?seconds=600` — история за указанный интервал.
