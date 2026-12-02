#pragma once

#include <Arduino.h>

#if __has_include("Secrets.h")
#include "Secrets.h"
#else
#include "Secrets.example.h"
#endif

namespace Cfg {

// ============================================================
// NETWORK & TLS MQTT
// ============================================================

constexpr bool MQTT_USE_TLS = true;
constexpr const char* MQTT_HOST = CfgSecrets::MQTT_HOST;
constexpr uint16_t MQTT_PORT = 8883;
constexpr char MQTT_BASE[] = "smartlocker/demo/";
constexpr char DEVICE_ID[] = "LOCKER_CONTROLLER_001";
constexpr const char* MQTT_USERNAME = CfgSecrets::MQTT_USERNAME;
constexpr const char* MQTT_PASSWORD = CfgSecrets::MQTT_PASSWORD;

// Legacy ISRG CA retained for reference; the active broker CA follows below.
#if 0
constexpr char MQTT_ROOT_CA_PREVIOUS[] = R"EOF(-----BEGIN CERTIFICATE-----
MIIFazCCA1OgAwIBAgIRAIIQz7DSQONZRGPgu2OCiwAwDQYJKoZIhvcNAQELBQAw
TzELMAkGA1UEBhMCVVMxKTAnBgNVBAoTIEludGVybmV0IFNlY3VyaXR5IFJlc2Vh
cmNoIEdyb3VwMRUwEwYDVQQDEwxJU1JHIFJvb3QgWDEwHhcNMTUwNjA0MTEwNDM4
WhcNMzUwNjA0MTEwNDM4WjBPMQswCQYDVQQGEwJVUzEpMCcGA1UEChMgSW50ZXJu
ZXQgU2VjdXJpdHkgUmVzZWFyY2ggR3JvdXAxFTATBgNVBAMTDElTUkcgUm9vdCBY
MTCCAiIwDQYJKoZIhvcNAQEBBQADggIPADCCAgoCggIBAK3oJHP0FDfzm54rVygc
h77ct984kIxuPOZXoHj3dcKi/vVqbvYATyjb3miGbESTtrFj/RQSa78f0uoxmyF+
0TM8ukj13Xnfs7j/EvEhmkvBioZxaUpmZmyPfjxwv60pIgbz5MDmgK7iS4+3mX6U
A5/TR5d8mUgjU+g4rk8Kb4Mu0UlXjIB0ttov0DiNewNwIRt18jA8+o+u3dpjq+sW
T8KOEUt+zwvo/7V3LvSye0rgTBIlDHCNAymg4VMk7BPZ7hm/ELNKjD+Jo2FR3qyH
B5T0Y3HsLuJvW5iB4YlcNHlsdu87kGJ55tukmi8mxdAQ4Q7e2RCOFvu396j3x+UC
B5iPNgiV5+I3lg02dZ77DnKxHZu8A/lJBdiB3QW0KtZB6awBdpUKD9jf1b0SHzUv
KBds0pjBqAlkd25HN7rOrFleaJ1/ctaJxQZBKT5ZPt0m9STJEadao0xAH0ahmbWn
OlFuhjuefXKnEgV4We0+UXgVCwOPjdAvBbI+e0ocS3MFEvzG6uBQE3xDk3SzynTn
jh8BCNAw1FtxNrQHusEwMFxIt4I7mKZ9YIqioymCzLq9gwQbooMDQaHWBfEbwrbw
qHyGO0aoSCqI3Haadr8faqU9GY/rOPNk3sgrDQoo//fb4hVC1CLQJ13hef4Y53CI
rU7m2Ys6xt0nUW7/vGT1M0NPAgMBAAGjQjBAMA4GA1UdDwEB/wQEAwIBBjAPBgNV
HRMBAf8EBTADAQH/MB0GA1UdDgQWBBR5tFnme7bl5AFzgAiIyBpY9umbbjANBgkq
hkiG9w0BAQsFAAOCAgEAVR9YqbyyqFDQDLHYGmkgJykIrGF1XIpu+ILlaS/V9lZL
ubhzEFnTIZd+50xx+7LSYK05qAvqFyFWhfFQDlnrzuBZ6brJFe+GnY+EgPbk6ZGQ
3BebYhtF8GaV0nxvwuo77x/Py9auJ/GpsMiu/X1+mvoiBOv/2X/qkSsisRcOj/KK
NFtY2PwByVS5uCbMiogziUwthDyC3+6WVwW6LLv3xLfHTjuCvjHIInNzktHCgKQ5
ORAzI4JMPJ+GslWYHb4phowim57iaztXOoJwTdwJx4nLCgdNbOhdjsnvzqvHu7Ur
TkXWStAmzOVyyghqpZXjFaH3pO3JLF+l+/+sKAIuvtd7u+Nxe5AW0wdeRlN8NwdC
jNPElpzVmbUq4JUagEiuTDkHzsxHpFKVK7q4+63SM1N95R1NbdWhscdCb+ZAJzVc
oyi3B43njTOQ5yOf+1CceWxG1bQVs5ZufpsMljq4Ui0/1lvh+wjChP4kqKOJ2qxq
4RgqsahDYVvTH9w7jXbyLeiNdd8XM2w9U/t7y0Ff/9yi0GE44Za4rF2LN9d11TPA
mRGunUHBcnWEvgJBQl9nJEiU0Zsnvgc/ubhPgXRR4Xq37Z0j4r7g1SgEEzwxA57d
emyPxgcYxn/eR44/KJ4EBs+lVDR3veyJm+kXQ99b21/+jh5Xos1AnX5iItreGCc=
-----END CERTIFICATE-----)EOF";
#endif

