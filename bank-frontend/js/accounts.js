/* ==========================================================================
   NATIONAL BANK MANAGEMENT SYSTEM - ACCOUNTS JS CONTROLLER
   ========================================================================== */

let currentUser = null;
let userAccounts = [];

document.addEventListener('DOMContentLoaded', async () => {
    // Auth guard
    currentUser = AuthService.checkAuth('customer');
    if (!currentUser) return;

    // Load data
    await loadAccountsPage();
    initModalHandlers();
});

async function loadAccountsPage() {
    try {
        userAccounts = await ApiService.request('/accounts');
        renderAccountsTable(userAccounts);
        populateAccountDropdowns(userAccounts);
    } catch (err) {
        console.error("Error loading accounts:", err);
        showToast("Failed to load accounts.", "error");
    }
}

function renderAccountsTable(accounts) {
    const tbody = document.getElementById('accountsTableBody');
    if (!tbody) return;

    if (accounts.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">No active accounts found.</td></tr>';
        return;
    }

    tbody.innerHTML = accounts.map(acc => `
        <tr>
            <td><strong>${acc.account_number}</strong></td>
            <td>${acc.account_type}</td>
            <td><strong>PKR ${parseFloat(acc.balance).toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong></td>
            <td>${acc.currency}</td>
            <td>${acc.branch}</td>
            <td><span class="badge ${acc.status === 'Active' ? 'badge-success' : 'badge-danger'}">${acc.status}</span></td>
        </tr>
    `).join('');
}

function populateAccountDropdowns(accounts) {
    const depositSelect = document.getElementById('deposit_account');
    const withdrawSelect = document.getElementById('withdraw_account');
    
    const optionsHtml = accounts
        .filter(a => a.status === 'Active')
        .map(a => `<option value="${a.account_number}">${a.account_type} (${a.account_number.slice(-8)}) - Bal: PKR ${parseFloat(a.balance).toLocaleString()}</option>`)
        .join('');

    if (depositSelect) depositSelect.innerHTML = `<option value="">Select Account</option>` + optionsHtml;
    if (withdrawSelect) withdrawSelect.innerHTML = `<option value="">Select Account</option>` + optionsHtml;
}

// ==========================================================================
// MODALS LOGIC (DEPOSIT & WITHDRAW)
// ==========================================================================
function initModalHandlers() {
    // Deposit Modal
    const depositBtn = document.getElementById('btnOpenDeposit');
    const depositModal = document.getElementById('depositModal');
    
    if (depositBtn && depositModal) {
        depositBtn.addEventListener('click', () => {
            depositModal.classList.add('active');
        });
    }

    // Withdraw Modal
    const withdrawBtn = document.getElementById('btnOpenWithdraw');
    const withdrawModal = document.getElementById('withdrawModal');
    
    if (withdrawBtn && withdrawModal) {
        withdrawBtn.addEventListener('click', () => {
            withdrawModal.classList.add('active');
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

    // Form Deposit Submit
    const depositForm = document.getElementById('depositForm');
    if (depositForm) {
        depositForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const accountNo = document.getElementById('deposit_account').value;
            const amount = document.getElementById('deposit_amount').value;
            const submitBtn = this.querySelector('button[type="submit"]');

            if (!accountNo || !amount || parseFloat(amount) <= 0) {
                showToast("Please enter a valid deposit amount.", "error");
                return;
            }

            try {
                setBtnLoading(submitBtn, true);
                
                await ApiService.request('/deposit', {
                    method: 'POST',
                    body: JSON.stringify({ account_number: accountNo, amount })
                });

                showToast("Deposit transaction successful!", "success");
                depositModal.classList.remove('active');
                depositForm.reset();
                await loadAccountsPage(); // Reload list

            } catch (err) {
                showToast(err.message || "Deposit failed.", "error");
            } finally {
                setBtnLoading(submitBtn, false);
            }
        });
    }

    // Form Withdraw Submit
    const withdrawForm = document.getElementById('withdrawForm');
    if (withdrawForm) {
        withdrawForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const accountNo = document.getElementById('withdraw_account').value;
            const amount = document.getElementById('withdraw_amount').value;
            const submitBtn = this.querySelector('button[type="submit"]');

            if (!accountNo || !amount || parseFloat(amount) <= 0) {
                showToast("Please enter a valid withdrawal amount.", "error");
                return;
            }

            try {
                setBtnLoading(submitBtn, true);
                
                await ApiService.request('/withdraw', {
                    method: 'POST',
                    body: JSON.stringify({ account_number: accountNo, amount })
                });

                showToast("Withdrawal transaction successful!", "success");
                withdrawModal.classList.remove('active');
                withdrawForm.reset();
                await loadAccountsPage(); // Reload list

            } catch (err) {
                showToast(err.message || "Withdrawal failed.", "error");
            } finally {
                setBtnLoading(submitBtn, false);
            }
        });
    }
}
