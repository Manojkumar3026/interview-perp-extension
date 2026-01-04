// Side panel logic for Interview Prep Buddy
// Storage utilities inlined to avoid module import issues

/**
 * Save a question set for a specific job
 */
async function saveQuestionSet(jobData, questions) {
    const key = `job_${jobData.timestamp}`;
    const data = {
        jobData,
        questions,
        savedAt: Date.now()
    };

    try {
        await chrome.storage.local.set({ [key]: data });

        // Also maintain a list of saved jobs
        const { savedJobs = [] } = await chrome.storage.local.get('savedJobs');
        savedJobs.unshift({
            key,
            title: jobData.title,
            company: jobData.company,
            role: jobData.role,
            savedAt: data.savedAt
        });

        // Keep only last 50 saved jobs
        const trimmedJobs = savedJobs.slice(0, 50);
        await chrome.storage.local.set({ savedJobs: trimmedJobs });

        return { success: true, key };
    } catch (error) {
        console.error('Error saving question set:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Get all saved question sets
 */
async function getSavedJobs() {
    try {
        const { savedJobs = [] } = await chrome.storage.local.get('savedJobs');
        return savedJobs;
    } catch (error) {
        console.error('Error getting saved jobs:', error);
        return [];
    }
}

/**
 * Get a specific question set by key
 */
async function getQuestionSet(key) {
    try {
        const result = await chrome.storage.local.get(key);
        return result[key] || null;
    } catch (error) {
        console.error('Error getting question set:', error);
        return null;
    }
}

/**
 * Delete a saved question set
 */
async function deleteQuestionSet(key) {
    try {
        // Remove from storage
        await chrome.storage.local.remove(key);

        // Remove from saved jobs list
        const { savedJobs = [] } = await chrome.storage.local.get('savedJobs');
        const updatedJobs = savedJobs.filter(job => job.key !== key);
        await chrome.storage.local.set({ savedJobs: updatedJobs });

        return { success: true };
    } catch (error) {
        console.error('Error deleting question set:', error);
        return { success: false, error: error.message };
    }
}

// State
let currentJobData = null;
let currentQuestions = [];
let questionsDatabase = null;
let companyPatternsDatabase = null;

// DOM Elements
const elements = {
    emptyState: document.getElementById('emptyState'),
    loadingState: document.getElementById('loadingState'),
    jobInfoCard: document.getElementById('jobInfoCard'),
    jobTitle: document.getElementById('jobTitle'),
    jobRole: document.getElementById('jobRole'),
    jobCompany: document.getElementById('jobCompany'),
    skillsContainer: document.getElementById('skillsContainer'),
    tabsContainer: document.getElementById('tabsContainer'),
    tabContent: document.getElementById('tabContent'),
    questionsContainer: document.getElementById('questionsContainer'),
    skillsBreakdown: document.getElementById('skillsBreakdown'),
    savedJobsContainer: document.getElementById('savedJobsContainer'),
    refreshBtn: document.getElementById('refreshBtn'),
    saveJobBtn: document.getElementById('saveJobBtn'),
    // AI Features
    settingsBtn: document.getElementById('settingsBtn'),
    settingsModal: document.getElementById('settingsModal'),
    closeSettingsBtn: document.getElementById('closeSettingsBtn'),
    apiKeyInput: document.getElementById('apiKeyInput'),
    apiKeyStatus: document.getElementById('apiKeyStatus'),
    saveApiKeyBtn: document.getElementById('saveApiKeyBtn'),
    testApiKeyBtn: document.getElementById('testApiKeyBtn'),
    removeApiKeyBtn: document.getElementById('removeApiKeyBtn'),
    clearCacheBtn: document.getElementById('clearCacheBtn'),
    generateAIBtn: document.getElementById('generateAIBtn'),
    // Company Insights
    companyInsights: document.getElementById('companyInsights'),
    // PDF Export
    exportPDFBtn: document.getElementById('exportPDFBtn'),
    // Mock Interview
    startMockBtn: document.getElementById('startMockBtn'),
    mockInterviewModal: document.getElementById('mockInterviewModal'),
    closeMockBtn: document.getElementById('closeMockBtn'),
    mockTimer: document.getElementById('mockTimer'),
    mockProgress: document.getElementById('mockProgress'),
    mockCategory: document.getElementById('mockCategory'),
    mockDifficulty: document.getElementById('mockDifficulty'),
    mockQuestionText: document.getElementById('mockQuestionText'),
    mockAnswer: document.getElementById('mockAnswer'),
    mockPrevBtn: document.getElementById('mockPrevBtn'),
    mockNextBtn: document.getElementById('mockNextBtn'),
    mockEndBtn: document.getElementById('mockEndBtn')
};

// Load questions database
async function loadQuestionsDatabase() {
    try {
        const response = await fetch(chrome.runtime.getURL('data/questions.json'));
        questionsDatabase = await response.json();
        console.log('Questions database loaded');
    } catch (error) {
        console.error('Error loading questions database:', error);
    }
}

// Load company patterns database
async function loadCompanyPatternsDatabase() {
    try {
        const response = await fetch(chrome.runtime.getURL('data/company-patterns.json'));
        companyPatternsDatabase = await response.json();
        console.log('Company patterns database loaded');
    } catch (error) {
        console.error('Error loading company patterns database:', error);
    }
}

// Show/hide UI states
function showState(state) {
    elements.emptyState.style.display = 'none';
    elements.loadingState.style.display = 'none';
    elements.jobInfoCard.style.display = 'none';
    elements.tabsContainer.style.display = 'none';
    elements.tabContent.style.display = 'none';

    if (state === 'empty') {
        elements.emptyState.style.display = 'block';
    } else if (state === 'loading') {
        elements.loadingState.style.display = 'block';
    } else if (state === 'content') {
        elements.jobInfoCard.style.display = 'block';
        elements.tabsContainer.style.display = 'flex';
        elements.tabContent.style.display = 'block';
    }
}

// Update job info display
function updateJobInfo(jobData) {
    currentJobData = jobData;

    elements.jobTitle.textContent = jobData.title || 'Unknown Position';
    elements.jobRole.textContent = jobData.role || 'general';
    elements.jobCompany.textContent = jobData.company || 'Company';

    // Display skills
    elements.skillsContainer.innerHTML = '';
    if (jobData.skills && jobData.skills.length > 0) {
        jobData.skills.slice(0, 10).forEach(skill => {
            const chip = document.createElement('span');
            chip.className = 'skill-chip';
            chip.textContent = skill;
            elements.skillsContainer.appendChild(chip);
        });
    } else {
        elements.skillsContainer.innerHTML = '<span class="skill-chip">No skills detected</span>';
    }
}

// Get questions for role
function getQuestionsForRole(role) {
    if (!questionsDatabase) return [];

    const roleData = questionsDatabase.roles[role] || questionsDatabase.roles.general;
    const questions = [];

    // Flatten all categories into a single array with metadata
    Object.entries(roleData.categories).forEach(([categoryKey, categoryData]) => {
        categoryData.questions.forEach(question => {
            questions.push({
                ...question,
                category: categoryData.name,
                categoryKey,
                priority: categoryData.priority,
                status: 'not-started'
            });
        });
    });

    return questions;
}

// Render questions by category
function renderQuestions(questions) {
    currentQuestions = questions;
    elements.questionsContainer.innerHTML = '';

    if (questions.length === 0) {
        elements.questionsContainer.innerHTML = '<p style="color: var(--text-muted); text-align: center;">No questions available for this role.</p>';
        return;
    }

    // Group questions by category
    const categorized = {};
    questions.forEach(q => {
        if (!categorized[q.categoryKey]) {
            categorized[q.categoryKey] = {
                name: q.category,
                priority: q.priority,
                questions: []
            };
        }
        categorized[q.categoryKey].questions.push(q);
    });

    // Render each category
    Object.entries(categorized).forEach(([key, data]) => {
        const categoryDiv = document.createElement('div');
        categoryDiv.className = 'question-category';

        categoryDiv.innerHTML = `
      <div class="category-header">
        <h3 class="category-title">${data.name}</h3>
        <span class="priority-badge ${data.priority}">${data.priority}</span>
      </div>
      <div class="questions-list" id="category-${key}"></div>
    `;

        elements.questionsContainer.appendChild(categoryDiv);

        const questionsList = categoryDiv.querySelector(`#category-${key}`);
        data.questions.forEach(question => {
            const card = createQuestionCard(question);
            questionsList.appendChild(card);
        });
    });
}

// Create question card element
function createQuestionCard(question) {
    const card = document.createElement('div');
    card.className = 'question-card';
    card.dataset.questionId = question.id;

    card.innerHTML = `
    <div class="question-header">
      <p class="question-text">${question.question}</p>
      <span class="difficulty-badge ${question.difficulty}">${question.difficulty}</span>
    </div>
    <div class="question-actions">
      <button class="status-btn ${question.status === 'not-started' ? 'active' : ''}" data-status="not-started">Not Started</button>
      <button class="status-btn ${question.status === 'practiced' ? 'active' : ''}" data-status="practiced">Practiced</button>
      <button class="status-btn ${question.status === 'confident' ? 'active' : ''}" data-status="confident">Confident</button>
    </div>
  `;

    // Add status button listeners
    const statusBtns = card.querySelectorAll('.status-btn');
    statusBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const status = btn.dataset.status;
            updateQuestionStatusUI(question.id, status);
        });
    });

    return card;
}

