/* ==========================================================================
   NATIONAL BANK MANAGEMENT SYSTEM - CORE API & MOCK DATABASE SERVICE
   ========================================================================== */

// Configuration
const DEFAULT_API_BASE_URL = ['http:', 'https:'].includes(window.location.protocol)
    ? `${window.location.origin}/api`
    : 'http://localhost:5000/api';
const STORED_API_BASE_URL = localStorage.getItem('NBMS_API_BASE_URL');

const API_CONFIG = {
    BASE_URL: window.NBMS_API_BASE_URL || (window.location.protocol === 'file:' ? STORED_API_BASE_URL : null) || DEFAULT_API_BASE_URL,
    USE_MOCK_API: false // Connected to real Flask REST API
};

// ==========================================================================
// MOCK DATABASE INITIALIZATION (LOCALSTORAGE)
// ==========================================================================
const MOCK_DB_VERSION = "1.0";

const DEFAULT_DB = {
    branches: [
        { branch_id: 1, name: "Main Headquarters", code: "NB001", address: "Sector F-6, Islamabad", city: "Islamabad" },
        { branch_id: 2, name: "Lahore Mall Branch", code: "NB002", address: "Gulberg III, Lahore", city: "Lahore" },
        { branch_id: 3, name: "Karachi Clifton Branch", code: "NB003", address: "Clifton Block 5, Karachi", city: "Karachi" }
    ],
    customers: [
        {
            customer_id: 1,
            full_name: "Muhammad Ali",
            father_name: "Tariq Ali",
            cnic: "37405-1234567-1",
            date_of_birth: "1992-06-15",
            gender: "Male",
            email: "ali@gmail.com",
            phone: "+92 300 1234567",
            address: "House 23, Street 5, F-8",
            city: "Islamabad",
            customer_type: "Individual",
            username: "customer",
            passwordHash: "Password123", // Storing in plain text for mock illustration
            status: "Active"
        },
        {
            customer_id: 2,
            full_name: "Ayesha Khan",
            father_name: "Sajid Khan",
            cnic: "42101-9876543-2",
            date_of_birth: "1995-03-22",
            gender: "Female",
            email: "ayesha@gmail.com",
            phone: "+92 321 9876543",
            address: "Apartment 4B, Clifton View",
            city: "Karachi",
            customer_type: "Individual",
            username: "ayesha",
            passwordHash: "Password123",
            status: "Active"
        }
    ],
    employees: [
        { employee_id: 1, full_name: "Jane Smith", role: "Manager", branch_id: 1 },
        { employee_id: 2, full_name: "Kamran Shah", role: "Cashier", branch_id: 1 }
    ],
    accounts: [
        {
            account_id: 1,
            customer_id: 1,
            account_number: "PK70NBMS00000123456789",
            account_type: "Savings",
            balance: 245000.00,
            currency: "PKR",
            branch: "Main Headquarters (NB001)",
            opened_date: "2024-01-15",
            status: "Active"
        },
        {
            account_id: 2,
            customer_id: 1,
            account_number: "PK70NBMS00000987654321",
            account_type: "Current",
            balance: 62300.50,
            currency: "PKR",
            branch: "Main Headquarters (NB001)",
            opened_date: "2024-04-10",
            status: "Active"
        },
        {
            account_id: 3,
            customer_id: 2,
            account_number: "PK70NBMS00000456123789",
            account_type: "Savings",
            balance: 1500000.00,
            currency: "PKR",
            branch: "Karachi Clifton Branch (NB003)",
            opened_date: "2023-11-20",
            status: "Active"
        }
    ],
    loans: [
        {
            loan_id: 1,
            customer_id: 1,
            loan_type: "Home Loan",
            principal_amount: 1500000,
            interest_rate: 8.5,
            loan_term_months: 60,
            monthly_payment: 30773,
            remaining_amount: 1120000,
            status: "Approved"
        },
        {
            loan_id: 2,
            customer_id: 1,
            loan_type: "Personal Loan",
            principal_amount: 200000,
            interest_rate: 12.0,
            loan_term_months: 24,
            monthly_payment: 9414,
            remaining_amount: 0,
            status: "Paid"
        },
        {
            loan_id: 3,
            customer_id: 2,
            loan_type: "Car Loan",
            principal_amount: 3500000,
            interest_rate: 9.5,
            loan_term_months: 36,
            monthly_payment: 112100,
            remaining_amount: 3200000,
            status: "Approved"
        }
    ],
    cards: [
        {
            card_id: 1,
            customer_id: 1,
            account_number: "PK70NBMS00000123456789",
            card_number: "4532718293847281",
            card_type: "Visa Debit",
            expiry_date: "12/28",
            daily_limit: 50000.00,
            status: "Active"
        },
        {
            card_id: 2,
            customer_id: 1,
            account_number: "PK70NBMS00000987654321",
            card_number: "5412759928374829",
            card_type: "Mastercard Credit",
            expiry_date: "08/29",
            daily_limit: 150000.00,
            status: "Frozen"
        }
    ],
    beneficiaries: [
        { beneficiary_id: 1, customer_id: 1, full_name: "Ayesha Khan", account_number: "PK70NBMS00000456123789", bank_name: "National Bank" },
        { beneficiary_id: 2, customer_id: 1, full_name: "Fatima Noor", account_number: "HBL00998822331", bank_name: "Habib Bank Limited" },
        { beneficiary_id: 3, customer_id: 1, full_name: "Zayn Malik", account_number: "BAF0012293847", bank_name: "Bank Alfalah" }
    ],
    transactions: [
        {
            transaction_id: 1,
            account_number: "PK70NBMS00000123456789",
            transaction_type: "Deposit",
            amount: 50000.00,
            balance_before: 195000.00,
            balance_after: 245000.00,
            description: "Cash deposit - Main Branch",
            reference_number: "TXN100001",
            date: "2026-06-05T10:30:00Z"
        },
        {
            transaction_id: 2,
            account_number: "PK70NBMS00000123456789",
            transaction_type: "Transfer",
            amount: 5000.00,
            balance_before: 250000.00,
            balance_after: 245000.00,
            description: "Transfer to Kamran Shah",
            reference_number: "TXN100002",
            date: "2026-06-06T14:20:00Z"
        },
        {
            transaction_id: 3,
            account_number: "PK70NBMS00000987654321",
            transaction_type: "Withdrawal",
            amount: 10000.00,
            balance_before: 72300.50,
            balance_after: 62300.50,
            description: "ATM Cash Withdrawal",
            reference_number: "TXN100003",
            date: "2026-06-06T18:45:00Z"
        }
    ],
    transfers: [
        {
            transfer_id: 1,
            sender_account_no: "PK70NBMS00000123456789",
            receiver_account_no: "PK70NBMS00000456123789",
            receiver_bank_name: "National Bank",
            receiver_bank_code: "NBMS",
            amount: 5000.00,
            transfer_type: "Internal",
            status: "Success",
            date: "2026-06-06T14:20:00Z"
        }
    ],
    admin: {
        username: "admin",
        passwordHash: "Password123"
    }
};

