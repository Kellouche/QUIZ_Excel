// === GESTION DU TIMER ===
class TimerManager {
    constructor(startTime) {
        this.startTime = startTime;
        this.sessionInterval = null;
        this.timerElement = document.getElementById('timer');
        this.submitBtn = document.getElementById('submitBtn');
        this.quizForm = document.getElementById('quizForm');
    }

    startTimer() {
        if (!this.startTime) return;

        const sessionDuration = 30 * 60 * 1000;
        const endTime = parseInt(this.startTime) + sessionDuration;
        
        this.updateTimer(endTime);
        this.sessionInterval = setInterval(() => {
            this.updateTimer(endTime);
        }, 1000);
    }

    updateTimer(endTime) {
        const now = new Date().getTime();
        const timeLeft = endTime - now;
        
        if (timeLeft <= 0) {
            this.timerElement.textContent = '⏰ TEMPS ÉCOULÉ';
            this.timerElement.style.background = '#ff4444';
            this.submitBtn.disabled = true;
            this.submitBtn.textContent = 'Temps écoulé';
            
            const inputs = this.quizForm.querySelectorAll('input');
            inputs.forEach(input => input.disabled = true);
            
            this.stopTimer();
        } else {
            const minutes = Math.floor(timeLeft / 60000);
            const seconds = Math.floor((timeLeft % 60000) / 1000);
            this.timerElement.textContent = `⏰ ${minutes}:${seconds.toString().padStart(2, '0')}`;
            this.timerElement.style.background = minutes <= 5 ? '#ff9800' : '#4CAF50';
        }
    }

    stopTimer() {
        if (this.sessionInterval) {
            clearInterval(this.sessionInterval);
        }
    }
}