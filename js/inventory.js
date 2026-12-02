const STORAGE_KEY = "floraDesk.plants.v1";

function getElement(id) {
    return document.getElementById(id);
}

const searchInput = document.querySelector(".search");
const clearIcon = document.querySelector(".clear-icon");

let plants = [];
let editingId = null;

const sortComparators = {
    "name-asc": (first, second) => first.name.localeCompare(second.name),
    "name-desc": (first, second) => second.name.localeCompare(first.name),
    "price-asc": (first, second) => first.price - second.price,
    "price-desc": (first, second) => second.price - first.price,
    "quantity-asc": (first, second) => first.quantity - second.quantity,
    "quantity-desc": (first, second) => second.quantity - first.quantity
};

async function loadPlants() {
    const savedPlants = localStorage.getItem(STORAGE_KEY);

    if (savedPlants) {
        plants = JSON.parse(savedPlants);
    } else {
        const response = await fetch("data/plants.json");
        const data = await response.json();

        plants = data.plants;
        savePlants();
    }

    window.plantData = { plants };
    updateInventory();
}

function savePlants() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plants));
    window.plantData = { plants };
}

function updateInventory() {
    updateCategories();
    displayPlants();
    updateDashboard();
}

function displayPlants() {
    const searchText = searchInput.value.toLowerCase();
    const selectedCategory = getElement("category-filter").value;
    const sortOption = getElement("plant-sort").value;

    const filteredPlants = plants.filter(plant => {
        const matchesSearch =
            plant.name.toLowerCase().includes(searchText) ||
            plant.category.toLowerCase().includes(searchText) ||
            plant.exposition.toLowerCase().includes(searchText);

        const matchesCategory =
            !selectedCategory || plant.category === selectedCategory;

        return matchesSearch && matchesCategory;
    });

    const comparePlants = sortComparators[sortOption];

    if (comparePlants) {
        filteredPlants.sort(comparePlants);
    }

    const plantList = getElement("plant-list");
    plantList.innerHTML = "";

    if (filteredPlants.length === 0) {
        plantList.innerHTML = "<p class='plant-empty'>Aucune plante trouvée.</p>";
        return;
    }

    for (const plant of filteredPlants) {
        plantList.appendChild(createPlantCard(plant));
    }
}

function createPlantCard(plant) {
    const card = document.createElement("article");
    const imageMarkup = plant.image
        ? `<img src="${escapeHTML(plant.image)}" alt="${escapeHTML(plant.name)}" loading="lazy">`
        : "";

    card.className = "plant-card";
    card.dataset.id = plant.id;

    if (plant.quantity === 0) {
        card.classList.add("plant-card-out-of-stock");
    } else if (plant.quantity < 5) {
        card.classList.add("plant-card-low-stock");
    }

    card.innerHTML = `
        ${imageMarkup}
        <h3>${escapeHTML(plant.name)}</h3>
        <p>${escapeHTML(plant.category)} · ${escapeHTML(plant.exposition)}</p>
        <p class="plant-quantity">Stock : ${plant.quantity}</p>
        <p>${Number(plant.price).toFixed(2)} DH / unité</p>
        <div class="plant-actions">
            <button class="button button-secondary" data-action="edit">Modifier</button>
            <button class="button button-danger" data-action="delete">Supprimer</button>
        </div>`;

    return card;
}

