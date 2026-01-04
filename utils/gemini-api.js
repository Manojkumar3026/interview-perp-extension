// Gemini API Integration for Interview Prep Buddy
// Handles AI-powered question generation using Google's Gemini API

const GEMINI_API_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
const RATE_LIMIT_DELAY = 2000; // 2 seconds between requests

/**
 * Initialize and validate Gemini API key
 */
async function initializeGeminiAPI(apiKey) {
    if (!apiKey || apiKey.trim() === '') {
        return { success: false, error: 'API key is required' };
    }

    try {
        // Store API key securely
        await chrome.storage.local.set({ geminiApiKey: apiKey.trim() });

        // Test the API key with a simple request
        const testPrompt = 'Say "API key is valid" if you can read this.';
        const response = await callGeminiAPI(apiKey, testPrompt);

        if (response.success) {
            return { success: true, message: 'API key validated successfully' };
        } else {
            return { success: false, error: response.error };
        }
    } catch (error) {
        return { success: false, error: error.message };
    }
}

/**
 * Get stored API key
 */
async function getStoredAPIKey() {
    try {
        const result = await chrome.storage.local.get('geminiApiKey');
        return result.geminiApiKey || null;
    } catch (error) {
        console.error('Error retrieving API key:', error);
        return null;
    }
}

/**
 * Remove stored API key
 */
