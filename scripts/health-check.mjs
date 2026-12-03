import dotenv from "dotenv";

// Load environment variables from project root
dotenv.config({ path: ".env" });
const HEALTH_URL =
    process.env.BACKEND_HEALTH_URL;

const INTERVAL = 60 * 1000; // 60 seconds
const TIMEOUT = 10 * 1000;  // 10 seconds

let isChecking = false;

async function checkBackendHealth() {
    //console.log(`Health URL: ${HEALTH_URL}`)
    if (isChecking) return;

    isChecking = true;

    const timestamp = new Date().toLocaleString();

    try {
        const response = await fetch(HEALTH_URL, {
            method: "GET",
            signal: AbortSignal.timeout(TIMEOUT),
        });

        if (response.ok) {
            console.log(
                `[${timestamp}] Backend HEALTHY | Status: ${response.status}`
            );
        } else {
            console.error(
                `[${timestamp}] Backend UNHEALTHY | Status: ${response.status}`
            );
        }
    } catch (error) {
        console.error(
            `[${timestamp}] Backend UNAVAILABLE | ${error.message}`
        );
    } finally {
        isChecking = false;
    }
}

console.log("Starting backend health monitor...");
//console.log(`Health URL: ${HEALTH_URL}`);
console.log("Check interval: 60 seconds");

// Run immediately when the script starts.
checkBackendHealth();

// Continue checking every 60 seconds.
setInterval(checkBackendHealth, INTERVAL);