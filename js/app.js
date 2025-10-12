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
    
    if (!email) {
        alert('❌ Veuillez saisir votre email');
        e.preventDefault();
        return false;
    }
    
    // Vérifier si déjà soumis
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
    
    // ⭐ LAISSER LE FORMULAIRE S'ENVOYER NORMALEMENT
    // Le navigateur gère lui-même l'envoi POST vers n8n
    
    // Marquer comme soumis IMMÉDIATEMENT
    this.sessionManager.markAsSubmitted(email);
    
    // Afficher le message de confirmation
    this.sessionManager.showSubmissionBlocked();
    
    // ⭐ EMPÊCHER L'ENVOI POUR GARDER LE MESSAGE AFFICHÉ
    e.preventDefault();
    
    // ⭐ ENVOYER MANUELLEMENT EN ARRIÈRE-PLAN
    setTimeout(() => {
        // Créer une soumission cachée
        const tempForm = document.createElement('form');
        tempForm.action = document.getElementById('quizForm').action;
        tempForm.method = 'POST';
        tempForm.style.display = 'none';
        
        // Copier toutes les données
        const originalForm = document.getElementById('quizForm');
        const inputs = originalForm.querySelectorAll('input, select, textarea');
        
        inputs.forEach(input => {
            if (input.name && input.value) {
                const hiddenInput = document.createElement('input');
                hiddenInput.type = 'hidden';
                hiddenInput.name = input.name;
                hiddenInput.value = input.value;
                tempForm.appendChild(hiddenInput);
            }
        });
        
        // Ajouter au body et soumettre
        document.body.appendChild(tempForm);
        tempForm.submit();
        document.body.removeChild(tempForm);
    }, 1000);
    
    return false;
}
 async submitDataManually() {
    try {
        const form = document.getElementById('quizForm');
        const formData = new FormData(form);
        
        // ⭐ SOLUTION RADICALE : Mode no-cors
        // On envoie mais on ne peut pas vérifier la réponse
        await fetch(form.action, {
            method: 'POST',
            body: formData,
            mode: 'no-cors', // ← Mode no-cors
            credentials: 'omit'
        });
        
        console.log('📤 Données envoyées (mode no-cors)');
        
        // ⭐ EN PARALLÈLE : Sauvegarder localement
        this.backupToLocalStorage(formData);
        
        return true; // On suppose que ça a marché
        
    } catch (error) {
        console.error('❌ Erreur envoi:', error);
        
        // ⭐ SAUVEGARDE DE SECOURS
        this.backupToLocalStorage(new FormData(document.getElementById('quizForm')));
        
        return false;
    }
}

backupToLocalStorage(formData) {
    try {
        const data = {};
        for (let [key, value] of formData.entries()) {
            data[key] = value;
        }
        
        data.timestamp = new Date().toISOString();
        data.backup = true;
        
        // Sauvegarder dans localStorage
        const backupKey = `quiz_backup_${Date.now()}`;
        localStorage.setItem(backupKey, JSON.stringify(data));
        
        console.log('💾 Sauvegarde locale:', backupKey);
    } catch (error) {
        console.error('❌ Erreur sauvegarde:', error);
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



