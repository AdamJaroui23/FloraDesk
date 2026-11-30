async function getWeather(latitude, longitude) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m&timezone=auto`;

    const response = await fetch(url);
    const data = await response.json();

    document.getElementById("weather-loading").hidden = true;
    document.getElementById("weather-info").hidden = false;

    document.getElementById("temperature").textContent =
        data.current.temperature_2m + " °C";

    document.getElementById("humidity").textContent =
        "Humidity: " + data.current.relative_humidity_2m + "%";

    document.getElementById("feels-like").textContent =
        "Feels like: " + data.current.apparent_temperature + " °C";

    document.getElementById("wind").textContent =
        "Wind: " + data.current.wind_speed_10m + " km/h";
}



function getUserLocation() {
    if (!navigator.geolocation) {
        showLocationError("Your browser does not support geolocation.");
        return;
    }

    navigator.geolocation.getCurrentPosition(
        async (position) => {
            try {
                const latitude = position.coords.latitude;
                const longitude = position.coords.longitude;

                const cityURL = `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`;

                const response = await fetch(cityURL);
                const cityData = await response.json();

                const address = cityData.address;

                const city = address.city ||
                    address.town ||
                    address.village ||
                    "Unknown city";

                document.getElementById("weather-location").textContent = city;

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
                showLocationError("Location request timed out.");
            }
        },

        { timeout: 3000 }
    );
}

function showLocationError(message) {
    document.getElementById("weather-location").textContent =
        "Location unavailable";

    document.getElementById("weather-loading").hidden = true;

    document.getElementById("weather-error").textContent = message;
}

getUserLocation();
