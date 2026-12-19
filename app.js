import { auth, db } from "./firebase-config.js";
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {
  collection, addDoc, getDocs, query, orderBy, serverTimestamp,
  doc, setDoc, getDoc
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const $ = (id) => document.getElementById(id);
let registerMode = false;
let currentUser = null;
let courses = [];
let assignments = [];
let completedIds = new Set();

$("login-tab").addEventListener("click", () => setAuthMode(false));
$("register-tab").addEventListener("click", () => setAuthMode(true));
function setAuthMode(isRegister) {
  registerMode = isRegister;
  $("login-tab").classList.toggle("active", !isRegister);
  $("register-tab").classList.toggle("active", isRegister);
  $("auth-heading").textContent = isRegister ? "Create your account" : "Welcome back";
  $("auth-submit").textContent = isRegister ? "Create account" : "Log in";
  $("auth-message").textContent = "";
}
$("auth-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  $("auth-message").textContent = "Please wait...";
  try {
    if (registerMode) {
      await createUserWithEmailAndPassword(auth, $("email").value.trim(), $("password").value);
    } else {
      await signInWithEmailAndPassword(auth, $("email").value.trim(), $("password").value);
    }
  } catch (error) {
    $("auth-message").textContent = friendlyError(error);
  }
});
$("account-area").addEventListener("click", async (event) => {
  if (event.target.id === "logout-btn") await signOut(auth);
});
onAuthStateChanged(auth, async (user) => {
  currentUser = user;
  $("auth-view").classList.toggle("hidden", !!user);
  $("app-view").classList.toggle("hidden", !user);
  $("main-nav").classList.toggle("hidden", !user);
  $("account-area").innerHTML = user
    ? `<span>${escapeHtml(user.email)}</span><button id="logout-btn">Log out</button>` : "";
  if (user) {
    $("welcome-text").textContent = `Signed in as ${user.email}`;
    await loadData();
    showView("dashboard");
  }
});

document.querySelectorAll(".nav-link").forEach(button =>
  button.addEventListener("click", () => showView(button.dataset.view)));
document.querySelectorAll("[data-go]").forEach(button =>
  button.addEventListener("click", () => showView(button.dataset.go)));

function showView(name) {
  ["dashboard", "courses", "assignments"].forEach(view =>
    $(`${view}-view`).classList.toggle("hidden", view !== name));
  document.querySelectorAll(".nav-link").forEach(button =>
    button.classList.toggle("active", button.dataset.view === name));
  $("page-title").textContent = name[0].toUpperCase() + name.slice(1);
}

async function loadData() {
  try {
    const courseSnap = await getDocs(query(collection(db, "courses"), orderBy("createdAt", "desc")));
    courses = courseSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    const assignmentSnap = await getDocs(query(collection(db, "assignments"), orderBy("createdAt", "desc")));
    assignments = assignmentSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    const completionSnap = await getDocs(collection(db, "users", currentUser.uid, "completions"));
    completedIds = new Set(completionSnap.docs.map(d => d.id));
    renderAll();
  } catch (error) {
    console.error(error);
    alert("Could not load Firebase data. Check your Firebase configuration and Firestore rules.");
  }
}

function renderAll() {
  $("course-count").textContent = courses.length;
  $("assignment-count").textContent = assignments.length;
  $("completed-count").textContent = completedIds.size;
  $("dashboard-courses").innerHTML = courses.slice(0, 4).map(courseCard).join("") || empty("No courses have been added yet.");
  $("course-list").innerHTML = courses.map(courseCard).join("") || empty("No courses yet. Add your first course using the form.");
  $("assignment-course").innerHTML = `<option value="">Choose a course</option>` +
    courses.map(c => `<option value="${c.id}">${escapeHtml(c.code)} — ${escapeHtml(c.name)}</option>`).join("");
  $("dashboard-assignments").innerHTML = assignmentCards(assignments.slice(0, 4));
  $("assignment-list").innerHTML = assignmentCards(assignments);
}
function courseCard(c) {
  return `<article class="item"><h3>${escapeHtml(c.name || "")}</h3><p><b>${escapeHtml(c.code || "")}</b> · ${escapeHtml(c.instructor || "")}</p><p>${escapeHtml(c.description || "")}</p></article>`;
}
function assignmentCards(list) {
  if (!list.length) return empty("No assignments have been created yet.");
  return list.map(a => {
    const done = completedIds.has(a.id);
    const course = courses.find(c => c.id === a.courseId);
    return `<article class="item"><h3>${escapeHtml(a.title || "")}</h3><p>${escapeHtml(course?.code || "Course")} · Deadline: ${escapeHtml(a.deadline || "Not set")}</p><p>${escapeHtml(a.description || "")}</p><span class="pill">${done ? "Completed" : "Pending"}</span><br><button class="complete-btn" data-complete="${a.id}" ${done ? "disabled" : ""}>${done ? "Completed ✓" : "Mark as completed"}</button></article>`;
  }).join("");
}
function empty(message) { return `<p class="muted">${message}</p>`; }

$("course-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = event.submitter; button.disabled = true;
  try {
    await addDoc(collection(db, "courses"), {
      name: $("course-name").value.trim(), code: $("course-code").value.trim(),
      instructor: $("instructor").value.trim(), description: $("course-description").value.trim(),
      createdAt: serverTimestamp(), createdBy: currentUser.uid
    });
    event.target.reset(); $("course-message").textContent = "Course added successfully.";
    $("course-message").className = "message success"; await loadData();
  } catch (error) { $("course-message").textContent = friendlyError(error); }
  finally { button.disabled = false; }
});

$("assignment-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!$("assignment-course").value) { $("assignment-message").textContent = "Please add and select a course first."; return; }
  const button = event.submitter; button.disabled = true;
  try {
    await addDoc(collection(db, "assignments"), {
      courseId: $("assignment-course").value, title: $("assignment-title").value.trim(),
      description: $("assignment-description").value.trim(), deadline: $("assignment-deadline").value,
      createdAt: serverTimestamp(), createdBy: currentUser.uid
    });
    event.target.reset(); $("assignment-message").textContent = "Assignment created successfully.";
    $("assignment-message").className = "message success"; await loadData();
  } catch (error) { $("assignment-message").textContent = friendlyError(error); }
  finally { button.disabled = false; }
});

$("assignment-list").addEventListener("click", async (event) => {
  const id = event.target.dataset.complete;
  if (!id || !currentUser || completedIds.has(id)) return;
  event.target.disabled = true;
  try {
    await setDoc(doc(db, "users", currentUser.uid, "completions", id), {
      assignmentId: id, completedAt: serverTimestamp()
    });
    completedIds.add(id); renderAll();
  } catch (error) { alert(friendlyError(error)); event.target.disabled = false; }
});

function friendlyError(error) {
  const messages = {
    "auth/email-already-in-use": "This email already has an account.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/weak-password": "Choose a stronger password (at least 6 characters).",
    "auth/invalid-credential": "Email or password is incorrect.",
    "permission-denied": "Firebase denied this action. Check your Firestore security rules."
  };
  return messages[error.code] || error.message || "Something went wrong.";
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[char]);
}
