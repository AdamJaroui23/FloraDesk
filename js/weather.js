const getWeatherElement = id => document.getElementById(id);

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

function updatePlantCareAdvice(weather) {
    let advice;
    const temperature = Number(weather.temperature_2m);
    const precipitation = Number(weather.precipitation);
    const windSpeed = Number(weather.wind_speed_10m);
    const weatherCode = Number(weather.weather_code);
    const isRaining =
        (weatherCode >= 51 && weatherCode <= 67) ||
        (weatherCode >= 80 && weatherCode <= 82);

    if (temperature <= 5) {
        advice = {
            icon: "❄️",
            message: "Cold conditions: protect sensitive plants from frost."
        };
    } else if (temperature >= 30) {
        advice = {
            icon: "☀️",
            message: "Hot conditions: water plants early and check soil moisture."
        };
    } else if (precipitation > 0 || isRaining) {
        advice = {
            icon: "🌧️",
            message: "Rainy conditions: check the soil before watering."
        };
    } else if (windSpeed >= 30) {
        advice = {
            icon: "💨",
            message: "Strong winds: move potted plants to a sheltered spot."
        };
    } else {
        advice = {
            icon: "🌱",
            message: "Mild conditions: check soil moisture before watering."
        };
    }

    getWeatherElement("advice-icon").textContent = advice.icon;
    getWeatherElement("maintenance-advice").textContent = advice.message;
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
            getWeatherElement(elementId).textContent = value;
        }

        const weather = getWeatherDescription(currentWeather.weather_code);
        getWeatherElement("weather-description").textContent = weather.description;
        getWeatherElement("weather-icon").textContent = weather.icon;
        updatePlantCareAdvice(currentWeather);
    } catch (error) {
        console.error(error);
        getWeatherElement("weather-error").textContent =
            "Unable to load weather information.";
    } finally {
        getWeatherElement("weather-loading").hidden = true;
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
            getWeatherElement("weather-location").textContent = city;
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
    getWeatherElement("weather-location").textContent = "Location unavailable";
    getWeatherElement("weather-loading").hidden = true;
    getWeatherElement("weather-error").textContent = message;
}

getLocation();
