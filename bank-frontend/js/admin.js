/* ==========================================================================
   NATIONAL BANK MANAGEMENT SYSTEM - SYSTEM ADMIN JS CONTROLLER
   ========================================================================== */

let currentUser = null;
let allCustomers = [];
let allAccounts = [];
let allLoans = [];
let allTransfers = [];
let allBranches = [];
let allEmployees = [];

document.addEventListener('DOMContentLoaded', async () => {
    // Auth Guard
    currentUser = AuthService.checkAuth('admin');
    if (!currentUser) return;

    // UI Initializations
    initUIControls();

    // Load full admin data
    await loadAdminDashboard();
});

function initUIControls() {
    // Top admin name
    const nameEl = document.querySelector('.user-profile-name');
    if (nameEl) nameEl.textContent = "Admin Area";

    // Collapsible Sidebar Mobile Toggle
    const menuToggle = document.querySelector('.menu-toggle');
    const sidebar = document.querySelector('.dashboard-sidebar');
    if (menuToggle && sidebar) {
        menuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('active');
        });
    }

    // Admin Tabs Switching
    const tabBtns = document.querySelectorAll('.sidebar-menu-item a[data-target]');
    const tabPanes = document.querySelectorAll('.admin-tab-pane');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Remove active states from sidebar
            document.querySelectorAll('.sidebar-menu-item').forEach(li => li.classList.remove('active'));
            this.closest('.sidebar-menu-item').classList.add('active');

            // Hide all sections
            tabPanes.forEach(pane => pane.classList.remove('active'));

            // Show active section
            const targetId = this.getAttribute('data-target');
            const activePane = document.getElementById(targetId);
            if (activePane) activePane.classList.add('active');

            // Set Title Header text
            const titleEl = document.querySelector('.page-title');
            if (titleEl) titleEl.textContent = this.textContent.trim();

            // Auto close drawer menu
            if (sidebar) sidebar.classList.remove('active');
        });
    });

    // Theme Toggle
    const themeToggleBtn = document.querySelector('.theme-toggle');
    if (themeToggleBtn) {
        const savedTheme = localStorage.getItem('nbms_theme');
        const themeIcon = themeToggleBtn.querySelector('i');
        
        if (savedTheme === 'dark') {
            document.body.classList.add('dark-theme');
            if (themeIcon) themeIcon.className = 'fas fa-sun';
        }

        themeToggleBtn.addEventListener('click', () => {
            document.body.classList.toggle('dark-theme');
            const isDark = document.body.classList.contains('dark-theme');
            localStorage.setItem('nbms_theme', isDark ? 'dark' : 'light');
            if (themeIcon) themeIcon.className = isDark ? 'fas fa-sun' : 'fas fa-moon';
        });
    }

    // Logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            AuthService.logout();
        });
    }
}

// ==========================================================================
// DATA LOADING AND REFRESH BINDING
// ==========================================================================
async function loadAdminDashboard() {
    try {
        // Fetch all components
        allCustomers = await ApiService.request('/customers');
        allAccounts = await ApiService.request('/accounts');
        allLoans = await ApiService.request('/loans');
        allBranches = await ApiService.request('/branches');
        allEmployees = await ApiService.request('/employees');
        allTransfers = await ApiService.request('/transfers');

        // Populate Dashboard cards
        renderSummaryMetrics();

        // Populate Modules Tables
        renderCustomersTable();
        renderAccountsTable();
        renderLoansTable();
        renderBranchesTable();
        renderEmployeesTable();

    } catch (err) {
        console.error("Admin dashboard data load error:", err);
        showToast("Error loading administration assets.", "error");
    }
}

function renderSummaryMetrics() {
    // 1. Total Customers
    document.getElementById('admin_total_customers').textContent = allCustomers.length;
    
    // 2. Total Accounts
    document.getElementById('admin_total_accounts').textContent = allAccounts.length;

    // 3. Total Deposits (Balance Sum)
    const depositsSum = allAccounts.reduce((sum, a) => sum + parseFloat(a.balance), 0);
    document.getElementById('admin_total_deposits').textContent = `PKR ${Math.round(depositsSum).toLocaleString()}`;

    // 4. Total Loans Principal Sum
    const activeLoans = allLoans.filter(l => l.status === 'Approved');
    const loansSum = activeLoans.reduce((sum, l) => sum + parseFloat(l.principal_amount), 0);
    document.getElementById('admin_total_loans').textContent = `PKR ${Math.round(loansSum).toLocaleString()}`;

    // 5. Total Transfers Sum
    const transfersSum = allTransfers.reduce((sum, t) => sum + parseFloat(t.amount), 0);
    document.getElementById('admin_total_transfers').textContent = `PKR ${Math.round(transfersSum).toLocaleString()}`;
}

// ==========================================================================
// MODULES RENDER LAYOUTS
// ==========================================================================