constexpr char MQTT_ROOT_CA[] = R"EOF(-----BEGIN CERTIFICATE-----
MIIDjjCCAnagAwIBAgIQAzrx5qcRqaC7KGSxHQn65TANBgkqhkiG9w0BAQsFADBh
MQswCQYDVQQGEwJVUzEVMBMGA1UEChMMRGlnaUNlcnQgSW5jMRkwFwYDVQQLExB3
d3cuZGlnaWNlcnQuY29tMSAwHgYDVQQDExdEaWdpQ2VydCBHbG9iYWwgUm9vdCBH
MjAeFw0xMzA4MDExMjAwMDBaFw0zODAxMTUxMjAwMDBaMGExCzAJBgNVBAYTAlVT
MRUwEwYDVQQKEwxEaWdpQ2VydCBJbmMxGTAXBgNVBAsTEHd3dy5kaWdpY2VydC5j
b20xIDAeBgNVBAMTF0RpZ2lDZXJ0IEdsb2JhbCBSb290IEcyMIIBIjANBgkqhkiG
9w0BAQEFAAOCAQ8AMIIBCgKCAQEAuzfNNNx7a8myaJCtSnX/RrohCgiN9RlUyfuI
2/Ou8jqJkTx65qsGGmvPrC3oXgkkRLpimn7Wo6h+4FR1IAWsULecYxpsMNzaHxmx
1x7e/dfgy5SDN67sH0NO3Xss0r0upS/kqbitOtSZpLYl6ZtrAGCSYP9PIUkY92eQ
q2EGnI/yuum06ZIya7XzV+hdG82MHauVBJVJ8zUtluNJbd134/tJS7SsVQepj5Wz
tCO7TG1F8PapspUwtP1MVYwnSlcUfIKdzXOS0xZKBgyMUNGPHgm+F6HmIcr9g+UQ
vIOlCsRnKPZzFBQ9RnbDhxSJITRNrw9FDKZJobq7nMWxM4MphQIDAQABo0IwQDAP
BgNVHRMBAf8EBTADAQH/MA4GA1UdDwEB/wQEAwIBhjAdBgNVHQ4EFgQUTiJUIBiV
5uNu5g/6+rkS7QYXjzkwDQYJKoZIhvcNAQELBQADggEBAGBnKJRvDkhj6zHd6mcY
1Yl9PMWLSn/pvtsrF9+wX3N3KjITOYFnQoQj8kVnNeyIv/iPsGEMNKSuIEyExtv4
NeF22d+mQrvHRAiGfzZ0JFrabA0UWTW98kndth/Jsw1HKj2ZL7tcu7XUIOGZX1NG
Fdtom/DzMNU+MeKNhJ7jitralj41E6Vf8PlwUHBHQRFXGU7Aj64GxJUTFy8bJZ91
8rGOmaFvE7FBcf6IKshPECBV1/MUReXgRPTqh5Uykw7+U0b6LJ3/iyK5S9kJRaTe
pLiaWN0bfVKfjllDiIGknibVb63dDcY3fe0Dkhvld1927jyNxF1WW6LZZm6zNTfl
MrY=
-----END CERTIFICATE-----)EOF";

constexpr const char* WIFI_SSID = CfgSecrets::WIFI_SSID;
constexpr const char* WIFI_PASSWORD = CfgSecrets::WIFI_PASSWORD;
constexpr const char* HMAC_SECRET = CfgSecrets::HMAC_SECRET;

// ============================================================
// LOCKERS AND 180-DEGREE POSITIONAL SERVOS
// ============================================================

constexpr uint8_t LOCKER_COUNT = 2;

constexpr char LOCKER_IDS[LOCKER_COUNT][12] = {
    "LOCKER_001",
    "LOCKER_002"
};

constexpr uint8_t SERVO_PINS[LOCKER_COUNT] = {
    4, 21
};

constexpr int SERVO_LOCK_ANGLE = 180;
constexpr int SERVO_UNLOCK_ANGLE = 0;

constexpr uint16_t SERVO_MIN_US = 1000;
constexpr uint16_t SERVO_MAX_US = 2000;

constexpr uint8_t ACTUATOR_SERVO = 0;
constexpr uint8_t ACTUATOR_PCF8575 = 1;

constexpr uint8_t LOCKER_ACTUATOR[LOCKER_COUNT] = {
    ACTUATOR_SERVO,
    ACTUATOR_SERVO
};

