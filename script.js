// --- 1. SYSTEM CLOCK & DESK LAMP THEME SWITCH ---
setInterval(() => {
    const timeDisplay = document.getElementById('system-clock');
    if(timeDisplay) timeDisplay.innerHTML = `<i class="fa-regular fa-clock"></i> ${new Date().toLocaleTimeString()}`;
}, 1000);

document.getElementById('lamp-toggle').addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const targetTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', targetTheme);
    addTerminalLog(`Desk Lamp triggered. Ambient switched to [${targetTheme.toUpperCase()} MODE].`);
});

document.getElementById('fullscreen-btn').addEventListener('click', () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(e => console.error(e));
    else document.exitFullscreen();
});

const adContainer = document.getElementById('dynamic-ad');
document.getElementById('ad-fullscreen-btn').addEventListener('click', () => {
    if (!document.fullscreenElement) adContainer.requestFullscreen().catch(e => console.error(e));
    else document.exitFullscreen();
});

let isAdMuted = false;
const adMuteBtn = document.getElementById('ad-mute-btn');
adMuteBtn.addEventListener('click', () => {
    isAdMuted = !isAdMuted;
    adMuteBtn.innerHTML = isAdMuted ? '<i class="fa-solid fa-volume-xmark"></i>' : '<i class="fa-solid fa-volume-high"></i>';
    document.getElementById('ad-vid-1').muted = isAdMuted;
    document.getElementById('ad-vid-2').muted = isAdMuted;
    if (secondaryDisplayWindow && !secondaryDisplayWindow.closed) {
        const popoutVid = secondaryDisplayWindow.document.querySelector('video');
        if (popoutVid) popoutVid.muted = isAdMuted;
    }
    addTerminalLog(`Ad Audio system set to [${isAdMuted ? 'MUTED' : 'UNMUTED'}].`);
});

let secondaryDisplayWindow = null;
document.getElementById('ad-popout-btn').addEventListener('click', () => {
    secondaryDisplayWindow = window.open("", "SecondaryAdDisplay", "width=800,height=600");
    if (secondaryDisplayWindow) {
        secondaryDisplayWindow.document.write(`
            <html><head><title>AI Smart Ad System - Dedicated Ad Display</title><style>body{margin:0;background:#000;display:flex;justify-content:center;align-items:center;height:100vh;overflow:hidden;} img,video{width:100%;height:100%;object-fit:cover;}</style></head>
            <body><div id="display-target"></div></body></html>
        `);
        addTerminalLog("Secondary dedicated display screen connected and synced.");
    }
});

// --- 2. CAMERA ENGINE WITH FRONT/REAR TOGGLE ---
const video = document.getElementById('webcam');
const statusIndicator = document.getElementById('status-indicator');
let currentFacingMode = "user"; 
let activeStream = null;

function startVideo(facingMode = "user") {
    if (activeStream) activeStream.getTracks().forEach(track => track.stop());
    navigator.mediaDevices.getUserMedia({ video: { facingMode: facingMode }, audio: false })
    .then(stream => {
        activeStream = stream;
        video.srcObject = stream;
        video.onloadedmetadata = () => { video.play().catch(e => console.error(e)); };
        document.getElementById('status-text').innerText = 'AI ACTIVE';
        document.getElementById('status-text').style.color = '#10b981';
        document.getElementById('cam-mode-text').innerText = facingMode === "user" ? "Front" : "Rear";
        addTerminalLog(`Camera connected [Mode: ${facingMode.toUpperCase()}].`);
        startAdEngine();
    }).catch(err => {
        document.getElementById('status-text').innerText = 'CAMERA BLOCKED';
        document.getElementById('status-text').style.color = '#ef4444';
        addTerminalLog(`ERROR: Camera access rejected. Reason: ${err.message}`, true);
        addTerminalLog(`FIX: Run project via Local Server (Live Server) and Allow Camera permissions.`, true);
    });
}

document.getElementById('switch-camera-btn').addEventListener('click', () => {
    currentFacingMode = currentFacingMode === "user" ? "environment" : "user";
    addTerminalLog(`Switching optic sensor facing mode...`);
    startVideo(currentFacingMode);
});

