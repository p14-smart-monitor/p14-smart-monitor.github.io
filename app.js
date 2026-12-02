
// ============================================
// P14 SMART AIR AND NOISE MONITORING
// MOBILE APPLICATION - JAVASCRIPT
// ============================================

// THINGSPEAK SETTINGS

let CHANNEL_ID = localStorage.getItem("p14_channel_id");
let READ_API_KEY = localStorage.getItem("p14_read_key");

const UPDATE_INTERVAL = 20000;
const OFFLINE_LIMIT = 90000;

let airChart = null;
let isLoading = false;


// ============================================
// CHANNEL CONFIGURATION
// ============================================

function configureChannel() {

    const channel = prompt(
        "Enter ThingSpeak Channel ID:",
        CHANNEL_ID || ""
    );

    if (!channel || !/^\d+$/.test(channel.trim())) {
        return false;
    }

    const key = prompt(
        "Enter ThingSpeak Read API Key:",
        READ_API_KEY || ""
    );

    if (!key || !key.trim()) {
        return false;
    }

    CHANNEL_ID = channel.trim();
    READ_API_KEY = key.trim();

    localStorage.setItem(
        "p14_channel_id",
        CHANNEL_ID
    );

    localStorage.setItem(
        "p14_read_key",
        READ_API_KEY
    );

    return true;
}


// ============================================
// CONNECTION STATUS
// ============================================

function updateConnection(online, message) {

    const status = document.getElementById(
        "connection-status"
    );

    status.textContent = message;

    status.className = online
        ? "status online"
        : "status offline";
}


// ============================================
// ALARM INDICATORS
// ============================================

function updateAlarm(alarm) {

    const alarmStatus = document.getElementById(
        "alarm-status"
    );

    document.getElementById(
        "alarm-value"
    ).textContent = alarm;

    const green = document.getElementById("green-led");
    const yellow = document.getElementById("yellow-led");
    const red = document.getElementById("red-led");

    green.classList.remove("active");
    yellow.classList.remove("active");
    red.classList.remove("active");

    alarmStatus.className = "alarm-status";

    if (alarm === 0) {

        alarmStatus.textContent = "NORMAL";
        alarmStatus.classList.add("normal");

        green.classList.add("active");

    } else if (alarm === 1) {

        alarmStatus.textContent = "NOISE ALERT";
        alarmStatus.classList.add("noise-alert");

        yellow.classList.add("active");

    } else if (alarm === 2) {

        alarmStatus.textContent = "AIR ALERT";
        alarmStatus.classList.add("air-alert");

        red.classList.add("active");

    } else {

        alarmStatus.textContent = "UNKNOWN";

    }
}


// ============================================
// AIR QUALITY CHART
// ============================================

