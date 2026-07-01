// content.js - Complete Udemy Scraper with Supabase

console.log("🎓 Udemy Progress Tracker is active!");

// Function to wait for elements to appear
function waitForElement(selector, timeout = 5000) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(selector)) {
      return resolve(document.querySelector(selector));
    }

    const observer = new MutationObserver(() => {
      if (document.querySelector(selector)) {
        observer.disconnect();
        resolve(document.querySelector(selector));
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    setTimeout(() => {
      observer.disconnect();
      reject(new Error('Timeout waiting for element: ' + selector));
    }, timeout);
  });
}

// Function to extract quick progress from the progress button
function extractQuickProgress() {
  try {
    const progressText = document.querySelector('[data-purpose="progress-popover-text"]');
    
    if (progressText) {
      const text = progressText.textContent.trim(); // "15 of 63 complete."
      const match = text.match(/(\d+)\s+of\s+(\d+)/);
      
      if (match) {
        const completed = parseInt(match[1]);
        const total = parseInt(match[2]);
        const percentage = Math.round((completed / total) * 100);
        
        console.log(`✅ Quick Progress: ${completed}/${total} = ${percentage}%`);
        
        return {
          completedLectures: completed,
          totalLectures: total,
          progressPercentage: percentage
        };
      }
    }
    
    return null;
  } catch (error) {
    console.error("Error extracting quick progress:", error);
    return null;
  }
}

