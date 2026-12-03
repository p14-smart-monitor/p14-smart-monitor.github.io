
// ============================================
// P14 SMART MONITOR V3.0
// AI POWERED LIVE MONITORING SYSTEM
// Istanbul Okan University - Group 25
// ============================================

"use strict";

const CHANNEL_ID = "3569314";
const UPDATE_INTERVAL = 5000;
const OFFLINE_LIMIT = 90000;

const AIR_THRESHOLD = 650;
const RECOVERY_THRESHOLD = 620;

let airChart = null;
let isLoading = false;
let lastAnalysisKey = null;
let lastAnalysis = null;
let latestTimestamp = null;

// DOM HELPERS

function element(id) {
    return document.getElementById(id);
}

function setText(id, value) {
    const node = element(id);

    if (node) {
        node.textContent = value ?? "--";
    }
}

function setClass(id, className) {
    const node = element(id);

    if (node) {
        node.className = className;
    }
}

// CONNECTION STATUS

function updateConnection(online, message) {

    setClass(
        "connection-status",
        online ? "status online" : "status offline"
    );

    setText("connection-status", message);

}

// ALARM STATUS

function updateAlarm(alarm) {

    setText("alarm-value", alarm);

    const indicators = [
        "green-led",
        "yellow-led",
        "red-led"
    ];

    indicators.forEach((id, index) => {

        element(id)?.classList.toggle(
            "active",
            alarm === index
        );

    });

    if (alarm === 0) {

        setText("alarm-status", "NORMAL");
        setClass("alarm-status", "alarm-status normal");

    } else if (alarm === 1) {

        setText("alarm-status", "NOISE ALERT");
        setClass(
            "alarm-status",
            "alarm-status noise-alert"
        );

    } else if (alarm === 2) {

        setText("alarm-status", "AIR ALERT");
        setClass(
            "alarm-status",
            "alarm-status air-alert"
        );

    } else {

        setText("alarm-status", "UNKNOWN");
        setClass("alarm-status", "alarm-status");

    }

}

// VALIDATE SENSOR RECORDS

function isValidFeed(feed) {

    if (!feed) return false;

    const fields = [
        feed.field1,
        feed.field2,
        feed.field3
    ];

    if (fields.some(value =>
        value == null ||
        String(value).trim() === ""
    )) {
        return false;
    }

    const air = Number(feed.field1);
    const noise = Number(feed.field2);
    const alarm = Number(feed.field3);

    return (
        Number.isFinite(air) &&
        air >= 0 &&
        air <= 1023 &&
        [0, 1].includes(noise) &&
        [0, 1, 2].includes(alarm) &&
        Number.isFinite(Date.parse(feed.created_at))
    );

}

// SMART WARNING SYSTEM

function updateWarning(recommendation) {

    setClass(
        "smart-warning",
        "card warning-card " + recommendation.level
    );

    setText(
        "warning-title",
        recommendation.title
    );

    setText(
        "warning-message",
        recommendation.message
    );

    setClass(
        "ai-recommendation",
        "ai-panel recommendation-panel " +
        recommendation.level
    );

    setText(
        "ai-recommendation-title",
        recommendation.title
    );

    setText(
        "ai-recommendation-message",
        recommendation.message
    );

}

// OFFLINE AND ERROR MANAGEMENT

function markUnavailable(message) {

    updateConnection(false, message);

    setText("air-value", "--");
    setText("noise-value", "--");
    setText("noise-status", "Current data unavailable");

    updateAlarm(null);
    setText("alarm-value", "--");

    setText(
        "ai-model-status",
        "Live analysis unavailable"
    );

    setText(
        "ai-data-status",
        "Historical results may remain below. " +
        "Current conditions cannot be verified."
    );

    setText(
        "ai-anomaly",
        "Current result unavailable"
    );

    setClass("ai-anomaly", "ai-result warning");

    setText("ai-score", "--");

    const bar = element("ai-score-bar");

    if (bar) {
        bar.style.width = "0%";
        bar.className = "score-fill";
    }

    updateWarning({

        level: "warning",

        title: "LIVE DATA UNAVAILABLE",

        message:
            "The device or cloud connection is " +
            "unavailable. Current environmental " +
            "conditions cannot be verified."

    });

}