// Seed LocalStorage
function initMockDB() {
    if (!localStorage.getItem('NBMS_MOCK_DB') || localStorage.getItem('NBMS_MOCK_DB_VER') !== MOCK_DB_VERSION) {
        localStorage.setItem('NBMS_MOCK_DB', JSON.stringify(DEFAULT_DB));
        localStorage.setItem('NBMS_MOCK_DB_VER', MOCK_DB_VERSION);
    }
}
initMockDB();

// DB Accessors
const getDB = () => JSON.parse(localStorage.getItem('NBMS_MOCK_DB'));
const saveDB = (db) => localStorage.setItem('NBMS_MOCK_DB', JSON.stringify(db));

// ==========================================================================
// TOAST NOTIFICATIONS SERVICE
// ==========================================================================
function showToast(message, type = 'success') {
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let icon = 'fa-check-circle';
    if (type === 'error') icon = 'fa-times-circle';
    if (type === 'warning') icon = 'fa-exclamation-triangle';
    
    toast.innerHTML = `
        <i class="fas ${icon} toast-icon"></i>
        <div class="toast-message">${message}</div>
    `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'toast-in 0.3s forwards reverse cubic-bezier(0.175, 0.885, 0.32, 1.275)';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// ==========================================================================
// LOADING SPINNER UTILITIES
// ==========================================================================
function setBtnLoading(btnElement, isLoading) {
    if (!btnElement) return;
    if (isLoading) {
        btnElement.classList.add('btn-loading');
        btnElement.setAttribute('disabled', 'true');
    } else {
        btnElement.classList.remove('btn-loading');
        btnElement.removeAttribute('disabled');
    }
}

// ==========================================================================
// AUTHENTICATION GUARDS
// ==========================================================================
const tokenKey = 'nbms_jwt_token';
const userSessionKey = 'nbms_current_user';

const AuthService = {
    setToken: (token) => localStorage.setItem(tokenKey, token),
    getToken: () => localStorage.getItem(tokenKey),
    setCurrentUser: (user) => localStorage.setItem(userSessionKey, JSON.stringify(user)),
    getCurrentUser: () => {
        const user = localStorage.getItem(userSessionKey);
        return user ? JSON.parse(user) : null;
    },
    logout: () => {
        localStorage.removeItem(tokenKey);
        localStorage.removeItem(userSessionKey);
        window.location.href = 'login.html';
    },
    checkAuth: (requiredRole = 'customer') => {
        const token = localStorage.getItem(tokenKey);
        const user = AuthService.getCurrentUser();
        
        if (!token || !user) {
            window.location.href = 'login.html';
            return null;
        }

        if (requiredRole === 'admin' && user.role !== 'admin') {
            window.location.href = 'dashboard.html';
            return null;
        }

        if (requiredRole === 'customer' && user.role === 'admin') {
            window.location.href = 'admin.html';
            return null;
        }

        return user;
    }
};

// ==========================================================================
// CENTRAL API LAYER (Connected ready + Mock Mode)
// ==========================================================================
const ApiService = {
    async request(endpoint, options = {}) {
        // Prepare headers
        const headers = {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        };
        const token = AuthService.getToken();
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const config = {
            ...options,
            headers
        };

        // ── REAL FLASK BACKEND MODE ──────────────────────────────────────────
        if (!API_CONFIG.USE_MOCK_API) {
            try {
                const response = await fetch(`${API_CONFIG.BASE_URL}${endpoint}`, config);
                const data = await response.json();
                if (!response.ok) {
                    throw new Error(data.message || 'Request failed.');
                }
                // For /login, store the JWT token returned by Flask
                if (endpoint === '/login' && data.token) {
                    AuthService.setToken(data.token);
                    AuthService.setCurrentUser(data.user);
                }
                return data;
            } catch (err) {
                console.error('Flask API error:', err);
                throw err;
            }
        }

        // ==========================================================================
        // LOCAL STORAGE MOCK ENDPOINT MAPPINGS
        // ==========================================================================
        return new Promise((resolve, reject) => {
            // Simulate network latency
            setTimeout(() => {
                const db = getDB();
                const pathParts = endpoint.split('?')[0].split('/');
                const method = options.method ? options.method.toUpperCase() : 'GET';
                const body = options.body ? JSON.parse(options.body) : null;

                try {
                    // POST /login
                    if (method === 'POST' && endpoint === '/login') {
                        const { username, password } = body;
                        
                        // Check admin login
                        if (db.admin.username === username && db.admin.passwordHash === password) {
                            const adminUser = { id: 0, name: "System Administrator", username: "admin", role: "admin" };
                            AuthService.setToken("mock_jwt_token_admin_12345");
                            AuthService.setCurrentUser(adminUser);
                            resolve({ success: true, user: adminUser, message: "Admin authenticated." });
                            return;
                        }

                        // Check customers
                        const customer = db.customers.find(c => c.username === username && c.passwordHash === password);
                        if (customer) {
                            if (customer.status !== 'Active') {
                                reject(new Error("Your account is suspended. Contact administration."));
                                return;
                            }
                            const user = { id: customer.customer_id, name: customer.full_name, username: customer.username, role: "customer" };
                            AuthService.setToken(`mock_jwt_token_customer_${customer.customer_id}`);
                            AuthService.setCurrentUser(user);
                            resolve({ success: true, user, message: "Successfully logged in." });
                        } else {
                            reject(new Error("Invalid username or password."));
                        }
                        return;
                    }

                    // POST /register
                    if (method === 'POST' && endpoint === '/register') {
                        // Check username exists
                        const exists = db.customers.some(c => c.username === body.username);
                        if (exists) {
                            reject(new Error("Username is already taken."));
                            return;
                        }

                        // Add customer
                        const newId = db.customers.length + 1;
                        const newCustomer = {
                            customer_id: newId,
                            full_name: body.full_name,
                            father_name: body.father_name,
                            cnic: body.cnic,
                            date_of_birth: body.date_of_birth,
                            gender: body.gender,
                            email: body.email,
                            phone: body.phone,
                            address: body.address,
                            city: body.city,
                            customer_type: "Individual",
                            username: body.username,
                            passwordHash: body.password,
                            status: "Active"
                        };
                        db.customers.push(newCustomer);

                        // Auto-create standard Savings and Current Accounts for the new customer
                        const accNo1 = "PK70NBMS00" + Math.floor(100000000000 + Math.random() * 900000000000);
                        const accNo2 = "PK70NBMS00" + Math.floor(100000000000 + Math.random() * 900000000000);
                        
                        db.accounts.push({
                            account_id: db.accounts.length + 1,
                            customer_id: newId,
                            account_number: accNo1,
                            account_type: "Savings",
                            balance: 10000.00, // Initial welcome deposit
                            currency: "PKR",
                            branch: "Main Headquarters (NB001)",
                            opened_date: new Date().toISOString().split('T')[0],
                            status: "Active"
                        });
                        
                        db.accounts.push({
                            account_id: db.accounts.length + 2,
                            customer_id: newId,
                            account_number: accNo2,
                            account_type: "Current",
                            balance: 5000.00,
                            currency: "PKR",
                            branch: "Main Headquarters (NB001)",
                            opened_date: new Date().toISOString().split('T')[0],
                            status: "Active"
                        });

                        // Issue a debit card
                        const cardNo = "4" + Math.floor(100000000000000 + Math.random() * 900000000000000);
                        db.cards.push({
                            card_id: db.cards.length + 1,
                            customer_id: newId,
                            account_number: accNo1,
                            card_number: cardNo,
                            card_type: "Visa Debit",
                            expiry_date: "12/30",
                            daily_limit: 50000.00,
                            status: "Active"
                        });

                        saveDB(db);
                        resolve({ success: true, message: "Registration successful." });
                        return;
                    }

                    // Protect other mock endpoints
                    const loggedInUser = AuthService.getCurrentUser();
                    if (!loggedInUser) {
                        reject(new Error("Unauthorized access."));
                        return;
                    }

                    // GET /customers
                    if (method === 'GET' && endpoint === '/customers') {
                        resolve(db.customers);
                        return;
                    }

                    // GET /accounts
                    if (method === 'GET' && endpoint === '/accounts') {
                        if (loggedInUser.role === 'admin') {
                            resolve(db.accounts);
                        } else {
                            const customerAccounts = db.accounts.filter(a => a.customer_id === loggedInUser.id);
                            resolve(customerAccounts);
                        }
                        return;
                    }

                    // GET /transactions
                    if (method === 'GET' && endpoint === '/transactions') {
                        if (loggedInUser.role === 'admin') {
                            resolve(db.transactions);
                        } else {
                            // Find accounts of the user
                            const accNumbers = db.accounts.filter(a => a.customer_id === loggedInUser.id).map(a => a.account_number);
                            const customerTxns = db.transactions.filter(t => accNumbers.includes(t.account_number));
                            resolve(customerTxns);
                        }
                        return;
                    }

                    // GET /loans
                    if (method === 'GET' && endpoint === '/loans') {
                        if (loggedInUser.role === 'admin') {
                            resolve(db.loans);
                        } else {
                            const customerLoans = db.loans.filter(l => l.customer_id === loggedInUser.id);
                            resolve(customerLoans);
                        }
                        return;
                    }

                    // GET /cards
                    if (method === 'GET' && endpoint === '/cards') {
                        if (loggedInUser.role === 'admin') {
                            resolve(db.cards);
                        } else {
                            const customerCards = db.cards.filter(c => c.customer_id === loggedInUser.id);
                            resolve(customerCards);
                        }
                        return;
                    }

                    // GET /beneficiaries
                    if (method === 'GET' && endpoint === '/beneficiaries') {
                        const list = db.beneficiaries.filter(b => b.customer_id === loggedInUser.id);
                        resolve(list);
                        return;
                    }

                    // POST /deposit
                    if (method === 'POST' && endpoint === '/deposit') {
                        const { account_number, amount } = body;
                        const amt = parseFloat(amount);
                        const acc = db.accounts.find(a => a.account_number === account_number);
                        if (!acc) {
                            reject(new Error("Account not found."));
                            return;
                        }
                        acc.balance = parseFloat(acc.balance) + amt;
                        const txnId = db.transactions.length + 1;
                        db.transactions.push({
                            transaction_id: txnId,
                            account_number,
                            transaction_type: "Deposit",
                            amount: amt,
                            balance_before: acc.balance - amt,
                            balance_after: acc.balance,
                            description: "Online Account Deposit",
                            reference_number: `DEP${100000 + txnId}`,
                            date: new Date().toISOString()
                        });
                        saveDB(db);
                        resolve({ success: true, balance: acc.balance });
                        return;
                    }

                    // POST /withdraw
                    if (method === 'POST' && endpoint === '/withdraw') {
                        const { account_number, amount } = body;
                        const amt = parseFloat(amount);
                        const acc = db.accounts.find(a => a.account_number === account_number);
                        if (!acc) {
                            reject(new Error("Account not found."));
                            return;
                        }
                        if (acc.balance < amt) {
                            reject(new Error("Insufficient balance."));
                            return;
                        }
                        acc.balance = parseFloat(acc.balance) - amt;
                        const txnId = db.transactions.length + 1;
                        db.transactions.push({
                            transaction_id: txnId,
                            account_number,
                            transaction_type: "Withdrawal",
                            amount: amt,
                            balance_before: acc.balance + amt,
                            balance_after: acc.balance,
                            description: "Online Cash Withdrawal",
                            reference_number: `WTH${100000 + txnId}`,
                            date: new Date().toISOString()
                        });
                        saveDB(db);
                        resolve({ success: true, balance: acc.balance });
                        return;
                    }

                    // POST /transfer
                    if (method === 'POST' && endpoint === '/transfer') {
                        const { sender_account_no, receiver_account_no, receiver_bank_name, receiver_bank_code, amount, description, transfer_type } = body;
                        const amt = parseFloat(amount);
                        
                        const senderAcc = db.accounts.find(a => a.account_number === sender_account_no);
                        if (!senderAcc) {
                            reject(new Error("Sender account not found."));
                            return;
                        }
                        if (senderAcc.balance < amt) {
                            reject(new Error("Insufficient balance for this transfer."));
                            return;
                        }

                        // Execute sender balance decrease
                        senderAcc.balance = parseFloat(senderAcc.balance) - amt;
                        
                        const txnId = db.transactions.length + 1;
                        db.transactions.push({
                            transaction_id: txnId,
                            account_number: sender_account_no,
                            transaction_type: "Transfer",
                            amount: amt,
                            balance_before: senderAcc.balance + amt,
                            balance_after: senderAcc.balance,
                            description: description || `Transfer to ${receiver_account_no} (${receiver_bank_name})`,
                            reference_number: `TXN${100000 + txnId}`,
                            date: new Date().toISOString()
                        });

                        // If internal, credit the receiver
                        if (transfer_type === "Internal") {
                            const receiverAcc = db.accounts.find(a => a.account_number === receiver_account_no);
                            if (receiverAcc) {
                                receiverAcc.balance = parseFloat(receiverAcc.balance) + amt;
                                db.transactions.push({
                                    transaction_id: db.transactions.length + 1,
                                    account_number: receiver_account_no,
                                    transaction_type: "Deposit",
                                    amount: amt,
                                    balance_before: receiverAcc.balance - amt,
                                    balance_after: receiverAcc.balance,
                                    description: `Transfer received from ${sender_account_no}`,
                                    reference_number: `TXN${100000 + txnId}`,
                                    date: new Date().toISOString()
                                });
                            }
                        }

                        // Store in transfers table
                        const transferId = db.transfers.length + 1;
                        db.transfers.push({
                            transfer_id: transferId,
                            sender_account_no,
                            receiver_account_no,
                            receiver_bank_name: receiver_bank_name || "National Bank",
                            receiver_bank_code: receiver_bank_code || "NBMS",
                            amount: amt,
                            transfer_type,
                            status: "Success",
                            date: new Date().toISOString()
                        });

                        saveDB(db);
                        resolve({ success: true, balance: senderAcc.balance });
                        return;
                    }

                    // PUT /profile
                    if (method === 'PUT' && endpoint === '/profile') {
                        const customer = db.customers.find(c => c.customer_id === loggedInUser.id);
                        if (!customer) {
                            reject(new Error("Customer not found."));
                            return;
                        }
                        
                        if (body.email) customer.email = body.email;
                        if (body.phone) customer.phone = body.phone;
                        if (body.address) customer.address = body.address;
                        if (body.city) customer.city = body.city;
                        
                        if (body.current_password && body.new_password) {
                            if (customer.passwordHash !== body.current_password) {
                                reject(new Error("Incorrect current password."));
                                return;
                            }
                            customer.passwordHash = body.new_password;
                        }

                        saveDB(db);
                        resolve({ success: true, message: "Profile updated successfully." });
                        return;
                    }

                    // DELETE /beneficiary
                    if (method === 'DELETE' && endpoint.startsWith('/beneficiary')) {
                        // Endpoint layout: /beneficiary?id=X
                        const urlParams = new URLSearchParams(endpoint.split('?')[1]);
                        const bid = parseInt(urlParams.get('id'));
                        
                        const initialLength = db.beneficiaries.length;
                        db.beneficiaries = db.beneficiaries.filter(b => b.beneficiary_id !== bid);
                        
                        if (db.beneficiaries.length === initialLength) {
                            reject(new Error("Beneficiary not found."));
                        } else {
                            saveDB(db);
                            resolve({ success: true, message: "Beneficiary deleted." });
                        }
                        return;
                    }

                    // POST /beneficiary (Add Beneficiary)
                    if (method === 'POST' && endpoint === '/beneficiary') {
                        const bid = db.beneficiaries.length + 1;
                        const newB = {
                            beneficiary_id: bid,
                            customer_id: loggedInUser.id,
                            full_name: body.full_name,
                            account_number: body.account_number,
                            bank_name: body.bank_name
                        };
                        db.beneficiaries.push(newB);
                        saveDB(db);
                        resolve({ success: true, beneficiary: newB });
                        return;
                    }

                    // PUT /beneficiary (Edit Beneficiary)
                    if (method === 'PUT' && endpoint === '/beneficiary') {
                        const idx = db.beneficiaries.findIndex(b => b.beneficiary_id === body.beneficiary_id);
                        if (idx !== -1) {
                            db.beneficiaries[idx].full_name = body.full_name;
                            db.beneficiaries[idx].account_number = body.account_number;
                            db.beneficiaries[idx].bank_name = body.bank_name;
                            saveDB(db);
                            resolve({ success: true });
                        } else {
                            reject(new Error("Beneficiary not found."));
                        }
                        return;
                    }

                    // POST /loans (Apply for Loan)
                    if (method === 'POST' && endpoint === '/loans') {
                        const lid = db.loans.length + 1;
                        const amt = parseFloat(body.principal_amount);
                        const rate = parseFloat(body.interest_rate);
                        const term = parseInt(body.loan_term_months);
                        
                        // Formula for monthly repayment: P * r * (1+r)^n / ((1+r)^n - 1) where r is monthly interest rate
                        const monthlyRate = (rate / 100) / 12;
                        const monthlyRepayment = Math.round(amt * monthlyRate * Math.pow(1 + monthlyRate, term) / (Math.pow(1 + monthlyRate, term) - 1));

                        const newLoan = {
                            loan_id: lid,
                            customer_id: loggedInUser.id,
                            loan_type: body.loan_type,
                            principal_amount: amt,
                            interest_rate: rate,
                            loan_term_months: term,
                            monthly_payment: monthlyRepayment,
                            remaining_amount: amt,
                            status: "Pending" // Starts as pending, needs admin approval
                        };
                        db.loans.push(newLoan);
                        saveDB(db);
                        resolve({ success: true, loan: newLoan });
                        return;
                    }

                    // PUT /cards (Freeze/Unfreeze card)
                    if (method === 'PUT' && endpoint === '/cards') {
                        const { card_id, status, daily_limit } = body;
                        const card = db.cards.find(c => c.card_id === card_id);
                        if (!card) {
                            reject(new Error("Card not found."));
                            return;
                        }
                        if (status) card.status = status;
                        if (daily_limit) card.daily_limit = parseFloat(daily_limit);
                        saveDB(db);
                        resolve({ success: true, card });
                        return;
                    }

                    // ==========================================================
                    // ADMIN SPECIFIC ENDPOINTS
                    // ==========================================================
                    if (loggedInUser.role === 'admin') {
                        // PUT /admin/loan-approve (Approve Loan)
                        if (method === 'PUT' && endpoint === '/admin/loan-approve') {
                            const { loan_id, status } = body;
                            const loan = db.loans.find(l => l.loan_id === loan_id);
                            if (!loan) {
                                reject(new Error("Loan application not found."));
                                return;
                            }
                            loan.status = status; // Approved, Rejected, Paid
                            
                            // If approved, deposit money into client's primary account
                            if (status === 'Approved') {
                                const clientAcc = db.accounts.find(a => a.customer_id === loan.customer_id && a.account_type === 'Savings');
                                if (clientAcc) {
                                    clientAcc.balance = parseFloat(clientAcc.balance) + parseFloat(loan.principal_amount);
                                    db.transactions.push({
                                        transaction_id: db.transactions.length + 1,
                                        account_number: clientAcc.account_number,
                                        transaction_type: "Deposit",
                                        amount: loan.principal_amount,
                                        balance_before: clientAcc.balance - loan.principal_amount,
                                        balance_after: clientAcc.balance,
                                        description: `Loan Disbursement - ${loan.loan_type}`,
                                        reference_number: `DISB${100000 + loan.loan_id}`,
                                        date: new Date().toISOString()
                                    });
                                }
                            }
                            saveDB(db);
                            resolve({ success: true, loan });
                            return;
                        }

                        // POST /admin/customer-status (Block/Unblock)
                        if (method === 'POST' && endpoint === '/admin/customer-status') {
                            const { customer_id, status } = body;
                            const customer = db.customers.find(c => c.customer_id === customer_id);
                            if (!customer) {
                                reject(new Error("Customer not found."));
                                return;
                            }
                            customer.status = status;
                            saveDB(db);
                            resolve({ success: true, customer });
                            return;
                        }
                    }

                    reject(new Error("Mock endpoint mapping not found."));
                } catch (err) {
                    reject(err);
                }
            }, 600); // Network latency animation
        });
    }
};
