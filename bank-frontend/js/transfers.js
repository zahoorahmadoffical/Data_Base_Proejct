/* ==========================================================================
   NATIONAL BANK MANAGEMENT SYSTEM - FUNDS TRANSFER JS CONTROLLER
   ========================================================================== */

let currentUser = null;
let userAccounts = [];

document.addEventListener('DOMContentLoaded', async () => {
    // Auth guard
    currentUser = AuthService.checkAuth('customer');
    if (!currentUser) return;

    // Load sender accounts
    await loadSenderAccounts();
    initTabHandler();
    initTransferSubmissions();
    initModalHandlers();
});

async function loadSenderAccounts() {
    try {
        userAccounts = await ApiService.request('/accounts');
        
        // Populates sender account dropdowns in both forms
        const internalSender = document.getElementById('internal_sender');
        const interbankSender = document.getElementById('interbank_sender');

        const optionsHtml = userAccounts
            .filter(a => a.status === 'Active')
            .map(a => `<option value="${a.account_number}" data-balance="${a.balance}">${a.account_type} Account (${a.account_number.slice(-8)}) - Bal: PKR ${parseFloat(a.balance).toLocaleString()}</option>`)
            .join('');

        if (internalSender) {
            internalSender.innerHTML = '<option value="">Select Sender Account</option>' + optionsHtml;
            internalSender.addEventListener('change', updateInternalFee);
        }

        if (interbankSender) {
            interbankSender.innerHTML = '<option value="">Select Sender Account</option>' + optionsHtml;
            interbankSender.addEventListener('change', updateInterbankFee);
        }

    } catch (err) {
        console.error("Error loading sender accounts:", err);
        showToast("Failed to load accounts.", "error");
    }
}

function updateInternalFee() {
    const feeEl = document.getElementById('internal_fee_label');
    if (feeEl) feeEl.textContent = "PKR 0.00 (Free)";
}

function updateInterbankFee() {
    const feeEl = document.getElementById('interbank_fee_label');
    if (feeEl) feeEl.textContent = "PKR 50.00 (Standard interbank fee)";
}

// ==========================================================================
// TABS HANDLING
// ==========================================================================
function initTabHandler() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabPanes = document.querySelectorAll('.tab-pane');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            tabBtns.forEach(b => b.classList.remove('active'));
            tabPanes.forEach(p => p.classList.remove('active'));

            this.classList.add('active');
            const targetId = this.getAttribute('data-target');
            document.getElementById(targetId).classList.add('active');
        });
    });
}

