// === GESTION DES SESSIONS ET SOUISSIONS ===
class SessionManager {
    constructor() {
        this.urlParams = new URLSearchParams(window.location.search);
        this.startTime = this.urlParams.get('start');
        this.sessionCheckInterval = null;
    }

    getUserSubmissionKey(email) {
        return `submitted_${this.startTime}_${email.toLowerCase()}`;
    }

    hasAlreadySubmitted(email) {
        const key = this.getUserSubmissionKey(email);
        return localStorage.getItem(key) === 'true';
    }

    markAsSubmitted(email) {
        const key = this.getUserSubmissionKey(email);
        localStorage.setItem(key, 'true');
    }

    checkExistingSubmission() {
        const emailInput = document.getElementById('email');
        if (emailInput && this.startTime) {
            const email = emailInput.value.toLowerCase();
            if (email && this.hasAlreadySubmitted(email)) {
                this.showSubmissionBlocked();
                return true;
            }
        }
        return false;
    }

    showSubmissionBlocked() {
        document.getElementById('quizForm').innerHTML = 
            '<div class="submission-blocked">' +
            '<h3>✅ PARTICIPATION ENREGISTRÉE</h3>' +
            '<p>Votre quiz a été soumis avec succès.</p>' +
            '<p><strong>Merci pour votre participation !</strong></p>' +
            '</div>';
        
        document.getElementById('timer').textContent = 'MERCI !';
        document.getElementById('timer').style.background = '#4CAF50';
    }

     async checkSessionStatus() {
    try {
        const response = await fetch(`https://kelloucheaeh.app.n8n.cloud/webhook/session-check?start=${this.startTime}`);
        
        if (!response.ok) {
            // En cas d'erreur réseau, on ne fait RIEN (ne pas bloquer l'utilisateur)
            console.log('Erreur réseau temporaire - on ignore');
            return true; // ← IMPORTANT: Laisser passer en cas d'erreur
        }
        
        const result = await response.json();
        
        console.log('Vérification session:', result);
        
        if (!result.valid) {
            this.showSessionEnded();
            return false;
        }
        return true;
    } catch (error) {
        console.log('Erreur vérification session - on ignore:', error);
        // ⭐ IMPORTANT: En cas d'erreur, on LAISSE PASSER
        return true;
    }
}
    showSessionEnded() {
        document.getElementById('quizForm').innerHTML = 
            '<div class="session-ended">' +
            '<h3>🛑 SESSION TERMINÉE</h3>' +
            '<p>L\'administrateur a mis fin à la session.</p>' +
            '<p><strong>Les soumissions sont maintenant fermées.</strong></p>' +
            '</div>';
        
        document.getElementById('timer').textContent = 'SESSION TERMINÉE';
        document.getElementById('timer').style.background = '#ff4444';
        
        this.stopSessionChecking();
    }

    startSessionChecking() {
    if (this.startTime) {
        this.sessionCheckInterval = setInterval(async () => {
            const isActive = await this.checkSessionStatus();
            if (!isActive) {
                this.stopSessionChecking();
            }
        }, 30000); // Vérifier toutes les 30 secondes
    }
}

    stopSessionChecking() {
        if (this.sessionCheckInterval) {
            clearInterval(this.sessionCheckInterval);
        }
    }

}


