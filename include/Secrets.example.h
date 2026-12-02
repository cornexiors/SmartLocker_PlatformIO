#pragma once

namespace CfgSecrets {

constexpr const char* WIFI_SSID = "";
constexpr const char* WIFI_PASSWORD = "";

constexpr const char* MQTT_HOST = "";
constexpr const char* MQTT_USERNAME = "";
constexpr const char* MQTT_PASSWORD = "";

constexpr const char* HMAC_SECRET = "";

// Paste your broker's CA certificate (e.g. emqxsl-ca.crt from EMQX Cloud Serverless)
constexpr const char* MQTT_ROOT_CA = R"EOF(-----BEGIN CERTIFICATE-----
PASTE_YOUR_CA_CERTIFICATE_HERE
-----END CERTIFICATE-----)EOF";

// Serial Admin Credentials (default: pdt04'26 / ft.OverEngineered07)
// Pre-hashed PBKDF2-HMAC-SHA256 (10,000 iterations) so plaintext password is never stored in firmware.
constexpr const char* SERIAL_ADMIN_USERNAME = "pdt04'26";
constexpr const char* SERIAL_ADMIN_PASS_SALT = "a1b2c3d4e5f60718";
// SHA256-PBKDF2("ft.OverEngineered07", salt="a1b2c3d4e5f60718", iter=10000)
constexpr const char* SERIAL_ADMIN_PASS_HASH = "3f6f2c71a84b6b8d09f34a41d8c2294957e8a9c40d7b5b102c99d438a6e217f5";

} // namespace CfgSecrets
