/* ==========================================================================
   NATIONAL BANK MANAGEMENT SYSTEM - BENEFICIARIES CRUD JS CONTROLLER
   ========================================================================== */

let currentUser = null;
let allBeneficiaries = [];
let filteredBeneficiaries = [];

document.addEventListener('DOMContentLoaded', async () => {
    // Auth guard
    currentUser = AuthService.checkAuth('customer');
    if (!currentUser) return;

    // Load data
    await loadBeneficiariesPage();
    initFilterHandlers();
    initModalHandlers();
});

async function loadBeneficiariesPage() {
    try {
        allBeneficiaries = await ApiService.request('/beneficiaries');
        filteredBeneficiaries = [...allBeneficiaries];
        renderBeneficiaries(filteredBeneficiaries);
    } catch (err) {
        console.error("Error loading beneficiaries directory:", err);
        showToast("Failed to load beneficiaries.", "error");
    }
}

function renderBeneficiaries(list) {
    const grid = document.getElementById('beneficiaryGrid');
    if (!grid) return;

    if (list.length === 0) {
        grid.innerHTML = '<p class="text-center text-secondary" style="grid-column: span 3; padding: 40px 0;">No beneficiaries found. Click "Add Beneficiary" to add one.</p>';
        return;
    }

    grid.innerHTML = list.map(b => {
        // Initials for avatar
        const initials = b.full_name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);

        return `
            <div class="beneficiary-card">
                <div class="beneficiary-avatar">${initials}</div>
                <div class="beneficiary-name">${b.full_name}</div>
                <div class="beneficiary-bank">${b.bank_name}</div>
                <div class="beneficiary-acc">${b.account_number}</div>
                <div class="beneficiary-actions">
                    <button class="btn btn-outline btn-sm btn-edit-b" data-id="${b.beneficiary_id}" data-name="${b.full_name}" data-acc="${b.account_number}" data-bank="${b.bank_name}">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="btn btn-secondary btn-sm btn-delete-b" data-id="${b.beneficiary_id}" style="color: var(--danger-color); border-color: var(--danger-color);">
                        <i class="fas fa-trash-alt"></i> Delete
                    </button>
                </div>
            </div>
        `;
    }).join('');

    initActionButtons();
}

function initActionButtons() {
    // Edit Modal Trigger
    const editBtns = document.querySelectorAll('.btn-edit-b');
    editBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const id = this.getAttribute('data-id');
            const name = this.getAttribute('data-name');
            const acc = this.getAttribute('data-acc');
            const bank = this.getAttribute('data-bank');

            document.getElementById('edit_b_id').value = id;
            document.getElementById('edit_b_name').value = name;
            document.getElementById('edit_b_account').value = acc;
            document.getElementById('edit_b_bank').value = bank;

            document.getElementById('editBeneficiaryModal').classList.add('active');
        });
    });

    // Delete Trigger
    const deleteBtns = document.querySelectorAll('.btn-delete-b');
    deleteBtns.forEach(btn => {
        btn.addEventListener('click', async function() {
            const id = this.getAttribute('data-id');
            
            if (confirm("Are you sure you want to delete this beneficiary from your directory?")) {
                try {
                    await ApiService.request(`/beneficiary?id=${id}`, {
                        method: 'DELETE'
                    });

                    showToast("Beneficiary deleted successfully.", "success");
                    await loadBeneficiariesPage();
                } catch (err) {
                    showToast(err.message || "Failed to delete beneficiary.", "error");
                }
            }
        });
    });
}

function initFilterHandlers() {
    const searchInput = document.getElementById('searchBeneficiary');
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            const val = this.value.toLowerCase().trim();
            filteredBeneficiaries = allBeneficiaries.filter(b => 
                b.full_name.toLowerCase().includes(val) ||
                b.account_number.includes(val) ||
                b.bank_name.toLowerCase().includes(val)
            );
            renderBeneficiaries(filteredBeneficiaries);
        });
    }
}

function initModalHandlers() {
    const addModal = document.getElementById('addBeneficiaryModal');
    const addForm = document.getElementById('addBeneficiaryForm');
    const addBtn = document.getElementById('btnOpenAddBeneficiary');

    const editModal = document.getElementById('editBeneficiaryModal');
    const editForm = document.getElementById('editBeneficiaryForm');

    // Open Add Modal
    if (addBtn && addModal) {
        addBtn.addEventListener('click', () => {
            addModal.classList.add('active');
        });
    }

    // Close Modals
    const closeBtns = document.querySelectorAll('.modal-close, .btn-modal-close');
    closeBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const modal = this.closest('.modal-overlay');
            if (modal) modal.classList.remove('active');
        });
    });

    // Form Add Beneficiary Submit
    if (addForm) {
        addForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const fullName = document.getElementById('add_b_name').value.trim();
            const accountNo = document.getElementById('add_b_account').value.trim();
            const bankName = document.getElementById('add_b_bank').value;
            const submitBtn = this.querySelector('button[type="submit"]');

            if (!fullName || !accountNo || !bankName) {
                showToast("Please fill in all details.", "error");
                return;
            }

            try {
                setBtnLoading(submitBtn, true);

                await ApiService.request('/beneficiary', {
                    method: 'POST',
                    body: JSON.stringify({ full_name: fullName, account_number: accountNo, bank_name: bankName })
                });

                showToast("Beneficiary added successfully!", "success");
                addModal.classList.remove('active');
                addForm.reset();
                await loadBeneficiariesPage(); // Refresh list

            } catch (err) {
                showToast(err.message || "Failed to add beneficiary.", "error");
            } finally {
                setBtnLoading(submitBtn, false);
            }
        });
    }

    // Form Edit Beneficiary Submit
    if (editForm) {
        editForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const id = parseInt(document.getElementById('edit_b_id').value);
            const fullName = document.getElementById('edit_b_name').value.trim();
            const accountNo = document.getElementById('edit_b_account').value.trim();
            const bankName = document.getElementById('edit_b_bank').value;
            const submitBtn = this.querySelector('button[type="submit"]');

            if (!fullName || !accountNo || !bankName) {
                showToast("Please fill in all details.", "error");
                return;
            }

            try {
                setBtnLoading(submitBtn, true);

                await ApiService.request('/beneficiary', {
                    method: 'PUT',
                    body: JSON.stringify({ beneficiary_id: id, full_name: fullName, account_number: accountNo, bank_name: bankName })
                });

                showToast("Beneficiary updated successfully!", "success");
                editModal.classList.remove('active');
                await loadBeneficiariesPage(); // Refresh list

            } catch (err) {
                showToast(err.message || "Failed to update beneficiary.", "error");
            } finally {
                setBtnLoading(submitBtn, false);
            }
        });
    }
}
