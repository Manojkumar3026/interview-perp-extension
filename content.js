// Content script for job portal pages
// Detector utilities inlined to avoid module import issues

console.log('[Interview Prep Buddy] Content script loaded on:', window.location.href);

/**
 * Detect which job portal we're on
 */
function detectPlatform() {
    const hostname = window.location.hostname;

    if (hostname.includes('linkedin.com')) return 'linkedin';
    if (hostname.includes('indeed.com')) return 'indeed';
    if (hostname.includes('glassdoor.com')) return 'glassdoor';
    if (hostname.includes('monster.com')) return 'monster';
    if (hostname.includes('ziprecruiter.com')) return 'ziprecruiter';

    return 'unknown';
}

/**
 * Platform-specific selectors for job data extraction
 * Using arrays of selectors to try multiple options
 */
const SELECTORS = {
    linkedin: {
        title: [
            '.job-details-jobs-unified-top-card__job-title',
            '.jobs-unified-top-card__job-title',
            '.jobs-details__main-content h1',
            'h1.t-24.t-bold',
            '.job-details-jobs-unified-top-card__job-title h1'
        ],
        description: [
            '.jobs-description__content',
            '.jobs-box__html-content',
            '.jobs-description-content__text',
            'div[class*="jobs-description"]',
            '#job-details'
        ],
        company: [
            '.job-details-jobs-unified-top-card__company-name',
            '.jobs-unified-top-card__company-name',
            '.jobs-unified-top-card__subtitle-primary-grouping a',
            'a.app-aware-link'
        ]
    },
    indeed: {
        title: [
            '.jobsearch-JobInfoHeader-title',
            'h1.jobsearch-JobInfoHeader-title'
        ],
        description: [
            '#jobDescriptionText',
            '.jobsearch-jobDescriptionText'
        ],
        company: [
            '[data-company-name="true"]',
            '.jobsearch-InlineCompanyRating-companyHeader'
        ]
    },
    glassdoor: {
        title: [
            '[data-test="job-title"]',
            '.job-title'
        ],
        description: [
            '.jobDescriptionContent',
            '[class*="JobDetails_jobDescription"]'
        ],
        company: [
            '[data-test="employer-name"]',
            '.employer-name'
        ]
    },
    monster: {
        title: [
            '[data-test-id="svx-jobheader-title"]',
            'h1[data-test-id="jobTitle"]',
            '.job-title',
            'h1.title'
        ],
        description: [
            '#JobDescription',
            '[data-test-id="jobdescription"]',
            '.job-description'
        ],
        company: [
            '[data-test-id="svx-jobheader-company-name"]',
            '.company-name',
            '[data-company]'
        ]
    },
    ziprecruiter: {
        title: [
            'h1.job_title',
            'h1[class*="JobTitle"]',
            '.job-title h1'
        ],
        description: [
            '.job_description',
            '[class*="JobDescription"]',
            '#job-description'
        ],
        company: [
            '.hiring_company_text',
            'a[class*="CompanyName"]',
            '.company-name'
        ]
    }
};

/**
 * Try multiple selectors and return the first match
 */
function findElement(selectors) {
    if (typeof selectors === 'string') {
        return document.querySelector(selectors);
    }

    for (const selector of selectors) {
        const element = document.querySelector(selector);
        if (element) {
            console.log(`[Interview Prep Buddy] Found element with selector: ${selector}`);
            return element;
        }
    }

    console.log(`[Interview Prep Buddy] No element found with selectors:`, selectors);
    return null;
}

/**
 * Extract job title from the page
 */
function extractJobTitle(platform) {
    const selectors = SELECTORS[platform];
    if (!selectors) return null;

    const titleElement = findElement(selectors.title);
    return titleElement ? titleElement.textContent.trim() : null;
}

/**
 * Extract job description from the page
 */
function extractJobDescription(platform) {
    const selectors = SELECTORS[platform];
    if (!selectors) return null;

    const descElement = findElement(selectors.description);
    return descElement ? descElement.textContent.trim() : null;
}

/**
 * Extract company name from the page
 */
