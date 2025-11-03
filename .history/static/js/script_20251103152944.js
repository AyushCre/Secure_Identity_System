// static/js/script.js

document.addEventListener('DOMContentLoaded', () => {

    // --- Element References ---
    const video = document.getElementById('video-feed');
    const canvas = document.getElementById('canvas');
    const context = canvas.getContext('2d');
    const verifyButton = document.getElementById('verify-button');
    const idNumberInput = document.getElementById('id-number');
    
    const verificationStep = document.getElementById('verification-step');
    const confirmationDialog = document.getElementById('confirmation-dialog');
    const confirmationMessage = document.getElementById('confirmation-message');
    const confirmYesButton = document.getElementById('confirm-yes');
    const confirmNoButton = document.getElementById('confirm-no');
    
    const sessionView = document.getElementById('secure-session-view');
    const userDetailsContent = document.getElementById('user-details-content');
    const countdownTimer = document.getElementById('countdown-timer');
    const timerWarning = document.getElementById('timer-warning');
    const logoutButton = document.getElementById('logout-button');
    
    const notificationArea = document.getElementById('notification-area');

    // --- State Variables ---
    let sessionIntervalId = null;
    let statusCheckIntervalId = null;
    let currentIdNumber = null;
    let tempUserDetails = null; // Store details between confirmation and display
    const SESSION_DURATION = 60; // 60 seconds

    // --- 1. Activate Camera ---
    async function startCamera() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { width: 640, height: 480 },
                audio: false
            });
            video.srcObject = stream;
        } catch (err) {
            console.error("Error accessing camera:", err);
            showNotification("Error: Could not access camera. Please grant permission.", "error");
        }
    }

    // --- 2. Verification Process ---
    async function handleVerification() {
        // Disable button
        verifyButton.disabled = true;
        verifyButton.textContent = "Verifying...";
        showNotification("Verifying... Please wait.", "info");

        // Capture frame from video
        context.drawImage(video, 0, 0, 640, 480);
        const base64Image = canvas.toDataURL('image/jpeg');
        
        currentIdNumber = idNumberInput.value;

        if (!currentIdNumber) {
            showNotification("Please enter an ID number.", "error");
            resetVerifyButton();
            return;
        }

        try {
            // Send data to backend
            const response = await fetch('/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id_number: currentIdNumber,
                    image_data: base64Image
                })
            });

            const result = await response.json();

            if (response.ok && result.success) {
                // SUCCESS: Ask for confirmation
                tempUserDetails = result.user_details;
                confirmationMessage.textContent = result.message + " Display details?";
                verificationStep.style.display = 'none';
                confirmationDialog.style.display = 'block';
            } else {
                // FAIL: Show error
                console.error("Verification failed:", result.error);
                showNotification(`Error: ${result.error}`, "error");
            }

        } catch (error) {
            console.error("Network or server error:", error);
            showNotification("Network error. Could not connect to server.", "error");
        }
        
        resetVerifyButton();
    }

    function resetVerifyButton() {
        verifyButton.disabled = false;
        verifyButton.textContent = "Verify Identity";
    }

    // --- 3. Confirmation Dialog Logic ---
    confirmYesButton.addEventListener('click', () => {
        confirmationDialog.style.display = 'none';
        sessionView.style.display = 'block';
        displayUserDetails(tempUserDetails);
        startSecureSession();
    });

    confirmNoButton.addEventListener('click', ()_ => {
        // User said no. Terminate immediately.
        showNotification("Session cancelled by user.", "info");
        fullLogout(); // This will also call the /logout endpoint
    });

    function displayUserDetails(details) {
        // Securely display details
        let content = "<ul>";
        for (const [key, value] of Object.entries(details)) {
            content += `<li><strong>${escapeHTML(key)}:</strong> ${escapeHTML(value)}</li>`;
        }
        content += "</ul>";
        userDetailsContent.innerHTML = content;
    }

    // --- 4. Secure Session Management ---
    function startSecureSession() {
        let timeLeft = SESSION_DURATION;
        countdownTimer.textContent = timeLeft;
        timerWarning.style.display = 'none';

        // Start session countdown
        sessionIntervalId = setInterval(() => {
            timeLeft--;
            countdownTimer.textContent = timeLeft;

            if (timeLeft <= 10) {
                timerWarning.style.display = 'block';
            }

            if (timeLeft <= 0) {
                showNotification("Session timed out. Logging out.", "info");
                fullLogout();
            }
        }, 1000);

        // Start polling for simultaneous access alerts
        statusCheckIntervalId = setInterval(checkSessionStatus, 5000); // Check every 5 seconds
    }

    async function checkSessionStatus() {
        if (!currentIdNumber) return;

        try {
            const response = await fetch('/check_status', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id_number: currentIdNumber })
            });
            const result = await response.json();
            
            if (result.alert) {
                // Mandatory Security Alert!
                showNotification(result.alert, "error", 10000); // Show for 10 seconds
            }
        } catch (error) {
            console.error("Status check failed:", error);
        }
    }

    // --- 5. Logout Logic ---
    logoutButton.addEventListener('click', () => {
        showNotification("Logged out successfully.", "info");
        fullLogout();
    });

    async function fullLogout() {
        // 1. Stop timers
        clearInterval(sessionIntervalId);
        clearInterval(statusCheckIntervalId);
        sessionIntervalId = null;
        statusCheckIntervalId = null;

        // 2. Clear UI
        sessionView.style.display = 'none';
        verificationStep.style.display = 'block';
        idNumberInput.value = "";
        userDetailsContent.innerHTML = "";
        timerWarning.style.display = 'none';

        // 3. Clear state
        tempUserDetails = null;

        // 4. Notify backend to terminate session
        if (currentIdNumber) {
            try {
                await fetch('/logout', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ id_number: currentIdNumber })
                });
            } catch (error) {
                console.error("Error during logout API call:", error);
            }
            currentIdNumber = null;
        }
    }

    // --- Utility Functions ---
    function showNotification(message, type = "info", duration = 3000) {
        notificationArea.textContent = message;
        notificationArea.className = 'notification'; // Reset classes
        notificationArea.classList.add(type); // 'info', 'error', 'warning'
        
        notificationArea.style.display = 'block';

        setTimeout(() => {
            notificationArea.style.display = 'none';
        }, duration);
    }
    
    // Simple HTML escaper
    function escapeHTML(str) {
        return str.replace(/[&<>"']/g, function(m) {
            return {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#039;'
            }[m];
        });
    }

    // --- Event Listeners ---
    verifyButton.addEventListener('click', handleVerification);

    // --- Initial Call ---
    startCamera();
});