// Update question status in UI
function updateQuestionStatusUI(questionId, status) {
    const question = currentQuestions.find(q => q.id === questionId);
    if (question) {
        question.status = status;
    }

    const card = document.querySelector(`[data-question-id="${questionId}"]`);
    if (card) {
        const statusBtns = card.querySelectorAll('.status-btn');
        statusBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.status === status);
        });
    }
}

// Render skills breakdown
function renderSkillsBreakdown(skills) {
    elements.skillsBreakdown.innerHTML = '';

    if (!skills || skills.length === 0) {
        elements.skillsBreakdown.innerHTML = '<p style="color: var(--text-muted); text-align: center;">No skills detected in job description.</p>';
        return;
    }

    const skillsDiv = document.createElement('div');
    skillsDiv.className = 'skills-breakdown';

    skills.forEach(skill => {
        const skillItem = document.createElement('div');
        skillItem.className = 'skill-item';
        skillItem.innerHTML = `
      <div class="skill-name">${skill}</div>
      <div class="skill-tip">Review core concepts and common interview questions</div>
    `;
        skillsDiv.appendChild(skillItem);
    });

    elements.skillsBreakdown.appendChild(skillsDiv);
}

// Render company insights
function renderCompanyInsights(jobData) {
    elements.companyInsights.innerHTML = '';

    if (!jobData || !jobData.companyId || !companyPatternsDatabase) {
        elements.companyInsights.innerHTML = '<p style="color: var(--text-muted); text-align: center;">No company-specific insights available for this job.</p>';
        return;
    }

    const companyData = companyPatternsDatabase.companies[jobData.companyId];

    if (!companyData) {
        elements.companyInsights.innerHTML = `
            <div style="text-align: center; padding: 2rem;">
                <p style="color: var(--text-secondary); margin-bottom: 1rem;">Company insights not available for ${jobData.company}</p>
                <button class="btn-ai" id="generateCompanyQuestionsBtn">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                    Generate AI Company Questions
                </button>
            </div>
        `;

        // Add event listener for AI generation
        const btn = document.getElementById('generateCompanyQuestionsBtn');
        if (btn) {
            btn.addEventListener('click', () => generateCompanySpecificQuestions(jobData));
        }
        return;
    }

    const insightsHTML = `
        <div class="company-header">
            <h2>${companyData.name}</h2>
            <p class="company-culture">${companyData.culture}</p>
        </div>

        <div class="company-section">
            <h3>Interview Process</h3>
            <div class="process-overview">
                <div class="process-stat">
                    <span class="stat-label">Rounds</span>
                    <span class="stat-value">${companyData.interviewProcess.rounds}</span>
                </div>
                <div class="process-stat">
                    <span class="stat-label">Duration</span>
                    <span class="stat-value">${companyData.interviewProcess.duration}</span>
                </div>
            </div>
            <ol class="process-stages">
                ${companyData.interviewProcess.stages.map(stage => `<li>${stage}</li>`).join('')}
            </ol>
        </div>

        <div class="company-section">
            <h3>Focus Areas</h3>
            <div class="focus-areas">
                ${companyData.focusAreas.map(area => `<span class="focus-chip">${area}</span>`).join('')}
            </div>
        </div>

        <div class="company-section">
            <h3>Common Questions</h3>
            <ul class="common-questions">
                ${companyData.commonQuestions.map(q => `<li>${q}</li>`).join('')}
            </ul>
        </div>

        <div class="company-section">
            <h3>Preparation Tips</h3>
            <ul class="tips-list">
                ${companyData.tips.map(tip => `<li>${tip}</li>`).join('')}
            </ul>
        </div>

        <div class="company-section">
            <h3>Tech Stack</h3>
            <div class="tech-stack">
                ${companyData.techStack.map(tech => `<span class="tech-chip">${tech}</span>`).join('')}
            </div>
        </div>

        <div class="company-actions">
            <button class="btn-ai" id="generateCompanyQuestionsBtn">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                Generate ${companyData.name}-Specific Questions
            </button>
        </div>
    `;

    elements.companyInsights.innerHTML = insightsHTML;

    // Add event listener for AI generation
    const btn = document.getElementById('generateCompanyQuestionsBtn');
    if (btn) {
        btn.addEventListener('click', () => generateCompanySpecificQuestions(jobData));
    }
}

