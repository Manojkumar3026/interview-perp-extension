// Chrome storage wrapper utilities

/**
 * Save a question set for a specific job
 */
export async function saveQuestionSet(jobData, questions) {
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
export async function getSavedJobs() {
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
export async function getQuestionSet(key) {
    try {
        const result = await chrome.storage.local.get(key);
        return result[key] || null;
    } catch (error) {
        console.error('Error getting question set:', error);
        return null;
    }
}

/**
 * Update question practice status
 */
export async function updateQuestionStatus(jobKey, questionId, status) {
    try {
        const questionSet = await getQuestionSet(jobKey);
        if (!questionSet) return { success: false, error: 'Question set not found' };

        // Find and update the question
        const question = questionSet.questions.find(q => q.id === questionId);
        if (question) {
            question.status = status; // 'not-started', 'practiced', 'confident'
            question.lastUpdated = Date.now();
        }

        await chrome.storage.local.set({ [jobKey]: questionSet });
        return { success: true };
    } catch (error) {
        console.error('Error updating question status:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Delete a saved question set
 */
export async function deleteQuestionSet(key) {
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

/**
 * Get storage usage statistics
 */
export async function getStorageStats() {
    try {
        const bytesInUse = await chrome.storage.local.getBytesInUse();
        const { savedJobs = [] } = await chrome.storage.local.get('savedJobs');

        return {
            bytesInUse,
            savedJobsCount: savedJobs.length,
            quotaBytes: chrome.storage.local.QUOTA_BYTES
        };
    } catch (error) {
        console.error('Error getting storage stats:', error);
        return null;
    }
}
