
// ============================================
// P14 SMART MONITOR V3.0
// AI ENVIRONMENTAL ANALYSIS ENGINE
// Isolation Forest + Statistical Analysis
// Istanbul Okan University - Group 25
// ============================================

(function () {

    "use strict";

    const CONFIG = {
        trees: 100,
        sampleSize: 48,
        minimumSamples: 30,
        anomalyThreshold: 0.65,
        airThreshold: 650,
        recoveryThreshold: 620
    };

    // REPRODUCIBLE RANDOM GENERATOR

    function createRandom(seed) {

        return function () {
            seed = (Math.imul(seed, 1664525)
                + 1013904223) >>> 0;

            return seed / 4294967296;
        };

    }

    // STATISTICAL FUNCTIONS

    function mean(values) {

        return values.reduce(
            (sum, value) => sum + value, 0
        ) / values.length;

    }

    function standardDeviation(values) {

        const average = mean(values);

        return Math.sqrt(
            mean(values.map(value =>
                Math.pow(value - average, 2)
            ))
        );

    }

    function expectedPathLength(n) {

        if (n <= 1) return 0;

        let harmonic = 0;

        for (let i = 1; i < n; i++) {
            harmonic += 1 / i;
        }

        return 2 * harmonic -
            (2 * (n - 1) / n);

    }

    // ISOLATION FOREST MODEL

    class IsolationForest {

        constructor() {

            this.trees = [];
            this.random = createRandom(42);
            this.sampleSize = 0;

        }

        sample(data, size) {

            const copy = [...data];

            for (let i = copy.length - 1; i > 0; i--) {

                const j = Math.floor(
                    this.random() * (i + 1)
                );

                [copy[i], copy[j]] =
                    [copy[j], copy[i]];

            }

            return copy.slice(0, size);

        }

        buildTree(data, depth, maxDepth) {

            if (depth >= maxDepth ||
                data.length <= 1) {

                return {
                    leaf: true,
                    size: data.length
                };

            }

            const features = [];

            for (let i = 0; i < data[0].length; i++) {

                const values = data.map(row => row[i]);

                const min = Math.min(...values);
                const max = Math.max(...values);

                if (min < max) {
                    features.push({
                        index: i,
                        min: min,
                        max: max
                    });
                }

            }

            if (features.length === 0) {

                return {
                    leaf: true,
                    size: data.length
                };

            }

            const feature = features[
                Math.floor(
                    this.random() * features.length
                )
            ];

            const split = feature.min +
                this.random() *
                (feature.max - feature.min);

            const left = data.filter(
                row => row[feature.index] <= split
            );

            const right = data.filter(
                row => row[feature.index] > split
            );

            if (!left.length || !right.length) {

                return {
                    leaf: true,
                    size: data.length
                };

            }

            return {
                leaf: false,
                feature: feature.index,
                split: split,

                left: this.buildTree(
                    left, depth + 1, maxDepth
                ),

                right: this.buildTree(
                    right, depth + 1, maxDepth
                )
            };

        }

        fit(data) {

            this.trees = [];

            this.sampleSize = Math.min(
                CONFIG.sampleSize,
                data.length
            );

            const maxDepth = Math.ceil(
                Math.log2(this.sampleSize)
            );

            for (let i = 0; i < CONFIG.trees; i++) {

                const subset = this.sample(
                    data,
                    this.sampleSize
                );

                this.trees.push(
                    this.buildTree(
                        subset, 0, maxDepth
                    )
                );

            }

        }

        pathLength(point, node, depth = 0) {

            if (node.leaf) {

                return depth +
                    expectedPathLength(node.size);

            }

            if (point[node.feature] <= node.split) {

                return this.pathLength(
                    point, node.left, depth + 1
                );

            }

            return this.pathLength(
                point, node.right, depth + 1
            );

        }

        predict(point) {

            const lengths = this.trees.map(tree =>
                this.pathLength(point, tree)
            );

            const average = mean(lengths);

            const normalizer = expectedPathLength(
                this.sampleSize
            );

            if (normalizer === 0) return null;

            return Math.pow(
                2, -average / normalizer
            );

        }

    }

    // DATA VALIDATION

    function prepareData(feeds) {

        if (!Array.isArray(feeds)) return [];

        return feeds.filter(feed =>

            feed.field1 != null &&
            feed.field2 != null &&
            feed.field3 != null &&

            String(feed.field1).trim() !== "" &&
            String(feed.field2).trim() !== "" &&
            String(feed.field3).trim() !== "" &&

            Number.isFinite(Number(feed.field1)) &&
            Number(feed.field1) >= 0 &&
            Number(feed.field1) <= 1023 &&

            [0, 1].includes(Number(feed.field2)) &&
            [0, 1, 2].includes(Number(feed.field3)) &&

            Number.isFinite(
                Date.parse(feed.created_at)
            )

        ).map(feed => ({

            air: Number(feed.field1),
            noise: Number(feed.field2),
            alarm: Number(feed.field3),
            time: Date.parse(feed.created_at)

        })).sort((a, b) => a.time - b.time);

    }

    // LINEAR REGRESSION TREND ANALYSIS

    function calculateTrend(records) {

        const recent = records.slice(-15);

        if (recent.length < 5) {

            return {
                direction: "Insufficient data",
                slope: null
            };

        }

        const start = recent[0].time;

        const x = recent.map(record =>
            (record.time - start) / 60000
        );

        const y = recent.map(record =>
            record.air
        );

        const xMean = mean(x);
        const yMean = mean(y);

        let numerator = 0;
        let denominator = 0;

        for (let i = 0; i < x.length; i++) {

            numerator +=
                (x[i] - xMean) *
                (y[i] - yMean);

            denominator +=
                Math.pow(x[i] - xMean, 2);

        }

        if (denominator === 0) {

            return {
                direction: "Insufficient data",
                slope: null
            };

        }

        const slope = numerator / denominator;

        let direction = "Stable";

        if (slope > 2) {
            direction = "Increasing";
        }

        if (slope < -2) {
            direction = "Decreasing";
        }

        return {
            direction: direction,
            slope: Number(slope.toFixed(2))
        };

    }

    // SMART USER RECOMMENDATIONS

    function getRecommendation(latest, anomaly, trend) {

        if (latest.alarm === 2 && latest.noise === 1) {

            return {
                level: "danger",
                title: "AIR AND NOISE ALERT",
                message:
                    "Air sensor threshold exceeded " +
                    "and a sound event was detected. " +
                    "Consider ventilating the room " +
                    "and reducing unnecessary noise."
            };

        }

        if (latest.alarm === 2) {

            return {
                level: "danger",
                title: "AIR SENSOR WARNING",
                message:
                    "The experimental air sensor " +
                    "threshold has been exceeded. " +
                    "Check the environment and " +
                    "consider ventilating the room."
            };

        }

        if (latest.noise === 1 ||
            latest.alarm === 1) {

            return {
                level: "warning",
                title: "NOISE WARNING",
                message:
                    "A sound event was detected. " +
                    "Prolonged exposure to loud noise " +
                    "may damage hearing. " +
                    "Check the noise level."
            };

        }

        if (anomaly === true) {

            return {
                level: "warning",
                title: "UNUSUAL SENSOR READING",
                message:
                    "The machine learning model " +
                    "detected an unusual reading. " +
                    "Check the environment and " +
                    "sensor conditions."
            };

        }

        if (latest.air >= CONFIG.recoveryThreshold ||
            trend.direction === "Increasing") {

            return {
                level: "warning",
                title: "ATTENTION",
                message:
                    "Air sensor readings are elevated " +
                    "or increasing. Continue monitoring " +
                    "the environment."
            };

        }

        return {
            level: "normal",
            title: "NORMAL STATUS",
            message:
                "No active experimental threshold " +
                "alert has been detected."
        };

    }

    // MAIN AI ANALYSIS FUNCTION

    function analyze(feeds) {

        const records = prepareData(feeds);

        if (records.length === 0) {

            return {
                available: false,
                message: "No valid sensor data."
            };

        }

        const latest = records[records.length - 1];

        const airValues = records.map(
            record => record.air
        );

        const average = mean(airValues);

        const deviation = standardDeviation(
            airValues
        );

        const trend = calculateTrend(records);

        const noiseEvents = records.filter(
            record => record.noise === 1
        ).length;

        const airAlerts = records.filter(
            record => record.alarm === 2
        ).length;

        // Latest reading excluded from training

        const trainingData = records.slice(0, -1);

        let anomalyScore = null;
        let isAnomaly = null;

        const modelReady =
            trainingData.length >=
            CONFIG.minimumSamples &&
            new Set(trainingData.map(
                record => record.air
            )).size > 1;

        if (modelReady) {

            const features = trainingData.map(
                record => [
                    record.air,
                    record.noise
                ]
            );

            const model = new IsolationForest();

            model.fit(features);

            anomalyScore = model.predict([
                latest.air,
                latest.noise
            ]);

            isAnomaly =
                anomalyScore >=
                CONFIG.anomalyThreshold;

        }

        const recommendation = getRecommendation(
            latest,
            isAnomaly,
            trend
        );

        const age = Date.now() - latest.time;

        const fresh =
            age >= 0 && age < 90000;

        return {

            available: true,

            fresh: fresh,

            model: "Isolation Forest",

            modelReady: modelReady,

            trees: CONFIG.trees,

            sampleCount: records.length,

            trainingSamples: trainingData.length,

            latestAir: latest.air,

            average: Number(average.toFixed(1)),

            minimum: Math.min(...airValues),

            maximum: Math.max(...airValues),

            standardDeviation:
                Number(deviation.toFixed(2)),

            noiseEvents: noiseEvents,

            airAlerts: airAlerts,

            noiseEventRate: Number(
                (noiseEvents / records.length * 100)
                .toFixed(1)
            ),

            airAlertRate: Number(
                (airAlerts / records.length * 100)
                .toFixed(1)
            ),

            trend: trend,

            anomalyScore: anomalyScore === null
                ? null
                : Number(anomalyScore.toFixed(3)),

            isAnomaly: isAnomaly,

            recommendation: fresh
                ? recommendation
                : {
                    level: "warning",
                    title: "DEVICE OFFLINE",
                    message:
                        "The analysis uses historical " +
                        "data. Current environmental " +
                        "conditions cannot be verified."
                },

            lastUpdate:
                new Date(latest.time).toISOString(),

            disclaimer:
                "Experimental sensor readings. " +
                "Not a certified air quality or " +
                "sound level measurement."

        };

    }

    // PUBLIC APPLICATION INTERFACE

    window.P14AI = {

        analyze: analyze,

        version: "3.0.0",

        configuration: CONFIG

    };

})();