// CHART.JS LIVE SENSOR CHART

function updateChart(feeds) {

    if (typeof Chart === "undefined") {

        console.warn("Chart.js unavailable");
        return;

    }

    const canvas = element("airChart");

    if (!canvas) return;

    const labels = feeds.map(feed =>

        new Date(feed.created_at)
            .toLocaleTimeString("en-GB", {

                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit"

            })

    );

    const values = feeds.map(
        feed => Number(feed.field1)
    );

    const alarmLine = feeds.map(
        () => AIR_THRESHOLD
    );

    const recoveryLine = feeds.map(
        () => RECOVERY_THRESHOLD
    );

    if (airChart) {

        airChart.data.labels = labels;
        airChart.data.datasets[0].data = values;
        airChart.data.datasets[1].data = alarmLine;
        airChart.data.datasets[2].data = recoveryLine;

        airChart.update("none");

        return;

    }

    airChart = new Chart(canvas, {

        type: "line",

        data: {

            labels: labels,

            datasets: [

                {
                    label: "MQ-135 ADC",
                    data: values,
                    borderColor: "#38bdf8",
                    backgroundColor:
                        "rgba(56,189,248,0.10)",
                    borderWidth: 2,
                    pointRadius: 0,
                    tension: 0.25,
                    fill: true
                },

                {
                    label: "Alarm: 650 ADC",
                    data: alarmLine,
                    borderColor: "#f87171",
                    borderDash: [6, 4],
                    borderWidth: 1.5,
                    pointRadius: 0,
                    fill: false
                },

                {
                    label: "Recovery: 620 ADC",
                    data: recoveryLine,
                    borderColor: "#facc15",
                    borderDash: [4, 4],
                    borderWidth: 1.5,
                    pointRadius: 0,
                    fill: false
                }

            ]

        },

        options: {

            responsive: true,
            maintainAspectRatio: false,
            animation: false,

            interaction: {
                mode: "index",
                intersect: false
            },

            plugins: {

                legend: {

                    labels: {
                        color: "#cbd5e1",
                        boxWidth: 12,
                        font: {
                            size: 10
                        }
                    }

                }

            },

            scales: {

                x: {

                    ticks: {
                        color: "#94a3b8",
                        maxTicksLimit: 5,
                        font: {
                            size: 9
                        }
                    },

                    grid: {
                        color: "#334155"
                    }

                },

                y: {

                    min: 0,
                    max: 1023,

                    ticks: {
                        color: "#94a3b8"
                    },

                    grid: {
                        color: "#334155"
                    }

                }

            }

        }

    });

}

// ALARM HISTORY

function updateHistory(feeds) {

    const container = element("alarm-history");

    if (!container) return;

    container.replaceChildren();

    const alarms = feeds.filter(feed =>

        Number(feed.field3) === 1 ||
        Number(feed.field3) === 2

    ).slice(-10).reverse();

    if (!alarms.length) {

        container.textContent =
            "No alarm records in the latest data.";

        return;

    }

    alarms.forEach(feed => {

        const alarm = Number(feed.field3);
        const noise = Number(feed.field2);

        const item = document.createElement("div");

        item.className = alarm === 2
            ? "history-item air-alert"
            : "history-item noise-alert";

        const title = document.createElement("strong");

        title.textContent =
            alarm === 2 && noise === 1
                ? "AIR + NOISE ALERT"
                : alarm === 2
                    ? "AIR ALERT"
                    : "NOISE ALERT";

        const date = document.createElement("p");

        date.textContent =
            new Date(feed.created_at)
                .toLocaleString("en-GB");

        const details = document.createElement("p");

        details.textContent =
            "Air: " + feed.field1 +
            " ADC | Noise: " + feed.field2;

        item.append(title, date, details);
        container.appendChild(item);

    });

}

// AI DASHBOARD INTEGRATION

