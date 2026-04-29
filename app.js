const EMOTIONS = {
    happy: { emoji: '😄', label: '행복해', class: 'bg-happy' },
    sad: { emoji: '😢', label: '슬퍼', class: 'bg-sad' },
    angry: { emoji: '😡', label: '화나', class: 'bg-angry' },
    tired: { emoji: '😴', label: '피곤해', class: 'bg-tired' },
    calm: { emoji: '😌', label: '평온해', class: 'bg-calm' }
};

let state = {
    currentUser: null,
    selectedEmotion: null,
    logs: JSON.parse(localStorage.getItem('emotionLogs')) || []
};

const root = document.getElementById('app-root');

function saveLogs() {
    localStorage.setItem('emotionLogs', JSON.stringify(state.logs));
}

const app = {
    init() {
        this.render();
    },

    render() {
        if (!state.currentUser) {
            this.showView('tpl-login');
        } else if (state.currentUser === 'student') {
            this.showView('tpl-student');
            this.initStudentView();
        } else if (state.currentUser === 'teacher') {
            this.showView('tpl-teacher');
            this.initTeacherView();
        }
    },

    showView(templateId) {
        const template = document.getElementById(templateId);
        root.innerHTML = '';
        root.appendChild(template.content.cloneNode(true));
    },

    login(role) {
        state.currentUser = role;
        state.selectedEmotion = null;
        this.render();
    },

    logout() {
        state.currentUser = null;
        this.render();
    },

    // --- Student ---
    initStudentView() {
        // 프로토타입: 이름은 '학생'으로 고정
        document.getElementById('student-name').textContent = '지민';
    },

    selectEmotion(emotionKey) {
        state.selectedEmotion = emotionKey;
        
        document.querySelectorAll('.emotion-card').forEach(card => {
            card.classList.remove('selected');
        });
        
        // CSS selector escaped quote just in case
        const targetCard = document.querySelector(`.emotion-card[onclick="app.selectEmotion('${emotionKey}')"]`);
        if (targetCard) {
            targetCard.classList.add('selected');
        }
    },

    submitEmotion() {
        if (!state.selectedEmotion) {
            alert('오늘의 감정을 선택해주세요!');
            return;
        }

        const note = document.getElementById('emotion-note').value;
        const newLog = {
            id: Date.now(),
            date: new Date().toISOString(),
            studentName: '지민', // 프로토타입용 하드코딩
            emotion: state.selectedEmotion,
            note: note
        };

        state.logs.unshift(newLog);
        saveLogs();

        alert('감정이 잘 기록되었어요! 훌륭한 하루 보내세요!');
        this.logout();
    },

    // --- Teacher ---
    initTeacherView() {
        // Create mock data if empty for demonstration purposes
        if(state.logs.length === 0) {
            this.createMockData();
        }
        
        this.updateDashboardStats();
        // Request animation frame ensures DOM is painted and Canvas is ready
        requestAnimationFrame(() => {
            this.renderCharts();
        });
        this.renderLogsTable();
    },

    createMockData() {
        const emotionsKeys = Object.keys(EMOTIONS);
        const names = ['지민', '민호', '수아', '동현', '서연'];
        
        for(let i=0; i<30; i++) {
            const d = new Date();
            d.setDate(d.getDate() - Math.floor(Math.random() * 7)); // past 7 days
            
            state.logs.push({
                id: Date.now() - i,
                date: d.toISOString(),
                studentName: names[Math.floor(Math.random() * names.length)],
                emotion: emotionsKeys[Math.floor(Math.random() * emotionsKeys.length)],
                note: '이것은 임시 생성된 테스트 데이터입니다.'
            });
        }
        // sort by date desc
        state.logs.sort((a,b) => new Date(b.date) - new Date(a.date));
        saveLogs();
    },

    updateDashboardStats() {
        const todayStr = new Date().toDateString();
        const todaysLogs = state.logs.filter(log => new Date(log.date).toDateString() === todayStr);
        
        document.getElementById('stat-total').textContent = todaysLogs.length;

        if (todaysLogs.length > 0) {
            const counts = {};
            todaysLogs.forEach(log => {
                counts[log.emotion] = (counts[log.emotion] || 0) + 1;
            });
            const topEmotion = Object.keys(counts).reduce((a, b) => counts[a] > counts[b] ? a : b);
            document.getElementById('stat-top-emotion').textContent = `${EMOTIONS[topEmotion].emoji} ${EMOTIONS[topEmotion].label}`;
        } else {
            document.getElementById('stat-top-emotion').textContent = '-';
        }
    },

    renderCharts() {
        const pieCanvas = document.getElementById('pieChart');
        const lineCanvas = document.getElementById('lineChart');
        if(!pieCanvas || !lineCanvas) return;

        const ctxPie = pieCanvas.getContext('2d');
        const ctxLine = lineCanvas.getContext('2d');

        // Prepare Pie Data
        const emotionCounts = { happy: 0, sad: 0, angry: 0, tired: 0, calm: 0 };
        state.logs.forEach(log => {
            if (emotionCounts[log.emotion] !== undefined) {
                emotionCounts[log.emotion]++;
            }
        });

        const isDarkMode = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        Chart.defaults.color = isDarkMode ? '#a0aec0' : '#718096';

        new Chart(ctxPie, {
            type: 'doughnut',
            data: {
                labels: Object.values(EMOTIONS).map(e => e.label),
                datasets: [{
                    data: Object.values(emotionCounts),
                    backgroundColor: ['#ecc94b', '#4299e1', '#f56565', '#9f7aea', '#48bb78'],
                    borderWidth: 0,
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'right' }
                },
                cutout: '60%'
            }
        });

        // Prepare Line Data (Last 7 days)
        const last7Days = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            last7Days.push(d.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' }));
        }

        const dailyCounts = last7Days.map(dateStr => {
            return state.logs.filter(log => {
                return new Date(log.date).toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' }) === dateStr;
            }).length;
        });

        new Chart(ctxLine, {
            type: 'line',
            data: {
                labels: last7Days,
                datasets: [{
                    label: '감정 기록 수',
                    data: dailyCounts,
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.2)',
                    tension: 0.4,
                    fill: true,
                    pointBackgroundColor: '#667eea',
                    pointRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { 
                        beginAtZero: true, 
                        ticks: { stepSize: 1 },
                        grid: { color: isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }
                    },
                    x: {
                        grid: { display: false }
                    }
                },
                plugins: {
                    legend: { display: false }
                }
            }
        });
    },

    renderLogsTable() {
        const tbody = document.getElementById('logs-tbody');
        if(!tbody) return;
        
        tbody.innerHTML = '';

        if (state.logs.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" style="text-align: center; padding: 20px;">아직 기록된 데이터가 없습니다.</td></tr>';
            return;
        }

        const recentLogs = state.logs.slice(0, 10);
        
        recentLogs.forEach(log => {
            const dateStr = new Date(log.date).toLocaleString('ko-KR', {
                month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit'
            });
            const emotionData = EMOTIONS[log.emotion];
            
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${dateStr}</td>
                <td>${log.studentName}</td>
                <td>
                    <span class="emotion-badge ${emotionData.class}">
                        ${emotionData.emoji} ${emotionData.label}
                    </span>
                </td>
                <td style="max-width: 200px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                    ${log.note || '-'}
                </td>
            `;
            tbody.appendChild(tr);
        });
    }
};

document.addEventListener('DOMContentLoaded', () => {
    app.init();
});
