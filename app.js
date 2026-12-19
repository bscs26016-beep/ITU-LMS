import { supabase } from "./supabase.js";

const $ = (id) => document.getElementById(id);
let currentUser = null;
let courses = [];
let assignments = [];
let completions = [];

function showMessage(id, message, success = false) {
  const el = $(id);
  el.textContent = message || "";
  el.classList.toggle("success", success);
}
function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, ch => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[ch]);
}
function showAuth() {
  $("auth-section").classList.remove("hidden");
  $("app-section").classList.add("hidden");
  $("user-area").classList.add("hidden");
}
function showApp() {
  $("auth-section").classList.add("hidden");
  $("app-section").classList.remove("hidden");
  $("user-area").classList.remove("hidden");
  $("user-email").textContent = currentUser?.email || "";
  $("welcome-title").textContent = "Welcome to your dashboard";
}
function switchAuthTab(tab) {
  const login = tab === "login";
  $("login-form").classList.toggle("hidden", !login);
  $("register-form").classList.toggle("hidden", login);
  $("show-login").classList.toggle("active", login);
  $("show-register").classList.toggle("active", !login);
  showMessage("auth-message", "");
}
function switchView(view) {
  document.querySelectorAll(".view").forEach(v => v.classList.add("hidden"));
  const target = $(`${view}-view`);
  if (target) target.classList.remove("hidden");
  document.querySelectorAll(".nav-tab").forEach(b => b.classList.toggle("active", b.dataset.view === view));
}
function formatDate(value) {
  if (!value) return "No deadline set";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "No deadline set" : date.toLocaleString();
}
function isComplete(assignmentId) {
  return completions.some(c => String(c.assignment_id) === String(assignmentId) && c.completed);
}
async function loadData() {
  const [courseResult, assignmentResult, completionResult] = await Promise.all([
    supabase.from("courses").select("*").order("created_at", { ascending: false }),
    supabase.from("assignments").select("*").order("deadline", { ascending: true, nullsFirst: false }),
    supabase.from("completions").select("*").eq("student_id", currentUser.id)
  ]);
  if (courseResult.error) throw courseResult.error;
  if (assignmentResult.error) throw assignmentResult.error;
  if (completionResult.error) throw completionResult.error;
  courses = courseResult.data || [];
  assignments = assignmentResult.data || [];
  completions = completionResult.data || [];
  renderAll();
}
function renderAll() {
  $("course-count").textContent = courses.length;
  $("assignment-count").textContent = assignments.length;
  $("completed-count").textContent = completions.filter(c => c.completed).length;
  renderCourses();
  renderAssignments();
  renderDashboard();
  populateCourseSelect();
}
function renderDashboard() {
  $("dashboard-courses").innerHTML = courses.slice(0, 5).map(c => `
    <div class="item-card"><h4>${escapeHTML(c.course_name)} (${escapeHTML(c.course_code)})</h4>
    <p>Instructor: ${escapeHTML(c.instructor)}</p></div>`).join("") || "<p class='muted'>No courses have been added yet.</p>";
  const upcoming = assignments.filter(a => !isComplete(a.id)).slice(0, 5);
  $("dashboard-assignments").innerHTML = upcoming.map(a => {
    const course = courses.find(c => String(c.id) === String(a.course_id));
    return `<div class="item-card"><h4>${escapeHTML(a.title)}</h4>
      <p>${escapeHTML(course?.course_name || "Course")}</p><p>Deadline: ${escapeHTML(formatDate(a.deadline))}</p></div>`;
  }).join("") || "<p class='muted'>No pending assignments.</p>";
}
function renderCourses() {
  $("courses-list").innerHTML = courses.map(c => `
    <article class="course-card">
      <h4>${escapeHTML(c.course_name)}</h4>
      <p><strong>Code:</strong> ${escapeHTML(c.course_code)}</p>
      <p><strong>Instructor:</strong> ${escapeHTML(c.instructor)}</p>
      <p>${escapeHTML(c.description || "No description provided.")}</p>
      <button class="button" data-course-detail="${c.id}" type="button">View course details</button>
    </article>`).join("") || "<p class='muted'>No courses yet. Use Add course to create one.</p>";
  $("courses-list").querySelectorAll("[data-course-detail]").forEach(btn =>
    btn.addEventListener("click", () => showCourseDetail(btn.dataset.courseDetail)));
}
function renderAssignments() {
  $("assignments-list").innerHTML = assignments.map(a => {
    const course = courses.find(c => String(c.id) === String(a.course_id));
    const done = isComplete(a.id);
    return `<article class="item-card">
      <div class="section-heading"><div><h4>${escapeHTML(a.title)}</h4>
      <p><strong>Course:</strong> ${escapeHTML(course?.course_name || "Unknown course")}</p></div>
      <span class="status ${done ? "" : "pending"}">${done ? "Completed" : "Pending"}</span></div>
      <p>${escapeHTML(a.description || "No description provided.")}</p>
      <p><strong>Deadline:</strong> ${escapeHTML(formatDate(a.deadline))}</p>
      <label class="complete-row"><input type="checkbox" data-complete="${a.id}" ${done ? "checked" : ""}> Mark as completed</label>
    </article>`;
  }).join("") || "<p class='muted'>No assignments have been created yet.</p>";
  $("assignments-list").querySelectorAll("[data-complete]").forEach(input =>
    input.addEventListener("change", () => setCompletion(input.dataset.complete, input.checked)));
}
function populateCourseSelect() {
  $("assignment-course").innerHTML = courses.map(c =>
    `<option value="${c.id}">${escapeHTML(c.course_name)} (${escapeHTML(c.course_code)})</option>`
  ).join("");
  if (!courses.length) $("assignment-course").innerHTML = "<option value=''>Add a course first</option>";
  $("toggle-assignment-form").disabled = !courses.length;
}
async function showCourseDetail(courseId) {
  const course = courses.find(c => String(c.id) === String(courseId));
  if (!course) return;
  const courseAssignments = assignments.filter(a => String(a.course_id) === String(course.id));
  $("course-detail-content").innerHTML = `
    <h2>${escapeHTML(course.course_name)}</h2>
    <p><strong>Course code:</strong> ${escapeHTML(course.course_code)}</p>
    <p><strong>Instructor:</strong> ${escapeHTML(course.instructor)}</p>
    <p>${escapeHTML(course.description || "No description provided.")}</p>
    <h3>Course assignments</h3>
    ${courseAssignments.map(a => `<div class="item-card"><h4>${escapeHTML(a.title)}</h4>
      <p>${escapeHTML(a.description || "")}</p><p>Deadline: ${escapeHTML(formatDate(a.deadline))}</p></div>`).join("") || "<p class='muted'>No assignments for this course yet.</p>"}`;
  document.querySelectorAll(".view").forEach(v => v.classList.add("hidden"));
  $("course-detail-view").classList.remove("hidden");
  document.querySelectorAll(".nav-tab").forEach(b => b.classList.remove("active"));
}
async function setCompletion(assignmentId, completed) {
  showMessage("app-message", "");
  const payload = { assignment_id: Number(assignmentId), student_id: currentUser.id, completed };
  const { error } = await supabase.from("completions").upsert(payload, { onConflict: "assignment_id,student_id" });
  if (error) {
    showMessage("app-message", error.message);
    await loadData();
    return;
  }
  await loadData();
  showMessage("app-message", "Completion status saved.", true);
}

