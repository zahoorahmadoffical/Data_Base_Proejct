/* ==========================================================================
   NATIONAL BANK MANAGEMENT SYSTEM - CUSTOMER DASHBOARD JS CONTROLLER
   ========================================================================== */

let currentUser = null;
let userAccounts = [];
let userTransactions = [];

document.addEventListener('DOMContentLoaded', async () => {
    // Auth Guard
    currentUser = AuthService.checkAuth('customer');
    if (!currentUser) return;

    // UI Initializations
    initUIControls();
    
    // Load and Populate Dashboard Data
    await loadDashboardData();
});

// ==========================================================================
// UI GLOBAL CONTROLS
// ==========================================================================
function initUIControls() {
    // Set Profile Names
    const nameElements = document.querySelectorAll('.user-profile-name');
    nameElements.forEach(el => el.textContent = currentUser.name);
    
    // Collapsible Mobile Menu Sidebar Toggle
    const menuToggle = document.querySelector('.menu-toggle');
    const sidebar = document.querySelector('.dashboard-sidebar');
    if (menuToggle && sidebar) {
        menuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('active');
        });
    }

    // Close sidebar on window resize
    window.addEventListener('resize', () => {
        if (window.innerWidth > 768 && sidebar) {
            sidebar.classList.remove('active');
        }
    });

    // Dark Mode Theme Switcher
    const themeToggleBtn = document.querySelector('.theme-toggle');
    if (themeToggleBtn) {
        // Load preference
        const savedTheme = localStorage.getItem('nbms_theme');
        const themeIcon = themeToggleBtn.querySelector('i');
        
        if (savedTheme === 'dark') {
            document.body.classList.add('dark-theme');
            if (themeIcon) {
                themeIcon.className = 'fas fa-sun';
            }
        }

        themeToggleBtn.addEventListener('click', () => {
            document.body.classList.toggle('dark-theme');
            const isDark = document.body.classList.contains('dark-theme');
            localStorage.setItem('nbms_theme', isDark ? 'dark' : 'light');
            
            if (themeIcon) {
                themeIcon.className = isDark ? 'fas fa-sun' : 'fas fa-moon';
            }
            // Update charts colors if they exist
            updateChartsTheme();
        });
    }

    // Quick Transfer Handler
    const quickTransferForm = document.getElementById('quickTransferForm');
    if (quickTransferForm) {
        // Load beneficiaries into the quick transfer select
        loadQuickTransferBeneficiaries();

        quickTransferForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const receiverAcc = this.querySelector('#quick_receiver').value;
            const amount = this.querySelector('#quick_amount').value;
            const receiverSelect = this.querySelector('#quick_receiver');
            const selectedBeneficiary = receiverSelect.options[receiverSelect.selectedIndex];
            const bankName = selectedBeneficiary?.dataset.bankName || "National Bank";
            const isInternal = bankName.toLowerCase().includes('national');

            if (!receiverAcc || !amount) {
                showToast("Please choose a beneficiary and enter an amount.", "error");
                return;
            }

            const senderAcc = userAccounts[0]?.account_number; // Default to first account
            if (!senderAcc) {
                showToast("No active sender account found.", "error");
                return;
            }

            const submitBtn = this.querySelector('button[type="submit"]');

            try {
                setBtnLoading(submitBtn, true);
                
                await ApiService.request('/transfer', {
                    method: 'POST',
                    body: JSON.stringify({
                        sender_account_no: senderAcc,
                        receiver_account_no: receiverAcc,
                        receiver_bank_name: bankName,
                        receiver_bank_code: selectedBeneficiary?.dataset.bankCode || bankName,
                        amount: amount,
                        description: "Quick Transfer via Dashboard",
                        transfer_type: isInternal ? "Internal" : "Interbank"
                    })
                });

                showToast("Funds transferred successfully!", "success");
                this.reset();
                await loadDashboardData(); // Refresh metrics and lists

            } catch (err) {
                showToast(err.message || "Transfer failed.", "error");
            } finally {
                setBtnLoading(submitBtn, false);
            }
        });
    }

    // Logout Trigger
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            AuthService.logout();
        });
    }
}

