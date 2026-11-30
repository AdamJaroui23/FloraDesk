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


async function getUserLocation() {
    navigator.geolocation.getCurrentPosition(async (position) => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;

        const cityURL = `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`;

        const cityResponse = await fetch(cityURL);
        const cityData = await cityResponse.json();

        const city = cityData.address.city ||
            cityData.address.town ||
            cityData.address.village ||
            "Unknown city";

        document.getElementById("weather-location").textContent = city;

        getWeather(latitude, longitude);

    }, () => {
        document.getElementById("weather-location").textContent =
            "Location not detected";
    });
}

getUserLocation();