function updateAI(feeds) {

    if (!window.P14AI) {

        setText(
            "ai-model-status",
            "AI engine unavailable"
        );

        return false;

    }

    // Avoid retraining on unchanged records

    const analysisKey = JSON.stringify(feeds);

    if (analysisKey !== lastAnalysisKey) {

        lastAnalysis = window.P14AI.analyze(feeds);
        lastAnalysisKey = analysisKey;

    }

    const result = lastAnalysis;

    if (!result || !result.available) {

        setText(
            "ai-model-status",
            "Insufficient valid data"
        );

        return false;

    }

    // MODEL STATUS

    setText(

        "ai-model-status",

        result.modelReady
            ? "Isolation Forest Active | 100 Trees"
            : "Collecting sufficient training data"

    );

    // STATISTICAL ANALYSIS

    setText("ai-average", result.average);
    setText("ai-minimum", result.minimum);
    setText("ai-maximum", result.maximum);

    setText(
        "ai-deviation",
        result.standardDeviation
    );

    setText("ai-samples", result.sampleCount);

    setText(
        "ai-training",
        result.trainingSamples
    );

    // TREND ANALYSIS

    setText(
        "ai-trend",
        result.trend.direction
    );

    setText(
        "ai-slope",
        result.trend.slope ?? "--"
    );

    const direction =
        result.trend.direction.toLowerCase();

    const trendClass = [
        "stable",
        "increasing",
        "decreasing"
    ].includes(direction)
        ? direction
        : "";

    setClass(
        "ai-trend",
        "ai-result " + trendClass
    );

    // ANOMALY DETECTION

    const scoreBar = element("ai-score-bar");

    if (result.modelReady &&
        result.anomalyScore !== null) {

        setText(

            "ai-anomaly",

            result.isAnomaly
                ? "UNUSUAL READING DETECTED"
                : "No anomaly detected"

        );

        setClass(

            "ai-anomaly",

            result.isAnomaly
                ? "ai-result warning"
                : "ai-result normal"

        );

        setText(
            "ai-score",
            result.anomalyScore.toFixed(3)
        );

        if (scoreBar) {

            scoreBar.style.width =
                Math.min(
                    100,
                    Math.max(
                        0,
                        result.anomalyScore * 100
                    )
                ) + "%";

            scoreBar.className =
                result.isAnomaly
                    ? "score-fill warning"
                    : "score-fill normal";

        }

    } else {

        setText(
            "ai-anomaly",
            "Model not ready"
        );

        setClass(
            "ai-anomaly",
            "ai-result"
        );

        setText("ai-score", "--");

        if (scoreBar) {
            scoreBar.style.width = "0%";
            scoreBar.className = "score-fill";
        }

    }

    // EVENT STATISTICS

    setText(
        "ai-noise-events",
        result.noiseEvents
    );

    setText(
        "ai-air-alerts",
        result.airAlerts
    );

    setText(
        "ai-noise-rate",
        result.noiseEventRate + "%"
    );

    setText(
        "ai-air-rate",
        result.airAlertRate + "%"
    );

    // DATA FRESHNESS

    const age = Date.now() -
        Date.parse(result.lastUpdate);

    const fresh =
        age >= 0 && age < OFFLINE_LIMIT;

    if (!fresh) {

        markUnavailable("Device Offline - Historical Data");

        return true;

    }

    setText(

        "ai-data-status",

        "Recent cloud data | " +
        result.sampleCount +
        " valid records analyzed. " +
        "Model thresholds are experimental."

    );

    // SMART RECOMMENDATIONS

    updateWarning(result.recommendation);

    return true;

}

// FALLBACK WITHOUT AI

function updateBasicWarning(air, noise, alarm) {

    let recommendation;

    if (alarm === 2) {

        recommendation = {

            level: "danger",

            title: noise === 1
                ? "AIR AND NOISE ALERT"
                : "AIR SENSOR WARNING",

            message:
                "Experimental air alarm is active. " +
                "Check the environment and consider " +
                "ventilating the room." +
                (noise === 1
                    ? " A sound event was also detected."
                    : "")

        };

    } else if (noise === 1 || alarm === 1) {

        recommendation = {

            level: "warning",
            title: "SOUND EVENT DETECTED",
            message:
                "Check the noise level. Prolonged " +
                "exposure to loud noise may harm hearing."

        };

    } else {

        recommendation = {

            level: "normal",
            title: "NO ACTIVE THRESHOLD ALERT",
            message:
                "No experimental alarm is active. " +
                "AI analysis is currently unavailable."

        };

    }

    updateWarning(recommendation);

}

