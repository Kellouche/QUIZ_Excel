// === APPLICATION MINIMALE ===
class QuizApp {
    constructor() {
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
        // ⭐ JUSTE la soumission basique
        document.getElementById('quizForm')?.addEventListener('submit', (e) => {
            console.log('📤 Formulaire soumis normalement');
            // Laisser le navigateur envoyer le formulaire normalement
        });
    }

    initializeApp() {
        // ⭐ JUSTE la date du footer
        const now = new Date();
        const dateStr = now.toLocaleDateString('fr-FR');
        const timeStr = now.toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'});
        document.getElementById('footerNote').textContent = 
            'Formation Data Analyst - Dr Abdelhakim Kelloure - ' + dateStr + ' à ' + timeStr;
        
        // ⭐ Afficher le quiz directement si session
        const urlParams = new URLSearchParams(window.location.search);
        const startTime = urlParams.get('start');
        
        if (!startTime) {
            document.getElementById('waitingScreen').style.display = 'flex';
            document.body.style.overflow = 'hidden';
        } else {
            document.getElementById('waitingScreen').style.display = 'none';
            document.body.style.overflow = 'auto';
        }
    }
}

// Démarrer l'application
document.addEventListener('DOMContentLoaded', () => {
    new QuizApp();
});
