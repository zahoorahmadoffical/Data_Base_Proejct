/* ==========================================================================
   NATIONAL BANK MANAGEMENT SYSTEM - LOANS JS CONTROLLER
   ========================================================================== */

let currentUser = null;
let allLoans = [];

document.addEventListener('DOMContentLoaded', async () => {
    // Auth guard
    currentUser = AuthService.checkAuth('customer');
    if (!currentUser) return;

    // Load data
    await loadLoansPage();
    initLoanCalculator();
    initLoanApplication();
});

async function loadLoansPage() {
    try {
        allLoans = await ApiService.request('/loans');
        renderLoansList(allLoans);
        updateLoansSummary(allLoans);
    } catch (err) {
        console.error("Error loading loans:", err);
        showToast("Failed to load loans details.", "error");
    }
}

function renderLoansList(loans) {
    const container = document.getElementById('loansListContainer');
    if (!container) return;

    if (loans.length === 0) {
        container.innerHTML = '<div class="dashboard-card"><p class="text-center text-secondary">No loans recorded.</p></div>';
        return;
    }

    container.innerHTML = loans.map(loan => {
        const principal = parseFloat(loan.principal_amount);
        const remaining = parseFloat(loan.remaining_amount);
        const paid = principal - remaining;
        
        // Progress percentage paid back
        const progressPercent = principal > 0 ? Math.round((paid / principal) * 100) : 0;
        
        let badgeClass = 'badge-warning'; // Pending
        if (loan.status === 'Approved') badgeClass = 'badge-info';
        if (loan.status === 'Paid') badgeClass = 'badge-success';
        if (loan.status === 'Rejected') badgeClass = 'badge-danger';

        return `
            <div class="dashboard-card">
                <div class="card-header-inner">
                    <h3 class="card-title-inner">${loan.loan_type}</h3>
                    <span class="badge ${badgeClass}">${loan.status}</span>
                </div>
                <div class="grid" style="grid-template-columns: repeat(3, 1fr); gap: 15px; margin-bottom: 20px;">
                    <div>
                        <p class="text-secondary" style="font-size: 0.8rem;">Principal Amount</p>
                        <strong>PKR ${principal.toLocaleString()}</strong>
                    </div>
                    <div>
                        <p class="text-secondary" style="font-size: 0.8rem;">Remaining Balance</p>
                        <strong>PKR ${remaining.toLocaleString()}</strong>
                    </div>
                    <div>
                        <p class="text-secondary" style="font-size: 0.8rem;">Monthly Installment</p>
                        <strong>PKR ${parseFloat(loan.monthly_payment).toLocaleString()} / mo</strong>
                    </div>
                </div>
                
                ${loan.status === 'Approved' || loan.status === 'Paid' ? `
                    <div style="display: flex; justify-content: space-between; font-size: 0.8rem; font-weight: 500;">
                        <span>Paid: PKR ${paid.toLocaleString()} (${progressPercent}%)</span>
                        <span>Remaining: PKR ${remaining.toLocaleString()}</span>
                    </div>
                    <div class="loan-progress-bar">
                        <div class="loan-progress-fill" style="width: ${progressPercent}%; background-color: var(--accent-color);"></div>
                    </div>
                ` : ''}
                
                <div class="grid" style="grid-template-columns: 1fr 1fr; gap: 15px; font-size: 0.8rem; color: var(--text-secondary);">
                    <span>Interest Rate: <strong>${loan.interest_rate}% per annum</strong></span>
                    <span style="text-align: right;">Duration: <strong>${loan.loan_term_months} Months</strong></span>
                </div>
            </div>
        `;
    }).join('');
}

function updateLoansSummary(loans) {
    const activeLoans = loans.filter(l => l.status === 'Approved');
    const totalPrincipal = activeLoans.reduce((sum, l) => sum + parseFloat(l.principal_amount), 0);
    const totalRemaining = activeLoans.reduce((sum, l) => sum + parseFloat(l.remaining_amount), 0);
    
    const countEl = document.getElementById('summary_loan_count');
    const principalEl = document.getElementById('summary_principal');
    const remainingEl = document.getElementById('summary_remaining');

    if (countEl) countEl.textContent = activeLoans.length;
    if (principalEl) principalEl.textContent = `PKR ${totalPrincipal.toLocaleString()}`;
    if (remainingEl) remainingEl.textContent = `PKR ${totalRemaining.toLocaleString()}`;
}

// ==========================================================================
// LOAN REPAYMENT CALCULATOR
// ==========================================================================
function initLoanCalculator() {
    const amountInput = document.getElementById('calc_amount');
    const termInput = document.getElementById('calc_term');
    const rateInput = document.getElementById('calc_rate');
    
    const monthlyResult = document.getElementById('calc_monthly_payment');
    const totalResult = document.getElementById('calc_total_payment');

    if (!amountInput || !termInput || !rateInput) return;

    const recalculate = () => {
        const principal = parseFloat(amountInput.value) || 0;
        const term = parseInt(termInput.value) || 1;
        const annualRate = parseFloat(rateInput.value) || 0;

        if (principal <= 0 || annualRate <= 0) {
            monthlyResult.textContent = 'PKR 0';
            totalResult.textContent = 'PKR 0';
            return;
        }

        const monthlyRate = (annualRate / 100) / 12;
        const monthlyPayment = principal * monthlyRate * Math.pow(1 + monthlyRate, term) / (Math.pow(1 + monthlyRate, term) - 1);
        const totalPayment = monthlyPayment * term;

        monthlyResult.textContent = `PKR ${Math.round(monthlyPayment).toLocaleString()}`;
        totalResult.textContent = `PKR ${Math.round(totalPayment).toLocaleString()}`;
    };

    amountInput.addEventListener('input', recalculate);
    termInput.addEventListener('change', recalculate);
    rateInput.addEventListener('input', recalculate);

    recalculate(); // Init values
}

// ==========================================================================
// APPLY FOR LOAN SUBMISSION
// ==========================================================================
function initLoanApplication() {
    const form = document.getElementById('loanApplicationForm');
    if (!form) return;

    form.addEventListener('submit', async function(e) {
        e.preventDefault();

        const loanType = document.getElementById('loan_type').value;
        const amount = document.getElementById('loan_amount').value;
        const term = document.getElementById('loan_term').value;
        const rate = document.getElementById('loan_rate').value;
        const submitBtn = this.querySelector('button[type="submit"]');

        if (!loanType || !amount || !term || !rate) {
            showToast("Please enter all details correctly.", "error");
            return;
        }

        try {
            setBtnLoading(submitBtn, true);

            await ApiService.request('/loans', {
                method: 'POST',
                body: JSON.stringify({
                    loan_type: loanType,
                    principal_amount: amount,
                    interest_rate: rate,
                    loan_term_months: term
                })
            });

            showToast("Loan application submitted successfully. Pending Admin approval.", "success");
            form.reset();
            
            // Re-trigger calculator inputs
            const amountInput = document.getElementById('calc_amount');
            if (amountInput) amountInput.dispatchEvent(new Event('input'));

            await loadLoansPage(); // Refresh list

        } catch (err) {
            showToast(err.message || "Failed to submit loan application.", "error");
        } finally {
            setBtnLoading(submitBtn, false);
        }
    });
}