// Save current job questions
async function saveCurrentJob() {
    if (!currentJobData || currentQuestions.length === 0) {
        alert('No job data to save');
        return;
    }

    const result = await saveQuestionSet(currentJobData, currentQuestions);

    if (result.success) {
        alert('Questions saved successfully!');
        elements.saveJobBtn.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M22 11.08V12C22 17.52 17.52 22 12 22C6.48 22 2 17.52 2 12C2 6.48 6.48 2 12 2C12.76 2 13.5 2.09 14.2 2.26" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        <path d="M22 4L12 14.01L9 11.01" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      Saved!
    `;

        setTimeout(() => {
            elements.saveJobBtn.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M19 21L12 16L5 21V5C5 3.9 5.9 3 7 3H17C18.1 3 19 3.9 19 5V21Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        Save Questions
      `;
        }, 2000);
    } else {
        alert('Error saving questions: ' + result.error);
    }
}

// Handle PDF export
async function handleExportPDF() {
    if (!currentJobData || currentQuestions.length === 0) {
        alert('No questions available to export. Please load a job posting first.');
        return;
    }

    // Show loading state
    elements.exportPDFBtn.disabled = true;
    elements.exportPDFBtn.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2" opacity="0.3"/>
            <path d="M12 2C6.48 2 2 6.48 2 12" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="1s" repeatCount="indefinite"/>
            </path>
        </svg>
        Generating PDF...
    `;

    try {
        const result = await exportToPDF(currentJobData, currentQuestions);

        if (result.success) {
            alert(`PDF exported successfully: ${result.fileName}`);
        } else {
            alert(`Error exporting PDF: ${result.error}`);
        }
    } catch (error) {
        alert(`Unexpected error: ${error.message}`);
    } finally {
        // Reset button
        elements.exportPDFBtn.disabled = false;
        elements.exportPDFBtn.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M14 2V8H20" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M16 13H8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M16 17H8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M10 9H9H8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            Export to PDF
        `;
    }
}