async function removeAPIKey() {
    try {
        await chrome.storage.local.remove('geminiApiKey');
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

/**
 * Call Gemini API with rate limiting
 */
async function callGeminiAPI(apiKey, prompt) {
    try {
        const url = `${GEMINI_API_ENDPOINT}?key=${apiKey}`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: prompt
                    }]
                }],
                generationConfig: {
                    temperature: 0.7,
                    topK: 40,
                    topP: 0.95,
                    maxOutputTokens: 2048,
                }
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error?.message || `API request failed with status ${response.status}`);
        }

        const data = await response.json();

        if (!data.candidates || data.candidates.length === 0) {
            throw new Error('No response generated from API');
        }

        const text = data.candidates[0].content.parts[0].text;
        return { success: true, text };

    } catch (error) {
        console.error('Gemini API Error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Generate custom interview questions based on job data
 */
async function generateCustomQuestions(jobData, count = 10) {
    const apiKey = await getStoredAPIKey();

    if (!apiKey) {
        return {
            success: false,
            error: 'No API key found. Please configure your Gemini API key in settings.'
        };
    }

    // Check cache first
    const cacheKey = `ai_questions_${jobData.role}_${jobData.company}_${count}`;
    const cached = await getCachedQuestions(cacheKey);

    if (cached) {
        console.log('Returning cached AI questions');
        return { success: true, questions: cached, fromCache: true };
    }

    // Build comprehensive prompt
    const prompt = buildQuestionPrompt(jobData, count);

    // Call API with rate limiting
    await rateLimitDelay();
    const response = await callGeminiAPI(apiKey, prompt);

    if (!response.success) {
        return { success: false, error: response.error };
    }

    // Parse the response
    try {
        const questions = parseQuestionsFromResponse(response.text, jobData.role);

        // Cache the results
        await setCachedQuestions(cacheKey, questions);

        return { success: true, questions, fromCache: false };
    } catch (error) {
        return { success: false, error: 'Failed to parse AI response: ' + error.message };
    }
}

/**
 * Generate company-specific interview questions
 */
async function generateCompanyQuestions(company, role, count = 8) {
    const apiKey = await getStoredAPIKey();

    if (!apiKey) {
        return {
            success: false,
            error: 'No API key found. Please configure your Gemini API key in settings.'
        };
    }

    // Check cache
    const cacheKey = `ai_company_${company}_${role}_${count}`;
    const cached = await getCachedQuestions(cacheKey);

    if (cached) {
        return { success: true, questions: cached, fromCache: true };
    }

    const prompt = `Generate ${count} interview questions specifically for a ${role} position at ${company}.
    
Focus on:
- ${company}'s known interview style and culture
- Technical questions relevant to ${company}'s tech stack
- Behavioral questions aligned with ${company}'s values
- Questions that have been commonly asked at ${company} interviews

Format each question as JSON with this structure:
{
    "question": "the question text",
    "difficulty": "easy/medium/hard",
    "category": "category name",
    "tip": "preparation tip specific to ${company}"
}

Return ONLY a valid JSON array of questions, no additional text.`;

    await rateLimitDelay();
    const response = await callGeminiAPI(apiKey, prompt);

    if (!response.success) {
        return { success: false, error: response.error };
    }

    try {
        const questions = parseQuestionsFromResponse(response.text, role, true);
        await setCachedQuestions(cacheKey, questions);
        return { success: true, questions, fromCache: false };
    } catch (error) {
        return { success: false, error: 'Failed to parse company questions: ' + error.message };
    }
}

/**
 * Build prompt for question generation
 */
function buildQuestionPrompt(jobData, count) {
    const skillsList = jobData.skills && jobData.skills.length > 0
        ? jobData.skills.join(', ')
        : 'general programming';

    return `You are an expert technical interviewer. Generate ${count} high-quality interview questions for a ${jobData.role || 'Software Engineer'} position.

Job Details:
- Role: ${jobData.role || 'Software Engineer'}
- Company: ${jobData.company || 'Tech Company'}
- Required Skills: ${skillsList}

Requirements:
- Questions should be practical and commonly asked in real interviews
- Mix of difficulty levels (easy, medium, hard)
- Cover different categories (technical concepts, problem-solving, system design, behavioral)
- Each question should be clear and specific
- Include a mix of theoretical and practical questions

Format each question as JSON with this exact structure:
{
    "question": "the question text",
    "difficulty": "easy/medium/hard",
    "category": "category name (e.g., Core Concepts, Frameworks, System Design, Behavioral)"
}

Return ONLY a valid JSON array of ${count} questions, no additional text or markdown formatting.`;
}

/**
 * Parse questions from API response
 */
function parseQuestionsFromResponse(responseText, role, isCompanySpecific = false) {
    // Clean up response - remove markdown code blocks if present
    let cleanText = responseText.trim();
    cleanText = cleanText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
    cleanText = cleanText.trim();

    // Parse JSON
    const questionsArray = JSON.parse(cleanText);

    if (!Array.isArray(questionsArray)) {
        throw new Error('Response is not an array');
    }

    // Transform to our format
    return questionsArray.map((q, index) => ({
        id: `ai_${role}_${Date.now()}_${index}`,
        question: q.question,
        difficulty: q.difficulty || 'medium',
        category: q.category || 'AI Generated',
        categoryKey: 'ai_generated',
        priority: 'high',
        status: 'not-started',
        isAIGenerated: true,
        companyTip: isCompanySpecific ? q.tip : undefined
    }));
}

/**
 * Get cached questions
 */
async function getCachedQuestions(cacheKey) {
    try {
        const result = await chrome.storage.local.get(`cache_${cacheKey}`);
        const cached = result[`cache_${cacheKey}`];

        if (!cached) return null;

        // Check if cache is still valid
        const now = Date.now();
        if (now - cached.timestamp > CACHE_DURATION) {
            // Cache expired
            await chrome.storage.local.remove(`cache_${cacheKey}`);
            return null;
        }

        return cached.questions;
    } catch (error) {
        console.error('Error reading cache:', error);
        return null;
    }
}

/**
 * Cache questions
 */
async function setCachedQuestions(cacheKey, questions) {
    try {
        await chrome.storage.local.set({
            [`cache_${cacheKey}`]: {
                questions,
                timestamp: Date.now()
            }
        });
    } catch (error) {
        console.error('Error writing cache:', error);
    }
}

/**
 * Rate limiting delay
 */
let lastAPICall = 0;
async function rateLimitDelay() {
    const now = Date.now();
    const timeSinceLastCall = now - lastAPICall;

    if (timeSinceLastCall < RATE_LIMIT_DELAY) {
        const delay = RATE_LIMIT_DELAY - timeSinceLastCall;
        await new Promise(resolve => setTimeout(resolve, delay));
    }

    lastAPICall = Date.now();
}

/**
 * Clear all cached questions
 */
async function clearQuestionCache() {
    try {
        const allData = await chrome.storage.local.get(null);
        const cacheKeys = Object.keys(allData).filter(key => key.startsWith('cache_'));

        if (cacheKeys.length > 0) {
            await chrome.storage.local.remove(cacheKeys);
        }

        return { success: true, cleared: cacheKeys.length };
    } catch (error) {
        return { success: false, error: error.message };
    }
}
