// admin page javascript
// this page handles login and CRUD operations for crop records

document.addEventListener("DOMContentLoaded", function() {
  console.log("admin page loaded");

  // login credentials (hardcoded for now)
  var AUTH_KEY = "farmerMarketAdminLoggedIn";
  var ADMIN_USERNAME = "admin";
  var ADMIN_PASSWORD_HASH = "YWRtaW4xMjM=";

  // get all the login elements
  var loginSection = document.getElementById("loginSection");
  var adminSection = document.getElementById("adminSection");
  var loginForm = document.getElementById("loginForm");
  var loginError = document.getElementById("loginError");
  var logoutBtn = document.getElementById("logoutBtn");

  // get all the form and table elements
  var form = document.getElementById("recordForm");
  var recordId = document.getElementById("recordId");
  var cropName = document.getElementById("cropName");
  var district = document.getElementById("district");
  var category = document.getElementById("category");
  var price = document.getElementById("price");
  var date = document.getElementById("date");
  var saveBtn = document.getElementById("saveBtn");
  var resetBtn = document.getElementById("resetBtn");
  var tableBody = document.getElementById("adminTableBody");
  var recordError = document.getElementById("recordError");
  var paginationEl = document.getElementById("adminPagination");
  var searchInput = document.getElementById("adminSearchInput");
  var categoryFilter = document.getElementById("adminCategoryFilter");
  var districtFilter = document.getElementById("adminDistrictFilter");
  var clearFiltersBtn = document.getElementById("clearFiltersBtn");

  // pagination, search and filter stuff
  var PAGE_SIZE = 10;
  var currentPage = 1;
  var searchQuery = "";
  var filterCategory = "";
  var filterDistrict = "";

  // check if user is already logged in this session
  function isLoggedIn() {
    if (sessionStorage.getItem(AUTH_KEY) == "true") {
      return true;
    }
    return false;
  }

  // show the admin panel and hide login
  function showAdmin() {
    loginSection.classList.add("hidden");
    adminSection.classList.remove("hidden");
    populateDistrictFilter();
    resetForm();
    renderTable();
  }

  // show the login form and hide admin
  function showLogin() {
    adminSection.classList.add("hidden");
    loginSection.classList.remove("hidden");
  }

  // reset the form back to defaults
  function resetForm() {
    form.reset();
    recordId.value = "";
    recordError.textContent = "";

    // set date to today
    var today = new Date();
    var year = today.getFullYear();
    var month = today.getMonth() + 1;
    if (month < 10) month = "0" + month;
    var day = today.getDate();
    if (day < 10) day = "0" + day;
    date.value = year + "-" + month + "-" + day;

    saveBtn.textContent = "Add Record";
  }

  // read the form values into an object
  function getFormRecord() {
    return {
      crop: cropName.value.trim(),
      district: district.value.trim(),
      category: category.value,
      price: Number(price.value),
      date: date.value
    };
  }

  // populate the district filter dropdown from the data
  function populateDistrictFilter() {
    var districts = FarmerData.uniqueValues("district");
    var html = '<option value="">All Districts</option>';
    for (var i = 0; i < districts.length; i++) {
      html += '<option value="' + districts[i] + '">' + districts[i] + "</option>";
    }
    districtFilter.innerHTML = html;
  }

  // filter records by the search query, category, and district
  function filterRecords(records) {
    var result = [];

    for (var i = 0; i < records.length; i++) {
      var r = records[i];

      // filter by category first
      if (filterCategory != "" && r.category != filterCategory) {
        continue;
      }

      // filter by district
      if (filterDistrict != "" && r.district != filterDistrict) {
        continue;
      }

      // then search by text
      if (searchQuery != "") {
        var q = searchQuery.toLowerCase();
        if (r.crop.toLowerCase().indexOf(q) == -1 &&
            r.district.toLowerCase().indexOf(q) == -1 &&
            r.category.toLowerCase().indexOf(q) == -1) {
          continue;
        }
      }

      result.push(r);
    }

    return result;
  }

  // display all the records in the admin table (paginated)
  function renderTable() {
    var records = FarmerData.getRecords();

    // sort by newest first
    records.sort(function(a, b) {
      return b.id - a.id;
    });

    // filter by search query
    records = filterRecords(records);

    if (records.length == 0) {
      tableBody.innerHTML = '<tr><td class="empty-state" colspan="6">No crop records available.</td></tr>';
      paginationEl.innerHTML = "";
      return;
    }

    // figure out pagination
    var totalPages = Math.ceil(records.length / PAGE_SIZE);

    // make sure current page is valid
    if (currentPage > totalPages) {
      currentPage = totalPages;
    }
    if (currentPage < 1) {
      currentPage = 1;
    }

    // slice the records for the current page
    var start = (currentPage - 1) * PAGE_SIZE;
    var end = Math.min(start + PAGE_SIZE, records.length);
    var pageRecords = [];
    for (var p = start; p < end; p++) {
      pageRecords.push(records[p]);
    }

    // build the table rows
    var html = "";
    for (var i = 0; i < pageRecords.length; i++) {
      var record = pageRecords[i];
      html += "<tr>" +
        "<td><strong>" + record.crop + "</strong></td>" +
        "<td>" + record.district + "</td>" +
        '<td><span class="pill">' + record.category + "</span></td>" +
        "<td>" + FarmerData.formatPrice(record.price) + "</td>" +
        "<td>" + record.date + "</td>" +
        '<td>' +
          '<div class="action-buttons">' +
            '<button class="icon-btn edit-btn" type="button" data-edit="' + record.id + '">Edit</button>' +
            '<button class="icon-btn delete-btn" type="button" data-delete="' + record.id + '">Delete</button>' +
          "</div>" +
        "</td>" +
        "</tr>";
    }
    tableBody.innerHTML = html;

    // draw the pagination controls
    renderPagination(records.length, totalPages);
  }

  // draw the pagination bar below the table
  function renderPagination(totalRecords, totalPages) {
    if (totalPages <= 1) {
      paginationEl.innerHTML = '<span class="pagination-info">Showing all ' + totalRecords + ' records</span>';
      return;
    }

    var start = (currentPage - 1) * PAGE_SIZE + 1;
    var end = Math.min(currentPage * PAGE_SIZE, totalRecords);

    var html = '<span class="pagination-info">Showing ' + start + "-" + end + " of " + totalRecords + " records</span>";
    html += '<div class="pagination-buttons">';

    // prev button
    if (currentPage > 1) {
      html += '<button class="pagination-btn" data-page="' + (currentPage - 1) + '">Prev</button>';
    } else {
      html += '<button class="pagination-btn pagination-disabled" disabled>Prev</button>';
    }

    // page numbers
    for (var i = 1; i <= totalPages; i++) {
      if (i == currentPage) {
        html += '<button class="pagination-btn pagination-active">' + i + "</button>";
      } else {
        html += '<button class="pagination-btn" data-page="' + i + '">' + i + "</button>";
      }
    }

    // next button
    if (currentPage < totalPages) {
      html += '<button class="pagination-btn" data-page="' + (currentPage + 1) + '">Next</button>';
    } else {
      html += '<button class="pagination-btn pagination-disabled" disabled>Next</button>';
    }

    html += "</div>";
    paginationEl.innerHTML = html;
  }

  // handle click events on pagination buttons
  function setupPaginationClicks() {
    paginationEl.addEventListener("click", function(event) {
      var targetPage = event.target.dataset.page;
      if (targetPage) {
        currentPage = Number(targetPage);
        renderTable();
        // scroll back up to the table
        document.querySelector(".admin-table").scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  }

  // fill the form with a record's data for editing
  function fillForm(record) {
    recordId.value = record.id;
    cropName.value = record.crop;
    district.value = record.district;
    category.value = record.category;
    price.value = record.price;
    date.value = record.date;
    saveBtn.textContent = "Update Record";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // handle login form submission
  loginForm.addEventListener("submit", function(event) {
    event.preventDefault();
    var username = document.getElementById("adminUsername").value.trim();
    var password = document.getElementById("adminPassword").value;

    // check if username and password match
    if (username == ADMIN_USERNAME && btoa(password) == ADMIN_PASSWORD_HASH) {
      sessionStorage.setItem(AUTH_KEY, "true");
      loginError.textContent = "";
      loginForm.reset();
      showAdmin();
    } else {
      loginError.textContent = "Invalid username or password.";
    }
  });

  // handle logout button
  logoutBtn.addEventListener("click", function() {
    sessionStorage.removeItem(AUTH_KEY);
    showLogin();
  });

  // handle form submission for adding/updating records
  form.addEventListener("submit", function(event) {
    event.preventDefault();
    var record = getFormRecord();
    var errors = FarmerData.validateRecord(record);

    // show first error if there are any
    if (errors.length > 0) {
      recordError.textContent = errors[0];
      return;
    }

    // if recordId has a value we are updating, otherwise adding new
    if (recordId.value) {
      FarmerData.updateRecord(recordId.value, record);
    } else {
      FarmerData.addRecord(record);
    }

    resetForm();
    renderTable();
  });

  // clear form button
  resetBtn.addEventListener("click", resetForm);

  // handle click events on edit and delete buttons
  tableBody.addEventListener("click", function(event) {
    var editId = event.target.dataset.edit;
    var deleteId = event.target.dataset.delete;

    // handle edit button click
    if (editId) {
      var confirmEdit = confirm("Edit this crop record? Any unsaved changes will be lost.");
      if (confirmEdit) {
        var allRecords = FarmerData.getRecords();
        var found = null;
        for (var i = 0; i < allRecords.length; i++) {
          if (Number(allRecords[i].id) == Number(editId)) {
            found = allRecords[i];
            break;
          }
        }
        if (found) {
          fillForm(found);
        }
      }
    }

    // handle delete button click
    if (deleteId) {
      var confirmDelete = confirm("Delete this crop record?");
      if (confirmDelete) {
        FarmerData.deleteRecord(deleteId);
        renderTable();
        if (recordId.value == deleteId) {
          resetForm();
        }
      }
    }
  });

  // setup pagination click handler
  setupPaginationClicks();

  // search as the user types
  searchInput.addEventListener("input", function() {
    searchQuery = searchInput.value;
    currentPage = 1; // go back to page 1 when searching
    renderTable();
  });

  // filter when category changes
  categoryFilter.addEventListener("change", function() {
    filterCategory = categoryFilter.value;
    currentPage = 1;
    renderTable();
  });

  // filter when district changes
  districtFilter.addEventListener("change", function() {
    filterDistrict = districtFilter.value;
    currentPage = 1;
    renderTable();
  });

  // clear both filters back to defaults
  function clearFilters() {
    searchInput.value = "";
    categoryFilter.value = "";
    districtFilter.value = "";
    searchQuery = "";
    filterCategory = "";
    filterDistrict = "";
    currentPage = 1;
    renderTable();
  }

  clearFiltersBtn.addEventListener("click", clearFilters);

  // check login status when page loads
  if (isLoggedIn()) {
    showAdmin();
  } else {
    showLogin();
  }
});