// Load and render saved jobs
async function loadSavedJobs() {
    const savedJobs = await getSavedJobs();
    elements.savedJobsContainer.innerHTML = '';

    if (savedJobs.length === 0) {
        elements.savedJobsContainer.innerHTML = '<p style="color: var(--text-muted); text-align: center;">No saved jobs yet. Save questions from the Questions tab.</p>';
        return;
    }

    savedJobs.forEach(job => {
        const card = document.createElement('div');
        card.className = 'saved-job-card';

        const savedDate = new Date(job.savedAt).toLocaleDateString();

        card.innerHTML = `
      <div class="saved-job-header">
        <div class="saved-job-title">${job.title}</div>
        <button class="delete-btn" data-key="${job.key}">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M3 6H5H21" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M8 6V4C8 3.46957 8.21071 2.96086 8.58579 2.58579C8.96086 2.21071 9.46957 2 10 2H14C14.5304 2 15.0391 2.21071 15.4142 2.58579C15.7893 2.96086 16 3.46957 16 4V6M19 6V20C19 20.5304 18.7893 21.0391 18.4142 21.4142C18.0391 21.7893 17.5304 22 17 22H7C6.46957 22 5.96086 21.7893 5.58579 21.4142C5.21071 21.0391 5 20.5304 5 20V6H19Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
      </div>
      <div class="saved-job-meta">
        ${job.company} • ${job.role} • Saved ${savedDate}
      </div>
    `;

        // Click to load saved questions
        card.addEventListener('click', async (e) => {
            if (!e.target.closest('.delete-btn')) {
                const questionSet = await getQuestionSet(job.key);
                if (questionSet) {
                    updateJobInfo(questionSet.jobData);
                    renderQuestions(questionSet.questions);
                    renderSkillsBreakdown(questionSet.jobData.skills);
                    showState('content');
                    switchTab('questions');
                }
            }
        });

        // Delete button
        const deleteBtn = card.querySelector('.delete-btn');
        deleteBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            if (confirm('Delete this saved job?')) {
                await deleteQuestionSet(job.key);
                loadSavedJobs();
            }
        });

        elements.savedJobsContainer.appendChild(card);
    });
}

