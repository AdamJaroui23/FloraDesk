async function loadPlants() {
    const response = await fetch("data/plants.json");

    if (!response.ok) {
        throw new Error(`Plant data request failed: ${response.status}`);
    }

    window.plantData = await response.json();
    if (!Array.isArray(window.plantData.plants)) {
        throw new Error("Plant data has an invalid format");
    }

    displayPlants(window.plantData.plants);
}

loadPlants().catch((error) => {
    console.error("Unable to load plant data:", error);
    document.getElementById("plant-list").textContent =
        "Unable to load plants.";
});

function displayPlants(plants) {
    const plantList = document.getElementById("plant-list");
    plantList.replaceChildren();

    plants.forEach((plant) => {
        const card = document.createElement("article");
        card.className = "plant-card";

        const image = document.createElement("img");
        image.src = plant.image;
        image.alt = plant.name;

        const name = document.createElement("h3");
        name.textContent = plant.name;

        const category = document.createElement("p");
        category.textContent = plant.category;

        const price = document.createElement("p");
        price.textContent = `${plant.price} €`;

        card.append(image, name, category, price);
        plantList.append(card);
    });
}

async function getWeather(latitude, longitude) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code&timezone=auto`;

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
        weather.temperature_2m + "°C";

    document.getElementById("humidity").textContent =
        weather.relative_humidity_2m + "%";

    document.getElementById("feels-like").textContent =
        weather.apparent_temperature + "°C";

    document.getElementById("wind").textContent =
        weather.wind_speed_10m + " km/h";

    const [description, icon] =
        getWeatherDescription(weather.weather_code);

    document.getElementById("weather-description").textContent =
        description;

    document.getElementById("weather-icon").textContent = icon;
}

async function getUserLocation() {
    if (!navigator.geolocation) {
        showLocationError("Your browser does not support geolocation.");
        return;
    }

    navigator.geolocation.getCurrentPosition(
        async (position) => {
            try {
                const latitude = position.coords.latitude;
                const longitude = position.coords.longitude;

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

                getWeather(latitude, longitude);

            } catch (error) {
                showLocationError("Unable to retrieve your city.");
            }
        },

        (error) => {
            if (error.code === 1) {
                showLocationError("You denied location permission.");
            } else if (error.code === 2) {
                showLocationError("Your location is unavailable.");
            } else {
                showLocationError("Location request timed out, try to refresh the page.");
            }
        },

        { timeout: 10000 }
    );
}

function showLocationError(message) {
    document.getElementById("weather-location").textContent =
        "Location unavailable";

    document.getElementById("weather-loading").hidden = true;

    document.getElementById("weather-error").textContent = message;
}

getUserLocation();