// Customers Table CRUD
function renderCustomersTable() {
    const tbody = document.getElementById('adminCustomersBody');
    if (!tbody) return;

    tbody.innerHTML = allCustomers.map(c => `
        <tr>
            <td><code>#CST-${c.customer_id.toString().padStart(4, '0')}</code></td>
            <td><strong>${c.full_name}</strong></td>
            <td>${c.cnic}</td>
            <td>${c.email}</td>
            <td>${c.phone}</td>
            <td>${c.city}</td>
            <td><span class="badge ${c.status === 'Active' ? 'badge-success' : 'badge-danger'}">${c.status}</span></td>
            <td>
                <button class="btn btn-outline btn-sm btn-admin-toggle-customer" data-id="${c.customer_id}" data-status="${c.status}">
                    <i class="fas ${c.status === 'Active' ? 'fa-ban' : 'fa-check'}"></i> 
                    ${c.status === 'Active' ? 'Block' : 'Activate'}
                </button>
            </td>
        </tr>
    `).join('');

    // Attach Toggle actions
    tbody.querySelectorAll('.btn-admin-toggle-customer').forEach(btn => {
        btn.addEventListener('click', async function() {
            const customerId = parseInt(this.getAttribute('data-id'));
            const currentStatus = this.getAttribute('data-status');
            const targetStatus = currentStatus === 'Active' ? 'Suspended' : 'Active';

            try {
                await ApiService.request('/admin/customer-status', {
                    method: 'POST',
                    body: JSON.stringify({ customer_id: customerId, status: targetStatus })
                });

                showToast(`Customer status updated to ${targetStatus}.`, "success");
                await loadAdminDashboard();
            } catch (err) {
                showToast(err.message || "Failed to edit customer.", "error");
            }
        });
    });
}

// Accounts Table CRUD
function renderAccountsTable() {
    const tbody = document.getElementById('adminAccountsBody');
    if (!tbody) return;

    tbody.innerHTML = allAccounts.map(a => `
        <tr>
            <td><strong>${a.account_number}</strong></td>
            <td>${a.account_type}</td>
            <td><strong>PKR ${parseFloat(a.balance).toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong></td>
            <td>${a.branch}</td>
            <td>${a.opened_date}</td>
            <td><span class="badge ${a.status === 'Active' ? 'badge-success' : 'badge-danger'}">${a.status}</span></td>
        </tr>
    `).join('');
}

// Loans Table - Decisive Operations (Approve / Reject)
function renderLoansTable() {
    const tbody = document.getElementById('adminLoansBody');
    if (!tbody) return;

    tbody.innerHTML = allLoans.map(l => {
        let actionButtons = '';
        if (l.status === 'Pending') {
            actionButtons = `
                <button class="btn btn-accent btn-sm btn-admin-loan-approve" data-id="${l.loan_id}" data-status="Approved">
                    <i class="fas fa-check"></i> Approve
                </button>
                <button class="btn btn-secondary btn-sm btn-admin-loan-reject" data-id="${l.loan_id}" data-status="Rejected" style="color: var(--danger-color); border-color: var(--danger-color);">
                    <i class="fas fa-times"></i> Reject
                </button>
            `;
        } else {
            actionButtons = `<span class="text-secondary" style="font-size: 0.85rem;">Completed</span>`;
        }

        return `
            <tr>
                <td><code>#LN-${l.loan_id.toString().padStart(4, '0')}</code></td>
                <td>Customer ID: ${l.customer_id}</td>
                <td><strong>${l.loan_type}</strong></td>
                <td><strong>PKR ${parseFloat(l.principal_amount).toLocaleString()}</strong></td>
                <td>${l.interest_rate}%</td>
                <td>${l.loan_term_months} Months</td>
                <td>PKR ${parseFloat(l.monthly_payment).toLocaleString()}</td>
                <td><span class="badge ${l.status === 'Approved' ? 'badge-info' : l.status === 'Paid' ? 'badge-success' : l.status === 'Rejected' ? 'badge-danger' : 'badge-warning'}">${l.status}</span></td>
                <td><div class="flex" style="gap: 5px;">${actionButtons}</div></td>
            </tr>
        `;
    }).join('');

    // Attach Loan Decisions Action handlers
    tbody.querySelectorAll('.btn-admin-loan-approve, .btn-admin-loan-reject').forEach(btn => {
        btn.addEventListener('click', async function() {
            const id = parseInt(this.getAttribute('data-id'));
            const decision = this.getAttribute('data-status');

            try {
                await ApiService.request('/admin/loan-approve', {
                    method: 'PUT',
                    body: JSON.stringify({ loan_id: id, status: decision })
                });

                showToast(`Loan application successfully ${decision}!`, "success");
                await loadAdminDashboard();
            } catch (err) {
                showToast(err.message || "Failed to make decision on loan.", "error");
            }
        });
    });
}

// Branches Listing
function renderBranchesTable() {
    const tbody = document.getElementById('adminBranchesBody');
    if (!tbody) return;

    tbody.innerHTML = allBranches.map(b => `
        <tr>
            <td><code>#BR-${b.branch_id.toString().padStart(3, '0')}</code></td>
            <td><strong>${b.name}</strong></td>
            <td><code>${b.code}</code></td>
            <td>${b.address}</td>
            <td>${b.city}</td>
        </tr>
    `).join('');
}

// Employees Listing
function renderEmployeesTable() {
    const tbody = document.getElementById('adminEmployeesBody');
    if (!tbody) return;

    tbody.innerHTML = allEmployees.map(e => `
        <tr>
            <td><code>#EMP-${e.employee_id.toString().padStart(3, '0')}</code></td>
            <td><strong>${e.full_name}</strong></td>
            <td>${e.role}</td>
            <td>Branch ID: ${e.branch_id}</td>
        </tr>
    `).join('');
}
