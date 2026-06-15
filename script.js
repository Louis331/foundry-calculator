var ships = [];
var productIdCounter = 0;

var productsList = document.getElementById("products-list");
var addProductBtn = document.getElementById("add-product-btn");
var resetProductsBtn = document.getElementById("reset-products-btn");
var calculateBtn = document.getElementById("calculate-btn");
var errorMessage = document.getElementById("error-message");
var resultsSection = document.getElementById("results-section");
var totalRequiredEl = document.getElementById("total-required");
var itemsBody = document.getElementById("items-body");
var shipsBody = document.getElementById("ships-body");

var THROUGHPUT_MULTIPLIER = 48;

function formatNumber(value) {
  return value.toLocaleString("en-US");
}

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.hidden = false;
  resultsSection.hidden = true;
}

function clearError() {
  errorMessage.hidden = true;
  errorMessage.textContent = "";
}

function createProductRow(name, weight, demand) {
  var id = productIdCounter++;
  var row = document.createElement("div");
  row.className = "product-row";
  row.dataset.id = id;

  row.innerHTML =
    '<div class="field">' +
      '<label>Product name</label>' +
      '<input type="text" class="product-name" placeholder="e.g. Iron Ore" value="' + (name || "") + '">' +
    '</div>' +
    '<div class="field">' +
      '<label>Weight (kg)</label>' +
      '<input type="number" class="product-weight" min="0" step="any" placeholder="0" value="' + (weight !== undefined ? weight : "") + '">' +
    '</div>' +
    '<div class="field">' +
      '<label>Demand / hour</label>' +
      '<input type="number" class="product-demand" min="0" step="any" placeholder="0" value="' + (demand !== undefined ? demand : "") + '">' +
    '</div>' +
    '<button type="button" class="remove-btn" title="Remove product">&times;</button>';

  row.querySelector(".remove-btn").addEventListener("click", function () {
    row.remove();
    if (productsList.children.length === 0) {
      addProductRow();
    }
  });

  return row;
}

function addProductRow(name, weight, demand) {
  productsList.appendChild(createProductRow(name, weight, demand));
}

function resetProducts() {
  productsList.innerHTML = "";
  addProductRow();
  clearError();
  resultsSection.hidden = true;
}

function getProducts() {
  var rows = productsList.querySelectorAll(".product-row");
  var products = [];

  for (var i = 0; i < rows.length; i++) {
    var row = rows[i];
    var name = row.querySelector(".product-name").value.trim();
    var weight = parseFloat(row.querySelector(".product-weight").value);
    var demand = parseFloat(row.querySelector(".product-demand").value);

    products.push({
      row: row,
      name: name,
      weight: weight,
      demand: demand
    });
  }

  return products;
}

function clearInvalidMarks() {
  var inputs = productsList.querySelectorAll("input");
  for (var i = 0; i < inputs.length; i++) {
    inputs[i].classList.remove("invalid");
  }
}

function validateProducts(products) {
  clearInvalidMarks();

  if (products.length === 0) {
    return "At least one product is required.";
  }

  for (var i = 0; i < products.length; i++) {
    var p = products[i];
    var weightInput = p.row.querySelector(".product-weight");
    var demandInput = p.row.querySelector(".product-demand");
    var hasError = false;

    if (isNaN(p.weight) || p.weight <= 0) {
      weightInput.classList.add("invalid");
      hasError = true;
    }

    if (isNaN(p.demand) || p.demand < 0) {
      demandInput.classList.add("invalid");
      hasError = true;
    }

    if (hasError) {
      return "Weight must be greater than 0 and demand must be 0 or greater.";
    }
  }

  return null;
}

function calculateTotalRequired(products) {
  var total = 0;

  for (var i = 0; i < products.length; i++) {
    total += products[i].weight * products[i].demand;
  }

  return total;
}

function calculate() {
  clearError();

  if (ships.length === 0) {
    showError("Ships could not be loaded. Please refresh the page.");
    return;
  }

  var products = getProducts();
  var validationError = validateProducts(products);

  if (validationError) {
    showError(validationError);
    return;
  }

  var totalRequired = calculateTotalRequired(products);

  totalRequiredEl.textContent = formatNumber(totalRequired) + " kg/h";

  itemsBody.innerHTML = "";

  for (var i = 0; i < products.length; i++) {
    var product = products[i];
    var itemsPerMin = product.demand / 60;
    var displayName = product.name || "Unnamed";

    var itemRow = document.createElement("tr");
    itemRow.innerHTML =
      "<td>" + displayName + "</td>" +
      "<td>" + formatNumber(itemsPerMin) + "</td>";

    itemsBody.appendChild(itemRow);
  }

  shipsBody.innerHTML = "";

  for (var j = 0; j < ships.length; j++) {
    var ship = ships[j];
    var throughput = ship.cargoCapacityKg * THROUGHPUT_MULTIPLIER;
    var shipsNeeded = Math.ceil(totalRequired / throughput);

    var shipRow = document.createElement("tr");
    shipRow.innerHTML =
      "<td>" + ship.name + "</td>" +
      "<td>" + formatNumber(ship.cargoCapacityKg) + "</td>" +
      "<td>" + formatNumber(throughput) + "</td>" +
      '<td class="ships-needed">' + formatNumber(shipsNeeded) + "</td>";

    shipsBody.appendChild(shipRow);
  }

  resultsSection.hidden = false;
}

function loadShips() {
  return fetch("ships.json")
    .then(function (response) {
      if (!response.ok) {
        throw new Error("Failed to load ships.json");
      }
      return response.json();
    })
    .then(function (data) {
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error("ships.json is empty or invalid");
      }
      ships = data;
    })
    .catch(function () {
      showError("Ships could not be loaded from ships.json. Please refresh the page.");
    });
}

addProductBtn.addEventListener("click", function () {
  addProductRow();
});

resetProductsBtn.addEventListener("click", resetProducts);

calculateBtn.addEventListener("click", calculate);

loadShips().then(function () {
  addProductRow();
});
