// ==========================================
// 1. DOM ELEMENTS
// ==========================================

const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const searchButton = document.getElementById("searchButton");

const statusMessage = document.getElementById("statusMessage");

const loadingSkeleton = document.getElementById("loadingSkeleton");
const weatherCard = document.getElementById("weatherCard");

const errorMessage = document.getElementById("errorMessage");
const errorText = document.getElementById("errorText");

const locationName = document.getElementById("locationName");
const weatherDate = document.getElementById("weatherDate");
const weatherIcon = document.getElementById("weatherIcon");
const temperature = document.getElementById("temperature");
const weatherCondition = document.getElementById("weatherCondition");

const feelsLike = document.getElementById("feelsLike");
const humidity = document.getElementById("humidity");
const windSpeed = document.getElementById("windSpeed");
const feelsLikeDetail = document.getElementById("feelsLikeDetail");


// ==========================================
// 2. WEATHER CONDITION MAPPING
// ==========================================

function getWeatherInfo(code) {

    const weatherConditions = {
        0: { description: "Clear Sky", icon: "☀️" },
        1: { description: "Mainly Clear", icon: "🌤️" },
        2: { description: "Partly Cloudy", icon: "⛅" },
        3: { description: "Overcast", icon: "☁️" },

        45: { description: "Foggy", icon: "🌫️" },
        48: { description: "Depositing Rime Fog", icon: "🌫️" },

        51: { description: "Light Drizzle", icon: "🌦️" },
        53: { description: "Moderate Drizzle", icon: "🌦️" },
        55: { description: "Dense Drizzle", icon: "🌧️" },

        61: { description: "Slight Rain", icon: "🌧️" },
        63: { description: "Moderate Rain", icon: "🌧️" },
        65: { description: "Heavy Rain", icon: "🌧️" },

        71: { description: "Slight Snow", icon: "🌨️" },
        73: { description: "Moderate Snow", icon: "🌨️" },
        75: { description: "Heavy Snow", icon: "❄️" },

        80: { description: "Rain Showers", icon: "🌦️" },
        81: { description: "Moderate Showers", icon: "🌧️" },
        82: { description: "Violent Showers", icon: "⛈️" },

        95: { description: "Thunderstorm", icon: "⛈️" },
        96: { description: "Thunderstorm with Hail", icon: "⛈️" },
        99: { description: "Heavy Thunderstorm with Hail", icon: "⛈️" }
    };

    return weatherConditions[code] || {
        description: "Unknown Weather",
        icon: "🌡️"
    };
}


// ==========================================
// 3. LOADING STATE
// ==========================================

function showLoading() {

    loadingSkeleton.hidden = false;
    weatherCard.hidden = true;
    errorMessage.hidden = true;

    searchButton.disabled = true;
    searchButton.textContent = "Searching...";

    statusMessage.textContent = "Loading weather information...";
}


function hideLoading() {

    loadingSkeleton.hidden = true;

    searchButton.disabled = false;
    searchButton.textContent = "Search";
}


// ==========================================
// 4. ERROR HANDLING
// ==========================================

function showError(message) {

    loadingSkeleton.hidden = true;
    weatherCard.hidden = true;
    errorMessage.hidden = false;

    errorText.textContent = message;
    statusMessage.textContent = message;
}


// ==========================================
// 5. GEOCODING API
// Convert city name into coordinates
// ==========================================

async function getCoordinates(city) {

    const url =
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;

    const controller = new AbortController();

    const timeout = setTimeout(() => {
        controller.abort();
    }, 15000);

    try {

        const response = await fetch(url, {
            signal: controller.signal
        });

        if (!response.ok) {
            throw new Error("Unable to search for this location.");
        }

        const data = await response.json();

        if (!data.results || data.results.length === 0) {
            throw new Error("Location not found. Please try another city.");
        }

        return data.results[0];

    } catch (error) {

        if (error.name === "AbortError") {
            throw new Error("Location search timed out. Please try again.");
        }

        throw error;

    } finally {

        clearTimeout(timeout);
    }
}


// ==========================================
// 6. WEATHER FORECAST API
// Retrieve current weather using coordinates
// ==========================================