// Tab switching
function switchTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
    });

    // Update tab panes
    document.querySelectorAll('.tab-pane').forEach(pane => {
        pane.classList.remove('active');
    });

    if (tabName === 'questions') {
        document.getElementById('questionsTab').classList.add('active');
    } else if (tabName === 'skills') {
        document.getElementById('skillsTab').classList.add('active');
    } else if (tabName === 'company') {
        document.getElementById('companyTab').classList.add('active');
        renderCompanyInsights(currentJobData);
    } else if (tabName === 'saved') {
        document.getElementById('savedTab').classList.add('active');
        loadSavedJobs();
    }
}

// Request job data from content script
async function requestJobData() {
    showState('loading');

    try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

        if (!tab) {
            showState('empty');
            return;
        }

        chrome.tabs.sendMessage(tab.id, { type: 'REQUEST_JOB_DATA' }, (response) => {
            if (chrome.runtime.lastError) {
                console.log('No content script available');
                showState('empty');
                return;
            }

            if (response && response.success && response.data && response.data.title) {
                updateJobInfo(response.data);
                const questions = getQuestionsForRole(response.data.role);
                renderQuestions(questions);
                renderSkillsBreakdown(response.data.skills);
                showState('content');
            } else {
                showState('empty');
            }
        });
    } catch (error) {
        console.error('Error requesting job data:', error);
        showState('empty');
    }
}

// Initialize
async function init() {
    await loadQuestionsDatabase();
    await loadCompanyPatternsDatabase();

    // Set up tab listeners
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            switchTab(btn.dataset.tab);
        });
    });

    // Set up action buttons
    elements.refreshBtn.addEventListener('click', requestJobData);
    elements.saveJobBtn.addEventListener('click', saveCurrentJob);
    elements.exportPDFBtn.addEventListener('click', handleExportPDF);
    elements.startMockBtn.addEventListener('click', handleStartMockInterview);

    // AI Features event listeners
    setupAIFeatures();

    // Notification settings
    setupNotificationSettings();

    // Listen for job data updates from content script
    chrome.runtime.onMessage.addListener((message) => {
        if (message.type === 'UPDATE_JOB_DATA' && message.data) {
            updateJobInfo(message.data);
            const questions = getQuestionsForRole(message.data.role);
            renderQuestions(questions);
            renderSkillsBreakdown(message.data.skills);
            showState('content');
        }
    });

    // Initial load
    requestJobData();
}

// ===== AI FEATURES =====

// Setup AI features
async function setupAIFeatures() {
    // Settings modal
    elements.settingsBtn.addEventListener('click', openSettingsModal);
    elements.closeSettingsBtn.addEventListener('click', closeSettingsModal);

    // Click outside modal to close
    elements.settingsModal.addEventListener('click', (e) => {
        if (e.target === elements.settingsModal) {
            closeSettingsModal();
        }
    });

    // API Key management
    elements.saveApiKeyBtn.addEventListener('click', saveAPIKey);
    elements.testApiKeyBtn.addEventListener('click', testAPIKey);
    elements.removeApiKeyBtn.addEventListener('click', removeAPIKeyHandler);
    elements.clearCacheBtn.addEventListener('click', clearCache);

    // AI Question generation
    elements.generateAIBtn.addEventListener('click', generateAIQuestions);

    // Load existing API key status
    await checkAPIKeyStatus();
}

// Open settings modal
function openSettingsModal() {
    elements.settingsModal.style.display = 'flex';
}

// Close settings modal
function closeSettingsModal() {
    elements.settingsModal.style.display = 'none';
    elements.apiKeyInput.value = '';
}

// Check if API key exists
async function checkAPIKeyStatus() {
    const apiKey = await getStoredAPIKey();
    if (apiKey) {
        showAPIKeyStatus('API key is configured', 'success');
        elements.generateAIBtn.disabled = false;
    } else {
        elements.generateAIBtn.disabled = true;
    }
}

// Show API key status message
function showAPIKeyStatus(message, type = 'info') {
    elements.apiKeyStatus.textContent = message;
    elements.apiKeyStatus.className = `api-key-status ${type}`;
}