function updateChart(feeds) {

    if (typeof Chart === "undefined") {
        return;
    }

    const validFeeds = feeds.filter(feed =>
        feed.field1 !== null &&
        feed.field1 !== "" &&
        Number.isFinite(Number(feed.field1))
    );

    const labels = validFeeds.map(feed =>

        new Date(feed.created_at).toLocaleTimeString(
            [],
            {
                hour: "2-digit",
                minute: "2-digit"
            }
        )

    );

    const values = validFeeds.map(feed =>
        Number(feed.field1)
    );

    const threshold = validFeeds.map(() => 250);

    if (airChart) {

        airChart.data.labels = labels;
        airChart.data.datasets[0].data = values;
        airChart.data.datasets[1].data = threshold;

        airChart.update("none");

        return;
    }

    const ctx = document.getElementById(
        "airChart"
    ).getContext("2d");

    airChart = new Chart(ctx, {

        type: "line",

        data: {

            labels: labels,

            datasets: [

                {
                    label: "Air Sensor (ADC)",
                    data: values,
                    borderColor: "#38bdf8",
                    backgroundColor: "#38bdf820",
                    borderWidth: 2,
                    tension: 0.3,
                    fill: true,
                    pointRadius: 2
                },

                {
                    label: "Experimental Threshold",
                    data: threshold,
                    borderColor: "#ef4444",
                    borderDash: [6, 6],
                    borderWidth: 1,
                    pointRadius: 0,
                    fill: false
                }

            ]

        },

        options: {

            responsive: true,
            maintainAspectRatio: false,
            animation: false,

            plugins: {

                legend: {

                    labels: {
                        color: "#94a3b8",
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
                        maxTicksLimit: 5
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


// ============================================
// ALARM HISTORY
// ============================================

function updateHistory(feeds) {

    const history = document.getElementById(
        "alarm-history"
    );

    const alarms = feeds.filter(feed =>

        Number(feed.field3) === 1 ||
        Number(feed.field3) === 2

    ).reverse().slice(0, 10);

    history.replaceChildren();

    if (alarms.length === 0) {

        history.textContent =
            "No alarms in recent records.";

        return;
    }

    alarms.forEach(feed => {

        const alarm = Number(feed.field3);

        const date = new Date(
            feed.created_at
        ).toLocaleString();

        const item = document.createElement("div");

        item.className = "history-item";

        const title = document.createElement("strong");

        title.textContent = alarm === 1
            ? "NOISE ALERT"
            : "AIR ALERT";

        title.style.color = alarm === 1
            ? "#facc15"
            : "#f87171";

        const time = document.createElement("p");

        time.textContent = date;

        const air = document.createElement("p");

        air.textContent =
            "Air Sensor: " + feed.field1 + " ADC";

        item.append(title, time, air);

        history.appendChild(item);

    });
}


// ============================================
// THINGSPEAK LIVE DATA
// ============================================

async function fetchData() {

    if (isLoading) {
        return;
    }

    if (!CHANNEL_ID || !READ_API_KEY) {

        updateConnection(
            false,
            "CHANNEL NOT CONFIGURED"
        );

        return;
    }

    isLoading = true;

    try {

        const url =
            "https://api.thingspeak.com/channels/" +
            encodeURIComponent(CHANNEL_ID) +
            "/feeds.json?api_key=" +
            encodeURIComponent(READ_API_KEY) +
            "&results=60";

        const response = await fetch(url, {

            cache: "no-store",
            signal: AbortSignal.timeout(10000)

        });

        if (!response.ok) {

            throw new Error(
                "ThingSpeak connection failed"
            );

        }

        const data = await response.json();

        if (!Array.isArray(data.feeds) ||
            data.feeds.length === 0) {

            throw new Error("No sensor data found");

        }

        const feeds = data.feeds;

        const latest = feeds[feeds.length - 1];

        if (
            latest.field1 == null ||
            latest.field2 == null ||
            latest.field3 == null ||
            latest.field1 === "" ||
            latest.field2 === "" ||
            latest.field3 === ""
        ) {

            throw new Error("Incomplete sensor data");

        }

        const air = Number(latest.field1);
        const noise = Number(latest.field2);
        const alarm = Number(latest.field3);

        if (
            !Number.isFinite(air) ||
            air < 0 ||
            air > 1023 ||
            ![0, 1].includes(noise) ||
            ![0, 1, 2].includes(alarm)
        ) {

            throw new Error("Invalid sensor data");

        }

        document.getElementById(
            "air-value"
        ).textContent = air;

        document.getElementById(
            "noise-value"
        ).textContent = noise;

        const noiseStatus = document.getElementById(
            "noise-status"
        );

        if (noise === 1) {

            noiseStatus.textContent =
                "Noise event detected";

            noiseStatus.style.color = "#facc15";

        } else {

            noiseStatus.textContent =
                "No noise event";

            noiseStatus.style.color = "#4ade80";

        }

        updateAlarm(alarm);

        const lastUpdate = new Date(
            latest.created_at
        );

        document.getElementById(
            "last-update"
        ).textContent = lastUpdate.toLocaleString();

        const age = Date.now() - lastUpdate.getTime();

        if (age >= 0 && age < OFFLINE_LIMIT) {

            updateConnection(true, "LIVE - ONLINE");

        } else {

            updateConnection(
                false,
                "OFFLINE - LAST RECORDED DATA"
            );

        }

        updateChart(feeds);
        updateHistory(feeds);

    } catch (error) {

        console.error(error.message);

        updateConnection(
            false,
            "CONNECTION ERROR - CHECK SETTINGS"
        );

    } finally {

        isLoading = false;

    }

}


// ============================================
// APPLICATION START
// ============================================

document.addEventListener(
    "DOMContentLoaded",
    () => {

        const refreshButton = document.getElementById(
            "refresh-button"
        );

        refreshButton.addEventListener(
            "click",
            fetchData
        );

        // Channel settings button

        const settingsButton =
            document.createElement("button");

        settingsButton.textContent = "Channel Settings";

        settingsButton.style.cssText = `
            width: 100%;
            padding: 14px;
            margin-top: 12px;
            background: #334155;
            color: white;
            border: none;
            border-radius: 14px;
            cursor: pointer;
            font-size: 14px;
        `;

        refreshButton.after(settingsButton);

        settingsButton.addEventListener(
            "click",
            () => {

                if (configureChannel()) {
                    fetchData();
                }

            }
        );

        if (!CHANNEL_ID || !READ_API_KEY) {

            configureChannel();

        }

        fetchData();

        setInterval(
            fetchData,
            UPDATE_INTERVAL
        );

        document.addEventListener(
            "visibilitychange",
            () => {

                if (!document.hidden) {
                    fetchData();
                }

            }
        );

        // PWA SERVICE WORKER

        if (
            "serviceWorker" in navigator &&
            window.isSecureContext &&
            location.protocol !== "file:"
        ) {

            navigator.serviceWorker.register(
                "./sw.js"
            ).catch(() => {
                console.log("PWA setup pending");
            });

        }

    }
);