async function getWeatherData(latitude, longitude) {

    const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code&timezone=auto`;

    const controller = new AbortController();

    const timeout = setTimeout(() => {
        controller.abort();
    }, 15000);

    try {

        const response = await fetch(url, {
            signal: controller.signal
        });

        if (!response.ok) {
            throw new Error("Unable to retrieve weather information.");
        }

        const data = await response.json();

        if (!data.current) {
            throw new Error("Weather information is unavailable.");
        }

        return {
            current: data.current,
            timezone: data.timezone
        };

    } catch (error) {

        if (error.name === "AbortError") {
            throw new Error("Weather request timed out. Please try again.");
        }

        throw error;

    } finally {

        clearTimeout(timeout);
    }
}


// ==========================================
// 7. DISPLAY WEATHER ON THE WEBPAGE
// ==========================================

function displayWeather(location, current, timezone) {

    const condition = getWeatherInfo(current.weather_code);

    // Display location
    locationName.textContent = location.country
        ? `${location.name}, ${location.country}`
        : location.name;

    // Display temperature
    temperature.textContent =
        `${Math.round(current.temperature_2m)}°`;

    // Display weather condition
    weatherCondition.textContent = condition.description;

    weatherIcon.textContent = condition.icon;

    // Display weather details
    feelsLike.textContent =
        `${Math.round(current.apparent_temperature)}°C`;

    humidity.textContent =
        `${current.relative_humidity_2m}%`;

    windSpeed.textContent =
        `${Math.round(current.wind_speed_10m)} km/h`;

    feelsLikeDetail.textContent =
        `${Math.round(current.apparent_temperature)}°C`;

    // Display date and time
    try {

        const weatherTime = new Date(current.time);

        weatherDate.textContent = weatherTime.toLocaleString("en-US", {
            weekday: "long",
            day: "numeric",
            month: "long",
            hour: "numeric",
            minute: "2-digit",
            timeZone: timezone || undefined
        });

    } catch (error) {

        weatherDate.textContent = current.time;
    }

    // Show weather card
    weatherCard.hidden = false;
    errorMessage.hidden = true;

    statusMessage.textContent = "Weather information updated successfully.";
}


// ==========================================
// 8. SEARCH WEATHER BY CITY
// ==========================================

async function searchWeather(city) {

    showLoading();

    try {

        console.log("Searching for:", city);

        // Step 1: Get location coordinates
        const location = await getCoordinates(city);

        console.log("Location found:", location);

        // Step 2: Get weather using coordinates
        const weatherData = await getWeatherData(
            location.latitude,
            location.longitude
        );

        console.log("Weather data:", weatherData);

        // Step 3: Display weather
        displayWeather(
            location,
            weatherData.current,
            weatherData.timezone
        );

    } catch (error) {

        console.error("Weather search error:", error);

        showError(error.message);

    } finally {

        hideLoading();
    }
}


// ==========================================
// 9. AUTOMATIC CURRENT LOCATION DETECTION
// ==========================================

function loadCurrentLocationWeather() {

    // Check whether browser supports geolocation
    if (!navigator.geolocation) {

        showError(
            "Your browser does not support location detection. Please search for a city."
        );

        return;
    }

    showLoading();

    statusMessage.textContent = "Detecting your location...";

    // Request user's current location
    navigator.geolocation.getCurrentPosition(

        async function (position) {

            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;

            try {

                statusMessage.textContent =
                    "Getting your current weather...";

                console.log("Current coordinates:", latitude, longitude);

                // Retrieve weather directly using GPS coordinates
                const weatherData = await getWeatherData(
                    latitude,
                    longitude
                );

                console.log("Current location weather:", weatherData);

                // Get the browser's timezone
                const timezone =
                    Intl.DateTimeFormat().resolvedOptions().timeZone;

                // Display current location weather
                const location = {
                    name: "Your Current Location",
                    country: ""
                };

                displayWeather(
                    location,
                    weatherData.current,
                    weatherData.timezone || timezone
                );

            } catch (error) {

                console.error("Current location weather error:", error);

                showError(error.message);

            } finally {

                hideLoading();
            }
        },

        function (error) {

            hideLoading();

            if (error.code === 1) {

                showError(
                    "Location permission was denied. Please search for a city instead."
                );

            } else if (error.code === 2) {

                showError(
                    "Your location could not be determined. Please search for a city."
                );

            } else if (error.code === 3) {

                showError(
                    "Location detection timed out. Please search for a city."
                );

            } else {

                showError(
                    "Unable to detect your location. Please search for a city."
                );
            }
        },

        {
            enableHighAccuracy: false,
            timeout: 15000,
            maximumAge: 300000
        }
    );
}


// ==========================================
// 10. SEARCH FORM EVENT LISTENER
// ==========================================

searchForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const city = cityInput.value.trim();

    if (!city) {

        showError("Please enter a city name.");

        return;
    }

    searchWeather(city);
});


// ==========================================
// 11. RUN WHEN THE APPLICATION OPENS
// ==========================================

loadCurrentLocationWeather();