// --- 3. MULTI-CATEGORY MEDIA ENGINE SETUP ---
const AD_COUNTS = { man: { photos: 15, videos: 12 }, woman: { photos: 15, videos: 12 }, child: { photos: 10, videos: 4 }, generic: { photos: 15, videos: 12 } };
function buildAdList(prefix, counts) {
    let list = []; let maxCount = Math.max(counts.photos, counts.videos);
    for (let i = 0; i < maxCount; i++) {
        list.push({ type: 'image', src: `ads/${prefix}${(i % counts.photos) + 1}.jpg` });
        list.push({ type: 'video', src: `ads/${prefix}${(i % counts.videos) + 1}.mp4` });
    }
    return list;
}
const AD_DATABASE = { male: buildAdList('man', AD_COUNTS.man), female: buildAdList('woman', AD_COUNTS.woman), child: buildAdList('child', AD_COUNTS.child), generic: buildAdList('generic', AD_COUNTS.generic) };

let currentMediaType = 'mixed', currentDemographic = 'generic', playlistPointers = { male: 0, female: 0, child: 0, generic: 0 };
const mediaTabs = document.querySelectorAll('.media-tab');
mediaTabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
        mediaTabs.forEach(t => t.classList.remove('active')); e.currentTarget.classList.add('active');
        currentMediaType = e.currentTarget.getAttribute('data-type');
        addTerminalLog(`Operator restricted Media Feed to [${currentMediaType.toUpperCase()} ONLY].`);
        displayNextMediaItem(); 
    });
});

const adImg1 = document.getElementById('ad-img-1'), adImg2 = document.getElementById('ad-img-2');
const adVid1 = document.getElementById('ad-vid-1'), adVid2 = document.getElementById('ad-vid-2');
let activeLayer = 1, adTimer = null;

function displayNextMediaItem() {
    clearTimeout(adTimer);
    const fullList = AD_DATABASE[currentDemographic] || AD_DATABASE.generic;
    let filteredList = currentMediaType === 'mixed' ? fullList : fullList.filter(item => item.type === currentMediaType);
    if (filteredList.length === 0) return;
    let idx = playlistPointers[currentDemographic] || 0; if (idx >= filteredList.length) idx = 0; 
    const media = filteredList[idx]; playlistPointers[currentDemographic] = (idx + 1) % filteredList.length;

    document.getElementById('ad-overlay').style.opacity = '0';
    adContainer.className = `ad-container ad-${currentDemographic}`;
    const isVideo = media.type === 'video', muteTag = isAdMuted ? 'muted' : '';

    if (secondaryDisplayWindow && !secondaryDisplayWindow.closed) {
        const tgt = secondaryDisplayWindow.document.getElementById('display-target');
        if (tgt) tgt.innerHTML = isVideo ? `<video src="${media.src}" autoplay ${muteTag} playsinline style="width:100vw;height:100vh;object-fit:cover;"></video>` : `<img src="${media.src}" style="width:100vw;height:100vh;object-fit:cover;">`;
    }

    if (activeLayer === 1) {
        if (isVideo) { 
            adVid2.src = media.src; adVid2.muted = isAdMuted; adVid2.onended = displayNextMediaItem; 
            adVid2.onerror = displayNextMediaItem; adVid2.play().catch(() => displayNextMediaItem()); 
            adVid2.style.opacity = '1'; adImg2.style.opacity = '0'; 
        } else { 
            adVid2.pause(); adImg2.src = media.src; adImg2.style.opacity = '1'; adVid2.style.opacity = '0'; 
            adTimer = setTimeout(displayNextMediaItem, 4000); 
        }
        setTimeout(() => { adVid1.style.opacity = '0'; adImg1.style.opacity = '0'; adVid1.pause(); }, 800);
        activeLayer = 2;
    } else {
        if (isVideo) { 
            adVid1.src = media.src; adVid1.muted = isAdMuted; adVid1.onended = displayNextMediaItem; 
            adVid1.onerror = displayNextMediaItem; adVid1.play().catch(() => displayNextMediaItem()); 
            adVid1.style.opacity = '1'; adImg1.style.opacity = '0'; 
        } else { 
            adVid1.pause(); adImg1.src = media.src; adImg1.style.opacity = '1'; adVid1.style.opacity = '0'; 
            adTimer = setTimeout(displayNextMediaItem, 4000); 
        }
        setTimeout(() => { adVid2.style.opacity = '0'; adImg2.style.opacity = '0'; adVid2.pause(); }, 800);
        activeLayer = 1;
    }
}
function startAdEngine() { displayNextMediaItem(); }

