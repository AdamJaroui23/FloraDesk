const getElement = id => document.getElementById(id);

const weatherDescriptions = [
    { maxCode: 3, description: "Partly cloudy", icon: "🌤️" },
    { maxCode: 48, description: "Foggy", icon: "🌫️" },
    { maxCode: 67, description: "Rainy", icon: "🌧️" },
    { maxCode: 77, description: "Snowy", icon: "❄️" },
    { maxCode: 82, description: "Rain showers", icon: "🌦️" },
    { maxCode: 86, description: "Snow showers", icon: "🌨️" }
];

function getWeatherDescription(code) {
    if (code === 0) {
        return { description: "Clear sky", icon: "☀️" };
    }

    return weatherDescriptions.find(weather => code <= weather.maxCode) || {
        description: "Thunderstorm",
        icon: "⛈️"
    };
}

async function fetchJSON(url, errorMessage) {
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(errorMessage);
    }

    return response.json();
}

async function getWeather(latitude, longitude) {
    const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}` +
        `&longitude=${longitude}` +
        "&current=temperature_2m,relative_humidity_2m,apparent_temperature," +
        "precipitation,wind_speed_10m,weather_code&timezone=auto";

    try {
        const data = await fetchJSON(url, "Weather request failed");
        const currentWeather = data.current;

        const valuesToDisplay = {
            temperature: `${currentWeather.temperature_2m}°C`,
            humidity: `${currentWeather.relative_humidity_2m}%`,
            "feels-like": `${currentWeather.apparent_temperature}°C`,
            wind: `${currentWeather.wind_speed_10m} km/h`,
            precipitation: `${currentWeather.precipitation} mm`
        };

        for (const [elementId, value] of Object.entries(valuesToDisplay)) {
            getElement(elementId).textContent = value;
        }

        const weather = getWeatherDescription(currentWeather.weather_code);
        getElement("weather-description").textContent = weather.description;
        getElement("weather-icon").textContent = weather.icon;
    } catch (error) {
        console.error(error);
        getElement("weather-error").textContent =
            "Unable to load weather information.";
    } finally {
        getElement("weather-loading").hidden = true;
    }
}

async function getCityName(latitude, longitude) {
    const url =
        `https://nominatim.openstreetmap.org/reverse?lat=${latitude}` +
        `&lon=${longitude}&format=json`;
    const data = await fetchJSON(url, "Location request failed");
    const address = data.address;

    return address.city ||
        address.town ||
        address.village ||
        address.municipality ||
        "Unknown city";
}

function getLocation() {
    if (!navigator.geolocation) {
        showLocationError("Your browser does not support location.");
        return;
    }

    navigator.geolocation.getCurrentPosition(async position => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;

        try {
            const city = await getCityName(latitude, longitude);
            getElement("weather-location").textContent = city;
            await getWeather(latitude, longitude);
        } catch (error) {
            console.error(error);
            showLocationError("Unable to retrieve your city.");
        }
    }, () => {
        showLocationError("Unable to get your location.");
    });
}

function showLocationError(message) {
    getElement("weather-location").textContent = "Location unavailable";
    getElement("weather-loading").hidden = true;
    getElement("weather-error").textContent = message;
}

getLocation();
