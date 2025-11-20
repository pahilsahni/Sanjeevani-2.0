document.addEventListener('DOMContentLoaded', () => {
    // 0. CHECK DEPENDENCIES
    if (typeof DB_SERVICE === 'undefined') {
        console.error("DB_SERVICE missing. Ensure data.js is loaded first.");
        return;
    }

    const user = DB_SERVICE.currentUser();
    const path = window.location.pathname;
    const filename = path.split('/').pop() || 'index.html';

    // --- 1. AUTH GUARD ---
    const publicPages = ['index.html', 'login.html', 'register.html'];
    const isPublic = publicPages.some(p => filename === p || filename.endsWith(p));

    if (!user && !isPublic) {
        window.location.href = 'login.html';
        return;
    }

    // --- 2. LOGIN LOGIC ---
    const loginBtn = document.getElementById('login-btn');
    if (loginBtn) {
        loginBtn.addEventListener('click', (e) => {
            e.preventDefault();
            const email = document.getElementById('email')?.value.trim();
            const pass = document.getElementById('password')?.value.trim();

            if (!email || !pass) { alert("Please fill in all fields"); return; }

            const users = DB_SERVICE.get('tm_users');
            const validUser = users.find(u => u.email === email && u.password === pass);

            if (validUser) {
                DB_SERVICE.login(validUser);
                window.location.href = validUser.role === 'doctor' ? 'doctor.html' : 'patient.html';
            } else {
                alert('Invalid Credentials.\nTry: dr@test.com / 123');
            }
        });
    }

    // --- 3. REGISTRATION LOGIC ---
    const registerBtn = document.getElementById('register-btn');
    if (registerBtn) {
        registerBtn.addEventListener('click', (e) => {
            e.preventDefault();
            const name = document.getElementById('fullname')?.value;
            const role = document.getElementById('role')?.value;
            const email = document.getElementById('email')?.value;
            const pass = document.getElementById('password')?.value;

            if (name && email && pass) {
                const users = DB_SERVICE.get('tm_users');
                if (users.find(u => u.email === email)) {
                    alert('Email already exists.');
                    return;
                }
                users.push({ name, email, password: pass, role });
                DB_SERVICE.set('tm_users', users);
                alert('Account created! Please login.');
                window.location.href = 'login.html';
            } else {
                alert('Please fill in all fields.');
            }
        });
    }

    // --- 4. GLOBAL UI (Role & Button) ---
    const authBtn = document.getElementById('auth-btn');
    const roleEl = document.getElementById('user-role');
    const nameEl = document.getElementById('user-name');
    const logoutBtnOld = document.getElementById('logout-btn');

    if (user) {
        if (nameEl) nameEl.textContent = user.name;
        if (roleEl) roleEl.textContent = user.role.charAt(0).toUpperCase() + user.role.slice(1);

        const homeLink = document.querySelector('.sidebar a[href="patient.html"], .sidebar a[href="doctor.html"]');
        if (homeLink) {
            homeLink.href = user.role === 'doctor' ? 'doctor.html' : 'patient.html';
            homeLink.innerHTML = user.role === 'doctor' ? '📊 Dashboard' : '🏠 Overview';
        }

        if (authBtn) {
            authBtn.textContent = "Logout";
            authBtn.onclick = () => DB_SERVICE.logout();
        }
        if (logoutBtnOld) logoutBtnOld.addEventListener('click', DB_SERVICE.logout);

    } else {
        if (authBtn) {
            authBtn.textContent = "Log-in";
            authBtn.onclick = () => window.location.href = 'login.html';
        }
    }


    // --- 5. DOCTOR DASHBOARD LOGIC ---
    const docTable = document.getElementById('doctor-appt-table');
    if (docTable) {
        const appts = DB_SERVICE.get('tm_appts');
        const tbody = docTable.querySelector('tbody');
        if (appts.length) {
            tbody.innerHTML = appts.map(a => `
                <tr>
                    <td>${a.patient}</td>
                    <td>${a.date}</td>
                    <td>${a.reason}</td>
                    <td><span style="color:${a.status === 'Pending' ? 'orange' : '#22c55e'}">${a.status}</span></td>
                    <td>${a.status === 'Pending' ? `<button class="btn-sm" onclick="approveAppt(${a.id})">Approve</button>` : 'Done'}</td>
                </tr>
            `).join('');
        } else {
            tbody.innerHTML = '<tr><td colspan="5">No appointments.</td></tr>';
        }
    }

    window.approveAppt = (id) => {
        let appts = DB_SERVICE.get('tm_appts');
        appts.find(a => a.id === id).status = 'Approved';
        DB_SERVICE.set('tm_appts', appts);
        location.reload();
    };
    
    const patientTable = document.querySelector('a[href*="doctor-patients"] ~ .main-content table tbody');
    if (patientTable && window.location.href.includes('doctor-patients')) {
        const patients = DB_SERVICE.get('tm_users').filter(u => u.role === 'patient');
        patientTable.innerHTML = patients.length ? patients.map(p => `
            <tr>
                <td><strong>${p.name}</strong><br><small>${p.email}</small></td>
                <td>--</td>
                <td>General</td>
                <td>${new Date().toLocaleDateString()}</td>
                <td><button class="btn-outline">View History</button></td>
            </tr>
        `).join('') : '<tr><td colspan="5">No patients found.</td></tr>';
    }


    // --- 6. PATIENT: AI & FILE UPLOAD ---
    const analyzeBtn = document.getElementById('analyze-btn');
    const uploadArea = document.getElementById('upload-area');
    const fileInput = document.getElementById('file-input');
    const symptomsInput = document.getElementById('symptoms');
    const resultBox = document.getElementById('result-box');
    const resultText = document.getElementById('ai-output-text');

    if (analyzeBtn && uploadArea) {
        uploadArea.addEventListener('click', () => fileInput.click());
        
        fileInput.addEventListener('change', (e) => {
            if(e.target.files[0]) {
                uploadArea.innerHTML = `
                    <div style="color:#38bdf8; font-size:2rem;">塘</div>
                    <strong style="color:#38bdf8">${e.target.files[0].name}</strong>
                    <p class="helper">File selected</p>
                `;
                uploadArea.style.borderColor = '#38bdf8';
            }
        });

        analyzeBtn.addEventListener('click', () => {
            const hasFile = fileInput.files.length > 0;
            const hasText = symptomsInput.value.trim().length > 0;
            
            if(!hasFile && !hasText) { 
                alert("Please upload a file OR describe your symptoms."); 
                return; 
            }

            analyzeBtn.innerHTML = "Processing...";
            analyzeBtn.disabled = true;
            resultBox.style.display = 'none';

            setTimeout(() => {
                analyzeBtn.innerHTML = "Run Analysis";
                analyzeBtn.disabled = false;
                resultBox.style.display = 'block';
                
                document.getElementById('confidence-score').textContent = (Math.random() * (98 - 88) + 88).toFixed(1) + '%';

                if (hasFile) {
                    const fname = fileInput.files[0].name;
                    resultText.innerHTML = `<strong>Analysis of: ${fname}</strong><br>Vitals normal. No anomalies detected.`;
                } else {
                    const symptoms = symptomsInput.value;
                    resultText.innerHTML = `<strong>Assessment:</strong><br>Based on "${symptoms}", possible viral infection. Rest and hydrate.`;
                }
            }, 2000);
        });
    }


    // --- 7. RECORDS DISPLAY ---
    const recordsList = document.getElementById('records-list');
    if (recordsList && user) {
        const records = DB_SERVICE.get('tm_records').filter(r => r.patient === user.name);
        recordsList.innerHTML = records.map(r => `
            <div class="card" style="margin-bottom:10px; border-left:4px solid #3b82f6">
                <h4>${r.type} <small style="float:right">${r.date}</small></h4>
                <p>${r.content}</p>
            </div>
        `).join('') || '<p>No records.</p>';
    }


    // --- 8. MAP LOGIC ---
    const mapEl = document.getElementById('map');
    if (mapEl && typeof L !== 'undefined' && !mapEl._leaflet_id) {
        const map = L.map('map').setView([28.58, 77.35], 10);
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png').addTo(map);

        const hospitals = DB_SERVICE.get('tm_hospitals') || [];
        hospitals.forEach(h => {
            const load = h.occupancy / h.capacity;
            const color = load > 0.9 ? '#ef4444' : '#22c55e';
            L.circleMarker([h.lat, h.lng], { color, radius: 8, fillOpacity: 0.8 }).addTo(map)
             .bindPopup(`<b>${h.name}</b><br>Load: ${(load*100).toFixed(0)}%`);
        });
        setTimeout(() => map.invalidateSize(), 200);
    }

    // --- 9. PATIENT: FIND DOCTORS (NEW LOGIC) ---
    const findDocBtn = document.getElementById('find-doc-btn');
    const docSearchInput = document.getElementById('doc-search-input');
    const docResults = document.getElementById('doc-search-results');

    if (findDocBtn && docResults) {
        findDocBtn.addEventListener('click', () => {
            const query = docSearchInput.value.toLowerCase();
            docResults.innerHTML = '<div style="color:var(--muted)">Searching...</div>';

            // Get all doctors from DB
            const allUsers = DB_SERVICE.get('tm_users');
            const doctors = allUsers.filter(u => u.role === 'doctor');

            // Filter by query (or show all if empty)
            const matches = doctors.filter(d => d.name.toLowerCase().includes(query));

            setTimeout(() => {
                if (matches.length > 0) {
                    docResults.innerHTML = matches.map(doc => `
                        <div style="background:rgba(255,255,255,0.05); padding:10px; border-radius:8px; border:1px solid rgba(255,255,255,0.1); display:flex; justify-content:space-between; align-items:center;">
                            <div>
                                <div style="font-weight:bold;">${doc.name}</div>
                                <div style="font-size:0.8rem; color:var(--muted);">General Physician</div>
                            </div>
                            <button class="btn-small btn-primary" onclick="bookAppointment('${doc.name}')">Book</button>
                        </div>
                    `).join('');
                } else {
                    docResults.innerHTML = '<div style="color:var(--muted)">No doctors found.</div>';
                }
            }, 500);
        });
    }

    // Global function to book
    window.bookAppointment = (docName) => {
        if (!confirm(`Confirm booking with ${docName}?`)) return;

        const appts = DB_SERVICE.get('tm_appts');
        const newAppt = {
            id: Date.now(),
            patient: user.name,
            date: new Date().toISOString().split('T')[0], // Today's date
            reason: 'Online Consultation',
            status: 'Pending'
        };
        
        appts.push(newAppt);
        DB_SERVICE.set('tm_appts', appts);
        alert('Appointment Request Sent!');
        window.location.reload();
    };
});