// --- 4. TERMINAL TELEMETRY LOGGER ---
const terminalBody = document.getElementById('terminal-log');
function addTerminalLog(message, isError = false) {
    const p = document.createElement('p'); p.className = 'log-entry'; if (isError) p.style.color = '#ef4444';
    p.innerHTML = `<span class="time">[${new Date().toLocaleTimeString()}]</span> ${message}`;
    if(terminalBody) { terminalBody.appendChild(p); terminalBody.scrollTop = terminalBody.scrollHeight; }
}
document.getElementById('export-log-btn').addEventListener('click', () => alert("Session Telemetry Exported to Local Storage."));

// --- 5. AI ENGINE WARM-UP & AUTHENTICATION ---
const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/';
Promise.all([ faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL), faceapi.nets.ageGenderNet.loadFromUri(MODEL_URL) ]).then(async () => {
    addTerminalLog("Face API Neural Weights Loaded. Compiling shaders...");
    try {
        const dummyCanvas = document.createElement('canvas'); dummyCanvas.width = 416; dummyCanvas.height = 416;
        const dummyCtx = dummyCanvas.getContext('2d'); dummyCtx.fillStyle = 'black'; dummyCtx.fillRect(0, 0, 416, 416);
        
        // CALIBRATED FOR CLOSE-UP SENSITIVITY: inputSize increased to 512, scoreThreshold down to 0.5
        const detectorOptions = new faceapi.TinyFaceDetectorOptions({ inputSize: 512, scoreThreshold: 0.5 });
        await faceapi.detectAllFaces(dummyCanvas, detectorOptions).withAgeAndGender();
        addTerminalLog("AI Shaders compiled. Engine is warm.");
    } catch(e) { console.warn("Warm-up skipped or failed:", e); }
    const btn = document.getElementById('login-btn'); btn.disabled = false; 
    btn.innerHTML = "<i class='fa-solid fa-unlock'></i> AUTHENTICATE SYSTEM"; btn.style.backgroundColor = "#10b981";
    addTerminalLog("System ready for deployment.");
});

function typeWriter(text, elementId, speed = 25) {
    const el = document.getElementById(elementId); el.innerHTML = ""; let i = 0;
    function type() { if (i < text.length) { el.innerHTML += text.charAt(i); i++; setTimeout(type, speed); } } type();
}

document.getElementById('login-btn').addEventListener('click', () => {
    const op = document.getElementById('username').value.trim() || 'Rajat Karmakar';
    document.getElementById('login-screen').style.opacity = '0';
    setTimeout(() => {
        document.getElementById('login-screen').style.display = 'none';
        document.getElementById('welcome-modal').style.display = 'flex';
        typeWriter("The AI Smart Ad System captures live edge vision feeds, classifies audience demographics (Men, Women, Children) in real-time, and targets specialized advertisement queues securely.", "typewriter-desc", 20);
        addTerminalLog(`Operator [${op}] authentication approved.`);
    }, 500);
});

document.getElementById('launch-dash-btn').addEventListener('click', () => {
    document.getElementById('welcome-modal').style.opacity = '0';
    setTimeout(() => { document.getElementById('welcome-modal').style.display = 'none'; startVideo(currentFacingMode); }, 400);
});

// --- 6. REAL-TIME AI DEMOGRAPHIC DETECTION LOOP ---
let previousSum = -1;
let sessionStats = { day: { total: 0, men: 0, women: 0, children: 0 }, night: { total: 0, men: 0, women: 0, children: 0 } };
let prevDetectedCount = { men: 0, women: 0, children: 0 };
let currentViewMode = 'day'; 
let liveCounts = { total: 0, men: 0, women: 0, children: 0 };

function updateDayNightUI() {
    if (!document.getElementById('box2-total')) return;
    const stats = sessionStats[currentViewMode];
    
    document.getElementById('box2-total').innerText = stats.total;
    const menPct = stats.total > 0 ? Math.round((stats.men / stats.total) * 100) : 0;
    const womenPct = stats.total > 0 ? Math.round((stats.women / stats.total) * 100) : 0;
    const childPct = stats.total > 0 ? Math.round((stats.children / stats.total) * 100) : 0;
    
    document.getElementById('box2-men').innerText = `${stats.men} (${menPct}%)`;
    document.getElementById('box2-women').innerText = `${stats.women} (${womenPct}%)`;
    document.getElementById('box2-children').innerText = `${stats.children} (${childPct}%)`;
    
    const maxSession = Math.max(stats.men, stats.women, stats.children);
    let domEl = document.getElementById('box2-dominant');
    if (stats.total === 0 || maxSession === 0) { domEl.innerText = "None"; domEl.style.color = "#94a3b8"; } 
    else if (stats.children === maxSession) { domEl.innerText = "Children"; domEl.style.color = "#10b981"; } 
    else if (stats.women === maxSession) { domEl.innerText = "Women"; domEl.style.color = "#ec4899"; } 
    else { domEl.innerText = "Men"; domEl.style.color = "#3b82f6"; }
}

