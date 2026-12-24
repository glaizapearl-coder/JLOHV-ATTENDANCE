
import { auth, db } from "./firebase.js";

import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-auth.js";

import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  query,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-firestore.js";

// Keep your actual Firebase Admin UID here.
// It must match the UID in your Firestore security rules.
const ADMIN_UIDS = ["KfLHnogstDcQopVKYVrnSwWQedE2"];

const $ = (id) => document.getElementById(id);

const authScreen = $("authScreen");
const appShell = $("appShell");

const loginForm = $("loginForm");
const emailInput = $("email");
const passwordInput = $("password");
const loginStatus = $("loginStatus");

const logoutBtn = $("logoutBtn");
const userEmail = $("userEmail");

const attendanceForm = $("attendanceForm");
const memberName = $("memberName");
const serviceName = $("serviceName");
const otherService = $("otherService");
const otherServiceField = $("otherServiceField");
const attendanceDate = $("attendanceDate");
const attendanceStatus = $("attendanceStatus");
const saveStatus = $("saveStatus");

const totalCount = $("totalCount");
const presentCount = $("presentCount");
const absentCount = $("absentCount");
const latestService = $("latestService");
const latestDate = $("latestDate");

const recentRows = $("recentRows");
const allRows = $("allRows");
const recordCount = $("recordCount");

const searchInput = $("searchInput");
const filterDate = $("filterDate");
const filterStatus = $("filterStatus");
const clearFilters = $("clearFilters");
const exportBtn = $("exportBtn");

const attendanceCollection = collection(db, "attendance");

let attendanceRecords = [];

// Today's date
attendanceDate.value = new Date().toISOString().split("T")[0];

// Show login or dashboard
function showLogin() {
  authScreen.hidden = false;
  appShell.hidden = true;
}

function showDashboard(user) {
  authScreen.hidden = true;
  appShell.hidden = false;

  if (userEmail) {
    userEmail.textContent = user.email || "Administrator";
  }
}

// LOGIN
loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  loginStatus.textContent = "Signing in...";

  try {
    await signInWithEmailAndPassword(
      auth,
      emailInput.value.trim(),
      passwordInput.value
    );

    loginStatus.textContent = "";
  } catch (error) {
    console.error("Login error:", error);
    loginStatus.textContent =
      "Login failed. Please check your email and password.";
  }
});

// LOGOUT
logoutBtn.addEventListener("click", async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error("Logout error:", error);
    alert("Unable to sign out.");
  }
});

// CHECK LOGIN SESSION
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    showLogin();
    return;
  }

  if (!ADMIN_UIDS.includes(user.uid)) {
    alert("Access denied. Administrator account only.");
    await signOut(auth);
    return;
  }

  showDashboard(user);
  await loadAttendance();
});

// SHOW OTHER SERVICE FIELD
serviceName.addEventListener("change", () => {
  const isOther = serviceName.value === "Other";

  otherServiceField.hidden = !isOther;
  otherService.required = isOther;

  if (!isOther) {
    otherService.value = "";
  }
});

// SAVE ATTENDANCE
attendanceForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = memberName.value.trim();
  const service =
    serviceName.value === "Other"
      ? otherService.value.trim()
      : serviceName.value;

  const date = attendanceDate.value;
  const status = attendanceStatus.value;

  if (!name || !service || !date || !status) {
    saveStatus.textContent = "Please complete all required fields.";
    return;
  }

  try {
    saveStatus.textContent = "Saving attendance...";

    await addDoc(attendanceCollection, {
      name,
      service,
      date,
      status,
      createdAt: serverTimestamp()
    });

    attendanceForm.reset();

    attendanceDate.value = new Date().toISOString().split("T")[0];
    otherServiceField.hidden = true;
    otherService.required = false;

    saveStatus.textContent = "Attendance saved successfully!";

    await loadAttendance();

  } catch (error) {
    console.error("Save error:", error);
    saveStatus.textContent =
      "Unable to save attendance. Please check your Firebase connection.";
  }
});

// LOAD ATTENDANCE
async function loadAttendance() {
  try {
    const attendanceQuery = query(
      attendanceCollection,
      orderBy("createdAt", "desc")
    );

    const snapshot = await getDocs(attendanceQuery);

    attendanceRecords = snapshot.docs.map((item) => ({
      id: item.id,
      ...item.data()
    }));

    updateDashboard();
    renderRecords();

  } catch (error) {
    console.error("Load error:", error);

    if (allRows) {
      allRows.innerHTML =
        '<tr><td colspan="5" class="empty">Unable to load records.</td></tr>';
    }
  }
}