// Function to expand all curriculum sections
async function expandAllSections() {
  try {
    console.log("📂 Expanding all sections...");
    
    // Find all collapsed section togglers
    const sectionTogglers = document.querySelectorAll('.js-panel-toggler[aria-expanded="false"]');
    console.log(`Found ${sectionTogglers.length} collapsed sections`);
    
    // Click each one
    for (const toggler of sectionTogglers) {
      toggler.click();
      // Small delay to let content load
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    // Wait a bit for all content to render
    await new Promise(resolve => setTimeout(resolve, 500));
    
    console.log("✅ All sections expanded");
  } catch (error) {
    console.error("Error expanding sections:", error);
  }
}

// Function to scrape detailed curriculum
async function scrapeDetailedCurriculum() {
  try {
    console.log("📚 Scraping detailed curriculum...");
    
    // Expand all sections first
    await expandAllSections();
    
    const sections = [];
    const sectionPanels = document.querySelectorAll('[data-purpose^="section-panel-"]');
    
    console.log(`Found ${sectionPanels.length} section panels`);
    
    sectionPanels.forEach((panel, sectionIndex) => {
      // Get section title
      const titleButton = panel.querySelector('.js-panel-toggler') || 
                         panel.querySelector('[class*="panel-toggler"]');
      const titleSpan = titleButton?.querySelector('.ud-accordion-panel-title span');
      const sectionTitle = titleSpan?.textContent.trim() || `Section ${sectionIndex + 1}`;
      
      // Get lectures in this section
      const lectures = [];
      const lectureLinks = panel.querySelectorAll('.curriculum-item-link');
      
      lectureLinks.forEach((link, lectureIndex) => {
        // Get lecture title
        const titleElement = link.querySelector('[class*="title"]') ||
                           link.querySelector('span');
        const lectureTitle = titleElement?.textContent.trim() || `Lecture ${lectureIndex + 1}`;
        
        // Check if completed - look for checkmark icon
        const isCompleted = link.querySelector('.udi-circle-check') !== null ||
                          link.querySelector('[data-purpose="checked-icon"]') !== null ||
                          link.closest('li')?.classList.contains('completed') ||
                          link.querySelector('svg use[href*="check"]') !== null;
        
        // Get duration
        const durationElement = link.querySelector('[data-purpose="duration"]');
        const duration = durationElement?.textContent.trim() || '';
        
        lectures.push({
          title: lectureTitle,
          completed: isCompleted,
          duration: duration
        });
      });
      
      if (lectures.length > 0) {
        sections.push({
          title: sectionTitle,
          lectures: lectures,
          totalLectures: lectures.length,
          completedLectures: lectures.filter(l => l.completed).length
        });
      }
    });
    
    return sections;
  } catch (error) {
    console.error("Error scraping detailed curriculum:", error);
    return [];
  }
}

// Main function to scrape course data
async function scrapeCourseData() {
  try {
    console.log("🔍 Starting to scrape course data...");
    
    // Get course title
    let courseTitle = 'Unknown Course';
    const titleSelectors = [
      'h1.ud-heading-xl',
      'h1[data-purpose="lead-title"]',
      '.clp-lead__title',
      'h1'
    ];
    
    for (const selector of titleSelectors) {
      const element = document.querySelector(selector);
      if (element && element.textContent.trim()) {
        courseTitle = element.textContent.trim();
        console.log(`✅ Found title: ${courseTitle}`);
        break;
      }
    }
    
    const courseUrl = window.location.href;
    const courseId = courseUrl.match(/\/course\/([^\/]+)/)?.[1] || 'unknown';
    
    // Try to get quick progress first (faster)
    const quickProgress = extractQuickProgress();
    
    let courseData;
    
    if (quickProgress) {
      // We have quick progress, use it
      courseData = {
        courseId: courseId,
        title: courseTitle,
        url: courseUrl,
        sections: [], // We'll fill this if user requests detailed view
        totalLectures: quickProgress.totalLectures,
        completedLectures: quickProgress.completedLectures,
        progressPercentage: quickProgress.progressPercentage,
        scrapedAt: new Date().toISOString(),
        detailedScrapeAvailable: true
      };
    } else {
      // Fallback to detailed scraping
      const sections = await scrapeDetailedCurriculum();
      
      const totalLectures = sections.reduce((sum, s) => sum + s.totalLectures, 0);
      const completedLectures = sections.reduce((sum, s) => sum + s.completedLectures, 0);
      const progressPercentage = totalLectures > 0 ? Math.round((completedLectures / totalLectures) * 100) : 0;
      
      courseData = {
        courseId: courseId,
        title: courseTitle,
        url: courseUrl,
        sections: sections,
        totalLectures: totalLectures,
        completedLectures: completedLectures,
        progressPercentage: progressPercentage,
        scrapedAt: new Date().toISOString(),
        detailedScrapeAvailable: true
      };
    }
    
    console.log("📊 Final scraped data:", courseData);
    return courseData;
    
  } catch (error) {
    console.error("❌ Error scraping course data:", error);
    return null;
  }
}

// Function to scrape with detailed curriculum
async function scrapeWithDetails() {
  try {
    const basicData = await scrapeCourseData();
    if (!basicData) return null;
    
    // Get detailed sections
    const sections = await scrapeDetailedCurriculum();
    basicData.sections = sections;
    
    // Recalculate if we got different numbers
    if (sections.length > 0) {
      const totalLectures = sections.reduce((sum, s) => sum + s.totalLectures, 0);
      const completedLectures = sections.reduce((sum, s) => sum + s.completedLectures, 0);
      
      basicData.totalLectures = totalLectures;
      basicData.completedLectures = completedLectures;
      basicData.progressPercentage = totalLectures > 0 ? 
        Math.round((completedLectures / totalLectures) * 100) : 0;
    }
    
    return basicData;
  } catch (error) {
    console.error("Error in detailed scrape:", error);
    return null;
  }
}

// Function to send data to Supabase
async function sendToSupabase(courseData) {
  try {
    console.log("📤 Sending data to Supabase...");
    
    // Check if supabaseClient is available
    if (typeof window.supabaseClient === 'undefined') {
      throw new Error('Supabase client not loaded');
    }
    
    const result = await window.supabaseClient.upsertCourse(courseData);
    console.log("✅ Data sent successfully:", result);
    return { success: true, data: result };
    
  } catch (error) {
    console.error("❌ Error sending to Supabase:", error);
    return { success: false, error: error.message };
  }
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "scrapeCourse") {
    console.log("🔍 Scraping course (quick mode)...");
    scrapeCourseData().then(courseData => {
      if (courseData) {
        sendToSupabase(courseData).then(result => {
          sendResponse(result);
        });
      } else {
        sendResponse({ success: false, error: "Failed to scrape course data" });
      }
    });
    return true; // Keep message channel open
  }
  
  if (request.action === "scrapeDetailed") {
    console.log("🔍 Scraping course (detailed mode)...");
    scrapeWithDetails().then(courseData => {
      if (courseData) {
        sendToSupabase(courseData).then(result => {
          sendResponse(result);
        });
      } else {
        sendResponse({ success: false, error: "Failed to scrape detailed data" });
      }
    });
    return true;
  }
  
  if (request.action === "getCourseData") {
    scrapeCourseData().then(courseData => {
      sendResponse({ success: true, data: courseData });
    });
    return true;
  }
});