video.addEventListener('play', () => {
    const canvas = faceapi.createCanvasFromMedia(video); 
    document.getElementById('video-container').append(canvas);
    const displaySize = { width: video.clientWidth, height: video.clientHeight }; 
    faceapi.matchDimensions(canvas, displaySize);
    
    // CALIBRATED FOR CLOSE-UP SENSITIVITY: inputSize increased to 512, scoreThreshold down to 0.5
    const detectorOptions = new faceapi.TinyFaceDetectorOptions({ inputSize: 512, scoreThreshold: 0.5 });

    async function detectFaces() {
        if (video.paused || video.ended) return;
        
        try {
            const detections = await faceapi.detectAllFaces(video, detectorOptions).withAgeAndGender();
            const resized = faceapi.resizeResults(detections, displaySize);
            canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);

            let maleCount = 0, femaleCount = 0, childCount = 0;
            resized.forEach(d => {
                const conf = Math.round(d.detection.score * 100); 
                let label = d.gender.toUpperCase(), boxCol = d.gender === 'male' ? '#3b82f6' : '#ec4899';
                if (d.age < 16) { childCount++; label = 'CHILD'; boxCol = '#10b981'; } else { if (d.gender === 'male') maleCount++; else femaleCount++; }
                new faceapi.draw.DrawBox(d.detection.box, { label: `${label} (${conf}%)`, boxColor: boxCol, drawLabelOptions: { fontSize: 14, fontColor: '#ffffff' } }).draw(canvas);
            });

            liveCounts.total = maleCount + femaleCount + childCount;
            liveCounts.men = maleCount;
            liveCounts.women = femaleCount;
            liveCounts.children = childCount;

            const currentHour = new Date().getHours();
            const timeShift = (currentHour >= 6 && currentHour < 18) ? 'day' : 'night';

            if (maleCount > prevDetectedCount.men) sessionStats[timeShift].men += (maleCount - prevDetectedCount.men);
            if (femaleCount > prevDetectedCount.women) sessionStats[timeShift].women += (femaleCount - prevDetectedCount.women);
            if (childCount > prevDetectedCount.children) sessionStats[timeShift].children += (childCount - prevDetectedCount.children);
            
            sessionStats[timeShift].total = sessionStats[timeShift].men + sessionStats[timeShift].women + sessionStats[timeShift].children;
            prevDetectedCount.men = maleCount; prevDetectedCount.women = femaleCount; prevDetectedCount.children = childCount;
            
            updateDayNightUI();

            const total = liveCounts.total;
            if (total !== previousSum) {
                document.getElementById('total-count').innerText = total; document.getElementById('male-count').innerText = maleCount;
                document.getElementById('female-count').innerText = femaleCount; document.getElementById('child-count').innerText = childCount;
                if (total > 0 || previousSum > 0) { window.genderChart.data.datasets[0].data = [maleCount, femaleCount, childCount]; window.genderChart.update(); }

                const majEl = document.getElementById('majority-gender'), max = Math.max(maleCount, femaleCount, childCount);
                if (max === 0) { currentDemographic = 'generic'; majEl.innerText = 'No Target'; majEl.style.color = '#94a3b8'; }
                else if (childCount === max) { currentDemographic = 'child'; majEl.innerText = 'Children'; majEl.style.color = '#10b981'; }
                else if (femaleCount === max) { currentDemographic = 'female'; majEl.innerText = 'Women'; majEl.style.color = '#ec4899'; }
                else { currentDemographic = 'male'; majEl.innerText = 'Men'; majEl.style.color = '#3b82f6'; }

                if (total > 0) {
                    const tbody = document.getElementById('history-tbody'); if (tbody.querySelector('.empty-row')) tbody.innerHTML = '';
                    const row = document.createElement('tr'); row.innerHTML = `<td style="color:#94a3b8;font-weight:600;">${new Date().toLocaleTimeString()}</td><td style="font-weight:700;">${total}</td><td style="color:#3b82f6;">${maleCount}</td><td style="color:#ec4899;">${femaleCount}</td><td style="color:#10b981;">${childCount}</td>`;
                    tbody.insertBefore(row, tbody.firstChild); if (tbody.children.length > 40) tbody.removeChild(tbody.lastChild);
                }
                previousSum = total;
            }
        } catch (err) { console.error(err); }
        setTimeout(detectFaces, 250); 
    }
    detectFaces();
});