// THINGSPEAK LIVE CONNECTION

async function fetchData() {

    if (isLoading) return;

    isLoading = true;

    const button = element("refresh-button");

    if (button) {
        button.disabled = true;
        button.textContent = "Updating Data...";
    }

    const controller = new AbortController();

    const timeout = setTimeout(
        () => controller.abort(),
        10000
    );

    try {

        const url =
            "https://api.thingspeak.com/channels/" +
            CHANNEL_ID +
            "/feeds.json?results=60";

        const response = await fetch(url, {

            cache: "no-store",
            signal: controller.signal

        });

        if (!response.ok) {

            throw new Error(
                "HTTP " + response.status
            );

        }

        const data = await response.json();

        if (!Array.isArray(data.feeds) ||
            !data.feeds.length) {

            throw new Error("No sensor records");

        }

        const sorted = [...data.feeds].sort(
            (a, b) =>
                Date.parse(a.created_at) -
                Date.parse(b.created_at)
        );

        const latest = sorted[sorted.length - 1];

        if (!isValidFeed(latest)) {

            throw new Error("Invalid latest record");

        }

        const feeds = sorted.filter(isValidFeed);

        const air = Number(latest.field1);
        const noise = Number(latest.field2);
        const alarm = Number(latest.field3);

        latestTimestamp =
            Date.parse(latest.created_at);

        const age =
            Date.now() - latestTimestamp;

        const online =
            age >= 0 && age < OFFLINE_LIMIT;

        setText(

            "last-update",

            new Date(latestTimestamp)
                .toLocaleString("en-GB")

        );

        updateChart(feeds);
        updateHistory(feeds);

        if (!online) {

            markUnavailable(
                "Device Offline - Historical Data"
            );

            return;

        }

        updateConnection(
            true,
            "Device Online - Recent Cloud Data"
        );

        setText("air-value", air);
        setText("noise-value", noise);

        setText(

            "noise-status",

            noise === 1
                ? "Sound event detected"
                : "No sound event detected"

        );

        updateAlarm(alarm);

        try {

            const aiAvailable = updateAI(feeds);

            if (!aiAvailable) {

                updateBasicWarning(
                    air, noise, alarm
                );

            }

        } catch (aiError) {

            console.error(
                "AI analysis error:",
                aiError
            );

            setText(
                "ai-model-status",
                "AI analysis error"
            );

            updateBasicWarning(
                air, noise, alarm
            );

        }

    } catch (error) {

        console.error(
            "ThingSpeak connection error:",
            error
        );

        markUnavailable(
            "Connection Error - Retrying"
        );

    } finally {

        clearTimeout(timeout);

        isLoading = false;

        if (button) {

            button.disabled = false;

            button.textContent =
                "Refresh Data & AI Analysis";

        }

    }

}

// DATA AGE MONITOR

function checkDataAge() {

    if (latestTimestamp === null) return;

    const age = Date.now() - latestTimestamp;

    if (age < 0 || age >= OFFLINE_LIMIT) {

        markUnavailable(
            "Device Offline - Historical Data"
        );

    }

}

// APPLICATION INITIALIZATION

document.addEventListener(

    "DOMContentLoaded",

    () => {

        setText(
            "update-interval",
            "5 seconds (cloud polling)"
        );

        element("refresh-button")
            ?.addEventListener("click", fetchData);

        fetchData();

        setInterval(
            fetchData,
            UPDATE_INTERVAL
        );

        setInterval(
            checkDataAge,
            1000
        );

        document.addEventListener(

            "visibilitychange",

            () => {

                if (!document.hidden) {

                    checkDataAge();
                    fetchData();

                }

            }

        );

        window.addEventListener(
            "online",
            fetchData
        );

        window.addEventListener(
            "offline",
            () => markUnavailable("Internet Offline")
        );

        // PWA SERVICE WORKER

        if ("serviceWorker" in navigator &&
            window.isSecureContext) {

            navigator.serviceWorker
                .register("./sw.js")
                .then(registration => {

                    console.log(
                        "PWA registered:",
                        registration.scope
                    );

                })
                .catch(error => {

                    console.error(
                        "PWA registration error:",
                        error
                    );

                });

        }

    }

);
