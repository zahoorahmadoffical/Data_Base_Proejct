/* ==========================================================================
   NATIONAL BANK MANAGEMENT SYSTEM - TRANSACTIONS HISTORY JS CONTROLLER
   ========================================================================== */

let currentUser = null;
let allTransactions = [];
let filteredTransactions = [];

// Pagination Config
let currentPage = 1;
const itemsPerPage = 8;

document.addEventListener('DOMContentLoaded', async () => {
    // Auth guard
    currentUser = AuthService.checkAuth('customer');
    if (!currentUser) return;

    // Load data
    await loadTransactionsPage();
    initFilterHandlers();
    initExportHandlers();
});

async function loadTransactionsPage() {
    try {
        allTransactions = await ApiService.request('/transactions');
        
        // Sort by date descending initially
        allTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));
        filteredTransactions = [...allTransactions];
        
        renderTransactionsTable();
    } catch (err) {
        console.error("Error loading transactions:", err);
        showToast("Failed to load transactions.", "error");
    }
}

function renderTransactionsTable() {
    const tbody = document.getElementById('transactionsTableBody');
    if (!tbody) return;

    const startIdx = (currentPage - 1) * itemsPerPage;
    const endIdx = startIdx + itemsPerPage;
    const pageItems = filteredTransactions.slice(startIdx, endIdx);

    if (pageItems.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-center">No transactions match your search criteria.</td></tr>';
        updatePaginationInfo(0);
        return;
    }

    tbody.innerHTML = pageItems.map(t => {
        const dateStr = new Date(t.date).toLocaleDateString('en-US', {
            year: 'numeric', month: 'short', day: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });

        let sign = '-';
        let amtClass = 'outflow';
        if (t.transaction_type === 'Deposit') {
            sign = '+';
            amtClass = 'inflow';
        }

        return `
            <tr>
                <td><code>#TXN-${t.transaction_id.toString().padStart(5, '0')}</code></td>
                <td>${t.account_number}</td>
                <td><span class="badge ${t.transaction_type === 'Deposit' ? 'badge-success' : t.transaction_type === 'Withdrawal' ? 'badge-danger' : 'badge-info'}">${t.transaction_type}</span></td>
                <td><strong class="transaction-amt ${amtClass}">${sign} PKR ${parseFloat(t.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong></td>
                <td>PKR ${parseFloat(t.balance_before).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                <td>PKR ${parseFloat(t.balance_after).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                <td><em>${t.description}</em></td>
                <td>${dateStr}</td>
            </tr>
        `;
    }).join('');

    updatePaginationInfo(filteredTransactions.length);
}

// ==========================================================================
// SEARCH, SORT, FILTER CONTROLS
// ==========================================================================
function initFilterHandlers() {
    const searchInput = document.getElementById('searchTx');
    const filterType = document.getElementById('filterType');
    const sortField = document.getElementById('sortField');

    if (searchInput) {
        searchInput.addEventListener('input', applyFilters);
    }
    if (filterType) {
        filterType.addEventListener('change', applyFilters);
    }
    if (sortField) {
        sortField.addEventListener('change', applyFilters);
    }
}

function applyFilters() {
    const searchVal = document.getElementById('searchTx')?.value.toLowerCase().trim() || '';
    const typeVal = document.getElementById('filterType')?.value || 'All';
    const sortVal = document.getElementById('sortField')?.value || 'date-desc';

    filteredTransactions = allTransactions.filter(t => {
        // Search filter
        const matchSearch = t.description.toLowerCase().includes(searchVal) ||
                            t.reference_number.toLowerCase().includes(searchVal) ||
                            t.account_number.includes(searchVal);
                            
        // Type filter
        const matchType = (typeVal === 'All') || (t.transaction_type === typeVal);

        return matchSearch && matchType;
    });

    // Sorting algorithm
    if (sortVal === 'date-desc') {
        filteredTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));
    } else if (sortVal === 'date-asc') {
        filteredTransactions.sort((a, b) => new Date(a.date) - new Date(b.date));
    } else if (sortVal === 'amount-desc') {
        filteredTransactions.sort((a, b) => parseFloat(b.amount) - parseFloat(a.amount));
    } else if (sortVal === 'amount-asc') {
        filteredTransactions.sort((a, b) => parseFloat(a.amount) - parseFloat(b.amount));
    }

    currentPage = 1; // Reset to page 1
    renderTransactionsTable();
}

// ==========================================================================
// PAGINATION
// ==========================================================================
function updatePaginationInfo(totalCount) {
    const info = document.getElementById('paginationInfo');
    const prevBtn = document.getElementById('btnPrevPage');
    const nextBtn = document.getElementById('btnNextPage');
    
    if (!info) return;

    const totalPages = Math.ceil(totalCount / itemsPerPage);
    
    if (totalCount === 0) {
        info.textContent = 'Showing 0 of 0 entries';
        if (prevBtn) prevBtn.disabled = true;
        if (nextBtn) nextBtn.disabled = true;
        return;
    }

    const startIdx = (currentPage - 1) * itemsPerPage + 1;
    const endIdx = Math.min(currentPage * itemsPerPage, totalCount);

    info.textContent = `Showing ${startIdx}-${endIdx} of ${totalCount} entries`;

    if (prevBtn) {
        prevBtn.disabled = (currentPage === 1);
        prevBtn.onclick = () => {
            if (currentPage > 1) {
                currentPage--;
                renderTransactionsTable();
            }
        };
    }

    if (nextBtn) {
        nextBtn.disabled = (currentPage === totalPages);
        nextBtn.onclick = () => {
            if (currentPage < totalPages) {
                currentPage++;
                renderTransactionsTable();
            }
        };
    }
}

// ==========================================================================
// CSV EXPORT & PRINT LAYOUTS
// ==========================================================================
function initExportHandlers() {
    const btnCSV = document.getElementById('btnExportCSV');
    const btnPrint = document.getElementById('btnPrintTx');

    if (btnCSV) {
        btnCSV.addEventListener('click', () => {
            if (filteredTransactions.length === 0) {
                showToast("No data to export.", "warning");
                return;
            }

            let csvContent = "data:text/csv;charset=utf-8,";
            csvContent += "Transaction ID,Account Number,Transaction Type,Amount (PKR),Balance Before,Balance After,Description,Date\n";

            filteredTransactions.forEach(t => {
                const dateStr = new Date(t.date).toLocaleString().replace(/,/g, '');
                const descClean = t.description.replace(/,/g, ';');
                csvContent += `${t.transaction_id},${t.account_number},${t.transaction_type},${t.amount},${t.balance_before},${t.balance_after},${descClean},${dateStr}\n`;
            });

            const encodedUri = encodeURI(csvContent);
            const link = document.createElement("a");
            link.setAttribute("href", encodedUri);
            link.setAttribute("download", `NationalBank_Transactions_${new Date().toISOString().split('T')[0]}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            showToast("CSV file downloaded successfully.", "success");
        });
    }

    if (btnPrint) {
        btnPrint.addEventListener('click', () => {
            window.print();
        });
    }
}
