/* ==========================================================================
   NATIONAL BANK MANAGEMENT SYSTEM - CUSTOMER PROFILE JS CONTROLLER
   ========================================================================== */

let currentUser = null;
let customerData = null;

document.addEventListener('DOMContentLoaded', async () => {
    // Auth guard
    currentUser = AuthService.checkAuth('customer');
    if (!currentUser) return;

    // Load Profile details
    await loadProfileData();
    initProfileForms();
    initAvatarUpload();
});

async function loadProfileData() {
    try {
        const customers = await ApiService.request('/customers');
        customerData = customers.find(c => c.customer_id === currentUser.id);

        if (!customerData) {
            showToast("Failed to retrieve profile data.", "error");
            return;
        }

        // Bind Read-only Info
        document.getElementById('profile_full_name').textContent = customerData.full_name;
        document.getElementById('profile_customer_id').textContent = `ID: NBMS-${customerData.customer_id.toString().padStart(4, '0')}`;
        document.getElementById('info_cnic').textContent = customerData.cnic;
        document.getElementById('info_dob').textContent = customerData.date_of_birth;
        document.getElementById('info_gender').textContent = customerData.gender;
        document.getElementById('info_username').textContent = customerData.username;
        document.getElementById('info_type').textContent = customerData.customer_type;

        // Bind Editable inputs
        document.getElementById('edit_email').value = customerData.email;
        document.getElementById('edit_phone').value = customerData.phone;
        document.getElementById('edit_address').value = customerData.address;
        document.getElementById('edit_city').value = customerData.city;

    } catch (err) {
        console.error("Error loading profile:", err);
        showToast("Failed to load profile details.", "error");
    }
}

function initProfileForms() {
    const profileForm = document.getElementById('profileDetailsForm');
    const passwordForm = document.getElementById('changePasswordForm');

    // Update Details Submit
    if (profileForm) {
        profileForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const email = document.getElementById('edit_email').value.trim();
            const phone = document.getElementById('edit_phone').value.trim();
            const address = document.getElementById('edit_address').value.trim();
            const city = document.getElementById('edit_city').value.trim();
            const submitBtn = this.querySelector('button[type="submit"]');

            if (!email || !phone || !address || !city) {
                showToast("All contact fields are required.", "error");
                return;
            }

            try {
                setBtnLoading(submitBtn, true);

                await ApiService.request('/profile', {
                    method: 'PUT',
                    body: JSON.stringify({ email, phone, address, city })
                });

                showToast("Profile contact details updated successfully!", "success");
                await loadProfileData(); // Reload stats

            } catch (err) {
                showToast(err.message || "Failed to update profile.", "error");
            } finally {
                setBtnLoading(submitBtn, false);
            }
        });
    }

    // Change Password Submit
    if (passwordForm) {
        passwordForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const currentPass = document.getElementById('current_password').value;
            const newPass = document.getElementById('new_password').value;
            const confirmPass = document.getElementById('confirm_password').value;
            const submitBtn = this.querySelector('button[type="submit"]');

            if (!currentPass || !newPass || !confirmPass) {
                showToast("Please fill all password fields.", "error");
                return;
            }

            if (newPass !== confirmPass) {
                showToast("New passwords do not match.", "error");
                return;
            }

            if (newPass.length < 6) {
                showToast("New password must be at least 6 characters.", "error");
                return;
            }

            try {
                setBtnLoading(submitBtn, true);

                await ApiService.request('/profile', {
                    method: 'PUT',
                    body: JSON.stringify({
                        current_password: currentPass,
                        new_password: newPass
                    })
                });

                showToast("Password updated successfully!", "success");
                passwordForm.reset();

            } catch (err) {
                showToast(err.message || "Failed to update password.", "error");
            } finally {
                setBtnLoading(submitBtn, false);
            }
        });
    }
}

// ==========================================================================
// AVATAR MOCK UPLOAD
// ==========================================================================
function initAvatarUpload() {
    const avatarInput = document.getElementById('avatarUpload');
    const avatarImage = document.getElementById('profileAvatarImg');
    const sidebarAvatar = document.querySelector('.user-profile-avatar');

    if (avatarInput && avatarImage) {
        avatarInput.addEventListener('change', function() {
            const file = this.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(e) {
                    const base64Image = e.target.result;
                    avatarImage.src = base64Image;
                    if (sidebarAvatar) {
                        sidebarAvatar.src = base64Image;
                    }
                    
                    // Store picture in user session
                    localStorage.setItem(`nbms_avatar_${currentUser.id}`, base64Image);
                    showToast("Profile picture uploaded successfully!", "success");
                };
                reader.readAsDataURL(file);
            }
        });

        // Load existing picture on page refresh
        const savedAvatar = localStorage.getItem(`nbms_avatar_${currentUser.id}`);
        if (savedAvatar) {
            avatarImage.src = savedAvatar;
            if (sidebarAvatar) sidebarAvatar.src = savedAvatar;
        }
    }
}
