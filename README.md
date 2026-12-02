<div align="center">
  <img src="icon-512.png" width="120" alt="P14 Smart Monitor logo">
  <h1>P14 Smart Air and Noise Monitoring</h1>
  <p><strong>IoT-Based Environmental Monitoring System</strong></p>
  <p>Multidisciplinary Engineering Design Project | Istanbul Okan University | 2026</p>
  <p><a href="https://p14-smart-monitor.github.io/">Open the Live Application</a></p>
  <img src="https://img.shields.io/badge/Hardware-Arduino%20Uno-00979D" alt="Arduino Uno">
  <img src="https://img.shields.io/badge/Cloud-ThingSpeak-0076A8" alt="ThingSpeak">
  <img src="https://img.shields.io/badge/Application-PWA-5A0FC8" alt="PWA">
  <img src="https://img.shields.io/badge/Version-1.0-blue" alt="Version 1.0">
</div>

## 1. Project Overview

P14 Smart Air and Noise Monitoring is a multidisciplinary engineering prototype designed to monitor environmental air-sensor readings and sound events. The system combines embedded electronics, local visual and audible alerts, cloud-based data collection, and a mobile-friendly Progressive Web App (PWA).

The prototype provides local feedback through an OLED display, three LEDs and a buzzer. Measurements are transmitted to ThingSpeak through a computer-based Python serial bridge and an ESP8266 Wi-Fi module. Users can view recorded measurements and alarm states through a web application hosted on GitHub Pages.

**Live application:** https://p14-smart-monitor.github.io/

## 2. Project Objectives

- Develop an affordable environmental monitoring prototype.
- Detect changes in raw air-sensor readings and sound events.
- Provide immediate local feedback through visual and audible indicators.
- Record environmental measurements and alarm states in the cloud.
- Provide remote access through a responsive web application.
- Support multidisciplinary collaboration and practical IoT development.

## 3. Hardware Components

| Component | Function |
|---|---|
| Arduino Uno | Sensor acquisition and local alarm control |
| MQ-135 | Raw analog air-sensor readings |
| LM393 sound sensor module | Digital sound-event detection |
| SSD1306 OLED display | Local measurement and alarm display |
| ESP8266 ESP-01 | Wi-Fi communication with ThingSpeak |
| USB serial adapter | Computer-to-ESP8266 serial interface |
| Green, yellow and red LEDs | Local alarm-state indicators |
| Buzzer | Audible air-threshold warning |
| Breadboard, resistors and jumper wires | Prototype assembly |
| Computer and USB cables | Power, serial communication and Python bridge |

## 4. Software Technologies

| Technology | Purpose |
|---|---|
| Arduino IDE / C++ | Embedded firmware |
| Adafruit GFX and SSD1306 | OLED display control |
| Python / pySerial | Serial data acquisition and cloud communication |
| ESP8266 AT firmware | Wi-Fi and network communication |
| ThingSpeak | Cloud storage and visualization |
| HTML5, CSS3, JavaScript | Responsive monitoring interface |
| Web App Manifest and Service Worker | PWA infrastructure |
| GitHub Pages | HTTPS web application hosting |

## 5. System Architecture

```mermaid
flowchart TD
    A[MQ-135 air sensor] --> C[Arduino Uno]
    B[LM393 sound sensor] --> C
    C --> D[OLED display]
    C --> E[LEDs and buzzer]
    C -->|USB serial| F[Computer: Python bridge]
    F -->|USB serial / AT commands| G[ESP8266 ESP-01]
    G -->|Wi-Fi| H[ThingSpeak cloud]
    H -->|Read API| I[P14 Smart Monitor PWA]
    J[GitHub Pages] -->|HTTPS hosting| I
```

The local alarm system runs on the Arduino independently of cloud availability while the board is powered. Cloud updates require the computer-based bridge, ESP8266, Wi-Fi connection and ThingSpeak service to be operational. The current prototype is not a standalone wireless device.

## 6. Hardware Pin Configuration

| Component / signal | Arduino Uno pin |
|---|---|
| MQ-135 analog output | A0 |
| LM393 digital output | D3 |
| OLED SDA | A4 |
| OLED SCL | A5 |
| Green LED | D8 |
| Yellow LED | D9 |
| Red LED | D10 |
| Buzzer signal | D6 |

The ESP8266 uses a separate USB serial adapter connected to the computer, rather than a direct Arduino serial connection. The ESP-01 requires a suitable regulated 3.3 V interface.

## 7. Alarm Mechanism

| Code | State | LED | Audible warning |
|---|---|---|---|
| 0 | NORMAL | Green | Off |
| 1 | NOISE DETECTED | Yellow | Off |
| 2 | AIR WARNING | Red | Intermittent buzzer |

Air warnings take priority over noise events. The documented experimental air threshold is 250 ADC, with a return threshold of 240 ADC to reduce rapid state switching. These are prototype settings, not certified health or safety limits.

The MQ-135 output is a raw ADC value (0–1023), not a calibrated pollutant concentration. The LM393 reports a binary sound event, not a calibrated decibel measurement.

## 8. ThingSpeak Cloud Integration