// Auto-scrape when page loads
window.addEventListener('load', () => {
  setTimeout(() => {
    console.log("🔄 Auto-scraping course data...");
    scrapeCourseData().then(courseData => {
      if (courseData) {
        chrome.storage.local.set({ lastScrapedCourse: courseData });
        console.log("💾 Saved to local storage");
      }
    });
    
    // Set up auto-sync observer after page loads
    setupAutoSyncObserver();
  }, 3000); // Wait 3 seconds for page to fully load
});

// ==========================================
// AUTO-SYNC ON LECTURE COMPLETE
// ==========================================

let autoSyncTimeout = null;
let lastSyncedProgress = null;

// Debounce function to prevent multiple rapid syncs
function debounceSync(delay = 2000) {
  if (autoSyncTimeout) {
    clearTimeout(autoSyncTimeout);
  }
  
  autoSyncTimeout = setTimeout(async () => {
    console.log("⚡ Auto-sync triggered!");
    
    const courseData = await scrapeCourseData();
    if (courseData) {
      // Only sync if progress actually changed
      const currentProgress = `${courseData.completedLectures}/${courseData.totalLectures}`;
      
      if (currentProgress !== lastSyncedProgress) {
        lastSyncedProgress = currentProgress;
        
        console.log(`📤 Auto-syncing: ${currentProgress} (${courseData.progressPercentage}%)`);
        
        const result = await sendToSupabase(courseData);
        
        if (result.success) {
          console.log("✅ Auto-sync successful!");
          chrome.storage.local.set({ lastScrapedCourse: courseData });
          
          // Notify popup if open
          chrome.runtime.sendMessage({ 
            action: "autoSyncComplete", 
            data: courseData 
          }).catch(() => {}); // Ignore if popup not open
        } else {
          console.log("❌ Auto-sync failed:", result.error);
        }
      } else {
        console.log("⏭️ Progress unchanged, skipping sync");
      }
    }
  }, delay);
}

// Set up MutationObserver to watch for lecture completions
function setupAutoSyncObserver() {
  console.log("👀 Setting up auto-sync observer...");
  
  // Multiple selectors to catch different completion indicators
  const observerConfig = {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'aria-checked', 'data-checked']
  };
  
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      // Check for checkmark icon appearing (lecture completed)
      if (mutation.type === 'childList') {
        mutation.addedNodes.forEach(node => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            // Check if a checkmark was added
            if (node.classList?.contains('udi-circle-check') ||
                node.querySelector?.('.udi-circle-check') ||
                node.querySelector?.('[data-purpose="checked-icon"]')) {
              console.log("🎉 Lecture completion detected (new checkmark)!");
              debounceSync();
            }
          }
        });
      }
      
      // Check for class changes on curriculum items
      if (mutation.type === 'attributes') {
        const target = mutation.target;
        
        // Check if element or parent has completion indicators
        if (target.classList?.contains('udi-circle-check') ||
            target.closest?.('.curriculum-item-link')?.querySelector('.udi-circle-check')) {
          console.log("🎉 Lecture completion detected (attribute change)!");
          debounceSync();
        }
        
        // Also check for checkbox-style completion
        if (mutation.attributeName === 'aria-checked' || 
            mutation.attributeName === 'data-checked') {
          if (target.getAttribute(mutation.attributeName) === 'true') {
            console.log("🎉 Lecture completion detected (checkbox)!");
            debounceSync();
          }
        }
      }
    }
  });
  
  // Observe the curriculum section
  const curriculumSelectors = [
    '[data-purpose="curriculum-section-container"]',
    '.curriculum-item-view--curriculum-item-view--lZvwz',
    '.ud-accordion-panel-content',
    '[class*="curriculum"]'
  ];
  
  let observerAttached = false;
  
  for (const selector of curriculumSelectors) {
    const element = document.querySelector(selector);
    if (element) {
      observer.observe(element, observerConfig);
      console.log(`✅ Auto-sync observer attached to: ${selector}`);
      observerAttached = true;
      break;
    }
  }
  
  // Fallback: observe the whole body if curriculum not found
  if (!observerAttached) {
    // Try again after a delay
    setTimeout(() => {
      for (const selector of curriculumSelectors) {
        const element = document.querySelector(selector);
        if (element) {
          observer.observe(element, observerConfig);
          console.log(`✅ Auto-sync observer attached (delayed) to: ${selector}`);
          return;
        }
      }
      
      // Ultimate fallback: observe sidebar
      const sidebar = document.querySelector('[data-purpose="sidebar"]') || 
                      document.querySelector('.app--sidebar--L4Slu');
      if (sidebar) {
        observer.observe(sidebar, observerConfig);
        console.log("✅ Auto-sync observer attached to sidebar");
      }
    }, 2000);
  }
  
  // Also listen for video end events (another completion indicator)
  document.addEventListener('ended', (e) => {
    if (e.target.tagName === 'VIDEO') {
      console.log("🎬 Video ended - checking for auto-complete...");
      // Delay to allow Udemy to update completion status
      setTimeout(() => debounceSync(500), 1500);
    }
  }, true);
}