function escapeHTML(value) {
    const replacements = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    };

    return String(value).replace(/[&<>"']/g, character => replacements[character]);
}

function updateDashboard() {
    let references = 0;
    let units = 0;
    let value = 0;

    plants.forEach(plant => {
        const quantity = Number(plant.quantity);

        if (quantity > 0) {
            references++;
            units += quantity;
            value += quantity * Number(plant.price);
        }
    });

    getElement("kpi-references").textContent = references;
    getElement("kpi-units").textContent = units;
    getElement("kpi-value").textContent = `${value.toFixed(2)} DH`;
}

function updateCategories() {
    const categoryFilter = getElement("category-filter");
    const previouslySelected = categoryFilter.value;
    const categories = [...new Set(plants.map(plant => plant.category))];

    categoryFilter.innerHTML = "<option value=''>Toutes les catégories</option>";

    categories.forEach(category => {
        const option = document.createElement("option");
        option.value = category;
        option.textContent = category;
        categoryFilter.appendChild(option);
    });

    categoryFilter.value = categories.includes(previouslySelected)
        ? previouslySelected
        : "";
}

function isValidImageUrl(value) {
    try {
        const protocol = new URL(value).protocol;
        return protocol === "http:" || protocol === "https:";
    } catch {
        return false;
    }
}

function readPlantForm() {
    const priceText = getElement("plant-price").value.replace(",", ".");

    return {
        name: getElement("plant-name").value.trim(),
        category: getElement("plant-category").value.trim(),
        exposition: getElement("plant-exposition").value.trim(),
        quantity: Number(getElement("plant-quantity").value),
        price: Number(priceText),
        image: getElement("plant-image").value.trim()
    };
}

function validatePlant(plant) {
    const hasRequiredText = Boolean(
        plant.name && plant.category && plant.exposition
    );
    const hasValidQuantity =
        Number.isInteger(plant.quantity) && plant.quantity >= 0;
    const hasValidPrice =
        Number.isFinite(plant.price) && plant.price >= 0;

    if (!hasRequiredText || !hasValidQuantity || !hasValidPrice) {
        return "Veuillez vérifier les informations saisies.";
    }

    if (plant.image && !isValidImageUrl(plant.image)) {
        return "Veuillez saisir une URL d'image valide.";
    }

    return null;
}

function createPlantFromForm(formValues) {
    if (editingId === null) {
        return {
            ...formValues,
            id: Date.now().toString()
        };
    }

    const existingPlant = plants.find(plant => plant.id === editingId);

    return {
        ...(existingPlant || {}),
        ...formValues,
        id: editingId
    };
}

function handlePlantFormSubmit(event) {
    event.preventDefault();

    const formValues = readPlantForm();
    const errorMessage = validatePlant(formValues);
    const message = getElement("form-message");

    if (errorMessage !== null) {
        message.textContent = errorMessage;
        return;
    }

    const plant = createPlantFromForm(formValues);

    if (editingId !== null) {
        plants = plants.map(item => item.id === editingId ? plant : item);
    } else {
        plants.push(plant);
    }

    savePlants();
    updateInventory();
    resetForm();
    message.textContent = "Plante enregistrée avec succès.";
}

function startEditingPlant(plant) {
    editingId = plant.id;

    getElement("plant-name").value = plant.name;
    getElement("plant-category").value = plant.category;
    getElement("plant-exposition").value = plant.exposition;
    getElement("plant-quantity").value = plant.quantity;
    getElement("plant-price").value = plant.price;
    getElement("plant-image").value = plant.image || "";

    getElement("form-title").textContent = "Modifier une plante";
    getElement("form-submit").textContent = "Enregistrer";
    getElement("form-cancel").hidden = false;
    getElement("plant-form").scrollIntoView({ behavior: "smooth" });
}

async function deletePlant(plant) {
    const result = await Swal.fire({
        title: "Supprimer cette plante ?",
        text: `Voulez-vous supprimer ${plant.name} ?`,
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Oui, supprimer",
        cancelButtonText: "Annuler"
    });

    if (!result.isConfirmed) {
        return;
    }

    plants = plants.filter(item => item.id !== plant.id);
    savePlants();
    updateInventory();

    if (editingId === plant.id) {
        resetForm();
    }
}

async function handlePlantListClick(event) {
    const button = event.target.closest("button[data-action]");

    if (!button) {
        return;
    }

    const card = button.closest(".plant-card");
    const plant = plants.find(item => String(item.id) === card.dataset.id);

    if (!plant) {
        return;
    }

    if (button.dataset.action === "edit") {
        startEditingPlant(plant);
    } else if (button.dataset.action === "delete") {
        await deletePlant(plant);
    }
}

function resetForm() {
    getElement("plant-form").reset();
    editingId = null;
    getElement("form-title").textContent = "Ajouter une plante";
    getElement("form-submit").textContent = "Ajouter la plante";
    getElement("form-cancel").hidden = true;
    getElement("form-message").textContent = "";
}

function clearSearch() {
    searchInput.value = "";
    clearIcon.style.visibility = "hidden";
    displayPlants();
}

function updateClearIcon() {
    clearIcon.style.visibility = searchInput.value ? "visible" : "hidden";
}

getElement("plant-form").addEventListener("submit", handlePlantFormSubmit);
getElement("plant-list").addEventListener("click", handlePlantListClick);
getElement("form-cancel").addEventListener("click", resetForm);
searchInput.addEventListener("input", () => {
    updateClearIcon();
    displayPlants();
});
clearIcon.addEventListener("click", clearSearch);
getElement("category-filter").addEventListener("change", displayPlants);
getElement("plant-sort").addEventListener("change", displayPlants);

loadPlants().catch(error => {
    console.error("Unable to load plants:", error);
    getElement("plant-list").textContent = "Unable to load plants.";
});
