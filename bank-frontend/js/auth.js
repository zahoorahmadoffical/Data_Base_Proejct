/* ==========================================================================
   NATIONAL BANK MANAGEMENT SYSTEM - AUTHENTICATION UTILS (LOGIN / SIGNUP)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    initPasswordToggles();
    initLoginForm();
    initRegisterForm();
});

// ==========================================================================
// PASSWORD TOGGLE SENSITIVITY CONTROL
// ==========================================================================
function initPasswordToggles() {
    const toggles = document.querySelectorAll('.password-toggle');
    toggles.forEach(toggle => {
        toggle.addEventListener('click', function() {
            const inputId = this.getAttribute('data-target');
            const passwordInput = document.getElementById(inputId);
            
            if (passwordInput.type === 'password') {
                passwordInput.type = 'text';
                this.classList.remove('fa-eye');
                this.classList.add('fa-eye-slash');
            } else {
                passwordInput.type = 'password';
                this.classList.remove('fa-eye-slash');
                this.classList.add('fa-eye');
            }
        });
    });
}

// ==========================================================================
// LOGIN FORM HANDLING
// ==========================================================================
function initLoginForm() {
    const loginForm = document.getElementById('loginForm');
    if (!loginForm) return;

    loginForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const usernameInput = document.getElementById('username');
        const passwordInput = document.getElementById('password');
        const submitBtn = loginForm.querySelector('button[type="submit"]');

        const username = usernameInput.value.trim();
        const password = passwordInput.value;

        // Simple validation
        if (!username || !password) {
            showToast("Please enter both username and password.", "error");
            return;
        }

        try {
            setBtnLoading(submitBtn, true);

            const response = await ApiService.request('/login', {
                method: 'POST',
                body: JSON.stringify({ username, password })
            });

            showToast(response.message || "Authentication successful!", "success");
            
            // Redirect based on role
            setTimeout(() => {
                if (response.user.role === 'admin') {
                    window.location.href = 'admin.html';
                } else {
                    window.location.href = 'dashboard.html';
                }
            }, 1000);

        } catch (error) {
            showToast(error.message || "Login failed.", "error");
        } finally {
            setBtnLoading(submitBtn, false);
        }
    });
}

// ==========================================================================
// SIGNUP / REGISTER FORM HANDLING & VALIDATIONS
// ==========================================================================
function initRegisterForm() {
    const regForm = document.getElementById('registerForm');
    if (!regForm) return;

    const cnicInput = document.getElementById('cnic');
    const phoneInput = document.getElementById('phone');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const confirmInput = document.getElementById('confirm_password');
    const phoneRegex = /^((\+92)|(0092)|(0))?3[0-9]{9}$/;

    // CNIC Mask auto-formatting (XXXXX-XXXXXXX-X)
    cnicInput.addEventListener('input', function(e) {
        let val = this.value.replace(/\D/g, ''); // Keep numbers only
        if (val.length > 13) val = val.substring(0, 13);
        
        let formatted = '';
        if (val.length > 0) {
            formatted += val.substring(0, 5);
        }
        if (val.length > 5) {
            formatted += '-' + val.substring(5, 12);
        }
        if (val.length > 12) {
            formatted += '-' + val.substring(12, 13);
        }
        this.value = formatted;
        
        validateField(this, val.length === 13, "CNIC must be exactly 13 digits (XXXXX-XXXXXXX-X).");
    });

    // Email Instant Validation
    emailInput.addEventListener('input', function() {
        const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        validateField(this, regex.test(this.value.trim()), "Enter a valid email address.");
    });

    // Phone Instant Validation
    phoneInput.addEventListener('input', function() {
        // Must match Pak numbers like 03001234567 or +923001234567
        validateField(this, phoneRegex.test(this.value.trim()), "Enter a valid Pakistani phone number.");
    });

    // Password Strength Meter
    passwordInput.addEventListener('input', function() {
        const password = this.value;
        const result = checkPasswordStrength(password);
        
        const meterFill = document.querySelector('.password-strength-fill');
        const meterText = document.querySelector('.password-strength-text');
        
        meterFill.style.width = result.percent + '%';
        meterFill.style.backgroundColor = result.color;
        meterText.textContent = `Strength: ${result.label}`;
        
        validateField(this, result.percent >= 60, "Password should be stronger (at least Medium).");
    });

    // Confirm Password check
    confirmInput.addEventListener('input', function() {
        const match = this.value === passwordInput.value;
        validateField(this, match, "Passwords do not match.");
    });

    // Submitting Form
    regForm.addEventListener('submit', async function(e) {
        e.preventDefault();

        // Perform final check of all inputs
        const inputs = regForm.querySelectorAll('input[required], select[required], textarea[required]');
        let allValid = true;

        inputs.forEach(input => {
            if (!input.value.trim()) {
                allValid = false;
                setInputError(input, "This field is required.");
            }
        });

        // Specific field audits
        const cnicClean = cnicInput.value.replace(/\D/g, '');
        if (cnicClean.length !== 13) {
            allValid = false;
            setInputError(cnicInput, "CNIC must be 13 digits.");
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(emailInput.value.trim())) {
            allValid = false;
            setInputError(emailInput, "Valid email required.");
        }

        if (!phoneRegex.test(phoneInput.value.trim())) {
            allValid = false;
            setInputError(phoneInput, "Valid Pakistani phone number required.");
        }

        if (passwordInput.value.length < 6) {
            allValid = false;
            setInputError(passwordInput, "Password must be at least 6 characters.");
        }

        if (passwordInput.value !== confirmInput.value) {
            allValid = false;
            setInputError(confirmInput, "Passwords do not match.");
        }

        if (!allValid) {
            showToast("Please fix the validation errors before submitting.", "error");
            const firstError = regForm.querySelector('.form-group.error input, .form-group.error select, .form-group.error textarea');
            if (firstError) firstError.focus();
            return;
        }

        // Gather register object matching Database fields
        const formData = {
            full_name: document.getElementById('full_name').value.trim(),
            father_name: document.getElementById('father_name').value.trim(),
            cnic: cnicInput.value,
            date_of_birth: document.getElementById('date_of_birth').value,
            gender: document.getElementById('gender').value,
            email: emailInput.value.trim(),
            phone: phoneInput.value.trim(),
            address: document.getElementById('address').value.trim(),
            city: document.getElementById('city').value.trim(),
            username: document.getElementById('username').value.trim(),
            password: passwordInput.value
        };

        const submitBtn = regForm.querySelector('button[type="submit"]');

        try {
            setBtnLoading(submitBtn, true);

            const response = await ApiService.request('/register', {
                method: 'POST',
                body: JSON.stringify(formData)
            });

            showToast(response.message || "Registration successful! Signing you in...", "success");

            await ApiService.request('/login', {
                method: 'POST',
                body: JSON.stringify({
                    username: formData.username,
                    password: formData.password
                })
            });

            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 800);

        } catch (error) {
            const message = error.message || "Registration failed.";
            if (message.toLowerCase().includes('username')) {
                setInputError(document.getElementById('username'), message);
            }
            if (message.toLowerCase().includes('cnic')) {
                setInputError(cnicInput, message);
            }
            showToast(error.message || "Registration failed.", "error");
        } finally {
            setBtnLoading(submitBtn, false);
        }
    });
}

// Helper: Show validation errors
function validateField(inputElement, isValid, errorMsg) {
    if (isValid) {
        setInputSuccess(inputElement);
    } else {
        setInputError(inputElement, errorMsg);
    }
}

function setInputError(input, message) {
    const group = input.closest('.form-group');
    if (!group) return;
    group.classList.remove('success');
    group.classList.add('error');
    let errSpan = group.querySelector('.error-message');
    if (!errSpan) {
        errSpan = document.createElement('span');
        errSpan.className = 'error-message';
        group.appendChild(errSpan);
    }
    errSpan.textContent = message;
    errSpan.style.display = 'block';
}

function setInputSuccess(input) {
    const group = input.closest('.form-group');
    if (!group) return;
    group.classList.remove('error');
    group.classList.add('success');
    const errSpan = group.querySelector('.error-message');
    if (errSpan) {
        errSpan.style.display = 'none';
    }
}

// Helper: Check Password Strength Meter
function checkPasswordStrength(password) {
    let score = 0;
    if (password.length >= 6) score += 20;
    if (password.length >= 10) score += 20;
    if (/[A-Z]/.test(password)) score += 20;
    if (/[0-9]/.test(password)) score += 20;
    if (/[^A-Za-z0-9]/.test(password)) score += 20;

    let label = "Weak";
    let color = "var(--danger-color)";

    if (score >= 80) {
        label = "Strong";
        color = "var(--accent-color)";
    } else if (score >= 50) {
        label = "Medium";
        color = "var(--warning-color)";
    }

    return { percent: score, label, color };
}
