/* ==========================================================================
   NATIONAL BANK MANAGEMENT SYSTEM - CARDS JS CONTROLLER
   ========================================================================== */

let currentUser = null;
let allCards = [];

document.addEventListener('DOMContentLoaded', async () => {
    // Auth guard
    currentUser = AuthService.checkAuth('customer');
    if (!currentUser) return;

    // Load data
    await loadCardsPage();
    initModalHandlers();
});

async function loadCardsPage() {
    try {
        allCards = await ApiService.request('/cards');
        renderCards(allCards);
    } catch (err) {
        console.error("Error loading cards:", err);
        showToast("Failed to load cards details.", "error");
    }
}

function renderCards(cards) {
    const container = document.getElementById('cardsContainer');
    if (!container) return;

    if (cards.length === 0) {
        container.innerHTML = '<p class="text-center text-secondary">No credit or debit cards linked to your accounts.</p>';
        return;
    }

    container.innerHTML = cards.map(card => {
        // Format card number: **** **** **** 1234
        const rawNo = card.card_number;
        const maskedNo = rawNo.substring(0, 4) + ' •••• •••• ' + rawNo.slice(-4);
        
        let cardClass = 'visa';
        if (card.card_type.toLowerCase().includes('mastercard')) cardClass = 'mastercard';
        if (card.card_type.toLowerCase().includes('gold')) cardClass = 'gold';
        if (card.status === 'Frozen') cardClass = 'frozen';

        return `
            <div class="dashboard-card" style="margin-bottom: 30px;">
                <div class="grid" style="grid-template-columns: 1fr 1fr; gap: 30px; align-items: center;">
                    
                    <!-- Virtual Card Representation -->
                    <div class="credit-card-container">
                        <div class="credit-card ${cardClass}">
                            <div class="card-top">
                                <div class="card-logo">
                                    <i class="fas fa-university"></i> NBMS
                                </div>
                                <span class="card-type-label">${card.card_type}</span>
                            </div>
                            <div class="card-chip"></div>
                            <div class="card-number">${maskedNo}</div>
                            <div class="card-bottom">
                                <div>
                                    <div class="card-holder-label">Card Holder</div>
                                    <div class="card-holder-name">${currentUser.name}</div>
                                </div>
                                <div>
                                    <div class="card-expiry-label">Expires</div>
                                    <div class="card-expiry-val">${card.expiry_date}</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Card Management Panel -->
                    <div class="card-details-panel">
                        <h3 style="margin-bottom: 10px;">${card.card_type}</h3>
                        <p class="text-secondary" style="font-size: 0.85rem; margin-bottom: 15px;">
                            Linked Account: <strong>${card.account_number}</strong>
                        </p>
                        
                        <div style="margin-bottom: 15px;">
                            <span style="font-size: 0.9rem;">Daily Withdrawal/Spend Limit:</span>
                            <div style="font-weight: 700; font-size: 1.25rem; color: var(--secondary-color);">
                                PKR ${parseFloat(card.daily_limit).toLocaleString()}
                            </div>
                        </div>

                        <div style="margin-bottom: 20px;">
                            <span style="font-size: 0.9rem;">Status: </span>
                            <span class="badge ${card.status === 'Active' ? 'badge-success' : 'badge-danger'}">${card.status}</span>
                        </div>

                        <div class="flex" style="gap: 10px; flex-wrap: wrap;">
                            <button class="btn btn-primary btn-sm btn-action-freeze" data-id="${card.card_id}" data-status="${card.status}">
                                <i class="fas ${card.status === 'Active' ? 'fa-lock' : 'fa-lock-open'}"></i>
                                ${card.status === 'Active' ? 'Freeze Card' : 'Unfreeze Card'}
                            </button>
                            <button class="btn btn-outline btn-sm btn-action-limit" data-id="${card.card_id}" data-limit="${card.daily_limit}">
                                <i class="fas fa-sliders-h"></i> Adjust Limit
                            </button>
                            <button class="btn btn-secondary btn-sm btn-action-statement" data-number="${card.card_number}">
                                <i class="fas fa-file-invoice"></i> Statement
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    initActionButtons();
}

function initActionButtons() {
    // Freeze Action Toggles
    const freezeBtns = document.querySelectorAll('.btn-action-freeze');
    freezeBtns.forEach(btn => {
        btn.addEventListener('click', async function() {
            const cardId = parseInt(this.getAttribute('data-id'));
            const currentStatus = this.getAttribute('data-status');
            const targetStatus = currentStatus === 'Active' ? 'Frozen' : 'Active';

            try {
                await ApiService.request('/cards', {
                    method: 'PUT',
                    body: JSON.stringify({ card_id: cardId, status: targetStatus })
                });

                showToast(`Card successfully ${targetStatus === 'Frozen' ? 'frozen' : 'activated'}!`, "success");
                await loadCardsPage(); // Refresh view
            } catch (err) {
                showToast(err.message || "Action failed.", "error");
            }
        });
    });

    // Adjust Limit Modal Trigger
    const limitBtns = document.querySelectorAll('.btn-action-limit');
    limitBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const cardId = this.getAttribute('data-id');
            const currentLimit = this.getAttribute('data-limit');
            
            document.getElementById('limit_card_id').value = cardId;
            document.getElementById('limit_amount').value = currentLimit;

            document.getElementById('cardLimitModal').classList.add('active');
        });
    });

    // Statement Simulation Trigger
    const stmtBtns = document.querySelectorAll('.btn-action-statement');
    stmtBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const cardNo = this.getAttribute('data-number');
            showToast(`Generating monthly card statement for Card: ...${cardNo.slice(-4)}. Sent to your registered email address.`, "success");
        });
    });
}

function initModalHandlers() {
    const limitForm = document.getElementById('cardLimitForm');
    const limitModal = document.getElementById('cardLimitModal');

    // Close Modals
    const closeBtns = document.querySelectorAll('.modal-close, .btn-modal-close');
    closeBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const modal = this.closest('.modal-overlay');
            if (modal) modal.classList.remove('active');
        });
    });

    // Submit Limit change Form
    if (limitForm) {
        limitForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const cardId = parseInt(document.getElementById('limit_card_id').value);
            const newLimit = parseFloat(document.getElementById('limit_amount').value);
            const submitBtn = this.querySelector('button[type="submit"]');

            if (isNaN(newLimit) || newLimit <= 0) {
                showToast("Please enter a valid daily limit.", "error");
                return;
            }

            try {
                setBtnLoading(submitBtn, true);

                await ApiService.request('/cards', {
                    method: 'PUT',
                    body: JSON.stringify({ card_id: cardId, daily_limit: newLimit })
                });

                showToast("Daily card limit updated successfully!", "success");
                limitModal.classList.remove('active');
                await loadCardsPage(); // Refresh list

            } catch (err) {
                showToast(err.message || "Failed to update card limit.", "error");
            } finally {
                setBtnLoading(submitBtn, false);
            }
        });
    }
}
