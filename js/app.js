// === APPLICATION PRINCIPALE ===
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
        // Gestion soumission formulaire
        document.getElementById('quizForm')?.addEventListener('submit', (e) => {
            this.handleFormSubmission(e);
        });

        // Nettoyage à la fermeture
        window.addEventListener('beforeunload', () => {
            this.cleanup();
        });
    }

    setupEmailValidation() {
        const emailInput = document.getElementById('email');
        if (emailInput) {
            // Vérification en temps réel quand l'email change
            emailInput.addEventListener('input', () => {
                if (this.sessionManager.startTime && emailInput.value) {
                    const email = emailInput.value.toLowerCase();
                    if (this.sessionManager.hasAlreadySubmitted(email)) {
                        this.sessionManager.showSubmissionBlocked();
                    }
                }
            });
            
            // Vérification quand l'email perd le focus
            emailInput.addEventListener('blur', () => {
                if (this.sessionManager.startTime && emailInput.value) {
                    this.sessionManager.checkExistingSubmission();
                }
            });
        }
    }

    initializeApp() {
        this.updateFooterDate();
        
        // CONFIGURATION DE LA VALIDATION EMAIL
        this.setupEmailValidation();
        
        // VÉRIFICATION IMMÉDIATE AU CHARGEMENT
        const shouldBlock = this.checkAndDisplaySubmissionStatus();
        
        if (shouldBlock) {
            return;
        }
        
        if (!this.sessionManager.startTime) {
            this.showWaitingScreen();
        } else {
            this.hideWaitingScreen();
            this.timerManager.startTimer();
        }
    }

    checkAndDisplaySubmissionStatus() {
        const submittedParam = this.sessionManager.urlParams.get('submitted');
        const emailInput = document.getElementById('email');
        
        this.resetSubmitButton();
        
        if (submittedParam === 'true') {
            this.sessionManager.showSubmissionBlocked();
            return true;
        }
        
        if (emailInput && emailInput.value && this.sessionManager.startTime) {
            const email = emailInput.value.toLowerCase();
            if (this.sessionManager.hasAlreadySubmitted(email)) {
                this.sessionManager.showSubmissionBlocked();
                return true;
            }
        }
        
        return false;
    }

    resetSubmitButton() {
        const submitBtn = document.getElementById('submitBtn');
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Soumettre le Quiz';
        }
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

    async handleFormSubmission(e) {
        const email = document.getElementById('email').value.toLowerCase();
        const submitBtn = document.getElementById('submitBtn');
        
        if (!email) {
            alert('❌ Veuillez saisir votre email');
            e.preventDefault();
            return false;
        }
        
        // VÉRIFICATION RENFORCÉE : Email déjà soumis
        if (this.sessionManager.hasAlreadySubmitted(email)) {
            e.preventDefault();
            this.sessionManager.showSubmissionBlocked();
            return false;
        }
        
        // Vérification session
        const isSessionValid = await this.sessionManager.validateSessionBeforeSubmission();
        if (!isSessionValid) {
            e.preventDefault();
            return false;
        }
        
        // DOUBLE VÉRIFICATION
        if (this.sessionManager.hasAlreadySubmitted(email)) {
            e.preventDefault();
            this.sessionManager.showSubmissionBlocked();
            return false;
        }
        
        // Marquer comme soumis et AFFICHER LE MESSAGE
        this.sessionManager.markAsSubmitted(email);
        this.sessionManager.showSubmissionBlocked();
        
        e.preventDefault();
        await this.submitDataManually();
        
        return false;
    }

    async submitDataManually() {
        try {
            const form = document.getElementById('quizForm');
            const formData = new FormData(form);
            
            // Convertir FormData en objet
            const data = {};
            for (let [key, value] of formData.entries()) {
                data[key] = value;
            }
            
            // Ajouter des métadonnées
            data.timestamp = new Date().toISOString();
            data.submissionType = 'manual';
            data.sessionStartTime = this.sessionManager.startTime;
            
            console.log('📤 Envoi des données:', data);
            
            // ⭐ SOLUTION 2 : PROXY CORS
            const proxyUrl = 'https://corsproxy.io/?'; // Proxy CORS gratuit
            const targetUrl = encodeURIComponent(form.action);
            
            const response = await fetch(proxyUrl + targetUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest'
                },
                body: JSON.stringify(data)
            });
            
            if (response.ok) {
                console.log('✅ Données envoyées avec succès via proxy');
                return true;
            } else {
                console.error('❌ Erreur serveur:', response.status);
                return false;
            }
        } catch (error) {
            console.error('❌ Erreur réseau:', error);
            return false;
        }
    }

    updateFooterDate() {
        const now = new Date();
        const dateStr = now.toLocaleDateString('fr-FR');
        const timeStr = now.toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'});
        document.getElementById('footerNote').textContent = 
            'Formation Data Analyst - Dr Abdelhakim Kelloure - ' + dateStr + ' à ' + timeStr;
    }

    cleanup() {
        this.timerManager.stopTimer();
    }
}

// Démarrer l'application
document.addEventListener('DOMContentLoaded', () => {
    new QuizApp();
});
