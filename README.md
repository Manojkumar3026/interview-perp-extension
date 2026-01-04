# Interview Prep Buddy 🎯

> A Chrome extension that automatically detects job roles on job portals and instantly displays role-specific interview questions, key topics, and preparation tips.

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)

## 🌟 Features

- **🔍 Automatic Job Detection**: Detects job titles and skills from LinkedIn, Indeed, and Glassdoor
- **🤖 AI-Powered Questions**: Generate custom interview questions using Google's Gemini API
- **❓ Role-Specific Questions**: Curated interview questions for 6+ technical roles
- **📊 Skills Breakdown**: Highlights required skills with preparation priorities
- **💾 Save & Track**: Save question sets and track your practice progress
- **🎨 Beautiful UI**: Modern dark mode interface with smooth animations
- **⚡ Fast & Lightweight**: Instant loading with no page reload required

## 🚀 Installation

### From Source (Developer Mode)

1. **Download or Clone** this repository:
   ```bash
   git clone https://github.com/yourusername/interview-prep-buddy.git
   ```

2. **Open Chrome Extensions**:
   - Navigate to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top-right corner)

3. **Load the Extension**:
   - Click "Load unpacked"
   - Select the `interview prep buddy` folder

4. **Start Using**:
   - Navigate to any job listing on LinkedIn, Indeed, or Glassdoor
   - Click the Interview Prep Buddy icon in your Chrome toolbar
   - The side panel will open with relevant interview questions!

## 📖 Usage Guide

### Viewing Interview Questions

1. **Navigate to a Job Listing**:
   - Go to LinkedIn Jobs, Indeed, or Glassdoor
   - Open any job posting

2. **Open the Extension**:
   - Click the Interview Prep Buddy icon in your toolbar
   - The extension automatically detects the job role and skills

3. **Browse Questions**:
   - View questions organized by category (Core Concepts, Frameworks, etc.)
   - See difficulty levels (Easy, Medium, Hard)
   - Check priority levels (High, Medium, Low)

### Tracking Your Progress

- **Mark Questions**: Click status buttons to mark questions as:
  - Not Started
  - Practiced
  - Confident

- **Save Question Sets**: Click "Save Questions" to save the entire set for later review

### Managing Saved Jobs

1. Switch to the **Saved** tab
2. View all your saved question sets
3. Click any saved job to reload its questions
4. Delete saved jobs you no longer need

## 🎯 Supported Platforms

- ✅ LinkedIn Jobs
- ✅ Indeed
- ✅ Glassdoor
- ✅ Monster
- ✅ ZipRecruiter

## 📚 Supported Roles

The extension includes curated questions for:

- **Frontend Developer**: React, Vue, Angular, JavaScript, CSS
- **Backend Developer**: Node.js, Python, Java, APIs, Databases
- **Full Stack Developer**: End-to-end development questions
- **Data Analyst**: SQL, Statistics, Python, Visualization
- **QA/Automation Engineer**: Testing frameworks, automation
- **DevOps Engineer**: Docker, Kubernetes, CI/CD, Cloud

## 🔒 Privacy & Security

- **No Data Collection**: We don't collect or store any personal information
- **Local Storage Only**: All saved data stays in your browser
- **No External Requests**: Questions are loaded from local database
- **Minimal Permissions**: Only accesses job portal pages you visit

## 🛠 Technical Stack

- **Manifest Version**: V3
- **Frontend**: Vanilla JavaScript, HTML5, CSS3
- **Storage**: Chrome Storage API
- **Architecture**: Content Scripts + Side Panel + Background Service Worker

## 📁 Project Structure

```
interview prep buddy/
├── manifest.json           # Extension configuration
├── background.js          # Service worker
├── content.js            # Content script for job portals
├── sidepanel.html        # Side panel UI
├── sidepanel.css         # Styles
├── sidepanel.js          # Side panel logic
├── data/
│   └── questions.json    # Curated questions database
├── utils/
│   ├── detector.js       # Job detection utilities
│   └── storage.js        # Storage wrapper
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md
```

## 🤝 Contributing

Contributions are welcome! Here's how you can help:

1. **Add More Questions**: Expand the questions database
2. **Support New Platforms**: Add support for more job portals
3. **Improve Detection**: Enhance job title and skill extraction
4. **UI/UX Improvements**: Make the interface even better

### Development Setup

1. Clone the repository
2. Make your changes
3. Test in Chrome developer mode
4. Submit a pull request

## 🐛 Known Issues & Limitations

- Job portal layouts may change, affecting detection accuracy
- Some job descriptions may not extract all skills
- Limited to English language job postings

## 🗺 Roadmap (Phase 2)

- [x] **AI-generated custom questions** - Generate personalized interview questions using Google's Gemini API
- [x] **Company-specific interview patterns** - Insights for 10 major tech companies
- [x] **Mock interview mode** - Timed practice sessions with performance tracking
- [x] **More job portals** - Now supports Monster and ZipRecruiter
- [x] **Export questions to PDF** - Professional PDF export with formatting
- [x] **Daily interview question notifications** - Stay engaged with daily practice reminders

## 📄 License

MIT License - feel free to use this project for personal or commercial purposes.

## 💬 Support

If you encounter any issues or have suggestions:

- Open an issue on GitHub
- Check existing issues for solutions
- Contribute fixes via pull requests

## 🙏 Acknowledgments

- Interview questions curated from industry best practices
- Built with modern web technologies
- Inspired by the need for efficient interview preparation

---

**Made with ❤️ for job seekers everywhere**

*Good luck with your interviews! 🚀*
