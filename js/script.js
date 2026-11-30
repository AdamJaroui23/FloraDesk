
async function getWeather(latitude, longitude) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,wind_speed_10m,weather_code&timezone=auto`;

    try {
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Weather request failed");
        }

        const data = await response.json();

        displayWeather(data.current);

    } catch (error) {
        document.getElementById("weather-loading").hidden = true;
        document.getElementById("weather-error").textContent =
            "Unable to load weather information.";
    }
}

function getWeatherDescription(code) {
    if (code === 0) return ["Clear sky", "☀️"];
    if (code <= 3) return ["Partly cloudy", "🌤️"];
    if (code <= 48) return ["Foggy", "🌫️"];
    if (code <= 67) return ["Rainy", "🌧️"];
    if (code <= 77) return ["Snowy", "❄️"];
    if (code <= 82) return ["Rain showers", "🌦️"];
    if (code <= 86) return ["Snow showers", "🌨️"];
    if (code <= 99) return ["Thunderstorm", "⛈️"];

    return ["Unknown weather", "🌡️"];
}

function displayWeather(weather) {
    document.getElementById("weather-loading").hidden = true;

    document.getElementById("temperature").textContent =
        weather.temperature_2m.toFixed(1) + "°C";

    document.getElementById("humidity").textContent =
        weather.relative_humidity_2m + "%";

    document.getElementById("feels-like").textContent =
        weather.apparent_temperature.toFixed(1) + "°C";

    document.getElementById("wind").textContent =
        weather.wind_speed_10m.toFixed(1) + " km/h";

    document.getElementById("precipitation").textContent =
        (weather.precipitation ?? 0).toFixed(1) + " mm";

    const [description, icon] =
        getWeatherDescription(weather.weather_code);

    document.getElementById("weather-description").textContent =
        description;

    document.getElementById("weather-icon").textContent = icon;

    updateMaintenanceAdvice(weather);
}

function updateMaintenanceAdvice(weather) {
    const temperature = weather.temperature_2m;
    const apparentTemperature = weather.apparent_temperature;
    const precipitation = weather.precipitation ?? 0;
    const rain = weather.rain ?? 0;
    const windSpeed = weather.wind_speed_10m;
    let icon = "🌱";
    let advice = "Conditions look suitable for regular plant care.";

    if (precipitation >= 0.5 || rain >= 0.5) {
        icon = "☔";
        advice = "Rain is expected: reduce outdoor watering.";
    } else if (apparentTemperature >= 32 || temperature >= 35) {
        icon = "☀️";
        advice = "High heat: monitor hydration and provide shade.";
    } else if (windSpeed >= 30) {
        icon = "💨";
        advice = "Strong wind: secure containers and protect delicate plants.";
    } else if (temperature <= 5) {
        icon = "❄️";
        advice = "Cold conditions: protect sensitive plants from frost.";
    } else if (weather.relative_humidity_2m >= 85) {
        icon = "🍃";
        advice = "Very humid: allow soil to dry and watch for fungal growth.";
    }

    document.getElementById("advice-icon").textContent = icon;
    document.getElementById("maintenance-advice").textContent = advice;
}

async function getUserLocation() {
    if (!navigator.geolocation) {
        getLocationFromIP();
        return;
    }

    navigator.geolocation.getCurrentPosition(
        async (position) => {
            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;

            getWeather(latitude, longitude);

            try {
                const cityURL =
                    `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`;

                const response = await fetch(cityURL);

                if (!response.ok) {
                    throw new Error("City request failed");
                }

                const cityData = await response.json();
                const address = cityData.address;

                const city = address.city ||
                    address.town ||
                    address.village ||
                    address.municipality ||
                    "Unknown city";

                document.getElementById("weather-location").textContent =
                    city;

            } catch (error) {
                document.getElementById("weather-location").textContent =
                    "Your area";
            }
        },

        (error) => {
            getLocationFromIP();
        },

        { timeout: 6000 }
    );
}

async function getLocationFromIP() {
    try {
        const response = await fetch("https://ipwho.is/");
        if (!response.ok) {
            throw new Error("IP location request failed");
        }

        const location = await response.json();
        const latitude = location.latitude;
        const longitude = location.longitude;

        if (!location.success || latitude == null || longitude == null) {
            throw new Error("IP location unavailable");
        }

        document.getElementById("weather-location").textContent =
            location.city || location.region || "Your area";

        getWeather(latitude, longitude);
    } catch (error) {
        document.getElementById("weather-location").textContent =
            "London (approximate)";
        getWeather(51.5074, -0.1278);
    }
}

function showLocationError(message) {
    document.getElementById("weather-location").textContent =
        "Location unavailable";

    document.getElementById("weather-loading").hidden = true;

    document.getElementById("weather-error").textContent = message;
}

getUserLocation();
