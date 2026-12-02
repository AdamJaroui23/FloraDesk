const STORAGE_KEY = "floraDesk.plants.v1";
const NAME_PATTERN = /^[\p{L}\p{M}0-9][\p{L}\p{M}0-9\s'’.-]{1,79}$/u;
const TEXT_PATTERN = /^[\p{L}\p{M}0-9][\p{L}\p{M}0-9\s'’.-]{1,59}$/u;
const QUANTITY_PATTERN = /^(0|[1-9]\d{0,6})$/;
const PRICE_PATTERN = /^(0|[1-9]\d{0,7})([.,]\d{1,2})?$/;
const IMAGE_URL_PATTERN = /^https?:\/\/(?:localhost|(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+[a-z]{2,}|(?:\d{1,3}\.){3}\d{1,3})(?::\d{1,5})?(?:[/?#][^\s]*)?$/i;
let plants = [];
let editingPlantId = null;
let searchTerm = "";
let selectedCategory = "";
let selectedSort = "";

async function loadPlants() {
    const response = await fetch("data/plants.json");

    if (!response.ok) {
        throw new Error(`Plant data request failed: ${response.status}`);
    }

    const data = await response.json();
    if (!Array.isArray(data.plants)) {
        throw new Error("Plant data has an invalid format");
    }

    const savedPlants = localStorage.getItem(STORAGE_KEY);
    plants = savedPlants === null ? data.plants : JSON.parse(savedPlants);
    if (!Array.isArray(plants) || !plants.every(isValidPlant)) {
        throw new Error("Saved plant data has an invalid format");
    }

    window.plantData = { plants };
    renderInventory();
}

loadPlants().catch((error) => {
    console.error("Unable to load plant data:", error);
    document.getElementById("plant-list").textContent =
        "Unable to load plants.";
    setFormMessage("Impossible de charger l'inventaire. Vérifiez les données et rechargez la page.");
});

function isValidPlant(plant) {
    return plant !== null &&
        typeof plant === "object" &&
        typeof plant.id === "string" &&
        typeof plant.name === "string" &&
        typeof plant.category === "string" &&
        typeof plant.exposition === "string" &&
        Number.isInteger(Number(plant.quantity)) &&
        Number(plant.quantity) >= 0 &&
        Number.isFinite(Number(plant.price)) &&
        Number(plant.price) >= 0 &&
        (plant.image === undefined || typeof plant.image === "string");
}

function renderInventory() {
    window.plantData = { plants };
    updateCategoryFilterOptions();
    displayPlants(getFilteredPlants());
    updateDashboard(plants);
}

function getFilteredPlants() {
    const normalizedSearchTerm = searchTerm.trim().toLocaleLowerCase();
    const filteredPlants = plants.filter((plant) => {
        const matchesCategory = !selectedCategory ||
            plant.category.toLocaleLowerCase() === selectedCategory.toLocaleLowerCase();
        const matchesSearch = !normalizedSearchTerm ||
            [plant.name, plant.category, plant.exposition].some((value) =>
                value.toLocaleLowerCase().includes(normalizedSearchTerm)
            );

        return matchesCategory && matchesSearch;
    });

    if (!selectedSort) {
        return filteredPlants;
    }

    return filteredPlants.sort((first, second) => {
        switch (selectedSort) {
            case "name-asc":
                return first.name.localeCompare(second.name, "fr", { sensitivity: "base" });
            case "name-desc":
                return second.name.localeCompare(first.name, "fr", { sensitivity: "base" });
            case "price-asc":
                return Number(first.price) - Number(second.price);
            case "price-desc":
                return Number(second.price) - Number(first.price);
            case "quantity-asc":
                return Number(first.quantity) - Number(second.quantity);
            case "quantity-desc":
                return Number(second.quantity) - Number(first.quantity);
            default:
                return 0;
        }
    });
}

function updateCategoryFilterOptions() {
    const categoryFilter = document.getElementById("category-filter");
    if (!categoryFilter) {
        return;
    }

    const categories = [...new Set(plants
        .map((plant) => plant.category.trim())
        .filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, "fr", { sensitivity: "base" }));

    const previousCategory = selectedCategory;
    categoryFilter.replaceChildren();

    const allOption = document.createElement("option");
    allOption.value = "";
    allOption.textContent = "Toutes les catégories";
    categoryFilter.append(allOption);

    categories.forEach((category) => {
        const option = document.createElement("option");
        option.value = category;
        option.textContent = category;
        categoryFilter.append(option);
    });

    const matchingCategory = categories.find((category) =>
        category.toLocaleLowerCase() === previousCategory.toLocaleLowerCase()
    );

    if (matchingCategory) {
        selectedCategory = matchingCategory;
        categoryFilter.value = matchingCategory;
    } else {
        selectedCategory = "";
        categoryFilter.value = "";
    }
}

function displayPlants(plants) {
    const plantList = document.getElementById("plant-list");
    plantList.replaceChildren();

    if (plants.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.className = "plant-empty";
        emptyMessage.textContent = searchTerm.trim() || selectedCategory
            ? "Aucune plante trouvée."
            : "Aucune plante dans l'inventaire.";
        plantList.append(emptyMessage);
        return;
    }

    plants.forEach((plant) => {
        const card = document.createElement("article");
        card.className = "plant-card";
        card.dataset.plantId = plant.id;

        const image = document.createElement("img");
        if (plant.image) {
            image.src = plant.image;
            image.alt = plant.name;
            image.loading = "lazy";
        } else {
            image.hidden = true;
        }

        const name = document.createElement("h3");
        name.textContent = plant.name;

        const category = document.createElement("p");
        category.textContent = `${plant.category} · ${plant.exposition}`;

        const quantity = document.createElement("p");
        quantity.className = "plant-quantity";
        quantity.textContent = `Stock : ${plant.quantity}`;

        const price = document.createElement("p");
        price.textContent = `${Number(plant.price).toLocaleString("fr-FR", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })} DH / unité`;

        const stockQuantity = Number(plant.quantity);
        if (stockQuantity === 0) {
            card.classList.add("plant-card-out-of-stock");
        } else if (stockQuantity < 5) {
            card.classList.add("plant-card-low-stock");
        }

        const actions = document.createElement("div");
        actions.className = "plant-actions";

        const editButton = document.createElement("button");
        editButton.className = "button button-secondary";
        editButton.type = "button";
        editButton.dataset.action = "edit";
        editButton.textContent = "Modifier";
        editButton.setAttribute("aria-label", `Modifier ${plant.name}`);

        const deleteButton = document.createElement("button");
        deleteButton.className = "button button-danger";
        deleteButton.type = "button";
        deleteButton.dataset.action = "delete";
        deleteButton.textContent = "Supprimer";
        deleteButton.setAttribute("aria-label", `Supprimer ${plant.name}`);

        actions.append(editButton, deleteButton);
        card.append(image, name, category, quantity, price, actions);
        plantList.append(card);
    });
}

function updateDashboard(plants) {
    const inStockPlants = plants.filter((plant) =>
        Number(plant.quantity) > 0
    );

    const totalUnits = inStockPlants.reduce((total, plant) =>
        total + Number(plant.quantity), 0
    );

    const inventoryValue = inStockPlants.reduce((total, plant) =>
        total + (Number(plant.quantity) * Number(plant.price)), 0
    );

    document.getElementById("kpi-references").textContent =
        inStockPlants.length.toLocaleString("fr-FR");

    document.getElementById("kpi-units").textContent =
        totalUnits.toLocaleString("fr-FR");

    document.getElementById("kpi-value").textContent =
        `${inventoryValue.toLocaleString("fr-FR", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })} DH`;
}

function setFormMessage(message, isError = false) {
    const messageElement = document.getElementById("form-message");
    messageElement.textContent = message;
    messageElement.classList.toggle("is-error", isError);
}

function resetPlantForm() {
    document.getElementById("plant-form").reset();
    editingPlantId = null;
    document.getElementById("form-title").textContent = "Ajouter une plante";
    document.getElementById("form-submit").textContent = "Ajouter la plante";
    document.getElementById("form-cancel").hidden = true;
    setFormMessage("");
}

function saveInventory(updatedPlants, successMessage) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedPlants));
    } catch (error) {
        console.error("Unable to save inventory:", error);
        setFormMessage("Impossible d'enregistrer les modifications dans ce navigateur.", true);
        return false;
    }

    plants = updatedPlants;
    renderInventory();
    setFormMessage(successMessage);
    return true;
}

function validatePlantForm(formData) {
    const fields = [
        ["name", NAME_PATTERN, "Le nom doit contenir entre 2 et 80 caractères valides."],
        ["category", TEXT_PATTERN, "La catégorie doit contenir entre 2 et 60 caractères valides."],
        ["exposition", TEXT_PATTERN, "L'exposition doit contenir entre 2 et 60 caractères valides."],
        ["quantity", QUANTITY_PATTERN, "La quantité doit être un entier positif ou nul."],
        ["price", PRICE_PATTERN, "Le prix doit être positif ou nul, avec au plus 2 décimales."]
    ];
    let firstInvalidInput = null;
    let firstErrorMessage = "";

    for (const [field, pattern, message] of fields) {
        const input = document.getElementById(`plant-${field}`);
        const isValid = pattern.test(formData.get(field).trim());
        input.setCustomValidity(isValid ? "" : message);

        if (!isValid && firstInvalidInput === null) {
            firstInvalidInput = input;
            firstErrorMessage = message;
        }
    }

    const image = formData.get("image").trim();
    const imageInput = document.getElementById("plant-image");
    const imageMessage = "Saisissez une URL d'image HTTP ou HTTPS valide.";
    const isImageValid = !image || IMAGE_URL_PATTERN.test(image);
    imageInput.setCustomValidity(isImageValid ? "" : imageMessage);

    if (!isImageValid && firstInvalidInput === null) {
        firstInvalidInput = imageInput;
        firstErrorMessage = imageMessage;
    }

    if (firstInvalidInput) {
        setFormMessage(firstErrorMessage, true);
        firstInvalidInput.reportValidity();
        return false;
    }

    setFormMessage("");
    return true;
}

const plantForm = document.getElementById("plant-form");

plantForm.addEventListener("input", (event) => {
    if (event.target instanceof HTMLInputElement) {
        event.target.setCustomValidity("");
        setFormMessage("");
    }
});

plantForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    if (!validatePlantForm(formData)) {
        return;
    }

    const previousPlant = plants.find((plant) => plant.id === editingPlantId);
    const plant = {
        id: editingPlantId || `plt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: formData.get("name").trim(),
        category: formData.get("category").trim(),
        exposition: formData.get("exposition").trim(),
        quantity: Number(formData.get("quantity")),
        price: Number(formData.get("price").trim().replace(",", ".")),
        image: formData.get("image").trim(),
        ...(previousPlant && {
            scientificName: previousPlant.scientificName,
            watering: previousPlant.watering
        })
    };

    const updatedPlants = previousPlant
        ? plants.map((item) => item.id === editingPlantId ? plant : item)
        : [...plants, plant];

    const successMessage = previousPlant ? "Plante mise à jour." : "Plante ajoutée.";
    if (saveInventory(updatedPlants, successMessage)) {
        resetPlantForm();
        setFormMessage(successMessage);
    }
});

document.getElementById("form-cancel").addEventListener("click", resetPlantForm);

document.getElementById("plant-list").addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) {
        return;
    }

    const card = button.closest(".plant-card");
    const plant = plants.find((item) => item.id === card.dataset.plantId);
    if (!plant) {
        return;
    }

    if (button.dataset.action === "edit") {
        editingPlantId = plant.id;
        document.getElementById("plant-name").value = plant.name;
        document.getElementById("plant-category").value = plant.category;
        document.getElementById("plant-exposition").value = plant.exposition;
        document.getElementById("plant-quantity").value = plant.quantity;
        document.getElementById("plant-price").value = plant.price;
        document.getElementById("plant-image").value = plant.image || "";
        document.getElementById("form-title").textContent = "Modifier une plante";
        document.getElementById("form-submit").textContent = "Enregistrer";
        document.getElementById("form-cancel").hidden = false;
        setFormMessage(`Modification de ${plant.name}.`);
        document.getElementById("plant-form").scrollIntoView({ behavior: "smooth" });
        document.getElementById("plant-name").focus();
        return;
    }

    if (button.dataset.action === "delete") {
        const result = await Swal.fire({
            title: "Supprimer cette plante ?",
            text: `Voulez-vous vraiment supprimer « ${plant.name} » ?`,
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Oui, supprimer",
            cancelButtonText: "Annuler",
            confirmButtonColor: "#a12e21",
            cancelButtonColor: "#315a3d",
            reverseButtons: true
        });

        if (!result.isConfirmed) {
            return;
        }

        const updatedPlants = plants.filter((item) => item.id !== plant.id);
        if (saveInventory(updatedPlants, "Plante supprimée.")) {
            if (editingPlantId === plant.id) {
                resetPlantForm();
            }
        }
    }
});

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
        weather.temperature_2m + "°C";

    document.getElementById("humidity").textContent =
        weather.relative_humidity_2m + "%";

    document.getElementById("feels-like").textContent =
        weather.apparent_temperature + "°C";

    document.getElementById("wind").textContent =
        weather.wind_speed_10m + " km/h";

    document.getElementById("precipitation").textContent =
        (weather.precipitation ?? 0).toFixed(1) + " mm";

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

const clearIcon = document.querySelector(".clear-icon");
const searchBar = document.querySelector(".search");

searchBar.addEventListener("input", () => {
    searchTerm = searchBar.value;
    clearIcon.style.visibility = searchTerm.trim() ? "visible" : "hidden";
    displayPlants(getFilteredPlants());
});

clearIcon.addEventListener("click", () => {
    searchBar.value = "";
    searchTerm = "";
    clearIcon.style.visibility = "hidden";
    displayPlants(getFilteredPlants());
    searchBar.focus();
});

const categoryFilter = document.getElementById("category-filter");

if (categoryFilter) {
    categoryFilter.addEventListener("change", () => {
        selectedCategory = categoryFilter.value;
        displayPlants(getFilteredPlants());
    });
}

const plantSort = document.getElementById("plant-sort");

if (plantSort) {
    plantSort.addEventListener("change", () => {
        selectedSort = plantSort.value;
        displayPlants(getFilteredPlants());
    });
}