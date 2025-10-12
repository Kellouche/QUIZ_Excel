class QuizApp {
    constructor() {
        this.sessionManager = new SessionManager();
        this.timerManager = new TimerManager(this.sessionManager.startTime);
        this.init();
    }

    async init() {
        await this.loadComponents();
        this.setupEventListeners();
        this.initializeApp();
    }

    async loadComponents() {
        const components = {
            header: 'components/header.html',
            waitingScreen: 'components/waiting-screen.html',
            userForm: 'components/user-form.html',
            questionsContainer: 'components/questions.html'
        };

        for (const [id, file] of Object.entries(components)) {
            try {
                const response = await fetch(file);
                const html = await response.text();
                document.getElementById(id).innerHTML = html;
            } catch (error) {
                console.error(`Erreur chargement ${file}:`, error);
            }
        }
    }

    setupEventListeners() {
        document.getElementById('quizForm')?.addEventListener('submit', (e) => {
            this.handleFormSubmission(e);
        });
    }

    initializeApp() {
        this.updateFooterDate();
        this.checkExistingSubmission();

        if (!this.sessionManager.startTime) {
            this.showWaitingScreen();
        } else {
            this.hideWaitingScreen();
            this.timerManager.startTimer();
        }
    }

    checkExistingSubmission() {
        const emailInput = document.getElementById('email');
        if (emailInput && emailInput.value && this.sessionManager.startTime) {
            const email = emailInput.value.toLowerCase();
            if (this.sessionManager.hasAlreadySubmitted(email)) {
                this.sessionManager.showSubmissionBlocked();
                return true;
            }
        }
        return false;
    }

    showWaitingScreen() {
        document.getElementById('waitingScreen').style.display = 'flex';
        document.body.style.overflow = 'hidden';
        document.getElementById('timer').textContent = '⏳ En attente';
        document.getElementById('timer').style.background = '#ff9800';
        document.getElementById('submitBtn').disabled = true;
        document.getElementById('submitBtn').textContent = 'Session non démarrée';
    }

    hideWaitingScreen() {
        document.getElementById('waitingScreen').style.display = 'none';
        document.body.style.overflow = 'auto';
    }

    handleFormSubmission(e) {
        e.preventDefault();

        const email = document.getElementById('email').value.toLowerCase();

        if (!email) {
            alert('❌ Veuillez saisir votre email');
            return false;
        }

        if (this.sessionManager.hasAlreadySubmitted(email)) {
            this.sessionManager.showSubmissionBlocked();
            return false;
        }

        if (!this.sessionManager.validateSession()) {
            return false;
        }

        this.sessionManager.markAsSubmitted(email);
        this.sessionManager.showSubmissionBlocked();

        this.submitViaFetch();
        return false;
    }

    submitViaFetch() {
        const form = document.getElementById('quizForm');
        const formData = new FormData(form);

        fetch("https://script.google.com/macros/s/AKfycbyURRu0V9PDTH5AhNj_3TLWptFuXxp39O_qNplqXYK-Wni4V8sgmnAd-AMuVezd-d_YXQ/exec", {
            method: "POST",
            mode: "no-cors",
            body: formData
        });

        // Optionnel : message visuel
        alert("✅ Quiz envoyé !");
    }

    updateFooterDate() {
        const now = new Date();
        const dateStr = now.toLocaleDateString('fr-FR');
        const timeStr = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
        const footerNote = document.getElementById('footerNote');
        if (footerNote) {
            footerNote.textContent = 'Formation Data Analyst - Dr Abdelhakim Kelloure - ' + dateStr + ' à ' + timeStr;
        }
    }

    cleanup() {
        if (this.timerManager) {
            this.timerManager.stopTimer();
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new QuizApp();
});
