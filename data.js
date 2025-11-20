// --- MOCK DATABASE SERVICE ---
const DB_SERVICE = {
    init: () => {
        // 1. Users
        if (!localStorage.getItem('tm_users')) {
            const mockUsers = [
                { name: 'Dr. House', email: 'dr@test.com', password: '123', role: 'doctor' },
                { name: 'John Doe', email: 'pat@test.com', password: '123', role: 'patient' }
            ];
            localStorage.setItem('tm_users', JSON.stringify(mockUsers));
        }
        // 2. Appointments
        if (!localStorage.getItem('tm_appts')) {
            const mockAppts = [
                { id: 1, patient: 'John Doe', date: '2025-11-25', reason: 'Migraine', status: 'Pending' },
                { id: 2, patient: 'Alice Smith', date: '2025-11-26', reason: 'Checkup', status: 'Approved' }
            ];
            localStorage.setItem('tm_appts', JSON.stringify(mockAppts));
        }
        // 3. Records
        if (!localStorage.getItem('tm_records')) {
            const mockRecords = [
                { id: 101, patient: 'John Doe', type: 'Prescription', date: '2025-10-10', content: 'Amoxicillin 500mg - 2x Daily' },
                { id: 102, patient: 'John Doe', type: 'Lab Report', date: '2025-09-15', content: 'Blood Test: Normal Hemoglobin levels.' }
            ];
            localStorage.setItem('tm_records', JSON.stringify(mockRecords));
        }
        
        // --- 4. NEW: SANJEEVANI GEOSPATIAL DATA (Nodes) ---
        if (!localStorage.getItem('tm_hospitals')) {
            const mockHospitals = [
                // Node A: AIIMS Delhi (Critical Load - RED)
                { id: 1, name: 'AIIMS Delhi', lat: 28.5672, lng: 77.2100, capacity: 1000, occupancy: 980, type: 'Super Specialty' },
                // Node B: Max Hospital Noida (Available - GREEN)
                { id: 2, name: 'Max Hospital Noida', lat: 28.5708, lng: 77.3268, capacity: 500, occupancy: 200, type: 'Private' },
                // Node C: Rural PHC Dadri (Source Node)
                { id: 3, name: 'Rural PHC Dadri', lat: 28.5525, lng: 77.5538, capacity: 20, occupancy: 15, type: 'Primary Center' }
            ];
            localStorage.setItem('tm_hospitals', JSON.stringify(mockHospitals));
        }
    },
    get: (key) => JSON.parse(localStorage.getItem(key)) || [],
    set: (key, val) => localStorage.setItem(key, JSON.stringify(val)),
    currentUser: () => JSON.parse(localStorage.getItem('tm_current_user')),
    login: (user) => localStorage.setItem('tm_current_user', JSON.stringify(user)),
    logout: () => {
        localStorage.removeItem('tm_current_user');
        window.location.href = 'index.html';
    }
};

// Initialize on load
DB_SERVICE.init();