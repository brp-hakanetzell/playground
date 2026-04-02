const app = {
    npsScore: null,
    selectedAreas: new Set(),
    responses: JSON.parse(localStorage.getItem('nps_responses') || '[]'),

    init() {
        this.renderNpsButtons();
        this.setupChips();
    },

    // --- Navigation ---

    showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        const screen = document.getElementById(screenId);
        screen.classList.add('active');
        // Re-trigger animation
        screen.style.animation = 'none';
        screen.offsetHeight; // reflow
        screen.style.animation = '';
    },

    startSurvey() {
        this.showScreen('screen-nps');
    },

    goToFollowUp() {
        if (this.npsScore === null) return;

        const heading = document.getElementById('followup-heading');
        if (this.npsScore >= 9) {
            heading.textContent = "Awesome! What do you love most about our gym?";
        } else if (this.npsScore >= 7) {
            heading.textContent = "Thanks! What would make your experience even better?";
        } else {
            heading.textContent = "We're sorry to hear that. What can we improve?";
        }

        this.showScreen('screen-followup');
    },

    goToDetails() {
        this.showScreen('screen-details');
    },

    goBack(screenId) {
        this.showScreen(screenId);
    },

    // --- NPS Buttons ---

    renderNpsButtons() {
        const container = document.getElementById('nps-buttons');
        container.innerHTML = '';
        for (let i = 0; i <= 10; i++) {
            const btn = document.createElement('button');
            btn.className = 'score-btn';
            btn.textContent = i;
            btn.setAttribute('aria-label', `Score ${i}`);

            if (i <= 6) btn.classList.add('detractor-color');
            else if (i <= 8) btn.classList.add('passive-color');
            else btn.classList.add('promoter-color');

            btn.addEventListener('click', () => this.selectScore(i));
            container.appendChild(btn);
        }
    },

    selectScore(score) {
        this.npsScore = score;
        document.querySelectorAll('.score-btn').forEach(btn => btn.classList.remove('selected'));
        document.querySelectorAll('.score-btn')[score].classList.add('selected');
        document.getElementById('btn-nps-next').disabled = false;
    },

    // --- Chips ---

    setupChips() {
        document.querySelectorAll('.chip').forEach(chip => {
            chip.addEventListener('click', () => {
                chip.classList.toggle('selected');
                const value = chip.dataset.value;
                if (this.selectedAreas.has(value)) {
                    this.selectedAreas.delete(value);
                } else {
                    this.selectedAreas.add(value);
                }
            });
        });
    },

    // --- Submit ---

    submitSurvey() {
        const response = {
            id: Date.now(),
            score: this.npsScore,
            areas: [...this.selectedAreas],
            comment: document.getElementById('comment').value.trim(),
            name: document.getElementById('member-name').value.trim(),
            email: document.getElementById('member-email').value.trim(),
            membership: document.getElementById('membership-type').value,
            timestamp: new Date().toISOString()
        };

        this.responses.push(response);
        localStorage.setItem('nps_responses', JSON.stringify(this.responses));

        const msg = document.getElementById('thankyou-message');
        if (this.npsScore >= 9) {
            msg.textContent = "We're thrilled you love our gym! Your feedback helps us keep up the great work.";
        } else if (this.npsScore >= 7) {
            msg.textContent = "Thanks for your feedback! We'll use it to make your experience even better.";
        } else {
            msg.textContent = "We appreciate your honesty. Your feedback is valuable and we'll work hard to improve.";
        }

        this.showScreen('screen-thankyou');
    },

    // --- Reset ---

    reset() {
        this.npsScore = null;
        this.selectedAreas.clear();
        document.querySelectorAll('.score-btn').forEach(btn => btn.classList.remove('selected'));
        document.querySelectorAll('.chip').forEach(chip => chip.classList.remove('selected'));
        document.getElementById('btn-nps-next').disabled = true;
        document.getElementById('comment').value = '';
        document.getElementById('member-name').value = '';
        document.getElementById('member-email').value = '';
        document.getElementById('membership-type').value = '';
        this.showScreen('screen-welcome');
    },

    // --- Dashboard ---

    renderDashboard() {
        const data = this.responses;
        const total = data.length;

        document.getElementById('stat-responses').textContent = total;

        if (total === 0) {
            document.getElementById('stat-nps-score').textContent = '--';
            document.getElementById('stat-promoters').textContent = '0%';
            document.getElementById('stat-passives').textContent = '0%';
            document.getElementById('stat-detractors').textContent = '0%';
            document.getElementById('score-chart').innerHTML = '<p class="no-data">No responses yet</p>';
            document.getElementById('areas-chart').innerHTML = '<p class="no-data">No data yet</p>';
            document.getElementById('comments-list').innerHTML = '<p class="no-data">No comments yet</p>';
            return;
        }

        const promoters = data.filter(r => r.score >= 9).length;
        const passives = data.filter(r => r.score >= 7 && r.score <= 8).length;
        const detractors = data.filter(r => r.score <= 6).length;

        const npsScore = Math.round(((promoters - detractors) / total) * 100);
        document.getElementById('stat-nps-score').textContent = npsScore;
        document.getElementById('stat-promoters').textContent = Math.round((promoters / total) * 100) + '%';
        document.getElementById('stat-passives').textContent = Math.round((passives / total) * 100) + '%';
        document.getElementById('stat-detractors').textContent = Math.round((detractors / total) * 100) + '%';

        // Score distribution chart
        this.renderScoreChart(data);

        // Areas chart
        this.renderAreasChart(data);

        // Comments
        this.renderComments(data);
    },

    renderScoreChart(data) {
        const counts = Array(11).fill(0);
        data.forEach(r => counts[r.score]++);
        const max = Math.max(...counts, 1);

        const container = document.getElementById('score-chart');
        container.innerHTML = '';

        counts.forEach((count, i) => {
            const wrapper = document.createElement('div');
            wrapper.className = 'bar-wrapper';

            const countEl = document.createElement('span');
            countEl.className = 'bar-count';
            countEl.textContent = count || '';

            const bar = document.createElement('div');
            bar.className = 'bar';
            bar.style.height = `${(count / max) * 90}%`;

            if (i <= 6) bar.style.background = 'var(--danger)';
            else if (i <= 8) bar.style.background = 'var(--warning)';
            else bar.style.background = 'var(--success)';

            const label = document.createElement('span');
            label.className = 'bar-label';
            label.textContent = i;

            wrapper.append(countEl, bar, label);
            container.appendChild(wrapper);
        });
    },

    renderAreasChart(data) {
        const areaCounts = {};
        data.forEach(r => {
            (r.areas || []).forEach(a => {
                areaCounts[a] = (areaCounts[a] || 0) + 1;
            });
        });

        const sorted = Object.entries(areaCounts).sort((a, b) => b[1] - a[1]);
        const max = sorted.length > 0 ? sorted[0][1] : 1;

        const container = document.getElementById('areas-chart');
        container.innerHTML = '';

        if (sorted.length === 0) {
            container.innerHTML = '<p class="no-data">No area selections yet</p>';
            return;
        }

        const areaLabels = {
            equipment: 'Equipment',
            cleanliness: 'Cleanliness',
            classes: 'Classes',
            trainers: 'Trainers',
            hours: 'Hours',
            pricing: 'Pricing',
            atmosphere: 'Atmosphere',
            amenities: 'Amenities'
        };

        sorted.forEach(([area, count]) => {
            const row = document.createElement('div');
            row.className = 'h-bar-row';

            const label = document.createElement('span');
            label.className = 'h-bar-label';
            label.textContent = areaLabels[area] || area;

            const track = document.createElement('div');
            track.className = 'h-bar-track';

            const fill = document.createElement('div');
            fill.className = 'h-bar-fill';
            fill.style.width = `${(count / max) * 100}%`;
            fill.textContent = count;

            track.appendChild(fill);
            row.append(label, track);
            container.appendChild(row);
        });
    },

    renderComments(data) {
        const container = document.getElementById('comments-list');
        const withComments = data.filter(r => r.comment).reverse().slice(0, 10);

        if (withComments.length === 0) {
            container.innerHTML = '<p class="no-data">No comments yet</p>';
            return;
        }

        container.innerHTML = '';
        withComments.forEach(r => {
            const item = document.createElement('div');
            item.className = 'comment-item';

            const scoreColor = r.score >= 9 ? 'var(--success)' : r.score >= 7 ? '#f0932b' : 'var(--danger)';

            item.innerHTML = `
                <div class="comment-score" style="color: ${scoreColor}">Score: ${r.score}/10</div>
                <div class="comment-text">${this.escapeHtml(r.comment)}</div>
            `;
            container.appendChild(item);
        });
    },

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};

// Initialize and hook into dashboard navigation
document.addEventListener('DOMContentLoaded', () => {
    app.init();

    // Re-render dashboard each time it's shown
    const observer = new MutationObserver(() => {
        if (document.getElementById('screen-dashboard').classList.contains('active')) {
            app.renderDashboard();
        }
    });
    observer.observe(document.getElementById('screen-dashboard'), { attributes: true, attributeFilter: ['class'] });
});