// ============================================================
// PCF8575 I/O EXPANDER
// ============================================================

constexpr uint8_t PCF8575_ADDRESS_FIRST = 0x20;
constexpr uint8_t PCF8575_ADDRESS_LAST = 0x27;
constexpr uint8_t PCF8575_ADDRESS = 0x20;

constexpr uint8_t PCF_UNUSED_PIN = 0xFF;
constexpr uint8_t NO_PIN = PCF_UNUSED_PIN;

constexpr uint8_t EXPANDER_BITS[LOCKER_COUNT] = {
    PCF_UNUSED_PIN,
    PCF_UNUSED_PIN
};

constexpr bool EXPANDER_UNLOCK_HIGH[LOCKER_COUNT] = {
    true, true
};

// ============================================================
// I2C & SPI PINS
// ============================================================

constexpr uint8_t I2C_SDA = 1;
constexpr uint8_t I2C_SCL = 2;
constexpr uint8_t RTC_ADDRESS = 0x68;

constexpr uint8_t SPI_SCK = 12;
constexpr uint8_t SPI_MISO = 13;
constexpr uint8_t SPI_MOSI = 11;

constexpr uint8_t RFID_CS = 7;
constexpr uint8_t RFID_RST = 6;

constexpr uint8_t TFT_CS = 10;
constexpr uint8_t TFT_DC = 9;
constexpr uint8_t TFT_RST = 8;

// 2 = Portrait rotated 180 degrees (fixes upside-down mounting)
constexpr uint8_t TFT_ROTATION = 2;
constexpr uint8_t TFT_INIT_TAB = 0;
constexpr uint16_t TFT_WIDTH = 128;
constexpr uint16_t TFT_VISIBLE_HEIGHT = 140;

constexpr uint8_t SD_CS = 5;
constexpr uint32_t SD_SPI_HZ = 4000000;

// ============================================================
// REED SWITCHES & INDICATORS
// ============================================================

constexpr uint8_t REED_PINS[LOCKER_COUNT] = {
    14,
    PCF_UNUSED_PIN
};

constexpr uint8_t REED_CLOSED_LEVEL = LOW;
constexpr uint16_t REED_DEBOUNCE_MS = 45;
constexpr uint32_t DOOR_OPEN_ALERT_MS = 60000;
constexpr uint32_t DOOR_ALERT_REPEAT_MS = 10000;

constexpr uint8_t LED_PIN = 17;
constexpr uint8_t BUZZER_PIN = 38;
constexpr bool BUZZER_ENABLED = true;
constexpr uint16_t BUZZER_TONE_HZ = 2000;

// ============================================================
// KEYPAD & TIMING
// ============================================================

constexpr char KEYMAP[4][4] = {
    {'1', '2', '3', 'A'},
    {'4', '5', '6', 'B'},
    {'7', '8', '9', 'C'},
    {'*', '0', '#', 'D'}
};

constexpr uint32_t WIFI_RETRY_MS = 10000;
constexpr uint32_t MQTT_RETRY_MS = 5000;

constexpr uint32_t KEYPAD_SCAN_MS = 25;
constexpr uint32_t RFID_SCAN_MS = 100;
constexpr uint32_t UI_REFRESH_MS = 1000;
constexpr uint32_t UI_RESULT_MS = 3000;
constexpr uint32_t UI_IDLE_TIMEOUT_MS = 18000;

// ============================================================
// RENTAL, USERS, OTP & STORAGE
// ============================================================

constexpr uint32_t RENTAL_SECONDS = 24UL * 60UL * 60UL;
constexpr uint8_t PIN_MIN_LENGTH = 4;
constexpr uint8_t PIN_MAX_LENGTH = 8;
constexpr uint16_t PIN_PBKDF2_ITERATIONS = 10000;

constexpr uint8_t MAX_USERS = 32;
constexpr uint8_t MAX_PENDING_OTPS = 16;
constexpr uint32_t OTP_TTL_MS = 5UL * 60UL * 1000UL; // 5 minutes

constexpr char ADMIN_MASTER_PIN[] = "999999";
constexpr char APP_REGISTER_URL[] = "app.smartlocker.id";

constexpr uint8_t SYNC_QUEUE_CAPACITY = 12;
constexpr uint8_t DEBUG_LOG_CAPACITY = 20;

// ============================================================
// TIME & REMOTE COMMAND SECURITY
// ============================================================

constexpr uint32_t MIN_VALID_EPOCH = 1700000000UL;
constexpr int8_t LOCAL_UTC_OFFSET_HOURS = 7;
constexpr uint32_t NTP_RESYNC_MS = 2UL * 60UL * 60UL * 1000UL;

constexpr uint32_t COMMAND_WINDOW_SECONDS = 300;
constexpr bool ENABLE_COMMAND_TIMESTAMP_CHECK = false;
constexpr uint16_t MQTT_BUFFER_SIZE = 768;

} // namespace Cfg