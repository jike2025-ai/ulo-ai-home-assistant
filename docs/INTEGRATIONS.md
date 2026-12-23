# Integrations (adapter architecture)
Each ecosystem is an adapter behind Ụlọ Core's device model
(on/off, brightness, temperature, lock, sensor, energy):
Amazon Alexa (Smart Home Skill), Google Home (Matter / cloud-to-cloud),
Apple Home (Matter bridge), Tuya/Smart Life (cloud API + local where
possible), Sonoff/eWeLink, Broadlink (IR/RF), Home Assistant (MQTT /
REST), MQTT + Zigbee2MQTT, IFTTT, Telegram/WhatsApp alerts.
Status: architecture only in Phase 1 — nothing is connected yet, and the
UI says so. Credentials, when added, live in a secure vault, never in repo.