// --- 7. UI INITIALIZATIONS (Charts, Toggles, Brightness) ---
window.addEventListener('DOMContentLoaded', () => {
    
    // Doughnut Chart
    const ctxGender = document.getElementById('genderChart').getContext('2d');
    window.genderChart = new Chart(ctxGender, { type: 'doughnut', data: { labels: ['Men', 'Women', 'Children'], datasets: [{ data: [0,0,0], backgroundColor: ['#3b82f6', '#ec4899', '#10b981'], borderWidth: 0 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8' } } }, cutout: '72%' } });

    // Timeline Chart
    const ctxTime = document.getElementById('trafficTimelineChart');
    if (ctxTime) {
        window.trafficChart = new Chart(ctxTime.getContext('2d'), {
            type: 'line',
            data: {
                labels: [],
                datasets: [
                    { label: 'Total Viewers', data: [], borderColor: '#94a3b8', backgroundColor: 'rgba(148, 163, 184, 0.15)', borderWidth: 2, fill: true, tension: 0.3, pointRadius: 1 },
                    { label: 'Men', data: [], borderColor: '#3b82f6', borderWidth: 2, tension: 0.3, pointRadius: 1 },
                    { label: 'Women', data: [], borderColor: '#ec4899', borderWidth: 2, tension: 0.3, pointRadius: 1 },
                    { label: 'Children', data: [], borderColor: '#10b981', borderWidth: 2, tension: 0.3, pointRadius: 1 }
                ]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { display: true, position: 'bottom', labels: { color: '#cbd5e1', font: { size: 10 } } } },
                scales: {
                    x: { ticks: { color: '#64748b', font: { size: 9 } }, grid: { color: '#1e293b' } },
                    y: { ticks: { color: '#64748b', font: { size: 9 }, stepSize: 1 }, grid: { color: '#1e293b' }, beginAtZero: true }
                }
            }
        });
    }

    // Day/Night Toggle Buttons
    const btnDay = document.getElementById('btn-day-view');
    const btnNight = document.getElementById('btn-night-view');
    
    if (btnDay && btnNight) {
        btnDay.addEventListener('click', (e) => {
            currentViewMode = 'day';
            e.target.style.background = '#3b82f6'; e.target.style.color = 'white'; e.target.style.border = 'none';
            btnNight.style.background = 'transparent'; btnNight.style.color = '#94a3b8'; btnNight.style.border = '1px solid #334155';
            updateDayNightUI();
        });

        btnNight.addEventListener('click', (e) => {
            currentViewMode = 'night';
            e.target.style.background = '#6366f1'; e.target.style.color = 'white'; e.target.style.border = 'none';
            btnDay.style.background = 'transparent'; btnDay.style.color = '#94a3b8'; btnDay.style.border = '1px solid #334155';
            updateDayNightUI();
        });
    }

    // Brightness Slider
    const brightnessSlider = document.getElementById('global-brightness-slider');
    if (brightnessSlider) {
        const screenOverlay = document.createElement('div');
        screenOverlay.style.position = 'fixed';
        screenOverlay.style.top = '0';
        screenOverlay.style.left = '0';
        screenOverlay.style.width = '100vw';
        screenOverlay.style.height = '100vh';
        screenOverlay.style.pointerEvents = 'none'; 
        screenOverlay.style.zIndex = '999999'; 
        document.body.appendChild(screenOverlay);

        brightnessSlider.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            if (val < 1) {
                screenOverlay.style.backgroundColor = `rgba(0, 0, 0, ${1 - val})`;
            } else if (val > 1) {
                screenOverlay.style.backgroundColor = `rgba(255, 255, 255, ${(val - 1) * 0.3})`;
            } else {
                screenOverlay.style.backgroundColor = 'transparent';
            }
            document.getElementById('brightness-percentage').innerText = `${Math.round(val * 100)}%`;
        });
    }
});

// --- 8. LIVE TRAFFIC GRAPH UPDATER ---
setInterval(() => {
    if (window.trafficChart && activeStream) {
        const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const chart = window.trafficChart;
        
        chart.data.labels.push(now);
        chart.data.datasets[0].data.push(liveCounts.total);
        chart.data.datasets[1].data.push(liveCounts.men);
        chart.data.datasets[2].data.push(liveCounts.women);
        chart.data.datasets[3].data.push(liveCounts.children);

        if(chart.data.labels.length > 100) {
            chart.data.labels.shift();
            chart.data.datasets.forEach(d => d.data.shift());
        }
        chart.update('none'); 
    }
}, 10000);

// --- 9. ADVANCED LOCAL VOICE ASSISTANT ---
const startVoiceBtn = document.getElementById('start-voice-btn');
const stopVoiceBtn = document.getElementById('stop-voice-btn');
const voiceStatus = document.getElementById('voice-status');

// Manually Stop Audio
if (stopVoiceBtn) {
    stopVoiceBtn.addEventListener('click', () => {
        window.speechSynthesis.cancel();
        voiceStatus.innerText = "Audio Stopped Manually.";
        voiceStatus.style.color = "#ef4444";
    });
}

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

if (SpeechRecognition && startVoiceBtn) {
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US'; 

    startVoiceBtn.addEventListener('click', () => {
        recognition.start();
        voiceStatus.innerText = "Listening...";
        voiceStatus.style.color = "#10b981"; 
    });

    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript.toLowerCase();
        voiceStatus.innerText = `You said: "${transcript}"`;
        voiceStatus.style.color = "#3b82f6"; 

        let replyText = "";
        const slider = document.getElementById('global-brightness-slider');
        let currentBright = parseFloat(slider.value);
        
        // 1. Stop Speaking
        if (transcript.includes("stop speaking") || transcript.includes("stop audio")) {
            window.speechSynthesis.cancel();
            replyText = ""; // No reply, just keep quiet
        }
        // 2. People Count
        else if (transcript.includes("how many people") || transcript.includes("count") || transcript.includes("detected")) {
            const total = document.getElementById('total-count').innerText;
            replyText = `Currently, ${total} people are detected by the system.`;
        } 
        // 3. UI Themes (Dark/Light)
        else if (transcript.includes("dark mode")) {
            document.documentElement.setAttribute('data-theme', 'dark');
            replyText = "System UI switched to dark mode.";
        } 
        else if (transcript.includes("light mode") || transcript.includes("white mode")) {
            document.documentElement.setAttribute('data-theme', 'light');
            replyText = "System UI switched to light mode.";
        } 
        // 4. Brightness Controls
        else if (transcript.includes("increase brightness") || transcript.includes("brightness increase")) {
            currentBright = Math.min(1.5, currentBright + 0.2);
            slider.value = currentBright;
            slider.dispatchEvent(new Event('input')); // Trigger UI update
            replyText = "Display brightness increased.";
        }
        else if (transcript.includes("decrease brightness") || transcript.includes("brightness decrease")) {
            currentBright = Math.max(0.3, currentBright - 0.2);
            slider.value = currentBright;
            slider.dispatchEvent(new Event('input')); // Trigger UI update
            replyText = "Display brightness decreased.";
        }
        // 5. Smart Media Engine Controls
        else if (transcript.includes("auto mode") || transcript.includes("auto mix")) {
            document.querySelector('.media-tab[data-type="mixed"]').click();
            replyText = "Media Engine switched to Auto Mix mode.";
        }
        else if (transcript.includes("photo mode") || transcript.includes("image mode")) {
            document.querySelector('.media-tab[data-type="image"]').click();
            replyText = "Media Engine switched to Photos Only mode.";
        }
        else if (transcript.includes("video mode")) {
            document.querySelector('.media-tab[data-type="video"]').click();
            replyText = "Media Engine switched to Videos Only mode.";
        }
        // 6. Camera Controls
        else if (transcript.includes("switch camera")) {
            document.getElementById('switch-camera-btn').click();
            replyText = "Optic sensor camera feed switched.";
        }
        // 7. Fullscreen
        else if (transcript.includes("full screen") || transcript.includes("create full screen")) {
            document.getElementById('fullscreen-btn').click();
            replyText = "Entering full screen mode.";
        }
        else {
            replyText = "Command received, but action not recognized.";
        }

        // Only speak if there's a text reply
        if (replyText !== "") {
            speak(replyText);
        }
        
        addTerminalLog(`Voice Command Executed: ${transcript}`);
    };

    recognition.onerror = (event) => {
        voiceStatus.innerText = "Error: " + event.error;
        voiceStatus.style.color = "#ef4444"; 
    };
} else if (startVoiceBtn) {
    voiceStatus.innerText = "Voice feature is not supported in this browser.";
}

function speak(text) {
    window.speechSynthesis.cancel(); 
    const synth = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(text);
    synth.speak(utterance);
}