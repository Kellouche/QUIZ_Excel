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
        // Vérification email en temps réel
        document.getElementById('email')?.addEventListener('blur', () => {
            if (this.sessionManager.startTime) {
                this.sessionManager.checkExistingSubmission();
            }
        });

        // Gestion soumission formulaire
        document.getElementById('quizForm')?.addEventListener('submit', (e) => {
            this.handleFormSubmission(e);
        });

        // Nettoyage à la fermeture
        window.addEventListener('beforeunload', () => {
            this.cleanup();
        });
    }

    initializeApp() {
        this.updateFooterDate();
        
        // Vérifier immédiatement si l'utilisateur a déjà soumis
        this.checkAndDisplaySubmissionStatus();
        
        if (!this.sessionManager.startTime) {
            this.showWaitingScreen();
        } else {
            this.hideWaitingScreen();
            this.timerManager.startTimer();
            // ⭐ SUPPRIMÉ : Plus de vérification périodique de session
        }
    }

    checkAndDisplaySubmissionStatus() {
        // Vérifier si on vient de soumettre (paramètre URL)
        const submittedParam = this.sessionManager.urlParams.get('submitted');
        const emailInput = document.getElementById('email');
        
        if (submittedParam === 'true' && emailInput && emailInput.value) {
            // Afficher directement le message de participation enregistrée
            this.sessionManager.showSubmissionBlocked();
            return true;
        }
        
        // Vérifier dans le localStorage si déjà soumis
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

    async handleFormSubmission(e) {
        const email = document.getElementById('email').value.toLowerCase();
        const submitBtn = document.getElementById('submitBtn');
        
        if (!email) {
            alert('❌ Veuillez saisir votre email');
            e.preventDefault();
            return false;
        }
        
        // ⭐ VÉRIFICATION UNIQUEMENT À LA SOUMISSION
        const isSessionValid = await this.sessionManager.validateSessionBeforeSubmission();
        if (!isSessionValid) {
            e.preventDefault();
            return false;
        }
        
        // Vérifier si déjà soumis
        if (this.sessionManager.hasAlreadySubmitted(email)) {
            e.preventDefault();
            this.sessionManager.showSubmissionBlocked();
            return false;
        }
        
        // Marquer comme soumis IMMÉDIATEMENT
        this.sessionManager.markAsSubmitted(email);
        
        // Désactiver le bouton TEMPORAIREMENT
        submitBtn.disabled = true;
        submitBtn.textContent = 'Envoi en cours...';
        
        // Ajouter un paramètre à l'URL pour forcer l'affichage du message au retour
        this.addSubmissionParameter();
    }

    addSubmissionParameter() {
        // Ajouter un paramètre à l'URL actuelle pour marquer la soumission
        const currentUrl = window.location.href;
        let newUrl;
        
        if (currentUrl.includes('?')) {
            newUrl = currentUrl + '&submitted=true';
        } else {
            newUrl = currentUrl + '?submitted=true';
        }
        
        // Remplacer l'historique pour que le retour en arrière montre la page avec le paramètre
        window.history.replaceState(null, '', newUrl);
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
        // ⭐ SUPPRIMÉ : Plus de stopSessionChecking()
    }
}

// Démarrer l'application
document.addEventListener('DOMContentLoaded', () => {
    new QuizApp();
});