// Listen for navigation within the course (SPA navigation)
let lastUrl = location.href;
new MutationObserver(() => {
  if (location.href !== lastUrl) {
    lastUrl = location.href;
    console.log("🔀 Navigation detected, re-initializing observer...");
    setTimeout(setupAutoSyncObserver, 1000);
  }
}).observe(document.body, { childList: true, subtree: true });

// ==========================================
// AUTO-SYNC ON PAGE CLOSE/LEAVE
// ==========================================

// Track if we've synced recently to avoid duplicate syncs
let lastExitSyncTime = 0;

// Function to sync on exit using fetch with keepalive
function syncOnExit() {
  const now = Date.now();
  // Don't sync if we synced in the last 5 seconds
  if (now - lastExitSyncTime < 5000) {
    console.log("⏭️ Recently synced, skipping exit sync");
    return;
  }
  lastExitSyncTime = now;
  
  console.log("👋 Syncing final progress...");
  
  const courseData = extractQuickProgress();
  if (!courseData) {
    console.log("❌ No progress data found");
    return;
  }
  
  const url = window.location.href;
  const courseId = url.match(/\/course\/([^\/]+)/)?.[1] || 'unknown';
  
  let courseTitle = 'Unknown Course';
  const titleElement = document.querySelector('h1.ud-heading-xl') || 
                       document.querySelector('h1[data-purpose="lead-title"]') ||
                       document.querySelector('h1');
  if (titleElement) {
    courseTitle = titleElement.textContent.trim();
  }
  
  const payload = {
    p_course_id: courseId,
    p_title: courseTitle,
    p_url: url,
    p_total_lectures: courseData.totalLectures,
    p_completed_lectures: courseData.completedLectures,
    p_progress_percentage: courseData.progressPercentage,
    p_sections: []
  };
  
  // Use fetch with keepalive for reliable delivery on page close
  fetch(`${window.supabaseClient.url}/rest/v1/rpc/upsert_course`, {
    method: 'POST',
    headers: {
      'apikey': window.supabaseClient.key,
      'Authorization': `Bearer ${window.supabaseClient.key}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload),
    keepalive: true  // This ensures the request completes even if the page closes
  }).then(() => {
    console.log("✅ Exit sync successful!");
  }).catch(err => {
    console.log("❌ Exit sync failed:", err);
  });
}

// Sync when user is about to leave the page
window.addEventListener('beforeunload', () => {
  syncOnExit();
});

// Sync when user closes the tab (pagehide is more reliable than beforeunload)
window.addEventListener('pagehide', () => {
  syncOnExit();
});

// Also sync when tab becomes hidden (user switches tabs or minimizes)
let hiddenSyncTimeout = null;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    console.log("👁️ Page hidden - scheduling sync...");
    
    // Small delay to batch potential rapid visibility changes
    if (hiddenSyncTimeout) clearTimeout(hiddenSyncTimeout);
    hiddenSyncTimeout = setTimeout(() => {
      scrapeCourseData().then(courseData => {
        if (courseData) {
          sendToSupabase(courseData).then(result => {
            if (result.success) {
              console.log("✅ Hidden sync successful!");
              chrome.storage.local.set({ lastScrapedCourse: courseData });
              lastExitSyncTime = Date.now(); // Update to prevent duplicate exit sync
            }
          });
        }
      });
    }, 500);
  }
});