function extractCompany(platform) {
    const selectors = SELECTORS[platform];
    if (!selectors) return null;

    const companyElement = findElement(selectors.company);
    return companyElement ? companyElement.textContent.trim() : null;
}

/**
 * Common technical skills keywords
 */
const SKILL_KEYWORDS = {
    frontend: ['react', 'vue', 'angular', 'javascript', 'typescript', 'html', 'css', 'sass', 'webpack', 'next.js', 'redux', 'tailwind'],
    backend: ['node.js', 'python', 'java', 'spring', 'django', 'flask', 'express', 'fastapi', 'ruby', 'rails', 'php', 'laravel', 'go', 'rust'],
    database: ['sql', 'mysql', 'postgresql', 'mongodb', 'redis', 'elasticsearch', 'dynamodb', 'cassandra'],
    cloud: ['aws', 'azure', 'gcp', 'docker', 'kubernetes', 'terraform', 'jenkins', 'ci/cd'],
    mobile: ['react native', 'flutter', 'swift', 'kotlin', 'ios', 'android'],
    data: ['pandas', 'numpy', 'scikit-learn', 'tensorflow', 'pytorch', 'spark', 'hadoop', 'tableau', 'power bi'],
    testing: ['jest', 'mocha', 'pytest', 'selenium', 'cypress', 'junit', 'testng'],
    other: ['git', 'agile', 'scrum', 'rest api', 'graphql', 'microservices', 'oauth', 'jwt']
};

/**
 * Extract skills from job description using keyword matching
 */
function extractSkills(description) {
    if (!description) return [];

    const descLower = description.toLowerCase();
    const foundSkills = new Set();

    // Check all skill categories
    Object.values(SKILL_KEYWORDS).forEach(skillList => {
        skillList.forEach(skill => {
            // Use word boundaries to avoid partial matches
            const regex = new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
            if (regex.test(descLower)) {
                foundSkills.add(skill);
            }
        });
    });

    return Array.from(foundSkills);
}

/**
 * Normalize job title to match our question database categories
 */
function normalizeJobRole(title) {
    if (!title) return 'general';

    const titleLower = title.toLowerCase();

    // Frontend roles
    if (titleLower.includes('frontend') || titleLower.includes('front-end') ||
        titleLower.includes('front end') || titleLower.includes('react') ||
        titleLower.includes('vue') || titleLower.includes('angular')) {
        return 'frontend';
    }

    // Backend roles
    if (titleLower.includes('backend') || titleLower.includes('back-end') ||
        titleLower.includes('back end') || titleLower.includes('node') ||
        titleLower.includes('python') || titleLower.includes('java developer')) {
        return 'backend';
    }

    // Full stack roles
    if (titleLower.includes('full stack') || titleLower.includes('fullstack') ||
        titleLower.includes('full-stack')) {
        return 'fullstack';
    }

    // Data roles
    if (titleLower.includes('data analyst') || titleLower.includes('data scientist') ||
        titleLower.includes('business analyst')) {
        return 'data-analyst';
    }

    // QA/Testing roles
    if (titleLower.includes('qa') || titleLower.includes('quality assurance') ||
        titleLower.includes('test') || titleLower.includes('sdet')) {
        return 'qa';
    }

    // DevOps roles
    if (titleLower.includes('devops') || titleLower.includes('sre') ||
        titleLower.includes('site reliability') || titleLower.includes('cloud engineer')) {
        return 'devops';
    }

    return 'general';
}

/**
 * Normalize company name to match our company patterns database
 */
function normalizeCompanyName(companyName) {
    if (!companyName) return null;

    const companyLower = companyName.toLowerCase().trim();

    // Remove common suffixes
    const cleaned = companyLower
        .replace(/\s+(inc|llc|ltd|corporation|corp|company|co\.|technologies|tech)\.?$/i, '')
        .trim();

    // Direct matches
    const companyMap = {
        'google': 'google',
        'alphabet': 'google',
        'amazon': 'amazon',
        'aws': 'amazon',
        'amazon web services': 'amazon',
        'microsoft': 'microsoft',
        'msft': 'microsoft',
        'meta': 'meta',
        'facebook': 'meta',
        'instagram': 'meta',
        'whatsapp': 'meta',
        'apple': 'apple',
        'netflix': 'netflix',
        'tesla': 'tesla',
        'tesla motors': 'tesla',
        'uber': 'uber',
        'uber technologies': 'uber',
        'airbnb': 'airbnb',
        'linkedin': 'linkedin'
    };

    return companyMap[cleaned] || null;
}

