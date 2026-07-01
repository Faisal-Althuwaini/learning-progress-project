// popup.js

let currentCourseData = null;

// Fetch and display overall stats from Supabase
async function loadOverallStats() {
  try {
    const stats = await supabaseClient.getStats();

    document.getElementById("totalCoursesCount").textContent =
      stats.totalCourses || 0;
    document.getElementById("completedCoursesCount").textContent =
      stats.completedCourses || 0;
    document.getElementById("inProgressCoursesCount").textContent =
      stats.inProgressCourses || 0;
    document.getElementById("notStartedCoursesCount").textContent =
      stats.notStartedCourses || 0;
  } catch (error) {
    console.error("Error loading stats:", error);
    // Show dashes if stats fail to load
    document.getElementById("totalCoursesCount").textContent = "-";
    document.getElementById("completedCoursesCount").textContent = "-";
    document.getElementById("inProgressCoursesCount").textContent = "-";
    document.getElementById("notStartedCoursesCount").textContent = "-";
  }
}

// Check if we're on a Udemy course page
async function checkCurrentPage() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (
    !tab.url ||
    !tab.url.includes("udemy.com/course/") ||
    !tab.url.includes("/learn/")
  ) {
    showNotOnCoursePage();
    return false;
  }

  return true;
}

// Load course data
async function loadCourseData() {
  // Always load overall stats first
  loadOverallStats();

  showLoading();

  const isOnCourse = await checkCurrentPage();
  if (!isOnCourse) return;

  // Try to get from storage first
  const stored = await chrome.storage.local.get(["lastScrapedCourse"]);

  if (stored.lastScrapedCourse) {
    displayCourseData(stored.lastScrapedCourse);
  } else {
    // Scrape fresh data
    scrapeCourse();
  }
}

// Display course data in popup
function displayCourseData(data) {
  currentCourseData = data;

  document.getElementById("loading").style.display = "none";
  document.getElementById("notOnCourse").style.display = "none";
  document.getElementById("courseSection").style.display = "block";

  document.getElementById("courseTitle").textContent = data.title;
  document.getElementById("progressBar").style.width =
    data.progressPercentage + "%";
  document.getElementById("lectureStats").textContent =
    `${data.completedLectures}/${data.totalLectures} محاضرات`;
  document.getElementById("progressPercent").textContent =
    data.progressPercentage + "%";

  // Show auto-sync badge
  document.getElementById("autoSyncBadge").style.display = "inline-flex";
}

function showLoading() {
  document.getElementById("loading").style.display = "block";
  document.getElementById("notOnCourse").style.display = "none";
  document.getElementById("courseSection").style.display = "none";
}

function showNotOnCoursePage() {
  document.getElementById("loading").style.display = "none";
  document.getElementById("notOnCourse").style.display = "block";
  document.getElementById("courseSection").style.display = "none";
  // Still load overall stats even when not on a course page
  loadOverallStats();
}

function showStatus(message, type = "info") {
  const statusDiv = document.getElementById("status");
  statusDiv.textContent = message;
  statusDiv.className = `status ${type}`;
  statusDiv.style.display = "block";

  setTimeout(() => {
    statusDiv.style.display = "none";
  }, 4000);
}

// Scrape course data
async function scrapeCourse() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  showStatus("جارٍ جلب بيانات الدورة...", "info");

  chrome.tabs.sendMessage(tab.id, { action: "scrapeCourse" }, (response) => {
    if (chrome.runtime.lastError) {
      showStatus("خطأ: " + chrome.runtime.lastError.message, "error");
      return;
    }

    if (response && response.success) {
      showStatus("✅ تمت المزامنة بنجاح!", "success");
      // Reload to show new data
      loadCourseData();
    } else {
      showStatus(
        "❌ فشلت المزامنة: " + (response?.error || "خطأ غير معروف"),
        "error",
      );
    }
  });
}

// Event listeners
document.getElementById("scrapeBtn")?.addEventListener("click", scrapeCourse);

document.getElementById("viewDashboard")?.addEventListener("click", () => {
  // Open your Vue dashboard
  chrome.tabs.create({ url: "https:/YOUR_DASHBOARD_URL/" }); // Your Vue app URL
});

// Listen for auto-sync completion messages
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "autoSyncComplete") {
    console.log("📥 Auto-sync completed, updating popup...");
    displayCourseData(request.data);
    loadOverallStats(); // Refresh stats too
    showStatus("⚡ تمت المزامنة التلقائية!", "success");
  }
});

// Load data when popup opens
loadCourseData();
