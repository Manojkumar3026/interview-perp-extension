// Background service worker for Interview Prep Buddy

// Listen for extension installation
chrome.runtime.onInstalled.addListener(() => {
  console.log('Interview Prep Buddy installed');
});

// Handle side panel opening
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error(error));

// Listen for messages from content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'JOB_DATA_EXTRACTED') {
    // Forward job data to side panel (with error handling)
    chrome.runtime.sendMessage({
      type: 'UPDATE_JOB_DATA',
      data: message.data
    }).catch(error => {
      // Silently ignore if side panel isn't open
      console.log('Side panel not open yet, data will be requested when opened');
    });
  }

  if (message.type === 'TEST_NOTIFICATION') {
    // Send test notification
    chrome.notifications.create('test-notification', {
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title: '🎯 Test Notification',
      message: 'This is a test notification from Interview Prep Buddy!',
      priority: 2
    });
  }

  return true;
});

// Handle tab updates to detect navigation on job portals
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    const isJobPortal =
      tab.url.includes('linkedin.com/jobs') ||
      tab.url.includes('indeed.com/viewjob') ||
      tab.url.includes('indeed.com/rc/clk') ||
      tab.url.includes('glassdoor.com/job-listing') ||
      tab.url.includes('glassdoor.com/Job/') ||
      tab.url.includes('monster.com/job-openings') ||
      tab.url.includes('ziprecruiter.com/c/');

    if (isJobPortal) {
      // Enable the extension icon
      chrome.action.enable(tabId);
    } else {
      // Keep enabled everywhere for now
      chrome.action.enable(tabId);
    }
  }
});

// ===== DAILY NOTIFICATIONS =====

// Notification settings key
const NOTIFICATION_SETTINGS_KEY = 'notificationSettings';
const DAILY_ALARM_NAME = 'dailyInterviewQuestion';

// Default notification settings
const DEFAULT_NOTIFICATION_SETTINGS = {
  enabled: false,
  time: '09:00', // 9 AM by default
  lastNotificationDate: null
};

// Initialize notifications on install
chrome.runtime.onInstalled.addListener(() => {
  initializeNotifications();
});

// Initialize notification settings
async function initializeNotifications() {
  const result = await chrome.storage.local.get(NOTIFICATION_SETTINGS_KEY);
  if (!result[NOTIFICATION_SETTINGS_KEY]) {
    await chrome.storage.local.set({
      [NOTIFICATION_SETTINGS_KEY]: DEFAULT_NOTIFICATION_SETTINGS
    });
  }
}

// Setup daily alarm
async function setupDailyAlarm(timeString) {
  // Clear existing alarm
  await chrome.alarms.clear(DAILY_ALARM_NAME);

  // Parse time (format: "HH:MM")
  const [hours, minutes] = timeString.split(':').map(Number);

  // Calculate next alarm time
  const now = new Date();
  const alarmTime = new Date();
  alarmTime.setHours(hours, minutes, 0, 0);

  // If time has passed today, schedule for tomorrow
  if (alarmTime <= now) {
    alarmTime.setDate(alarmTime.getDate() + 1);
  }

  // Create alarm
  await chrome.alarms.create(DAILY_ALARM_NAME, {
    when: alarmTime.getTime(),
    periodInMinutes: 24 * 60 // Repeat daily
  });

  console.log('Daily notification alarm set for:', alarmTime);
}

// Handle alarm trigger
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === DAILY_ALARM_NAME) {
    await sendDailyNotification();
  }
});

// Send daily notification
async function sendDailyNotification() {
  const settings = await chrome.storage.local.get(NOTIFICATION_SETTINGS_KEY);
  const notificationSettings = settings[NOTIFICATION_SETTINGS_KEY] || DEFAULT_NOTIFICATION_SETTINGS;

  if (!notificationSettings.enabled) {
    return;
  }

  // Check if we already sent a notification today
  const today = new Date().toDateString();
  if (notificationSettings.lastNotificationDate === today) {
    return;
  }

  // Get a random question
  const question = await getRandomQuestion();

  if (question) {
    // Create notification
    await chrome.notifications.create('daily-question', {
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title: '🎯 Daily Interview Question',
      message: question.question,
      contextMessage: `Category: ${question.category} | Difficulty: ${question.difficulty}`,
      priority: 2,
      requireInteraction: true
    });

    // Update last notification date
    notificationSettings.lastNotificationDate = today;
    await chrome.storage.local.set({
      [NOTIFICATION_SETTINGS_KEY]: notificationSettings
    });
  }
}

// Get random question from database
async function getRandomQuestion() {
  try {
    const response = await fetch(chrome.runtime.getURL('data/questions.json'));
    const database = await response.json();

    // Get all questions from all roles
    const allQuestions = [];
    Object.values(database).forEach(roleData => {
      Object.values(roleData).forEach(category => {
        if (Array.isArray(category)) {
          allQuestions.push(...category);
        }
      });
    });

    if (allQuestions.length === 0) return null;

    // Select random question
    const randomIndex = Math.floor(Math.random() * allQuestions.length);
    return allQuestions[randomIndex];
  } catch (error) {
    console.error('Error getting random question:', error);
    return null;
  }
}

// Handle notification click
chrome.notifications.onClicked.addListener((notificationId) => {
  if (notificationId === 'daily-question') {
    // Open side panel
    chrome.windows.getCurrent((window) => {
      chrome.sidePanel.open({ windowId: window.id });
    });

    // Clear notification
    chrome.notifications.clear(notificationId);
  }
});

// Listen for notification settings changes
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'local' && changes[NOTIFICATION_SETTINGS_KEY]) {
    const newSettings = changes[NOTIFICATION_SETTINGS_KEY].newValue;

    if (newSettings.enabled) {
      setupDailyAlarm(newSettings.time);
    } else {
      chrome.alarms.clear(DAILY_ALARM_NAME);
    }
  }
});