// ==========================================================================
// DATA LOADING AND PRESENTATION BINDINGS
// ==========================================================================
async function loadDashboardData() {
    try {
        // 1. Fetch accounts
        userAccounts = await ApiService.request('/accounts');
        
        // Calculate Total Balance
        let totalBalance = 0;
        userAccounts.forEach(acc => {
            if (acc.status === 'Active') {
                totalBalance += parseFloat(acc.balance);
            }
        });
        
        // Format to Currency PKR
        document.getElementById('totalBalance').textContent = `PKR ${totalBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

        // 2. Fetch Loans
        const loans = await ApiService.request('/loans');
        const activeLoans = loans.filter(l => l.status === 'Approved');
        document.getElementById('activeLoansCount').textContent = activeLoans.length;

        // 3. Fetch Cards
        const cards = await ApiService.request('/cards');
        document.getElementById('cardsIssuedCount').textContent = cards.length;

        // 4. Fetch Transactions
        userTransactions = await ApiService.request('/transactions');
        document.getElementById('totalTransactionsCount').textContent = userTransactions.length;

        // Sort transactions descending by date
        userTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));

        // Populate Recent Transactions List
        populateRecentTransactionsList(userTransactions.slice(0, 5));

        // Populate Account Summary List
        populateAccountSummaryList(userAccounts);

        // Render Analytics Charts
        renderAnalyticsCharts(userTransactions);

    } catch (error) {
        console.error("Dashboard data load error:", error);
        showToast("Error loading dashboard data. Please try again.", "error");
    }
}

async function loadQuickTransferBeneficiaries() {
    const select = document.getElementById('quick_receiver');
    if (!select) return;
    
    try {
        const beneficiaries = await ApiService.request('/beneficiaries');
        select.innerHTML = '<option value="">Select Beneficiary</option>';
        
        beneficiaries.forEach(b => {
            const opt = document.createElement('option');
            opt.value = b.account_number;
            opt.dataset.bankName = b.bank_name || '';
            opt.dataset.bankCode = (b.bank_name || '').toLowerCase().includes('national') ? 'NBMS' : '';
            opt.textContent = `${b.full_name} (${b.bank_name})`;
            select.appendChild(opt);
        });
    } catch (err) {
        console.error("Error loading quick transfer beneficiaries list:", err);
    }
}

function populateAccountSummaryList(accounts) {
    const container = document.getElementById('accountSummaryList');
    if (!container) return;

    if (accounts.length === 0) {
        container.innerHTML = '<p class="text-center text-secondary">No active accounts.</p>';
        return;
    }

    container.innerHTML = accounts.map(acc => `
        <div class="account-summary-item">
            <div class="account-type-info">
                <h4>${acc.account_type} Account</h4>
                <p>${acc.account_number}</p>
            </div>
            <div class="account-type-balance">
                <h4>PKR ${parseFloat(acc.balance).toLocaleString('en-US', { minimumFractionDigits: 2 })}</h4>
                <p class="badge ${acc.status === 'Active' ? 'badge-success' : 'badge-danger'}">${acc.status}</p>
            </div>
        </div>
    `).join('');
}

function populateRecentTransactionsList(transactions) {
    const container = document.getElementById('recentTransactionsList');
    if (!container) return;

    if (transactions.length === 0) {
        container.innerHTML = '<p class="text-center text-secondary">No recent transactions.</p>';
        return;
    }

    container.innerHTML = transactions.map(t => {
        let typeClass = 'transfer';
        let amtSign = '-';
        let amtClass = 'outflow';
        let icon = 'fa-exchange-alt';

        if (t.transaction_type === 'Deposit') {
            typeClass = 'deposit';
            amtSign = '+';
            amtClass = 'inflow';
            icon = 'fa-arrow-down';
        } else if (t.transaction_type === 'Withdrawal') {
            typeClass = 'withdrawal';
            amtSign = '-';
            amtClass = 'outflow';
            icon = 'fa-arrow-up';
        }

        const dateStr = new Date(t.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

        return `
            <div class="transaction-list-item">
                <div class="transaction-main-info">
                    <div class="transaction-icon-box ${typeClass}">
                        <i class="fas ${icon}"></i>
                    </div>
                    <div class="transaction-desc">
                        <h4>${t.description}</h4>
                        <p>${dateStr}</p>
                    </div>
                </div>
                <div class="transaction-right-info">
                    <span class="transaction-amt ${amtClass}">${amtSign} PKR ${parseFloat(t.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                    <div class="transaction-ref">${t.reference_number}</div>
                </div>
            </div>
        `;
    }).join('');
}

// ==========================================================================
// CHART.JS INTEGRATIONS
// ==========================================================================
let txChart = null;
let depWithChart = null;
let spendingChart = null;

function renderAnalyticsCharts(transactions) {
    // Check if Chart.js is loaded
    if (typeof Chart === 'undefined') {
        console.warn("Chart.js not loaded yet. Skipping rendering.");
        return;
    }

    const isDark = document.body.classList.contains('dark-theme');
    const labelColor = isDark ? '#94A3B8' : '#64748B';
    const gridColor = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';

    // Group transaction history for metrics charts (e.g. past 7 days, dummy fallback if empty)
    // For demo purposes, we create styled visual datasets based on actual database entries
    let depositsTotal = 0;
    let withdrawalsTotal = 0;
    let transfersTotal = 0;

    transactions.forEach(t => {
        const amt = parseFloat(t.amount);
        if (t.transaction_type === 'Deposit') depositsTotal += amt;
        else if (t.transaction_type === 'Withdrawal') withdrawalsTotal += amt;
        else if (t.transaction_type === 'Transfer') transfersTotal += amt;
    });

    if (depositsTotal === 0 && withdrawalsTotal === 0 && transfersTotal === 0) {
        depositsTotal = 85000;
        withdrawalsTotal = 25000;
        transfersTotal = 15000;
    }

    // Chart 1: Transaction Overview (Line chart)
    const ctx1 = document.getElementById('transactionOverviewChart');
    if (ctx1) {
        if (txChart) txChart.destroy();
        txChart = new Chart(ctx1, {
            type: 'line',
            data: {
                labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
                datasets: [{
                    label: 'Income (PKR)',
                    data: [30000, 45000, 35000, 80000, 65000, depositsTotal || 95000],
                    borderColor: '#00C853',
                    backgroundColor: 'rgba(0, 200, 83, 0.05)',
                    tension: 0.4,
                    fill: true
                }, {
                    label: 'Expenses (PKR)',
                    data: [20000, 30000, 25000, 60000, 45000, (withdrawalsTotal + transfersTotal) || 40000],
                    borderColor: '#1E88E5',
                    backgroundColor: 'rgba(30, 136, 229, 0.05)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { labels: { color: labelColor } }
                },
                scales: {
                    x: { grid: { color: gridColor }, ticks: { color: labelColor } },
                    y: { grid: { color: gridColor }, ticks: { color: labelColor } }
                }
            }
        });
    }

    // Chart 2: Deposits vs Withdrawals (Bar chart)
    const ctx2 = document.getElementById('depositWithdrawalChart');
    if (ctx2) {
        if (depWithChart) depWithChart.destroy();
        depWithChart = new Chart(ctx2, {
            type: 'bar',
            data: {
                labels: ['Deposits', 'Withdrawals', 'Transfers'],
                datasets: [{
                    label: 'Volume (PKR)',
                    data: [depositsTotal, withdrawalsTotal, transfersTotal],
                    backgroundColor: ['#00C853', '#D32F2F', '#1E88E5'],
                    borderRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    x: { grid: { color: gridColor }, ticks: { color: labelColor } },
                    y: { grid: { color: gridColor }, ticks: { color: labelColor } }
                }
            }
        });
    }

    // Chart 3: Monthly Spending (Doughnut chart)
    const ctx3 = document.getElementById('monthlySpendingChart');
    if (ctx3) {
        if (spendingChart) spendingChart.destroy();
        spendingChart = new Chart(ctx3, {
            type: 'doughnut',
            data: {
                labels: ['Bills & Utilities', 'Shopping', 'Savings', 'Others'],
                datasets: [{
                    data: [25, 30, 35, 10],
                    backgroundColor: ['#FFA000', '#1E88E5', '#00C853', '#64748B'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { color: labelColor, boxWidth: 12 }
                    }
                }
            }
        });
    }
}

function updateChartsTheme() {
    if (txChart || depWithChart || spendingChart) {
        renderAnalyticsCharts(userTransactions);
    }
}
