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
        
        // VÉRIFICATION IMMÉDIATE AU CHARGEMENT
        const shouldBlock = this.checkAndDisplaySubmissionStatus();
        
        if (shouldBlock) {
            // Si l'utilisateur a déjà soumis, on arrête ici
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
        // Vérifier si on vient de soumettre (paramètre URL)
        const submittedParam = this.sessionManager.urlParams.get('submitted');
        const emailInput = document.getElementById('email');
        
        // RÉINITIALISER LE BOUTON
        this.resetSubmitButton();
        
        // Cas 1: Paramètre submitted=true dans l'URL
        if (submittedParam === 'true') {
            this.sessionManager.showSubmissionBlocked();
            return true;
        }
        
        // Cas 2: Email déjà présent et déjà soumis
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
            // RÉINITIALISER LE BOUTON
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
        
        // Vérification session à la soumission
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
        
        // ⭐ MARQUER COMME SOUMIS ET AFFICHER LE MESSAGE IMMÉDIATEMENT
        this.sessionManager.markAsSubmitted(email);
        this.sessionManager.showSubmissionBlocked();
        
        // ⭐ EMPÊCHER L'ENVOI NORMAL DU FORMULAIRE
        e.preventDefault();
        
        // ⭐ ENVOYER LES DONNÉES MANUELLEMENT
        const success = await this.submitDataManually();
        
        if (success) {
            console.log('✅ Quiz soumis avec succès !');
        } else {
            console.error('❌ Erreur lors de la soumission');
            // Optionnel: Afficher un message d'erreur à l'utilisateur
        }
        
        return false;
    }

    async submitDataManually() {
        try {
            const form = document.getElementById('quizForm');
            const formData = new FormData(form);
            
            // Convertir FormData en objet simple
            const data = {};
            for (let [key, value] of formData.entries()) {
                data[key] = value;
            }
            
            // Ajouter un timestamp
            data.timestamp = new Date().toISOString();
            data.submissionType = 'manual';
            
            console.log('📤 Envoi des données:', data);
            
            const response = await fetch(form.action, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data)
            });
            
            if (response.ok) {
                console.log('✅ Données envoyées avec succès vers n8n');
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
