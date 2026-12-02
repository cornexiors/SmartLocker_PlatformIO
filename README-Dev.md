# Smart Locker System v2.1 — Developer Guide

Technical reference for maintaining, extending, and integrating the `v2.1` ESP32-S3 firmware with the Node.js backend (`server.js`) and EMQX Cloud Serverless broker.

---

## 1. Core-Aligned File Architecture

```text
include/
├── Config.h           # Pinout, LOCATION_ID, DEVICE_ID, LOCKER_COUNT, timeouts
└── Secrets.example.h  # Template for Secrets.h (Wi-Fi, EMQX host/creds/CA, HMAC_SECRET)

src/
├── App.h              # Shared structs, FreeRTOS IPC queues, class declarations
├── Security.cpp       # Pure-compute PBKDF2-HMAC-SHA256, HMAC-SHA256, nonces, admin auth
├── Storage.cpp        # Mutex-guarded NVS (lockerv21, lockerusers, lockersync, lockeradmin) + LittleFS/SD
├── Clock.cpp          # Core 0 SNTP (UTC+7 WIB) + ESP32-S3 internal RTC
├── Network.cpp        # Core 0 WiFi + WiFiClientSecure (TLS 8883) + PubSubClient
├── Hardware.cpp       # Core 1 PCF8575, MFRC522, ST7735 TFT, Servos, Buzzer, GPIO 14 & 48 LEDs
├── UserInterface.cpp  # Core 1 non-blocking 12-state TFT UI + 1 Hz partial redraws
├── LockerManager.cpp  # Core 1 compartment state machine, reed auto-lock, event producer
└── main.cpp           # Dual-core FreeRTOS task startup + Serial Admin CLI
```

---

## 2. Critical Code Mechanisms & Invariants

### Dual-Core Isolation & IPC
* **Core 0 (`NetCryptoTask`):** Runs `gClock.tick()`, `gNetwork.tick()`, outgoing NVS queue drain (`250 ms` interval), and `AuthRequest` PBKDF2 verification.
* **Core 1 (`loop()`):** Runs `gHardware`, `gUi.tick()`, `gLockers.tick()`, and `handleSerial()`.
* **Rule:** Never call `ST7735`, `MFRC522`, `PCF8575`, or `ESP32Servo` from Core 0, and never run `PubSubClient` or `mbedtls_pkcs5_pbkdf2_hmac` from Core 1.
* **Mutexes:**
  * `gStorage` uses `_nvsMutex` for all `Preferences` and `LittleFS`/`SD` reads/writes.
  * `gLockers` uses `_stateMutex` for `_records[]`, `_users[]`, and `_pendingOtps[]`.

### `PCF8575` Shared Keypad & Reed Switch Mask
* Bits `0..3` (`P00–P03`) = Keypad Rows (Output)
* Bits `4..7` (`P04–P07`) = Keypad Cols (Input)
* Bits `8..11` (`P10–P13`) = Door Reed Switches (Input, active-`LOW`)
* **Invariant:** `Hardware::pcfWrite(uint16_t value)` enforces `(value & 0x00FFU) | 0xFF00U` on every write so bits `8..15` always remain `HIGH` weak pull-ups.

### Cryptography (`Security.cpp`)
* **Arduino-ESP32 v2.0.17 (mbedTLS 2.x):** Uses `mbedtls_pkcs5_pbkdf2_hmac(&ctx, ...)` with `MBEDTLS_MD_SHA256` and `10,000` iterations.
* **Packet Signing:** `HMAC-SHA256` over pipe-joined fields (`hmacSha256()`), verified with constant-time `secureEqual()`.
* **Replay Protection:** 300s `COMMAND_WINDOW_SECONDS`, 24-entry circular `nonceHistory`, and 32-entry `commandCache` for idempotent retries.

### Status LEDs (`Hardware.cpp`)
* `GPIO 14`: `digitalWrite(HIGH)` when `WiFi` + `MQTT` are both connected.
* `GPIO 48`: Built-in WS2812 RGB driven via `neopixelWrite(Cfg::RGB_LED_PIN, r, g, b)` (Arduino-ESP32 v2.0.17 API). `#ifdef RGB_BRIGHTNESS` is undefined in `Config.h` before declaring `Cfg::RGB_BRIGHTNESS`.

---

## 3. What Is Required vs. What to Avoid

### Required
* Set `board_build.partitions = default_16MB.csv` in `platformio.ini` for `esp32-s3-n16r8`.
* Copy `include/Secrets.example.h` to `include/Secrets.h` and paste the **EMQX Serverless CA (`emqxsl-ca.crt`)** into `MQTT_ROOT_CA`.
* Use monotonic `millis()` for all UI, door-open (`60s`), and admin session (`120s` / `10m`) timers.

### Avoid
* **Do NOT** use `time(nullptr)` for UI/session timeouts—before SNTP syncs, epoch is `0` (1970).
* **Do NOT** call `rgbLedWrite()` on Arduino-ESP32 v2.0.17 (use `neopixelWrite()`).
* **Do NOT** place unrelated `.cpp` files inside `src/` or `lib/` (use `docs/`, `scripts/`, etc. at the project root).

---

## 4. Adapting Backend (`server.js`) & EMQX Serverless

### EMQX Cloud Serverless Setup
1. Create two MQTT credentials under **Access Control -> Authentication** (one for ESP32, one for `server.js`).
2. Keep **Blacklist mode** (default allow-all) or add explicit Deny rules blocking the ESP32 user from publishing to `+/command` and `users/sync`.
3. Download `emqxsl-ca.crt` from **Overview** and update both `include/Secrets.h` and `server.js` `.env`.

### Backend (`server.js`) Adaptation Checklist
* **Direct Keypad Assign (`A`):** In `device/event` handler for `LOCKER_ASSIGNED`, if no `locker_ownership` row exists for `locker_id`, `INSERT` a new row (`DEPOSIT_OPEN`) for `user_id`.
* **RFID OTP Registration:** When user requests RFID binding on web, generate an 8-digit OTP (distinct from admin PINs) and publish `RFID_OTP|<USER_ID>|<OTP>|<TS>|<NONCE>|<HMAC>` to `users/sync`. Listen on `users/ack` for `RFID_REG_ACK|<USER_ID>|<UID>|ACCEPTED` to update `users.device_rfid_uid`.
* **Multi-Location Scaling:** Set `LOCATION_ID` and `DEVICE_ID` in `Config.h` per controller and prefix `MQTT_BASE` (e.g. `smartlocker/<LOCATION_ID>/`) when deploying multiple units.