$("show-login").addEventListener("click", () => switchAuthTab("login"));
$("show-register").addEventListener("click", () => switchAuthTab("register"));

$("login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  showMessage("auth-message", "Logging in...");
  const { error } = await supabase.auth.signInWithPassword({
    email: $("login-email").value.trim(),
    password: $("login-password").value
  });
  if (error) showMessage("auth-message", error.message);
});
$("register-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  showMessage("auth-message", "Creating account...");
  const fullName = $("register-name").value.trim();
  const { data, error } = await supabase.auth.signUp({
    email: $("register-email").value.trim(),
    password: $("register-password").value,
    options: { data: { full_name: fullName } }
  });
  if (error) {
    showMessage("auth-message", error.message);
    return;
  }
  if (data.user && data.session) {
    const { error: profileError } = await supabase.from("profiles").insert({
      id: data.user.id, full_name: fullName
    });
    if (profileError && !profileError.message.toLowerCase().includes("duplicate")) {
      showMessage("auth-message", "Account created, but profile could not be saved: " + profileError.message);
      return;
    }
    showMessage("auth-message", "Account created successfully.", true);
  } else {
    showMessage("auth-message", "Account created. Check your email to confirm it, then log in.", true);
  }
});
$("logout-btn").addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();
  if (error) showMessage("app-message", error.message);
});
document.querySelectorAll(".nav-tab").forEach(btn =>
  btn.addEventListener("click", () => switchView(btn.dataset.view)));

$("toggle-course-form").addEventListener("click", () => $("course-form").classList.toggle("hidden"));
$("cancel-course").addEventListener("click", () => $("course-form").classList.add("hidden"));
$("course-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = {
    course_name: $("course-name").value.trim(),
    course_code: $("course-code").value.trim(),
    instructor: $("course-instructor").value.trim(),
    description: $("course-description").value.trim(),
    created_by: currentUser.id
  };
  const { error } = await supabase.from("courses").insert(payload);
  if (error) { showMessage("app-message", error.message); return; }
  event.target.reset();
  event.target.classList.add("hidden");
  await loadData();
  showMessage("app-message", "Course added successfully.", true);
});
$("toggle-assignment-form").addEventListener("click", () => $("assignment-form").classList.toggle("hidden"));
$("cancel-assignment").addEventListener("click", () => $("assignment-form").classList.add("hidden"));
$("assignment-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const courseId = $("assignment-course").value;
  if (!courseId) { showMessage("app-message", "Please add a course first."); return; }
  const rawDeadline = $("assignment-deadline").value;
  const payload = {
    course_id: Number(courseId),
    title: $("assignment-title").value.trim(),
    description: $("assignment-description").value.trim(),
    deadline: rawDeadline ? new Date(rawDeadline).toISOString() : null,
    created_by: currentUser.id
  };
  const { error } = await supabase.from("assignments").insert(payload);
  if (error) { showMessage("app-message", error.message); return; }
  event.target.reset();
  event.target.classList.add("hidden");
  await loadData();
  showMessage("app-message", "Assignment created successfully.", true);
});
$("back-to-courses").addEventListener("click", () => switchView("courses"));

supabase.auth.onAuthStateChange(async (_event, session) => {
  currentUser = session?.user || null;
  if (!currentUser) {
    showAuth();
    return;
  }
  showApp();
  try {
    await loadData();
    switchView("dashboard");
  } catch (error) {
    showMessage("app-message", error.message || "Could not load data.");
  }
});

const { data: sessionData } = await supabase.auth.getSession();
currentUser = sessionData.session?.user || null;
if (currentUser) {
  showApp();
  try {
    await loadData();
    switchView("dashboard");
  } catch (error) {
    showMessage("app-message", error.message || "Could not load data.");
  }
} else {
  showAuth();
}
