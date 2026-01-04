// Mock Interview Mode functionality

// Mock interview state
let mockInterviewState = {
    isActive: false,
    questions: [],
    currentQuestionIndex: 0,
    startTime: null,
    duration: 30, // minutes
    answers: [],
    timerInterval: null
};

/**
 * Start a mock interview session
 */
function startMockInterview(allQuestions, duration = 30, questionCount = 10) {
    if (!allQuestions || allQuestions.length === 0) {
        alert('No questions available for mock interview');
        return false;
    }

    // Randomly select questions
    const shuffled = [...allQuestions].sort(() => Math.random() - 0.5);
    const selectedQuestions = shuffled.slice(0, Math.min(questionCount, shuffled.length));

    // Initialize state
    mockInterviewState = {
        isActive: true,
        questions: selectedQuestions,
        currentQuestionIndex: 0,
        startTime: Date.now(),
        duration: duration,
        answers: selectedQuestions.map(() => ({ notes: '', timeSpent: 0, startTime: Date.now() })),
        timerInterval: null
    };

    return true;
}

/**
 * Get current question in mock interview
 */
function getCurrentMockQuestion() {
    if (!mockInterviewState.isActive) return null;
    return mockInterviewState.questions[mockInterviewState.currentQuestionIndex];
}

/**
 * Move to next question
 */
function nextMockQuestion() {
    if (!mockInterviewState.isActive) return false;

    // Save time spent on current question
    const currentAnswer = mockInterviewState.answers[mockInterviewState.currentQuestionIndex];
    currentAnswer.timeSpent = Date.now() - currentAnswer.startTime;

    // Move to next
    if (mockInterviewState.currentQuestionIndex < mockInterviewState.questions.length - 1) {
        mockInterviewState.currentQuestionIndex++;
        mockInterviewState.answers[mockInterviewState.currentQuestionIndex].startTime = Date.now();
        return true;
    }

    return false; // No more questions
}

/**
 * Move to previous question
 */
function previousMockQuestion() {
    if (!mockInterviewState.isActive) return false;

    if (mockInterviewState.currentQuestionIndex > 0) {
        mockInterviewState.currentQuestionIndex--;
        return true;
    }

    return false;
}

/**
 * Save answer notes for current question
 */
function saveMockAnswer(notes) {
    if (!mockInterviewState.isActive) return false;

    mockInterviewState.answers[mockInterviewState.currentQuestionIndex].notes = notes;
    return true;
}

/**
 * Get remaining time in seconds
 */
function getRemainingTime() {
    if (!mockInterviewState.isActive) return 0;

    const elapsed = Date.now() - mockInterviewState.startTime;
    const totalTime = mockInterviewState.duration * 60 * 1000;
    const remaining = Math.max(0, totalTime - elapsed);

    return Math.floor(remaining / 1000);
}

/**
 * End mock interview and get summary
 */
function endMockInterview() {
    if (!mockInterviewState.isActive) return null;

    // Save time for last question
    const currentAnswer = mockInterviewState.answers[mockInterviewState.currentQuestionIndex];
    currentAnswer.timeSpent = Date.now() - currentAnswer.startTime;

    const totalTime = Date.now() - mockInterviewState.startTime;
    const questionsAnswered = mockInterviewState.answers.filter(a => a.notes.trim().length > 0).length;

    const summary = {
        totalQuestions: mockInterviewState.questions.length,
        questionsAnswered: questionsAnswered,
        totalTime: totalTime,
        averageTimePerQuestion: totalTime / mockInterviewState.questions.length,
        questions: mockInterviewState.questions.map((q, i) => ({
            question: q.question,
            category: q.category,
            difficulty: q.difficulty,
            notes: mockInterviewState.answers[i].notes,
            timeSpent: mockInterviewState.answers[i].timeSpent
        })),
        completionRate: (questionsAnswered / mockInterviewState.questions.length) * 100
    };

    // Reset state
    mockInterviewState.isActive = false;
    if (mockInterviewState.timerInterval) {
        clearInterval(mockInterviewState.timerInterval);
    }

    return summary;
}

/**
 * Format time in MM:SS format
 */
function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Get mock interview progress
 */
function getMockProgress() {
    if (!mockInterviewState.isActive) return null;

    return {
        current: mockInterviewState.currentQuestionIndex + 1,
        total: mockInterviewState.questions.length,
        percentage: ((mockInterviewState.currentQuestionIndex + 1) / mockInterviewState.questions.length) * 100
    };
}
