# 🔍 Debugging Steps

Let's figure out why the extension isn't detecting the job. Please follow these steps:

## Step 1: Check Console Logs

1. **Right-click on the LinkedIn page** → Select "Inspect"
2. **Click the "Console" tab**
3. Look for messages from the extension (should say "Detected platform: linkedin" or errors)
4. **Take a screenshot** of any messages you see

## Step 2: Check if Content Script is Running

In the Console, type this and press Enter:
```javascript
console.log('Content script loaded:', typeof detectPlatform !== 'undefined')
```

This should return `true` if the content script is loaded.

## Step 3: Test Job Detection Manually

In the Console, paste this and press Enter:
```javascript
// Test if we can find the job title
const titleSelectors = '.job-details-jobs-unified-top-card__job-title, .jobs-unified-top-card__job-title';
const titleElement = document.querySelector(titleSelectors);
console.log('Job title element:', titleElement);
console.log('Job title text:', titleElement ? titleElement.textContent : 'NOT FOUND');
```

## Step 4: Check Extension Background Page

1. Go to `chrome://extensions/`
2. Find "Interview Prep Buddy"
3. Click "**service worker**" link (or "background page")
4. Check the console there for any errors

## Step 5: Check Side Panel Console

1. With the side panel open, **right-click inside the side panel**
2. Select "Inspect"
3. Check the console for errors

---

## 🐛 Common Issues

### Issue 1: Content Script Not Injected
- **Symptom**: Console shows nothing from extension
- **Fix**: The URL might not match the manifest patterns

### Issue 2: Selectors Changed
- **Symptom**: "Job title element: null"
- **Fix**: LinkedIn updated their HTML structure

### Issue 3: Timing Issue
- **Symptom**: Script runs before page loads
- **Fix**: Need to wait longer for elements

---

Please run these tests and let me know what you see in the console!