// UPDATE DASHBOARD
function updateDashboard() {
  const total = attendanceRecords.length;

  const present = attendanceRecords.filter(
    (record) => record.status === "Present"
  ).length;

  const absent = attendanceRecords.filter(
    (record) => record.status === "Absent"
  ).length;

  totalCount.textContent = total;
  presentCount.textContent = present;
  absentCount.textContent = absent;

  if (attendanceRecords.length > 0) {
    const latest = attendanceRecords[0];

    latestService.textContent = latest.service || "—";
    latestDate.textContent = latest.date || "—";
  } else {
    latestService.textContent = "—";
    latestDate.textContent = "No records yet";
  }
}

// CREATE TABLE CELL
function createCell(value) {
  const cell = document.createElement("td");
  cell.textContent = value || "—";
  return cell;
}

// RENDER RECORDS
function renderRecords() {
  const search = searchInput.value.toLowerCase().trim();
  const date = filterDate.value;
  const status = filterStatus.value;

  const filtered = attendanceRecords.filter((record) => {
    const matchesSearch =
      (record.name || "").toLowerCase().includes(search) ||
      (record.service || "").toLowerCase().includes(search);

    const matchesDate = !date || record.date === date;
    const matchesStatus = !status || record.status === status;

    return matchesSearch && matchesDate && matchesStatus;
  });

  // RECENT RECORDS
  recentRows.innerHTML = "";

  const recent = attendanceRecords.slice(0, 5);

  if (recent.length === 0) {
    recentRows.innerHTML =
      '<tr><td colspan="4" class="empty">No attendance records yet.</td></tr>';
  } else {
    recent.forEach((record) => {
      const row = document.createElement("tr");

      row.append(
        createCell(record.name),
        createCell(record.service),
        createCell(record.date),
        createCell(record.status)
      );

      recentRows.appendChild(row);
    });
  }

  // ALL RECORDS
  allRows.innerHTML = "";

  if (filtered.length === 0) {
    allRows.innerHTML =
      '<tr><td colspan="5" class="empty">No records found.</td></tr>';
  } else {
    filtered.forEach((record) => {
      const row = document.createElement("tr");

      row.append(
        createCell(record.name),
        createCell(record.service),
        createCell(record.date),
        createCell(record.status)
      );

      const actionCell = document.createElement("td");
      const deleteButton = document.createElement("button");

      deleteButton.type = "button";
      deleteButton.className = "btn btn-outline";
      deleteButton.textContent = "Delete";

      deleteButton.addEventListener("click", () => {
        deleteAttendance(record.id);
      });

      actionCell.appendChild(deleteButton);
      row.appendChild(actionCell);

      allRows.appendChild(row);
    });
  }

  recordCount.textContent =
    `Showing ${filtered.length} of ${attendanceRecords.length} records`;
}

// DELETE ATTENDANCE
async function deleteAttendance(id) {
  const confirmed = confirm(
    "Are you sure you want to delete this attendance record?"
  );

  if (!confirmed) return;

  try {
    await deleteDoc(doc(db, "attendance", id));

    await loadAttendance();

    alert("Attendance record deleted successfully.");
  } catch (error) {
    console.error("Delete error:", error);
    alert("Unable to delete attendance record.");
  }
}

// SEARCH AND FILTER
searchInput.addEventListener("input", renderRecords);
filterDate.addEventListener("change", renderRecords);
filterStatus.addEventListener("change", renderRecords);

// CLEAR FILTERS
clearFilters.addEventListener("click", () => {
  searchInput.value = "";
  filterDate.value = "";
  filterStatus.value = "";

  renderRecords();
});

// EXPORT CSV
exportBtn.addEventListener("click", () => {
  if (attendanceRecords.length === 0) {
    alert("There are no attendance records to export.");
    return;
  }

  const headers = ["Member", "Service", "Date", "Status"];

  const rows = attendanceRecords.map((record) => [
    record.name,
    record.service,
    record.date,
    record.status
  ]);

  const csv = [headers, ...rows]
    .map((row) =>
      row
        .map((value) =>
          `"${String(value ?? "").replace(/"/g, '""')}"`
        )
        .join(",")
    )
    .join("\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "church-attendance-records.csv";
  link.click();

  URL.revokeObjectURL(url);
});

// MOBILE MENU
const mobileMenu = $("mobileMenu");
const sidebar = $("sidebar");

mobileMenu.addEventListener("click", () => {
  sidebar.classList.toggle("open");
});
