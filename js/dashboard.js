// dashboard page javascript
// this page shows the main crop price table with search and filters

document.addEventListener("DOMContentLoaded", function() {
  console.log("dashboard page loaded");

  // get all the page elements we need to work with
  var searchInput = document.getElementById("searchInput");
  var districtFilter = document.getElementById("districtFilter");
  var categoryFilter = document.getElementById("categoryFilter");
  var tableBody = document.getElementById("priceTableBody");
  var totalRecords = document.getElementById("totalRecords");
  var avgPrice = document.getElementById("avgPrice");
  var topPrice = document.getElementById("topPrice");

  // helper function to fill a dropdown select with options
  function fillSelect(select, label, values) {
    var html = '<option value="">' + label + "</option>";
    for (var i = 0; i < values.length; i++) {
      html += '<option value="' + values[i] + '">' + values[i] + "</option>";
    }
    select.innerHTML = html;
  }

  // fill both filter dropdowns with data from the records
  function renderFilters() {
    var districts = FarmerData.uniqueValues("district");
    var categories = FarmerData.uniqueValues("category");
    fillSelect(districtFilter, "All districts", districts);
    fillSelect(categoryFilter, "All categories", categories);
  }

  // get records that match the current search and filter settings
  function getFilteredRecords() {
    var query = searchInput.value.trim().toLowerCase();
    var selectedDistrict = districtFilter.value;
    var selectedCategory = categoryFilter.value;

    var allRecords = FarmerData.getRecords();
    var filtered = [];

    for (var i = 0; i < allRecords.length; i++) {
      var record = allRecords[i];

      // check if search text matches any of the record fields
      var searchableText = record.crop + " " + record.district + " " + record.category;
      searchableText = searchableText.toLowerCase();

      var matchesSearch = searchableText.indexOf(query) != -1;
      var matchesDistrict = selectedDistrict == "" || record.district == selectedDistrict;
      var matchesCategory = selectedCategory == "" || record.category == selectedCategory;

      if (matchesSearch && matchesDistrict && matchesCategory) {
        filtered.push(record);
      }
    }

    return filtered;
  }

  // update the three stat cards at the top
  function renderStats(records) {
    totalRecords.textContent = records.length;

    if (records.length == 0) {
      avgPrice.textContent = "0";
      topPrice.textContent = "0";
      return;
    }

    var totalPrice = 0;
    var highestPrice = 0;

    for (var i = 0; i < records.length; i++) {
      var price = Number(records[i].price);
      totalPrice += price;
      if (price > highestPrice) {
        highestPrice = price;
      }
    }

    avgPrice.textContent = Math.round(totalPrice / records.length);
    topPrice.textContent = highestPrice;
  }

  // render the table rows with the filtered records
  function renderTable() {
    var records = getFilteredRecords();
    renderStats(records);

    if (records.length == 0) {
      tableBody.innerHTML = '<tr><td class="empty-state" colspan="5">No matching crop prices found.</td></tr>';
      return;
    }

    var html = "";
    for (var i = 0; i < records.length; i++) {
      var record = records[i];
      html += "<tr>" +
        "<td><strong>" + record.crop + "</strong></td>" +
        "<td>" + record.district + "</td>" +
        '<td><span class="pill">' + record.category + "</span></td>" +
        "<td>" + FarmerData.formatPrice(record.price) + "</td>" +
        "<td>" + record.date + "</td>" +
        "</tr>";
    }
    tableBody.innerHTML = html;
  }

  // attach event listeners to the search and filter inputs
  searchInput.addEventListener("input", renderTable);
  districtFilter.addEventListener("input", renderTable);
  categoryFilter.addEventListener("input", renderTable);

  // initial setup
  renderFilters();
  renderTable();
});
