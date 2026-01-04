// Platform detection and data extraction utilities

/**
 * Detect which job portal we're on
 */
export function detectPlatform() {
    const hostname = window.location.hostname;

    if (hostname.includes('linkedin.com')) return 'linkedin';
    if (hostname.includes('indeed.com')) return 'indeed';
    if (hostname.includes('glassdoor.com')) return 'glassdoor';

    return 'unknown';
}

/**
 * Platform-specific selectors for job data extraction
 */
const SELECTORS = {
    linkedin: {
        title: '.job-details-jobs-unified-top-card__job-title, .jobs-unified-top-card__job-title',
        description: '.jobs-description__content, .jobs-box__html-content',
        company: '.job-details-jobs-unified-top-card__company-name, .jobs-unified-top-card__company-name'
    },
    indeed: {
        title: '.jobsearch-JobInfoHeader-title, h1.jobsearch-JobInfoHeader-title',
        description: '#jobDescriptionText, .jobsearch-jobDescriptionText',
        company: '[data-company-name="true"], .jobsearch-InlineCompanyRating-companyHeader'
    },
    glassdoor: {
        title: '[data-test="job-title"], .job-title',
        description: '.jobDescriptionContent, [class*="JobDetails_jobDescription"]',
        company: '[data-test="employer-name"], .employer-name'
    }
};

/**
 * Extract job title from the page
 */
export function extractJobTitle(platform) {
    const selectors = SELECTORS[platform];
    if (!selectors) return null;

    const titleElement = document.querySelector(selectors.title);
    return titleElement ? titleElement.textContent.trim() : null;
}

/**
 * Extract job description from the page
 */
export function extractJobDescription(platform) {
    const selectors = SELECTORS[platform];
    if (!selectors) return null;

    const descElement = document.querySelector(selectors.description);
    return descElement ? descElement.textContent.trim() : null;
}

/**
 * Extract company name from the page
 */
export function extractCompany(platform) {
    const selectors = SELECTORS[platform];
    if (!selectors) return null;

    const companyElement = document.querySelector(selectors.company);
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
export function extractSkills(description) {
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
export function normalizeJobRole(title) {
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