// Save API key
async function saveAPIKey() {
    const apiKey = elements.apiKeyInput.value.trim();

    if (!apiKey) {
        showAPIKeyStatus('Please enter an API key', 'error');
        return;
    }

    showAPIKeyStatus('Validating API key...', 'info');

    const result = await initializeGeminiAPI(apiKey);

    if (result.success) {
        showAPIKeyStatus('API key saved and validated successfully!', 'success');
        elements.apiKeyInput.value = '';
        elements.generateAIBtn.disabled = false;

        setTimeout(() => {
            closeSettingsModal();
        }, 1500);
    } else {
        showAPIKeyStatus(`Error: ${result.error}`, 'error');
    }
}

// Test API key
async function testAPIKey() {
    const apiKey = await getStoredAPIKey();

    if (!apiKey) {
        showAPIKeyStatus('No API key found. Please save one first.', 'error');
        return;
    }

    showAPIKeyStatus('Testing API connection...', 'info');

    const result = await initializeGeminiAPI(apiKey);

    if (result.success) {
        showAPIKeyStatus('API connection successful!', 'success');
    } else {
        showAPIKeyStatus(`Connection failed: ${result.error}`, 'error');
    }
}

// Remove API key
async function removeAPIKeyHandler() {
    if (!confirm('Are you sure you want to remove the API key?')) {
        return;
    }

    const result = await removeAPIKey();

    if (result.success) {
        showAPIKeyStatus('API key removed', 'info');
        elements.generateAIBtn.disabled = true;
    } else {
        showAPIKeyStatus(`Error: ${result.error}`, 'error');
    }
}

// Clear cache
async function clearCache() {
    if (!confirm('Clear all cached AI-generated questions?')) {
        return;
    }

    const result = await clearQuestionCache();

    if (result.success) {
        alert(`Cleared ${result.cleared} cached question sets`);
    } else {
        alert(`Error: ${result.error}`);
    }
}

// Generate AI questions
async function generateAIQuestions() {
    if (!currentJobData) {
        alert('No job data available. Please navigate to a job posting first.');
        return;
    }

    // Show loading overlay
    showAILoadingOverlay('Generating custom questions...', 'This may take a few seconds');

    try {
        const result = await generateCustomQuestions(currentJobData, 10);

        if (result.success) {
            // Combine AI questions with existing questions
            const aiQuestions = result.questions;
            const existingQuestions = getQuestionsForRole(currentJobData.role);

            // Add AI badge to AI-generated questions
            aiQuestions.forEach(q => {
                q.category = q.category + ' (AI)';
            });

            // Merge questions
            const allQuestions = [...aiQuestions, ...existingQuestions];

            // Render combined questions
            renderQuestions(allQuestions);

            hideAILoadingOverlay();

            if (result.fromCache) {
                alert('AI questions loaded from cache!');
            } else {
                alert(`Generated ${aiQuestions.length} custom AI questions!`);
            }
        } else {
            hideAILoadingOverlay();
            alert(`Error generating questions: ${result.error}`);
        }
    } catch (error) {
        hideAILoadingOverlay();
        alert(`Unexpected error: ${error.message}`);
    }
}

// Generate company-specific AI questions
async function generateCompanySpecificQuestions(jobData) {
    if (!jobData || !jobData.company) {
        alert('No company data available');
        return;
    }

    const apiKey = await getStoredAPIKey();
    if (!apiKey) {
        alert('Please configure your Gemini API key in Settings first');
        openSettingsModal();
        return;
    }

    showAILoadingOverlay(`Generating ${jobData.company}-specific questions...`, 'Tailored to their interview style');

    try {
        const result = await generateCompanyQuestions(jobData.company, jobData.role, 8);

        if (result.success) {
            const companyQuestions = result.questions;

            // Switch to questions tab and display
            switchTab('questions');

            // Add company badge to questions
            companyQuestions.forEach(q => {
                q.category = `${jobData.company} Interview (AI)`;
            });

            // Get existing questions and merge
            const existingQuestions = getQuestionsForRole(jobData.role);
            const allQuestions = [...companyQuestions, ...existingQuestions];

            renderQuestions(allQuestions);
            hideAILoadingOverlay();

            if (result.fromCache) {
                alert(`Loaded ${companyQuestions.length} ${jobData.company}-specific questions from cache!`);
            } else {
                alert(`Generated ${companyQuestions.length} questions tailored for ${jobData.company}!`);
            }
        } else {
            hideAILoadingOverlay();
            alert(`Error: ${result.error}`);
        }
    } catch (error) {
        hideAILoadingOverlay();
        alert(`Error: ${error.message}`);
    }
}

