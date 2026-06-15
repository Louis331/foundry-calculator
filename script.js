var shipConfig = null;
var productIdCounter = 0;

var distancePercentInput = document.getElementById("distance-percent");
var productsList = document.getElementById("products-list");
var addProductBtn = document.getElementById("add-product-btn");
var resetProductsBtn = document.getElementById("reset-products-btn");
var calculateBtn = document.getElementById("calculate-btn");
var errorMessage = document.getElementById("error-message");
var resultsSection = document.getElementById("results-section");
var totalRequiredEl = document.getElementById("total-required");
var itemsBody = document.getElementById("items-body");
var shipsHead = document.getElementById("ships-head");
var shipsBody = document.getElementById("ships-body");

var MINUTES_PER_GAME_DAY = 30;

function perHourToPerDay(value) {
  return value * (MINUTES_PER_GAME_DAY / 60);
}

function formatNumber(value) {
  return value.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function formatCurrency(value) {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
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

function createProductRow(name, weight, demand, salePrice) {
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
    '<div class="field">' +
      '<label>Sale price (F)</label>' +
      '<input type="number" class="product-sale-price" min="0" step="any" placeholder="optional" value="' + (salePrice !== undefined ? salePrice : "") + '">' +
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

function addProductRow(name, weight, demand, salePrice) {
  productsList.appendChild(createProductRow(name, weight, demand, salePrice));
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
    var salePriceRaw = row.querySelector(".product-sale-price").value.trim();

    products.push({
      row: row,
      name: row.querySelector(".product-name").value.trim(),
      weight: parseFloat(row.querySelector(".product-weight").value),
      demand: parseFloat(row.querySelector(".product-demand").value),
      salePriceRaw: salePriceRaw,
      salePrice: salePriceRaw === "" ? null : parseFloat(salePriceRaw)
    });
  }

  return products;
}

function clearInvalidMarks() {
  var inputs = document.querySelectorAll("#products-list input, #distance-percent");
  for (var i = 0; i < inputs.length; i++) {
    inputs[i].classList.remove("invalid");
  }
}

function validateInputs(products) {
  clearInvalidMarks();

  var distancePercent = parseFloat(distancePercentInput.value);
  if (isNaN(distancePercent) || distancePercent <= 0) {
    distancePercentInput.classList.add("invalid");
    return "Distance multiplier must be greater than 0.";
  }

  if (products.length === 0) {
    return "At least one product is required.";
  }

  for (var i = 0; i < products.length; i++) {
    var p = products[i];
    var weightInput = p.row.querySelector(".product-weight");
    var demandInput = p.row.querySelector(".product-demand");
    var salePriceInput = p.row.querySelector(".product-sale-price");
    var hasError = false;

    if (isNaN(p.weight) || p.weight <= 0) {
      weightInput.classList.add("invalid");
      hasError = true;
    }

    if (isNaN(p.demand) || p.demand < 0) {
      demandInput.classList.add("invalid");
      hasError = true;
    }

    if (p.salePriceRaw !== "" && (isNaN(p.salePrice) || p.salePrice < 0)) {
      salePriceInput.classList.add("invalid");
      hasError = true;
    }

    if (hasError) {
      return "Weight must be greater than 0, demand must be 0 or greater, and sale price must be valid when provided.";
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

function hasAllSalePrices(products) {
  for (var i = 0; i < products.length; i++) {
    var p = products[i];
    if (p.demand > 0 && (p.salePrice === null || isNaN(p.salePrice))) {
      return false;
    }
  }
  return true;
}

function calculateGrossIncome(products) {
  var total = 0;
  for (var i = 0; i < products.length; i++) {
    total += products[i].demand * products[i].salePrice;
  }
  return total;
}

function buildShipsTableHeader(showIncome) {
  var headers = [
    "Ship",
    "Ships Needed",
    "Fuel (L/h)",
    "Fuel Cost (F/day)"
  ];

  if (showIncome) {
    headers.push("Total Income (F/day)", "Profit (F/day)");
  }

  var tr = document.createElement("tr");
  for (var i = 0; i < headers.length; i++) {
    var th = document.createElement("th");
    th.textContent = headers[i];
    tr.appendChild(th);
  }

  shipsHead.innerHTML = "";
  shipsHead.appendChild(tr);
}

function calculate() {
  clearError();

  if (!shipConfig || shipConfig.ships.length === 0) {
    showError("Ships could not be loaded. Please refresh the page.");
    return;
  }

  var products = getProducts();
  var validationError = validateInputs(products);

  if (validationError) {
    showError(validationError);
    return;
  }

  var distancePercent = parseFloat(distancePercentInput.value);
  var distanceFactor = distancePercent / 100;
  var totalRequired = calculateTotalRequired(products);
  var showIncome = hasAllSalePrices(products);
  var grossIncome = showIncome ? calculateGrossIncome(products) : 0;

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

  buildShipsTableHeader(showIncome);
  shipsBody.innerHTML = "";

  for (var j = 0; j < shipConfig.ships.length; j++) {
    var ship = shipConfig.ships[j];
    var throughput = ship.cargoCapacityKg * shipConfig.throughputMultiplier;
    var shipsNeeded = Math.ceil(totalRequired / throughput);
    var fuelLitresPerHour =
      (totalRequired / 1000) *
      ship.fuelConsumptionLitresPer1000Kg *
      distanceFactor;
    var fuelCostPerHour = fuelLitresPerHour * shipConfig.fuelPriceFPerLitre;

    var cells = [
      ship.name,
      formatNumber(shipsNeeded),
      formatNumber(fuelLitresPerHour),
      formatCurrency(perHourToPerDay(fuelCostPerHour))
    ];

    if (showIncome) {
      var incomePerDay = perHourToPerDay(grossIncome);
      var profitPerDay = perHourToPerDay(grossIncome - fuelCostPerHour);
      cells.push(formatCurrency(incomePerDay), formatCurrency(profitPerDay));
    }

    var shipRow = document.createElement("tr");
    var html = "";
    for (var k = 0; k < cells.length; k++) {
      var className = k === 1 ? ' class="ships-needed"' : "";
      html += "<td" + className + ">" + cells[k] + "</td>";
    }
    shipRow.innerHTML = html;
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
      if (!data.ships || !Array.isArray(data.ships) || data.ships.length === 0) {
        throw new Error("ships.json is empty or invalid");
      }
      shipConfig = data;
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
