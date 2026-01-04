# 🎯 Interview Prep Buddy - Testing Checklist

Use this checklist to verify the extension works correctly.

## ✅ Installation Verification

- [ ] Extension loads without errors in `chrome://extensions/`
- [ ] Extension icon appears in Chrome toolbar
- [ ] No console errors in background page
- [ ] All files are present (check manifest references)

## 🧪 LinkedIn Testing

### Basic Functionality
- [ ] Navigate to https://www.linkedin.com/jobs/
- [ ] Open any job listing
- [ ] Click extension icon
- [ ] Side panel opens successfully

### Data Extraction
- [ ] Job title displays correctly
- [ ] Company name appears
- [ ] Role badge shows (frontend/backend/etc.)
- [ ] Skills chips appear (if skills detected)

### Questions Display
- [ ] Questions load and display
- [ ] Questions organized by category
- [ ] Priority badges show (High/Medium/Low)
- [ ] Difficulty badges show (Easy/Medium/Hard)

### Interaction
- [ ] Can mark questions as "Practiced"
- [ ] Can mark questions as "Confident"
- [ ] Status buttons update correctly
- [ ] "Save Questions" button works
- [ ] Confirmation shows after saving

## 🧪 Indeed Testing

- [ ] Navigate to https://www.indeed.com/
- [ ] Search for jobs and open a listing
- [ ] Extension detects job correctly
- [ ] Questions display for the role
- [ ] All features work as on LinkedIn

## 🧪 Glassdoor Testing

- [ ] Navigate to https://www.glassdoor.com/
- [ ] Open a job listing
- [ ] Extension detects job correctly
- [ ] Questions display for the role
- [ ] All features work as expected

## 📑 Tab Navigation

- [ ] "Questions" tab shows questions
- [ ] "Skills" tab shows skill breakdown
- [ ] "Saved" tab shows saved jobs
- [ ] Tab switching is smooth
- [ ] Active tab is highlighted

## 💾 Storage Testing

### Saving
- [ ] Save a question set from LinkedIn
- [ ] Save a question set from Indeed
- [ ] Save a question set from Glassdoor
- [ ] Multiple jobs can be saved

### Loading
- [ ] Switch to "Saved" tab
- [ ] All saved jobs appear
- [ ] Click a saved job to load it
- [ ] Questions load with saved statuses
- [ ] Job info displays correctly

### Deleting
- [ ] Click delete button on saved job
- [ ] Confirmation dialog appears
- [ ] Job is removed from list
- [ ] Storage updates correctly

## 🎨 UI/UX Testing

### Visual Design
- [ ] Dark mode theme looks good
- [ ] Glassmorphism effects visible
- [ ] Gradients render correctly
- [ ] Icons display properly
- [ ] Animations are smooth

### Responsiveness
- [ ] UI looks good at different panel widths
- [ ] Text doesn't overflow
- [ ] Buttons are clickable
- [ ] Scrolling works smoothly

### States
- [ ] Empty state shows on non-job pages
- [ ] Loading state shows while analyzing
- [ ] Content state shows with job data
- [ ] Error handling works gracefully

## 🔄 Edge Cases

- [ ] Navigate between jobs on same site
- [ ] Refresh page while panel is open
- [ ] Close and reopen panel
- [ ] Test with job titles not in database (should show "general")
- [ ] Test with job descriptions with no skills
- [ ] Test with very long job titles
- [ ] Test with many skills (10+)

## ⚡ Performance

- [ ] Panel opens quickly (< 1 second)
- [ ] Questions load instantly
- [ ] No lag when marking questions
- [ ] Smooth animations
- [ ] No memory leaks (check Task Manager)

## 🐛 Error Handling

- [ ] Works on pages without job listings
- [ ] Handles missing job data gracefully
- [ ] No console errors during normal use
- [ ] Storage quota not exceeded
- [ ] Refresh button recovers from errors

## 📊 Data Accuracy

- [ ] Job titles extracted correctly
- [ ] Skills match job description
- [ ] Role categorization makes sense
- [ ] Questions are relevant to role
- [ ] No duplicate questions

## 🔒 Security & Privacy

- [ ] No external network requests
- [ ] Only accesses permitted domains
- [ ] Storage is local only
- [ ] No sensitive data logged
- [ ] Permissions are minimal

---

## 📝 Notes Section

Use this space to record any issues found:

**Issues Found:**
1. 
2. 
3. 

**Suggestions:**
1. 
2. 
3. 

**Browser Info:**
- Chrome Version: 
- OS: 
- Extension Version: 1.0.0

---

## ✅ Final Sign-Off

- [ ] All critical features work
- [ ] No blocking bugs found
- [ ] UI looks professional
- [ ] Ready for real-world use

**Tested By:** _______________  
**Date:** _______________  
**Status:** ⬜ Pass  ⬜ Fail  ⬜ Needs Work
