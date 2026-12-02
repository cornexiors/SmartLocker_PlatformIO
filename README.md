# Smart Locker System (v2.1)

A dual-core **ESP32-S3** smart locker controller with **TLS MQTT** synchronization, **PBKDF2-HMAC-SHA256** offline credential caching, **HMAC-SHA256** signed messaging, a **128×140 ST7735 TFT** interface, **13.56 MHz RFID**, and **4×4 matrix keypad** access.

---

## 1. Hardware, Specifications & Wiring

### Controller & Core Specs
* **MCU:** ESP32-S3-DevKitC-1 (N16R8 — Dual-Core 240 MHz, 16 MB QIO Flash, 8 MB OPI PSRAM)
* **Framework:** PlatformIO + Arduino-ESP32 (`v2.0.17` / `arduino-esp32`)
* **Power Supply:**
  * **Logic Rail:** Regulated 3.3 V (MB102) powering ST7735 TFT, Blue MFRC522, PCF8575, and reed switches (~75–90 mA).
  * **MCU Rail:** 5 V via `5VIN` (leave the ESP32-S3 `3V3` pin disconnected on post-drop hardware; unplug `5VIN` before connecting USB-C to a PC).
  * **Servo Rail:** Dedicated 5 V 2–3 A supply with a 100–470 µF decoupling capacitor and **common GND** tied to ESP32-S3 GND.

### GPIO & Bus Pinout
| Subsystem | Signal | Pin / Address | Notes |
| :--- | :--- | :--- | :--- |
| **I2C Bus** | `I2C_SDA` / `I2C_SCL` | `GPIO 1` / `GPIO 2` | 100 kHz; PCF8575 (`0x20`) |
| **SPI Bus** | `SCK` / `MISO` / `MOSI` | `GPIO 12` / `13` / `11` | Shared 4 MHz SPI bus |
| **ST7735 TFT** | `CS` / `DC` / `RST` | `GPIO 10` / `9` / `8` | 128×160 physical (128×140 active), `ROTATION=2` |
| **SD Card Slot** | `SD_CS` | `GPIO 5` | Driven `HIGH` at boot so it never locks SPI |
| **Blue MFRC522** | `RFID_CS (SDA)` / `RST` | `GPIO 7` / `GPIO 6` | 13.56 MHz ISO14443A, `RxGain_max` |
| **Servos (4x)** | `SERVO_0..3` | `GPIO 15, 16, 17, 18` | 180° positional (`165°` lock / `15°` unlock) |
| **Keypad (4×4)** | Rows / Cols | `PCF8575 P00–P07` | 4 rows (`P00–P03`), 4 cols (`P04–P07`) |
| **Door Reeds (4x)** | `REED_0..3` | `PCF8575 P10–P13` | Bits `8..11`, active-`LOW`, 45 ms debounce |
| **Status LEDs** | Discrete / RGB | `GPIO 14` / `GPIO 48` | `GPIO 14`: Online; `GPIO 48`: WS2812 RGB state |
| **Buzzer** | `BUZZER_PIN` | `GPIO 38` | 2000 Hz passive piezo (LEDC Channel 7) |

---

## 2. Software Design Paradigm & Features

### Dual-Core FreeRTOS Architecture
* **Core 0 (`NetCryptoTask`):** Handles Wi-Fi, SNTP (`UTC+7` WIB), `WiFiClientSecure` (TLS `8883`), `PubSubClient` MQTT, and 10,000-iteration PBKDF2-HMAC-SHA256 PIN verification.
* **Core 1 (`loop()`):** Exclusively owns real-time hardware (`PCF8575`, `MFRC522`, `ST7735`, `ESP32Servo`, buzzer, LEDs), 1 Hz UI countdowns, and reed-switch auto-locking.

### Key Features
* **Peer-State Synchronization:** Neither the ESP32 nor the Node.js backend is an exclusive master; both maintain authoritative local state machines and reconcile via retained MQTT states and events.
* **Symmetric User Control:** Registered users can **Assign**, **Unlock**, **Finish**, or **Extend** either from the web app or directly on the ESP32 keypad/RFID reader.
* **Offline Resilience:** Unlocking, finishing, and extending work offline against the local NVS credential cache (`lockerusers`), buffering up to 32 events in `lockersync` for automatic replay on reconnect.
* **Dual LED Feedback:** `GPIO 14` indicates Wi-Fi + MQTT online status; `GPIO 48` (RGB) shows Green (Online/Idle), Blue (MQTT connecting), Amber (Offline), Cyan (Active/Door Open), Purple (Admin Mode), and Red (Overdue/Error).

