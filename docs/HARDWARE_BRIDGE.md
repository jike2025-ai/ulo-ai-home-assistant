# Ụlọ Bond Bridge — hardware concept (Phase 2)
Goal: one box that clones/controls remotes and sensors already in Naija homes.
Concept BOM (to be sourced/priced in Nigeria, no purchases yet):
ESP32-S3 or Raspberry Pi Zero 2 W; RF 433MHz TX/RX (superheterodyne);
IR LED array + TSOP receiver; Zigbee coordinator (CC2652 / EFR32, Thread/
Matter capable); BLE/Wi-Fi (on SoC); current sensor (CT clamp) for NEPA/
inverter/generator sensing; relay outputs (isolated, rated, fused);
18650/UPS backup so bridge survives changeover; enclosure + antenna.
Firmware: ESPHome/Tasmota-style local control + MQTT, OTA updates signed.
Electrical safety: mains work only by qualified installers; isolation,
fusing and enclosure standards before any customer deployment.
