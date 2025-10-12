// === APPLICATION PRINCIPALE SIMPLIFIÉE ===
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
    }

    initializeApp() {
        this.updateFooterDate();
        
        // Vérifier les soumissions existantes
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
        if (!this.sessionManager.validateSession()) {
            e.preventDefault();
            return false;
        }
        
        // ⭐ MARQUER COMME SOUMIS AVANT L'ENVOI
        this.sessionManager.markAsSubmitted(email);
        
        // ⭐ AFFICHER LE MESSAGE IMMÉDIATEMENT
        this.sessionManager.showSubmissionBlocked();
        
        // ⭐ EMPÊCHER L'ENVOI NORMAL POUR GARDER LE MESSAGE
        e.preventDefault();
        
        // ⭐ ENVOYER LES DONNÉES VIA FORMULAIRE CACHÉ
        this.submitViaHiddenForm();
        
        return false;
    }

    submitViaHiddenForm() {
    // Créer un iframe pour l'envoi
    const iframe = document.createElement('iframe');
    iframe.name = 'hiddenSubmitFrame';
    iframe.style.display = 'none';
    document.body.appendChild(iframe);
    
    // Créer le formulaire
    const tempForm = document.createElement('form');
    tempForm.action = 'https://script.google.com/macros/s/AKfycbyURRu0V9PDTH5AhNj_3TLWptFuXxp39O_qNplqXYK-Wni4V8sgmnAd-AMuVezd-d_YXQ/exec';
    tempForm.method = 'POST';
    tempForm.target = 'hiddenSubmitFrame'; // Utiliser l'iframe
    tempForm.style.display = 'none';
    
    // Copier les données
    const originalForm = document.getElementById('quizForm');
    const allInputs = originalForm.querySelectorAll('input, select, textarea');
    
    allInputs.forEach(input => {
        if (input.name && (input.value || input.checked)) {
            const value = input.type === 'radio' && input.checked ? input.value : input.value;
            const hiddenInput = document.createElement('input');
            hiddenInput.type = 'hidden';
            hiddenInput.name = input.name;
            hiddenInput.value = value;
            tempForm.appendChild(hiddenInput);
        }
    });
    
    // Ajouter et soumettre
    document.body.appendChild(tempForm);
    tempForm.submit();
    
    // Nettoyer après 5 secondes
    setTimeout(() => {
        if (document.body.contains(tempForm)) document.body.removeChild(tempForm);
        if (document.body.contains(iframe)) document.body.removeChild(iframe);
    }, 5000);
}
    
    updateFooterDate() {
        const now = new Date();
        const dateStr = now.toLocaleDateString('fr-FR');
        const timeStr = now.toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'});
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

// Démarrer l'application
document.addEventListener('DOMContentLoaded', () => {
    new QuizApp();
});