// Wait for page to be fully loaded
function waitForElement(selectors, timeout = 5000) {
    return new Promise((resolve) => {
        // Check if element already exists
        const existing = findElement(selectors);
        if (existing) {
            console.log('[Interview Prep Buddy] Element found immediately');
            return resolve(existing);
        }

        console.log('[Interview Prep Buddy] Waiting for element...');
        const observer = new MutationObserver(() => {
            const element = findElement(selectors);
            if (element) {
                console.log('[Interview Prep Buddy] Element found after waiting');
                observer.disconnect();
                resolve(element);
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

        setTimeout(() => {
            console.log('[Interview Prep Buddy] Timeout waiting for element');
            observer.disconnect();
            resolve(null);
        }, timeout);
    });
}

// Extract job data from the current page
async function extractJobData() {
    const platform = detectPlatform();

    if (platform === 'unknown') {
        console.log('[Interview Prep Buddy] Not on a supported job portal');
        return null;
    }

    console.log(`[Interview Prep Buddy] Detected platform: ${platform}`);

    // Wait for job title to load
    const titleSelectors = SELECTORS[platform].title;
    console.log(`[Interview Prep Buddy] Waiting for job title...`);
    await waitForElement(titleSelectors);

    // Extract data
    const title = extractJobTitle(platform);
    const description = extractJobDescription(platform);
    const company = extractCompany(platform);

    console.log(`[Interview Prep Buddy] Extracted - Title: "${title}", Company: "${company}"`);
    console.log(`[Interview Prep Buddy] Description length: ${description ? description.length : 0} characters`);

    if (!title) {
        console.log('[Interview Prep Buddy] No job title found, cannot proceed');
        return null;
    }

    const skills = extractSkills(description);
    const role = normalizeJobRole(title);
    const companyId = normalizeCompanyName(company);

    const jobData = {
        platform,
        title,
        company,
        companyId, // Normalized company identifier
        role,
        skills,
        url: window.location.href,
        timestamp: Date.now()
    };

    console.log('[Interview Prep Buddy] Final job data:', jobData);
    return jobData;
}

// Send job data to background script
async function sendJobData() {
    console.log('[Interview Prep Buddy] sendJobData() called');
    try {
        const jobData = await extractJobData();

        if (jobData && jobData.title) {
            console.log('[Interview Prep Buddy] Sending job data to background script');
            chrome.runtime.sendMessage({
                type: 'JOB_DATA_EXTRACTED',
                data: jobData
            });
        } else {
            console.log('[Interview Prep Buddy] No valid job data extracted');
        }
    } catch (error) {
        console.error('[Interview Prep Buddy] Error extracting job data:', error);
    }
}

// Initial extraction
console.log('[Interview Prep Buddy] Starting initial job data extraction...');
sendJobData();

// Listen for URL changes (for single-page applications)
let lastUrl = location.href;
new MutationObserver(() => {
    const url = location.href;
    if (url !== lastUrl) {
        lastUrl = url;
        console.log('[Interview Prep Buddy] URL changed, re-extracting job data');
        setTimeout(sendJobData, 1500); // Wait a bit longer for new content to load
    }
}).observe(document, { subtree: true, childList: true });

// Listen for messages from side panel
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'REQUEST_JOB_DATA') {
        console.log('[Interview Prep Buddy] Received REQUEST_JOB_DATA from side panel');
        extractJobData().then(data => {
            sendResponse({ success: true, data });
        }).catch(error => {
            sendResponse({ success: false, error: error.message });
        });
        return true; // Keep channel open for async response
    }
});

console.log('[Interview Prep Buddy] Content script initialization complete');
