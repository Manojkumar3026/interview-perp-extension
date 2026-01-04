// PDF Export functionality for Interview Prep Buddy
// Uses jsPDF library for PDF generation

/**
 * Export current questions to PDF
 */
async function exportToPDF(jobData, questions) {
    if (!jobData || !questions || questions.length === 0) {
        alert('No questions available to export');
        return;
    }

    try {
        // Load jsPDF from CDN
        if (typeof window.jspdf === 'undefined') {
            await loadJsPDF();
        }

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        // Page setup
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const margin = 20;
        const maxWidth = pageWidth - (margin * 2);
        let yPosition = margin;

        // Helper function to add new page if needed
        function checkPageBreak(requiredSpace = 20) {
            if (yPosition + requiredSpace > pageHeight - margin) {
                doc.addPage();
                yPosition = margin;
                return true;
            }
            return false;
        }

        // Helper function to add text with word wrap
        function addText(text, fontSize, isBold = false, color = [0, 0, 0]) {
            doc.setFontSize(fontSize);
            doc.setFont('helvetica', isBold ? 'bold' : 'normal');
            doc.setTextColor(...color);

            const lines = doc.splitTextToSize(text, maxWidth);
            const lineHeight = fontSize * 0.5;

            lines.forEach(line => {
                checkPageBreak(lineHeight);
                doc.text(line, margin, yPosition);
                yPosition += lineHeight;
            });
        }

        // Title
        doc.setFillColor(99, 102, 241);
        doc.rect(0, 0, pageWidth, 40, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(24);
        doc.setFont('helvetica', 'bold');
        doc.text('Interview Prep Buddy', margin, 25);
        doc.setFontSize(12);
        doc.text('Your Interview Questions', margin, 35);
        yPosition = 50;

        // Job Information
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(18);
        doc.setFont('helvetica', 'bold');
        doc.text('Job Information', margin, yPosition);
        yPosition += 10;

        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');

        // Job details
        const jobInfo = [
            `Position: ${jobData.title || 'N/A'}`,
            `Company: ${jobData.company || 'N/A'}`,
            `Role: ${jobData.role || 'general'}`,
            `Platform: ${jobData.platform || 'N/A'}`,
            `Date: ${new Date().toLocaleDateString()}`
        ];

        jobInfo.forEach(info => {
            checkPageBreak();
            doc.text(info, margin, yPosition);
            yPosition += 6;
        });

        // Skills
        if (jobData.skills && jobData.skills.length > 0) {
            yPosition += 5;
            checkPageBreak();
            doc.setFont('helvetica', 'bold');
            doc.text('Required Skills:', margin, yPosition);
            yPosition += 6;
            doc.setFont('helvetica', 'normal');

            const skillsText = jobData.skills.join(', ');
            const skillsLines = doc.splitTextToSize(skillsText, maxWidth);
            skillsLines.forEach(line => {
                checkPageBreak();
                doc.text(line, margin, yPosition);
                yPosition += 6;
            });
        }

        yPosition += 10;

        // Questions by Category
        doc.setFontSize(18);
        doc.setFont('helvetica', 'bold');
        checkPageBreak(20);
        doc.text('Interview Questions', margin, yPosition);
        yPosition += 10;

        // Group questions by category
        const categorized = {};
        questions.forEach(q => {
            const category = q.category || 'General';
            if (!categorized[category]) {
                categorized[category] = [];
            }
            categorized[category].push(q);
        });

        // Render each category
        Object.entries(categorized).forEach(([category, categoryQuestions], categoryIndex) => {
            checkPageBreak(25);

            // Category header
            doc.setFillColor(240, 240, 250);
            doc.rect(margin - 5, yPosition - 5, maxWidth + 10, 12, 'F');
            doc.setFontSize(14);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(99, 102, 241);
            doc.text(category, margin, yPosition + 3);
            yPosition += 15;

            // Questions in category
            categoryQuestions.forEach((question, qIndex) => {
                checkPageBreak(30);

                // Question number and difficulty
                doc.setFontSize(10);
                doc.setFont('helvetica', 'bold');
                doc.setTextColor(0, 0, 0);

                const questionNum = `Q${qIndex + 1}`;
                const difficulty = question.difficulty || 'medium';

                // Difficulty badge color
                let difficultyColor;
                if (difficulty === 'easy') difficultyColor = [16, 185, 129];
                else if (difficulty === 'hard') difficultyColor = [239, 68, 68];
                else difficultyColor = [245, 158, 11];

                doc.text(questionNum, margin, yPosition);
                doc.setTextColor(...difficultyColor);
                doc.text(`[${difficulty.toUpperCase()}]`, margin + 15, yPosition);
                yPosition += 7;

                // Question text
                doc.setTextColor(0, 0, 0);
                doc.setFont('helvetica', 'normal');
                const questionLines = doc.splitTextToSize(question.question, maxWidth - 10);
                questionLines.forEach(line => {
                    checkPageBreak();
                    doc.text(line, margin + 5, yPosition);
                    yPosition += 5;
                });

                // Status if available
                if (question.status && question.status !== 'not-started') {
                    doc.setFontSize(8);
                    doc.setFont('helvetica', 'italic');
                    doc.setTextColor(100, 100, 100);
                    doc.text(`Status: ${question.status}`, margin + 5, yPosition);
                    yPosition += 5;
                }

                yPosition += 5; // Space between questions
            });

            yPosition += 5; // Space between categories
        });

        // Footer on last page
        const totalPages = doc.internal.pages.length - 1;
        for (let i = 1; i <= totalPages; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.setTextColor(150, 150, 150);
            doc.setFont('helvetica', 'normal');
            doc.text(
                `Page ${i} of ${totalPages} | Generated by Interview Prep Buddy`,
                pageWidth / 2,
                pageHeight - 10,
                { align: 'center' }
            );
        }

        // Save the PDF
        const fileName = `Interview_Questions_${jobData.company || 'Job'}_${new Date().toISOString().split('T')[0]}.pdf`;
        doc.save(fileName);

        return { success: true, fileName };
    } catch (error) {
        console.error('Error generating PDF:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Load jsPDF library from CDN
 */
function loadJsPDF() {
    return new Promise((resolve, reject) => {
        if (typeof window.jspdf !== 'undefined') {
            resolve();
            return;
        }

        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('Failed to load jsPDF library'));
        document.head.appendChild(script);
    });
}