| Field | Measurement | Values |
|---|---|---|
| Field 1 | Air sensor | Raw ADC: 0–1023 |
| Field 2 | Sound event | 0 or 1 |
| Field 3 | Alarm state | 0, 1 or 2 |

The Python bridge receives Arduino serial messages and uses the ESP8266 to transmit measurements to ThingSpeak. Alarm-event reporting is subject to network availability and the channel's permitted update rate. Local alerts do not depend on cloud transmission.

Private channel access requires the appropriate credentials. Never commit API keys, Wi-Fi passwords or other secrets to a public repository. The monitoring interface should use only the Read API Key; the Write API Key belongs in the local data transmission configuration.

## 9. Mobile Application

P14 Smart Monitor is a responsive Progressive Web App hosted on GitHub Pages.

- Air-sensor readings and historical charts
- Sound-event and alarm-state visualization
- Online/offline status indication
- Home-screen installation on compatible mobile browsers
- Dedicated application icon and standalone display mode

The application was installed on an iPhone 14 Pro during development. It can be accessed without an App Store or Google Play release. Live measurements require an operational data transmission system. Previously recorded measurements must not be interpreted as live readings.

## 10. Repository Structure

```text
p14-smart-monitor.github.io/
├── index.html
├── style.css
├── app.js
├── manifest.json
├── sw.js
├── icon-192.png
├── icon-512.png
└── README.md
```

This repository hosts the monitoring application. The Arduino firmware and Python bridge are separate local project components; they are not included in the current web repository.

## 11. Installation and Operation

### Embedded and cloud system

1. Assemble the prototype according to the verified project wiring.
2. Connect the Arduino Uno and ESP8266 USB serial adapter to the computer.
3. Select the correct Arduino board and serial port in Arduino IDE and upload the project firmware if necessary.
4. Close the Arduino Serial Monitor before starting the Python bridge.
5. Configure the bridge with the actual serial ports and private ThingSpeak write credentials.
6. Ensure the ESP8266 has a working Wi-Fi connection and start the Python bridge.
7. Verify that ThingSpeak receives new records in all three fields.

### Mobile application

1. Open https://p14-smart-monitor.github.io/ in a compatible browser.
2. Enter the authorized ThingSpeak Channel ID and Read API Key if requested.
3. Verify measurement timestamps, graphs and alarm states.
4. On iOS, use Safari's Share menu and select Add to Home Screen. On Android, use the browser's installation or home-screen option when available.

## 12. Testing and Validation

The following results were reported during prototype development.

| Test | Reported result |
|---|---|
| Local normal state | Green LED and normal display observed |
| Local sound detection | Yellow LED and sound warning observed |
| Local air warning | Red LED, buzzer and warning display observed using temporary test thresholds |
| ThingSpeak normal-state recording | Field 3 = 0 recorded |
| ThingSpeak sound-event recording | Field 2 = 1 and Field 3 = 1 recorded |
| ThingSpeak air-warning recording | Field 3 = 2 recorded |
| Web application connection | ThingSpeak connection reported successful |
| iPhone installation | Installation reported successful on iPhone 14 Pro |
| Organization website | New GitHub Pages address reported accessible |

These are functional prototype checks, not independently verified laboratory measurements. Quantitative sensor accuracy, long-term reliability, end-to-end latency and installation on additional devices require further validation. Air-warning tests should use controlled software thresholds rather than hazardous exposure.

## 13. Sustainable Development Goals

| UN SDG | Project relevance |
|---|---|
| SDG 3 — Good Health and Well-being | Encourages awareness of environmental conditions |
| SDG 11 — Sustainable Cities and Communities | Demonstrates accessible environmental monitoring concepts |
| SDG 13 — Climate Action | Supports environmental awareness and education |

The prototype is an educational contribution to these goals; it does not establish clinical, regulatory or climate-impact measurements.

## 14. Project Team

**Project:** P14 Smart Air and Noise Monitoring  
**Institution:** Istanbul Okan University  
**Academic year:** 2026–2027  
**Project type:** Multidisciplinary Engineering Design Group Project

The project brings together students from multiple engineering disciplines. Individual names and responsibilities may be added after the team confirms its final public contributor list and approves publication.

## 15. Limitations and Future Improvements

- Calibrate the air sensor against appropriate reference instruments.
- Introduce calibrated sound-pressure measurements if required.
- Develop independent Wi-Fi connectivity without the computer-based bridge.
- Evaluate temperature and humidity compensation as a future extension.
- Measure cloud transmission latency and long-term system reliability.
- Improve event buffering and reporting within cloud service limits.
- Extend mobile compatibility and offline functionality.

## 16. Project Links

- Live application: https://p14-smart-monitor.github.io/
- GitHub organization: https://github.com/p14-smart-monitor
- Web application repository: https://github.com/p14-smart-monitor/p14-smart-monitor.github.io

## 17. Academic and Safety Notice

This project is an educational engineering prototype. It is not a certified air-quality instrument, gas detector, medical device or emergency alarm system. No formal open-source license is asserted by this README.

---

<div align="center">
  <strong>P14 Smart Air and Noise Monitoring</strong><br>
  Multidisciplinary Engineering Design Project — 2026
</div>