// ==========================================================================
// FORM SUBMISSIONS
// ==========================================================================
function initTransferSubmissions() {
    const internalForm = document.getElementById('internalTransferForm');
    const interbankForm = document.getElementById('interbankTransferForm');

    // Internal Transfer Form Submit
    if (internalForm) {
        internalForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const senderAcc = document.getElementById('internal_sender').value;
            const receiverAcc = document.getElementById('internal_receiver').value.trim();
            const amount = parseFloat(document.getElementById('internal_amount').value);
            const description = document.getElementById('internal_desc').value.trim();
            const submitBtn = this.querySelector('button[type="submit"]');

            // Find selected account balance
            const senderSelect = document.getElementById('internal_sender');
            const selectedOpt = senderSelect.options[senderSelect.selectedIndex];
            const balance = parseFloat(selectedOpt.getAttribute('data-balance') || 0);

            // Validation
            if (!senderAcc || !receiverAcc || isNaN(amount) || amount <= 0) {
                showToast("Please fill in all details correctly.", "error");
                return;
            }

            if (senderAcc === receiverAcc) {
                showToast("Sender and receiver accounts cannot be the same.", "error");
                return;
            }

            if (amount > balance) {
                showToast("Insufficient funds for this transfer.", "error");
                return;
            }

            try {
                setBtnLoading(submitBtn, true);
                
                const response = await ApiService.request('/transfer', {
                    method: 'POST',
                    body: JSON.stringify({
                        sender_account_no: senderAcc,
                        receiver_account_no: receiverAcc,
                        receiver_bank_name: "National Bank",
                        receiver_bank_code: "NBMS",
                        amount: amount,
                        description: description || "Funds Transfer (Internal)",
                        transfer_type: "Internal"
                    })
                });

                showTransferSuccessModal("Internal Transfer Completed Successfully!", senderAcc, receiverAcc, amount, "PKR 0.00", response.reference);
                internalForm.reset();
                await loadSenderAccounts();

            } catch (err) {
                showTransferErrorModal(err.message || "Failed to execute internal transfer.");
            } finally {
                setBtnLoading(submitBtn, false);
            }
        });
    }

    // Interbank Transfer Form Submit
    if (interbankForm) {
        interbankForm.addEventListener('submit', async function(e) {
            e.preventDefault();

            const senderAcc = document.getElementById('interbank_sender').value;
            const bankName = document.getElementById('interbank_bank').value;
            const bankCode = document.getElementById('interbank_bank_code').value.trim();
            const receiverAcc = document.getElementById('interbank_receiver').value.trim();
            const amount = parseFloat(document.getElementById('interbank_amount').value);
            const submitBtn = this.querySelector('button[type="submit"]');

            // Find selected account balance
            const senderSelect = document.getElementById('interbank_sender');
            const selectedOpt = senderSelect.options[senderSelect.selectedIndex];
            const balance = parseFloat(selectedOpt.getAttribute('data-balance') || 0);

            const totalCharge = amount + 50.00; // standard charge added

            if (!senderAcc || !bankName || !bankCode || !receiverAcc || isNaN(amount) || amount <= 0) {
                showToast("Please fill in all details correctly.", "error");
                return;
            }

            if (totalCharge > balance) {
                showToast("Insufficient balance (Including transaction fee).", "error");
                return;
            }

            try {
                setBtnLoading(submitBtn, true);

                const response = await ApiService.request('/transfer', {
                    method: 'POST',
                    body: JSON.stringify({
                        sender_account_no: senderAcc,
                        receiver_account_no: receiverAcc,
                        receiver_bank_name: bankName,
                        receiver_bank_code: bankCode,
                        amount: amount,
                        description: `Interbank Transfer to ${receiverAcc} at ${bankName}`,
                        transfer_type: "Interbank"
                    })
                });

                showTransferSuccessModal("Interbank Transfer Completed Successfully!", senderAcc, `${receiverAcc} (${bankName})`, amount, "PKR 50.00", response.reference);
                interbankForm.reset();
                await loadSenderAccounts();

            } catch (err) {
                showTransferErrorModal(err.message || "Failed to execute interbank transfer.");
            } finally {
                setBtnLoading(submitBtn, false);
            }
        });
    }
}

// ==========================================================================
// SUCCESS AND ERROR MODALS
// ==========================================================================
function initModalHandlers() {
    const closeBtns = document.querySelectorAll('.modal-close, .btn-modal-close');
    closeBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const modal = this.closest('.modal-overlay');
            if (modal) modal.classList.remove('active');
        });
    });
}

function showTransferSuccessModal(title, sender, receiver, amount, fee, reference) {
    const modal = document.getElementById('transferSuccessModal');
    if (!modal) return;

    modal.querySelector('.modal-header h3').textContent = "Transfer Successful";
    document.getElementById('success_title').textContent = title;
    document.getElementById('success_sender').textContent = sender;
    document.getElementById('success_receiver').textContent = receiver;
    document.getElementById('success_amount').textContent = `PKR ${amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
    document.getElementById('success_fee').textContent = fee;
    document.getElementById('success_ref').textContent = reference || `TXN${Math.floor(1000000 + Math.random() * 9000000)}`;
    document.getElementById('success_date').textContent = new Date().toLocaleString();

    modal.classList.add('active');
}

function showTransferErrorModal(errorMessage) {
    const modal = document.getElementById('transferErrorModal');
    if (!modal) return;

    document.getElementById('error_message_text').textContent = errorMessage;
    modal.classList.add('active');
}
