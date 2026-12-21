# DSH Host Monitor

Host resource monitor for the DeepSeek Harness Web UI: CPU, memory, GPUs, disks and network — status, usage, I/O, load average and temperature. It adds a dedicated page to the left sidebar and a compact live status bar at the bottom of the window.

[Русская версия](#русская-версия)

![DSH Host Monitor page](docs/screenshot-page.png)

## Features

- **DSH-host monitor** page in the left sidebar (uses the full available width and adapts to the window size):
  - summary cards for CPU, RAM, GPU, disks and network with status, usage and sparkline;
  - status explanations: click a Warning / Critical / No data badge — or the page-level Status badge — to see the metric, current value and threshold, or why the data is unavailable; a section with incomplete data keeps its computed status and is marked `some data unavailable`;
  - processor: usage, frequency, load average, temperature (`Tctl` / `Tccd1`), per-core utilization;
  - memory: used, available, cache, free, swap and swap in/out;
  - GPU: per-card status, usage, VRAM used/total/free, temperature, power draw/limit, fan, clocks, PCIe generation/width, PCIe RX/TX throughput, memory-bus utilization, encoder/decoder/JPEG/OFA utilization and running compute processes (NVIDIA via `nvidia-smi`);
  - disks: model, type, temperature and source (`hwmon` / `smartctl` / `—`), mount points, space usage, read/write throughput, IOPS, latency, busy time;
  - network: interfaces, addresses, speed/MTU, RX/TX, link utilization, errors and drops;
  - 10-minute history charts: CPU/RAM, GPU usage/VRAM, GPU PCIe RX/TX, temperature (CPU/disks/GPU), network RX/TX, disk read/write.
- **Compact bottom bar**: host name, CPU, RAM, GPU usage, temperature, load average, network and disk throughput. Click it to open the monitor page.
- **Languages**: Russian and English, following the web interface language.
- **Read-only**: reads `/proc`, `/sys`, `/proc/net/dev`, `/etc/os-release` and other system files; HDD temperature via `smartctl` and GPU metrics via `nvidia-smi -q` are optional. Nothing is written to disk and nothing is sent over the network.
- **Sampling**: every 2 seconds; 300 history points (about 10 minutes) are kept in memory.
- No external npm dependencies.

![Compact bottom bar](docs/screenshot-full.png)

## Statuses and reasons

![Status details for the disks card](docs/screenshot-status.png)

A badge shows one of four states: **OK**, **Warning**, **Critical** or **No data**. Click a section badge or the page-level **Status** badge to open the status details popover: it lists the metric, the current value and the threshold that was crossed, or explains why the data is missing — for example a disk in standby, an interface with unknown speed or state, or a permission error.

Summary cards also show the main reason directly under the value and `N more` when there are additional reasons. If only part of a section is unavailable, the section keeps its OK/Warning/Critical status and displays `some data unavailable`; the details popover still lists the unavailable items.

## Requirements

- DSH with the Web UI profile on Linux (`/proc` and `/sys` are required).
- Optional: `smartmontools` and a `sudo` rule for HDD temperatures through `smartctl`.
- Optional: an NVIDIA driver with `nvidia-smi` in `PATH` for GPU monitoring. Without it the plugin still works and reports the GPU as unavailable (or disable the section with `gpuEnabled: false`). AMD/Intel GPUs are not supported yet.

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
    gpuEnabled: true
    gpuCommand: nvidia-smi
    gpuIntervalMs: 2000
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
| `gpuEnabled` | `true` | Collect and show NVIDIA GPU metrics |
| `gpuCommand` | `nvidia-smi` | Path to `nvidia-smi` |
| `gpuIntervalMs` | `2000` | How often to poll `nvidia-smi`, in ms (1000–60000) |
| `includeVirtualInterfaces` | `false` | Show virtual interfaces (veth, docker, etc.) |
| `mounts` | `auto` | List of mount points to display, or `auto` |
| `interfaces` | `auto` | List of network interfaces to display, or `auto` |
| `thresholds` | built-in | Status thresholds: `[warn, crit]` per metric |

The built-in thresholds are `cpuUsage: [80, 92]`, `memoryUsage: [80, 90]`, `swapUsage: [80, 95]`, `cpuTemp: [80, 90]`, `gpuUsage: [85, 95]`, `gpuMemoryUsage: [85, 95]`, `gpuTemp: [80, 90]`, `diskUsage: [80, 90]`, `diskTemp: [55, 70]`, `diskAwaitMs: [50, 200]`, `diskUtil: [85, 97]`, `netUtil: [80, 95]`.

## GPU monitoring

GPU metrics are collected by running `nvidia-smi -q` (read-only) every `gpuIntervalMs` milliseconds; results are parsed and cached between polls. Each NVIDIA card gets its own card with status, GPU usage, VRAM, temperature, power, fan, clocks, PCIe link and throughput, memory-bus utilization, codec/JPEG/OFA engines and process list. The summary card and compact bar use the maximum GPU usage across cards; history stores per-snapshot GPU usage, VRAM usage, temperature and PCIe RX/TX.

If `nvidia-smi` is missing, has no permission or reports no NVIDIA GPU, the GPU section shows a clear unavailable/no-GPU error and the rest of the plugin keeps working. Errors are retried slowly (about once per minute). To disable GPU collection completely, set `gpuEnabled: false`.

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

Плагин мониторинга хоста для DeepSeek Harness. Показывает состояние CPU, RAM, видеокарт, дисков и сети: статус, загрузку, I/O, load average и температуру. Добавляет отдельную страницу в левое меню и компактную строку внизу окна.

![Страница «Мониторинг хоста»](docs/screenshot-page-ru.png)

## Что отображается

- **Страница «Мониторинг хоста»** (пункт «DSH-host monitor» в левом меню; занимает всю доступную ширину и адаптируется к размеру окна):
  - сводные карточки CPU / RAM / GPU / Disks / Network со статусом, значением и спарклайном;
  - пояснения к статусам: нажмите на бейдж «Внимание», «Критично» или «Нет данных» — либо на общий бейдж «Состояние» — чтобы увидеть показатель, текущее значение и порог или причину отсутствия данных; раздел с неполными данными сохраняет свой статус и помечается «часть данных недоступна»;
  - процессор: загрузка, частота, load average, температура (`Tctl` / `Tccd1`), распределение по ядрам;
  - память: used / available / cache / free, swap, потоки swap in/out;
  - видеокарта: по каждой карте статус, загрузка, видеопамять (used/total/free), температура, потребление и лимит мощности, вентилятор, частоты, поколение/ширина PCIe, PCIe RX/TX, занятость шины памяти, загрузка кодера/декодера/JPEG/OFA и список вычислительных процессов (NVIDIA через `nvidia-smi`);
  - диски: модель, тип, температура с источником (`hwmon` / `smartctl` / `—`), точки монтирования, заполненность, чтение/запись, IOPS, задержка, активность;
  - сеть: интерфейсы, адреса, скорость/MTU, RX/TX, заполнение канала, ошибки/дропы;
  - графики истории за 10 минут: CPU/RAM, GPU загрузка/видеопамять, GPU PCIe RX/TX, температура (CPU/диски/GPU), сеть RX/TX, диски чтение/запись.
- **Компактная строка внизу** окна: имя хоста, CPU, RAM, GPU, температура, load average, сеть, диски. Клик открывает страницу мониторинга.
- **Языки**: русский и английский (следует языку интерфейса).
- **Только чтение**: плагин читает `/proc`, `/sys`, `/proc/net/dev`, `/etc/os-release` и другие системные файлы; `smartctl` для температуры HDD и `nvidia-smi -q` для метрик GPU вызываются только по необходимости. На диск ничего не пишется, данные никуда не отправляются.
- **Периодичность**: опрос каждые 2 с, история 300 точек (~10 мин) хранится в памяти.
- Внешних npm-зависимостей нет.

![Компактная строка внизу](docs/screenshot-full-ru.png)

## Статусы и причины

![Подробности состояния для карточки дисков](docs/screenshot-status-ru.png)

Бейдж показывает одно из четырёх состояний: **Норма**, **Внимание**, **Критично** или **Нет данных**. Нажмите на бейдж раздела или на общий бейдж **Состояние**, чтобы открыть окно «Подробности состояния»: в нём перечислены показатель, текущее значение и порог, который превышен, либо причина отсутствия данных — например диск в standby, неизвестная скорость или состояние интерфейса, ошибка доступа.

В сводных карточках главная причина также показывается прямо под значением, а при наличии дополнительных причин — ссылка «ещё N». Если недоступна только часть раздела, он сохраняет вычисленный статус «Норма» / «Внимание» / «Критично» и помечается «часть данных недоступна»; в окне подробностей недоступные показатели всё равно перечислены.

## Требования

- DSH с Web UI на Linux (нужны `/proc` и `/sys`).
- Опционально: `smartmontools` и правило `sudo` для температуры HDD через `smartctl`.
- Опционально: драйвер NVIDIA с `nvidia-smi` в `PATH` для мониторинга видеокарты. Без него плагин продолжает работать, а GPU отображается как недоступный (или отключите раздел через `gpuEnabled: false`). AMD/Intel GPU пока не поддерживаются.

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
    gpuEnabled: true
    gpuCommand: nvidia-smi
    gpuIntervalMs: 2000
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
| `gpuEnabled` | `true` | Собирать и показывать метрики NVIDIA GPU |
| `gpuCommand` | `nvidia-smi` | Путь к `nvidia-smi` |
| `gpuIntervalMs` | `2000` | Как часто опрашивать `nvidia-smi`, мс (1000–60000) |
| `includeVirtualInterfaces` | `false` | Показывать виртуальные интерфейсы (veth, docker и т.п.) |
| `mounts` | `auto` | Список точек монтирования для отображения или `auto` |
| `interfaces` | `auto` | Список сетевых интерфейсов или `auto` |
| `thresholds` | встроенные | Пороги статусов: `[warn, crit]` по метрикам |

Встроенные пороги: `cpuUsage: [80, 92]`, `memoryUsage: [80, 90]`, `swapUsage: [80, 95]`, `cpuTemp: [80, 90]`, `gpuUsage: [85, 95]`, `gpuMemoryUsage: [85, 95]`, `gpuTemp: [80, 90]`, `diskUsage: [80, 90]`, `diskTemp: [55, 70]`, `diskAwaitMs: [50, 200]`, `diskUtil: [85, 97]`, `netUtil: [80, 95]`.

## Мониторинг GPU

Метрики GPU снимаются командой `nvidia-smi -q` (только чтение) каждые `gpuIntervalMs` мс; результат парсится и кэшируется между опросами. Для каждой карты NVIDIA показывается отдельная карточка: статус, загрузка GPU, видеопамять, температура, питание, вентилятор, частоты, PCIe-линк и его пропускная способность, занятость шины памяти, движки кодирования/JPEG/OFA и список процессов. В сводной карточке и компактной строке используется максимальная загрузка GPU среди карт; в истории хранятся загрузка GPU, видеопамять, температура и PCIe RX/TX.

Если `nvidia-smi` отсутствует, нет прав или карты NVIDIA не найдены, раздел GPU показывает понятную ошибку (`unavailable` / `no-gpu` / `permission` и т.п.), а остальной плагин продолжает работать. Ошибки повторяются редко (примерно раз в минуту). Полностью отключить сбор GPU можно через `gpuEnabled: false`.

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