// Show AI loading overlay
function showAILoadingOverlay(text, subtext) {
    const overlay = document.createElement('div');
    overlay.className = 'ai-loading-overlay';
    overlay.id = 'aiLoadingOverlay';

    overlay.innerHTML = `
        \u003cdiv class="ai-loading-content"\u003e
            \u003cdiv class="ai-loading-spinner"\u003e\u003c/div\u003e
            \u003cdiv class="ai-loading-text"\u003e${text}\u003c/div\u003e
            \u003cdiv class="ai-loading-subtext"\u003e${subtext}\u003c/div\u003e
        \u003c/div\u003e
    `;

    document.body.appendChild(overlay);
}

// Hide AI loading overlay
function hideAILoadingOverlay() {
    const overlay = document.getElementById('aiLoadingOverlay');
    if (overlay) {
        overlay.remove();
    }
}

// ===== MOCK INTERVIEW FUNCTIONS =====

// Handle start mock interview
function handleStartMockInterview() {
    if (!currentQuestions || currentQuestions.length === 0) {
        alert('No questions available. Please load a job posting first.');
        return;
    }

    // Ask for duration and question count
    const duration = prompt('Interview duration in minutes (default: 30):', '30');
    if (!duration) return;

    const questionCount = prompt(`Number of questions (max: ${currentQuestions.length}):`, '10');
    if (!questionCount) return;

    const durationNum = parseInt(duration);
    const questionCountNum = parseInt(questionCount);

    if (isNaN(durationNum) || durationNum <= 0 || isNaN(questionCountNum) || questionCountNum <= 0) {
        alert('Please enter valid numbers');
        return;
    }

    // Start mock interview
    const started = startMockInterview(currentQuestions, durationNum, questionCountNum);

    if (started) {
        openMockInterviewModal();
        startMockTimer();
        renderCurrentMockQuestion();
    }
}

// Open mock interview modal
function openMockInterviewModal() {
    elements.mockInterviewModal.style.display = 'flex';

    // Setup event listeners
    elements.closeMockBtn.addEventListener('click', confirmEndMockInterview);
    elements.mockPrevBtn.addEventListener('click', handleMockPrevious);
    elements.mockNextBtn.addEventListener('click', handleMockNext);
    elements.mockEndBtn.addEventListener('click', confirmEndMockInterview);

    // Save answer on input
    elements.mockAnswer.addEventListener('input', () => {
        saveMockAnswer(elements.mockAnswer.value);
    });
}

// Close mock interview modal
function closeMockInterviewModal() {
    elements.mockInterviewModal.style.display = 'none';

    // Clear timer
    if (mockInterviewState.timerInterval) {
        clearInterval(mockInterviewState.timerInterval);
    }
}

// Start mock timer
function startMockTimer() {
    // Update timer every second
    mockInterviewState.timerInterval = setInterval(() => {
        const remaining = getRemainingTime();
        elements.mockTimer.textContent = formatTime(remaining);

        // Change color when time is running out
        if (remaining < 300) { // Less than 5 minutes
            elements.mockTimer.style.color = '#f59e0b';
        }
        if (remaining < 60) { // Less than 1 minute
            elements.mockTimer.style.color = '#ef4444';
        }

        // End interview when time runs out
        if (remaining <= 0) {
            alert('Time is up!');
            handleEndMockInterview();
        }
    }, 1000);
}

// Render current mock question
function renderCurrentMockQuestion() {
    const question = getCurrentMockQuestion();
    if (!question) return;

    const progress = getMockProgress();

    // Update UI
    elements.mockProgress.textContent = `Question ${progress.current} of ${progress.total}`;
    elements.mockCategory.textContent = question.category || 'General';
    elements.mockDifficulty.textContent = question.difficulty || 'medium';
    elements.mockDifficulty.className = `mock-difficulty ${question.difficulty || 'medium'}`;
    elements.mockQuestionText.textContent = question.question;

    // Load saved answer
    const currentAnswer = mockInterviewState.answers[mockInterviewState.currentQuestionIndex];
    elements.mockAnswer.value = currentAnswer.notes || '';

    // Update button states
    elements.mockPrevBtn.disabled = mockInterviewState.currentQuestionIndex === 0;
    elements.mockNextBtn.textContent = mockInterviewState.currentQuestionIndex === mockInterviewState.questions.length - 1
        ? 'Finish'
        : 'Next →';
}