---

## 3. Network, TLS, Credential DB & Backend Communication

* **Broker:** EMQX Cloud Serverless (or HiveMQ) over **TLS port `8883`** with PEM Root CA verification (`MQTT_ROOT_CA` in `include/Secrets.h`).
* **Message Security:**
  * Backend-to-ESP32 commands (`<LOCKER_ID>/command` and `users/sync`) are signed with **HMAC-SHA256** (`64-char` hex), a 300s timestamp window, and a 24-entry nonce replay cache.
  * User PINs are hashed with **PBKDF2-HMAC-SHA256** (`10,000` iterations, 8-byte hex salt) on both `server.js` and the ESP32 so offline verification matches identically.
* **Local Persistence (NVS + Flash):**
  * `lockerv21`: Compartment assignments and state.
  * `lockerusers`: Up to 32 synced user records (`userId`, `uid`, `salt`, `pinHash`).
  * `lockersync`: 32-slot FIFO queue for offline telemetry.
  * `lockeradmin`: First-boot D-menu Admin PIN hash + Admin RFID UID.
  * `LittleFS` / `SD`: Rotating 64 KB diagnostic logs (`/debug.log`).

---

## 4. Usage & System Workflow

1. **Registration:** User creates an account on the web app, sets a 4–8 digit PIN (`PUT /me/device-credentials`), and optionally requests an **8-digit RFID Registration OTP**.
2. **Assigning a Locker (`A` — Online Only):**
   * Registered user presses `A`, taps RFID or enters PIN + `#`, and the first free compartment unlocks (`15°`).
   * Closing the door triggers the reed switch (`45 ms` debounce) and auto-locks (`165°`).
3. **Unlocking (`B` — Online or Offline):**
   * User presses `B` → selects compartment (`1`–`4` or `A`/`B` + `#`) → taps RFID or enters PIN + `#` → chooses:
     * **`1: UNLOCK + FINISH`** (unlocks & releases ownership)
     * **`2: UNLOCK + EXTEND`** (unlocks & keeps ownership active for re-deposit)
4. **Unified `D`-Menu (`D`):**
   * Displays the **Web App QR Code + URL** and a single PIN input:
     * Entering an **8-digit RFID OTP** routes to RFID card tap (`RFID_REG_ACK` synced to backend).
     * Entering the **Admin PIN** (or first-boot setup) routes to Admin RFID tap → persistent **`ADMIN_MENU`** (assign unregistered locker, force lock/unlock/release, set user RFID by `USER_ID`, `SYNC_PUSH`, `SYNC_PULL`).
5. **Serial Admin CLI (`115200` baud):**
   * Authenticate with `ADMIN_LOGIN pdt04'26 ft.OverEngineered07` for full diagnostics (`STATUS`, `LOCK`, `UNLOCK`, `RELEASE`, `SERVO`, `SYNC_PUSH`, `SYNC_PULL`, `RESET_ADMIN`, `LOGS`).

---

## 5. Catch, Possible Error Sources & Future Upgrades

* **Backend Sync Alignment:** Ensure `server.js` includes the `INSERT` fallback for direct on-device `LOCKER_ASSIGNED` events and handles `LOCKER_RELEASED` / `LOCKER_ASSIGNED` cleanly for `1: FINISH` vs `2: EXTEND`.
* **`PCF8575` Reed Interference:** Every keypad scan must preserve `0xFF00` on bits `8..15` so `P10–P13` reed inputs are never pulled `LOW` by firmware.
* **Cold-Boot Epoch `0`:** Without an external RTC, TLS handshakes and expiry checks must wait until SNTP syncs (`epoch >= 1700000000`).
* **Future Upgrades:**
  * Replace static `Secrets.h` provisioning with a captive-portal / BLE Wi-Fi & device provisioning flow.
  * Migrate `server.js` SQLite (`smartlocker.db`) to PostgreSQL if scaling across many campuses simultaneously.
  * Add hardware watchdog (`esp_task_wdt`) telemetry reporting.