// Handle previous question
function handleMockPrevious() {
    if (previousMockQuestion()) {
        renderCurrentMockQuestion();
    }
}

// Handle next question
function handleMockNext() {
    // Save current answer
    saveMockAnswer(elements.mockAnswer.value);

    // Check if this is the last question
    if (mockInterviewState.currentQuestionIndex === mockInterviewState.questions.length - 1) {
        handleEndMockInterview();
    } else if (nextMockQuestion()) {
        renderCurrentMockQuestion();
    }
}

// Confirm end mock interview
function confirmEndMockInterview() {
    if (confirm('Are you sure you want to end the mock interview?')) {
        handleEndMockInterview();
    }
}

// Handle end mock interview
function handleEndMockInterview() {
    const summary = endMockInterview();
    closeMockInterviewModal();

    if (summary) {
        showMockInterviewSummary(summary);
    }
}

// Show mock interview summary
function showMockInterviewSummary(summary) {
    const totalMinutes = Math.floor(summary.totalTime / 60000);
    const totalSeconds = Math.floor((summary.totalTime % 60000) / 1000);

    const summaryHTML = `
        <div style="padding: 2rem; max-width: 600px; margin: 0 auto;">
            <h2 style="text-align: center; margin-bottom: 2rem; color: var(--primary-light);">
                🎉 Mock Interview Complete!
            </h2>
            
            <div style="background: var(--glass-bg); padding: 1.5rem; border-radius: var(--radius-lg); margin-bottom: 1.5rem;">
                <h3 style="margin-bottom: 1rem;">Performance Summary</h3>
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem;">
                    <div>
                        <div style="color: var(--text-muted); font-size: 0.875rem;">Questions Answered</div>
                        <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary-light);">
                            ${summary.questionsAnswered} / ${summary.totalQuestions}
                        </div>
                    </div>
                    <div>
                        <div style="color: var(--text-muted); font-size: 0.875rem;">Completion Rate</div>
                        <div style="font-size: 1.5rem; font-weight: 700; color: var(--success);">
                            ${summary.completionRate.toFixed(0)}%
                        </div>
                    </div>
                    <div>
                        <div style="color: var(--text-muted); font-size: 0.875rem;">Total Time</div>
                        <div style="font-size: 1.5rem; font-weight: 700;">
                            ${totalMinutes}m ${totalSeconds}s
                        </div>
                    </div>
                    <div>
                        <div style="color: var(--text-muted); font-size: 0.875rem;">Avg Time/Question</div>
                        <div style="font-size: 1.5rem; font-weight: 700;">
                            ${Math.floor(summary.averageTimePerQuestion / 1000)}s
                        </div>
                    </div>
                </div>
            </div>
            
            <div style="text-align: center;">
                <button class="btn-primary" onclick="location.reload()">Start Another Interview</button>
            </div>
        </div>
    `;

    // Show summary in main container
    elements.tabContent.innerHTML = summaryHTML;
}

// ===== NOTIFICATION SETTINGS =====

// Setup notification settings
async function setupNotificationSettings() {
    const notificationsEnabled = document.getElementById('notificationsEnabled');
    const notificationTime = document.getElementById('notificationTime');
    const notificationTimeGroup = document.getElementById('notificationTimeGroup');
    const saveNotificationBtn = document.getElementById('saveNotificationBtn');
    const testNotificationBtn = document.getElementById('testNotificationBtn');

    // Load current settings
    const result = await chrome.storage.local.get('notificationSettings');
    const settings = result.notificationSettings || { enabled: false, time: '09:00' };

    notificationsEnabled.checked = settings.enabled;
    notificationTime.value = settings.time;
    notificationTimeGroup.style.display = settings.enabled ? 'block' : 'none';

    // Toggle time input visibility
    notificationsEnabled.addEventListener('change', () => {
        notificationTimeGroup.style.display = notificationsEnabled.checked ? 'block' : 'none';
    });

    // Save settings
    saveNotificationBtn.addEventListener('click', async () => {
        const newSettings = {
            enabled: notificationsEnabled.checked,
            time: notificationTime.value,
            lastNotificationDate: settings.lastNotificationDate
        };

        await chrome.storage.local.set({ notificationSettings: newSettings });
        alert('Notification settings saved!');
    });

    // Test notification
    testNotificationBtn.addEventListener('click', async () => {
        await chrome.runtime.sendMessage({ type: 'TEST_NOTIFICATION' });
        alert('Test notification sent! Check your notifications.');
    });
}

// Start the app
init();
