"""
=============================================================================
NATIONAL BANK MANAGEMENT SYSTEM - Flask REST API Backend
All endpoints consumed by the frontend js/api.js
=============================================================================
"""

from flask import Flask, request, jsonify, send_from_directory
from flask_jwt_extended import (
    JWTManager, create_access_token,
    jwt_required, get_jwt
)
from flask_cors import CORS
from datetime import datetime
import random, string, math
from pathlib import Path

from config import Config
from models import db, Branch, Customer, Login, Employee, Account, \
                   Loan, Card, Beneficiary, Transaction, Transfer

# ──────────────────────────────────────────────────────────────────────────────
# App factory
# ──────────────────────────────────────────────────────────────────────────────
app = Flask(__name__)
app.config.from_object(Config)
FRONTEND_DIR = Path(__file__).resolve().parent.parent / "bank-frontend"

db.init_app(app)
jwt = JWTManager(app)
CORS(app, resources={r"/api/*": {"origins": Config.CORS_ORIGINS}},
     supports_credentials=True)


# ──────────────────────────────────────────────────────────────────────────────
# Helpers
# ──────────────────────────────────────────────────────────────────────────────
def gen_account_number():
    return "PK70NBMS00" + ''.join(random.choices(string.digits, k=12))

def gen_card_number():
    return '4' + ''.join(random.choices(string.digits, k=15))

def gen_reference(prefix="TXN"):
    return prefix + ''.join(random.choices(string.digits, k=7))

def calc_monthly_payment(principal, annual_rate, term_months):
    r = (annual_rate / 100) / 12
    if r == 0:
        return round(principal / term_months, 2)
    mp = principal * r * math.pow(1 + r, term_months) / (math.pow(1 + r, term_months) - 1)
    return round(mp, 2)

def log_transaction(account_number, txn_type, amount, bal_before, bal_after, description, ref=None):
    txn = Transaction(
        account_number=account_number,
        transaction_type=txn_type,
        amount=amount,
        balance_before=round(bal_before, 2),
        balance_after=round(bal_after, 2),
        description=description,
        reference_number=ref or gen_reference(),
        date=datetime.utcnow()
    )
    db.session.add(txn)

def current_identity():
    return get_jwt().get('user', {})

def is_admin(identity):
    return identity.get('role') == 'admin'

def owns_account(identity, account):
    return account and (is_admin(identity) or account.customer_id == identity.get('id'))

def parse_positive_amount(value, field='amount'):
    try:
        amount = float(value)
    except (TypeError, ValueError):
        raise ValueError(f'{field.replace("_", " ").title()} must be a valid number.')
    if amount <= 0:
        raise ValueError(f'{field.replace("_", " ").title()} must be positive.')
    return amount


# ──────────────────────────────────────────────────────────────────────────────
# Auth Endpoints
# ──────────────────────────────────────────────────────────────────────────────

@app.route('/api/login', methods=['POST'])
def login():
    data = request.get_json(silent=True) or {}
    username = data.get('username', '').strip()
    password = data.get('password', '')

    if not username or not password:
        return jsonify({'message': 'Username and password are required.'}), 400

    login_rec = Login.query.filter_by(username=username).first()

    if not login_rec or not login_rec.check_password(password):
        return jsonify({'message': 'Invalid username or password.'}), 401

    customer = login_rec.customer
    if login_rec.role != 'admin' and customer.status != 'Active':
        return jsonify({'message': 'Your account has been suspended. Contact support.'}), 403

    identity = {
        'id':       customer.customer_id,
        'name':     customer.full_name,
        'username': login_rec.username,
        'role':     login_rec.role,
    }
    token = create_access_token(identity=str(customer.customer_id), additional_claims={'user': identity})
    return jsonify({'success': True, 'token': token, 'user': identity}), 200


@app.route('/api/register', methods=['POST'])
def register():
    data = request.get_json(silent=True) or {}

    required = ['full_name', 'father_name', 'cnic', 'date_of_birth',
                'gender', 'email', 'phone', 'address', 'city', 'username', 'password']
    missing = [f for f in required if not data.get(f)]
    if missing:
        return jsonify({'message': f'Missing fields: {", ".join(missing)}'}), 400

    if Login.query.filter_by(username=data['username']).first():
        return jsonify({'message': 'Username is already taken.'}), 409
    if Customer.query.filter_by(cnic=data['cnic']).first():
        return jsonify({'message': 'A customer with this CNIC already exists.'}), 409

    # Create customer
    customer = Customer(
        full_name=data['full_name'],   father_name=data['father_name'],
        cnic=data['cnic'],             date_of_birth=data['date_of_birth'],
        gender=data['gender'],         email=data['email'],
        phone=data['phone'],           address=data['address'],
        city=data['city'],             customer_type='Individual',
        status='Active'
    )
    db.session.add(customer)
    db.session.flush()   # get customer_id

    # Login record
    login_rec = Login(customer_id=customer.customer_id, username=data['username'], role='customer')
    login_rec.set_password(data['password'])
    db.session.add(login_rec)

    # Auto-create Savings & Current accounts
    acc_no_s = gen_account_number()
    acc_no_c = gen_account_number()
    savings = Account(customer_id=customer.customer_id, account_number=acc_no_s,
                      account_type='Savings', balance=10000.00, currency='PKR',
                      branch='Main Headquarters (NB001)',
                      opened_date=datetime.utcnow().date().isoformat(), status='Active')
    current = Account(customer_id=customer.customer_id, account_number=acc_no_c,
                      account_type='Current', balance=5000.00, currency='PKR',
                      branch='Main Headquarters (NB001)',
                      opened_date=datetime.utcnow().date().isoformat(), status='Active')
    db.session.add_all([savings, current])

    # Auto-issue Visa Debit card
    card = Card(customer_id=customer.customer_id, account_number=acc_no_s,
                card_number=gen_card_number(), card_type='Visa Debit',
                expiry_date='12/30', daily_limit=50000.00, status='Active')
    db.session.add(card)

    # Welcome deposit transaction
    db.session.flush()
    log_transaction(acc_no_s, 'Deposit', 10000.00, 0, 10000.00, 'Welcome Bonus Credit', 'DEP_WELCOME')

    db.session.commit()
    return jsonify({'success': True, 'message': 'Registration successful!'}), 201


# ──────────────────────────────────────────────────────────────────────────────
# Customer Endpoints (JWT protected)
# ──────────────────────────────────────────────────────────────────────────────

@app.route('/api/accounts', methods=['GET'])
@jwt_required()
def get_accounts():
    identity = current_identity()
    if is_admin(identity):
        accounts = Account.query.all()
    else:
        accounts = Account.query.filter_by(customer_id=identity['id']).all()
    return jsonify([a.to_dict() for a in accounts]), 200


@app.route('/api/transactions', methods=['GET'])
@jwt_required()
def get_transactions():
    identity = current_identity()
    if is_admin(identity):
        txns = Transaction.query.order_by(Transaction.date.desc()).all()
    else:
        acc_numbers = [a.account_number for a in
                       Account.query.filter_by(customer_id=identity['id']).all()]
        txns = (Transaction.query
                .filter(Transaction.account_number.in_(acc_numbers))
                .order_by(Transaction.date.desc())
                .all())
    return jsonify([t.to_dict() for t in txns]), 200


@app.route('/api/loans', methods=['GET'])
@jwt_required()
def get_loans():
    identity = current_identity()
    if is_admin(identity):
        loans = Loan.query.all()
    else:
        loans = Loan.query.filter_by(customer_id=identity['id']).all()
    return jsonify([l.to_dict() for l in loans]), 200


@app.route('/api/loans', methods=['POST'])
@jwt_required()
def apply_loan():
    identity = current_identity()
    data = request.get_json(silent=True) or {}

    try:
        principal = parse_positive_amount(data.get('principal_amount', 0), 'principal_amount')
        rate = parse_positive_amount(data.get('interest_rate', 0), 'interest_rate')
        term = int(data.get('loan_term_months', 0))
    except (TypeError, ValueError) as exc:
        return jsonify({'message': str(exc) or 'Loan values must be valid numbers.'}), 400
    loan_type   = data.get('loan_type', '')

    if term <= 0 or not loan_type:
        return jsonify({'message': 'All loan fields are required.'}), 400

    monthly = calc_monthly_payment(principal, rate, term)

    loan = Loan(customer_id=identity['id'], loan_type=loan_type,
                principal_amount=principal, interest_rate=rate,
                loan_term_months=term, monthly_payment=monthly,
                remaining_amount=principal, status='Pending')
    db.session.add(loan)
    db.session.commit()
    return jsonify({'success': True, 'loan': loan.to_dict()}), 201


@app.route('/api/cards', methods=['GET'])
@jwt_required()
def get_cards():
    identity = current_identity()
    if is_admin(identity):
        cards = Card.query.all()
    else:
        cards = Card.query.filter_by(customer_id=identity['id']).all()
    return jsonify([c.to_dict() for c in cards]), 200


@app.route('/api/cards', methods=['PUT'])
@jwt_required()
def update_card():
    identity = current_identity()
    data = request.get_json(silent=True) or {}
    card = Card.query.get(data.get('card_id'))
    if not card:
        return jsonify({'message': 'Card not found.'}), 404
    if not is_admin(identity) and card.customer_id != identity.get('id'):
        return jsonify({'message': 'You do not have access to this card.'}), 403
    if 'status' in data:
        card.status = data['status']
    if 'daily_limit' in data:
        try:
            card.daily_limit = parse_positive_amount(data['daily_limit'], 'daily_limit')
        except ValueError as exc:
            return jsonify({'message': str(exc)}), 400
    db.session.commit()
    return jsonify({'success': True, 'card': card.to_dict()}), 200


@app.route('/api/beneficiaries', methods=['GET'])
@jwt_required()
def get_beneficiaries():
    identity = current_identity()
    benes = Beneficiary.query.filter_by(customer_id=identity['id']).all()
    return jsonify([b.to_dict() for b in benes]), 200


@app.route('/api/beneficiary', methods=['POST'])
@jwt_required()
def add_beneficiary():
    identity = current_identity()
    data = request.get_json(silent=True) or {}
    if not all([data.get('full_name'), data.get('account_number'), data.get('bank_name')]):
        return jsonify({'message': 'All beneficiary fields are required.'}), 400
    bene = Beneficiary(customer_id=identity['id'],
                       full_name=data['full_name'],
                       account_number=data['account_number'],
                       bank_name=data['bank_name'])
    db.session.add(bene)
    db.session.commit()
    return jsonify({'success': True, 'beneficiary': bene.to_dict()}), 201


@app.route('/api/beneficiary', methods=['PUT'])
@jwt_required()
def edit_beneficiary():
    identity = current_identity()
    data = request.get_json(silent=True) or {}
    bene = Beneficiary.query.get(data.get('beneficiary_id'))
    if not bene:
        return jsonify({'message': 'Beneficiary not found.'}), 404
    if bene.customer_id != identity.get('id'):
        return jsonify({'message': 'You do not have access to this beneficiary.'}), 403
    bene.full_name      = data.get('full_name', bene.full_name)
    bene.account_number = data.get('account_number', bene.account_number)
    bene.bank_name      = data.get('bank_name', bene.bank_name)
    db.session.commit()
    return jsonify({'success': True}), 200


@app.route('/api/beneficiary', methods=['DELETE'])
@jwt_required()
def delete_beneficiary():
    identity = current_identity()
    bid = request.args.get('id', type=int)
    bene = Beneficiary.query.get(bid)
    if not bene:
        return jsonify({'message': 'Beneficiary not found.'}), 404
    if bene.customer_id != identity.get('id'):
        return jsonify({'message': 'You do not have access to this beneficiary.'}), 403
    db.session.delete(bene)
    db.session.commit()
    return jsonify({'success': True, 'message': 'Beneficiary deleted.'}), 200


# ──────────────────────────────────────────────────────────────────────────────
# Financial Operations
# ──────────────────────────────────────────────────────────────────────────────

@app.route('/api/deposit', methods=['POST'])
@jwt_required()
def deposit():
    identity = current_identity()
    data = request.get_json(silent=True) or {}
    acc = Account.query.filter_by(account_number=data.get('account_number')).first()
    if not acc:
        return jsonify({'message': 'Account not found.'}), 404
    if not owns_account(identity, acc):
        return jsonify({'message': 'You do not have access to this account.'}), 403
    if acc.status != 'Active':
        return jsonify({'message': 'Account is not active.'}), 400
    try:
        amount = parse_positive_amount(data.get('amount', 0))
    except ValueError as exc:
        return jsonify({'message': str(exc)}), 400

    bal_before = acc.balance
    acc.balance = round(acc.balance + amount, 2)
    log_transaction(acc.account_number, 'Deposit', amount, bal_before, acc.balance,
                    'Online Deposit', gen_reference('DEP'))
    db.session.commit()
    return jsonify({'success': True, 'balance': acc.balance}), 200


@app.route('/api/withdraw', methods=['POST'])
@jwt_required()
def withdraw():
    identity = current_identity()
    data = request.get_json(silent=True) or {}
    acc = Account.query.filter_by(account_number=data.get('account_number')).first()
    if not acc:
        return jsonify({'message': 'Account not found.'}), 404
    if not owns_account(identity, acc):
        return jsonify({'message': 'You do not have access to this account.'}), 403
    if acc.status != 'Active':
        return jsonify({'message': 'Account is not active.'}), 400
    try:
        amount = parse_positive_amount(data.get('amount', 0))
    except ValueError as exc:
        return jsonify({'message': str(exc)}), 400
    if acc.balance < amount:
        return jsonify({'message': 'Insufficient balance.'}), 400

    bal_before = acc.balance
    acc.balance = round(acc.balance - amount, 2)
    log_transaction(acc.account_number, 'Withdrawal', amount, bal_before, acc.balance,
                    'Online Withdrawal', gen_reference('WTH'))
    db.session.commit()
    return jsonify({'success': True, 'balance': acc.balance}), 200


@app.route('/api/transfer', methods=['POST'])
@jwt_required()
def transfer():
    identity = current_identity()
    data = request.get_json(silent=True) or {}
    sender_no  = data.get('sender_account_no', '')
    receiver_no= data.get('receiver_account_no', '')
    description= data.get('description', 'Funds Transfer')
    t_type     = data.get('transfer_type', 'Internal')
    bank_name  = data.get('receiver_bank_name', 'National Bank')
    bank_code  = data.get('receiver_bank_code', 'NBMS')
    try:
        amount = parse_positive_amount(data.get('amount', 0), 'transfer_amount')
    except ValueError as exc:
        return jsonify({'message': str(exc)}), 400

    sender = Account.query.filter_by(account_number=sender_no).first()
    if not sender:
        return jsonify({'message': 'Sender account not found.'}), 404
    if not owns_account(identity, sender):
        return jsonify({'message': 'You do not have access to this sender account.'}), 403
    if sender.status != 'Active':
        return jsonify({'message': 'Sender account is not active.'}), 400
    if sender_no == receiver_no:
        return jsonify({'message': 'Sender and receiver accounts cannot be the same.'}), 400
    if t_type not in ('Internal', 'Interbank'):
        return jsonify({'message': 'Invalid transfer type.'}), 400
    fee = 50.00 if t_type == 'Interbank' else 0.00
    total_debit = amount + fee
    if sender.balance < total_debit:
        return jsonify({'message': 'Insufficient balance for this transfer.'}), 400

    receiver = None
    if t_type == 'Internal':
        receiver = Account.query.filter_by(account_number=receiver_no).first()
        if not receiver:
            return jsonify({'message': 'Receiver account not found.'}), 404
        if receiver.status != 'Active':
            return jsonify({'message': 'Receiver account is not active.'}), 400

    ref = gen_reference('TXN')

    # Debit sender
    bal_before_s = sender.balance
    sender.balance = round(sender.balance - total_debit, 2)
    log_transaction(sender_no, 'Transfer', amount, bal_before_s, sender.balance, description, ref)
    if fee:
        log_transaction(sender_no, 'Withdrawal', fee, round(bal_before_s - amount, 2), sender.balance,
                        'Interbank transfer fee', gen_reference('FEE'))

    # Credit receiver if internal
    if t_type == 'Internal':
        bal_before_r = receiver.balance
        receiver.balance = round(receiver.balance + amount, 2)
        log_transaction(receiver_no, 'Deposit', amount, bal_before_r, receiver.balance,
                        f'Transfer received from {sender_no}', ref)

    # Record transfer
    tf = Transfer(sender_account_no=sender_no, receiver_account_no=receiver_no,
                  receiver_bank_name=bank_name, receiver_bank_code=bank_code,
                  amount=amount, transfer_type=t_type, status='Success', date=datetime.utcnow())
    db.session.add(tf)
    db.session.commit()
    return jsonify({'success': True, 'balance': sender.balance, 'reference': ref}), 200


# ──────────────────────────────────────────────────────────────────────────────
# Profile
# ──────────────────────────────────────────────────────────────────────────────

@app.route('/api/profile', methods=['PUT'])
@jwt_required()
def update_profile():
    identity = current_identity()
    data = request.get_json(silent=True) or {}
    customer = Customer.query.get(identity['id'])
    if not customer:
        return jsonify({'message': 'Customer not found.'}), 404

    if data.get('email'):    customer.email   = data['email']
    if data.get('phone'):    customer.phone   = data['phone']
    if data.get('address'):  customer.address = data['address']
    if data.get('city'):     customer.city    = data['city']

    # Password change
    if data.get('current_password') and data.get('new_password'):
        login_rec = Login.query.filter_by(customer_id=identity['id'], role='customer').first()
        if not login_rec or not login_rec.check_password(data['current_password']):
            return jsonify({'message': 'Current password is incorrect.'}), 400
        login_rec.set_password(data['new_password'])

    db.session.commit()
    return jsonify({'success': True, 'message': 'Profile updated successfully.'}), 200


# ──────────────────────────────────────────────────────────────────────────────
# Admin Endpoints
# ──────────────────────────────────────────────────────────────────────────────

@app.route('/api/customers', methods=['GET'])
@jwt_required()
def get_customers():
    identity = current_identity()
    customers = Customer.query.all() if is_admin(identity) else Customer.query.filter_by(customer_id=identity['id']).all()
    result = []
    for c in customers:
        d = c.to_dict()
        login_rec = Login.query.filter_by(customer_id=c.customer_id, role='customer').first()
        d['username'] = login_rec.username if login_rec else ''
        d['status']   = c.status
        result.append(d)
    return jsonify(result), 200


@app.route('/api/admin/customer-status', methods=['POST'])
@jwt_required()
def admin_customer_status():
    identity = current_identity()
    if not is_admin(identity):
        return jsonify({'message': 'Admin access required.'}), 403
    data = request.get_json(silent=True) or {}
    customer = Customer.query.get(data.get('customer_id'))
    if not customer:
        return jsonify({'message': 'Customer not found.'}), 404
    customer.status = data.get('status', customer.status)
    db.session.commit()
    return jsonify({'success': True, 'customer': customer.to_dict()}), 200


@app.route('/api/admin/loan-approve', methods=['PUT'])
@jwt_required()
def admin_loan_approve():
    identity = current_identity()
    if not is_admin(identity):
        return jsonify({'message': 'Admin access required.'}), 403
    data = request.get_json(silent=True) or {}
    loan = Loan.query.get(data.get('loan_id'))
    if not loan:
        return jsonify({'message': 'Loan not found.'}), 404

    old_status = loan.status
    new_status = data.get('status', loan.status)
    if new_status not in ('Pending', 'Approved', 'Rejected', 'Paid'):
        return jsonify({'message': 'Invalid loan status.'}), 400
    loan.status = new_status

    # If approving, disburse principal to customer's savings account
    if old_status != 'Approved' and new_status == 'Approved':
        savings_acc = (Account.query
                       .filter_by(customer_id=loan.customer_id, account_type='Savings')
                       .first())
        if savings_acc:
            bal_before = savings_acc.balance
            savings_acc.balance = round(savings_acc.balance + loan.principal_amount, 2)
            log_transaction(savings_acc.account_number, 'Deposit',
                            loan.principal_amount, bal_before, savings_acc.balance,
                            f'Loan Disbursement - {loan.loan_type}',
                            gen_reference('DISB'))

    db.session.commit()
    return jsonify({'success': True, 'loan': loan.to_dict()}), 200


# ──────────────────────────────────────────────────────────────────────────────
# Misc / Health
# ──────────────────────────────────────────────────────────────────────────────

@app.route('/api/branches', methods=['GET'])
@jwt_required()
def get_branches():
    identity = current_identity()
    if not is_admin(identity):
        return jsonify({'message': 'Admin access required.'}), 403
    branches = Branch.query.order_by(Branch.branch_id.asc()).all()
    return jsonify([b.to_dict() for b in branches]), 200


@app.route('/api/employees', methods=['GET'])
@jwt_required()
def get_employees():
    identity = current_identity()
    if not is_admin(identity):
        return jsonify({'message': 'Admin access required.'}), 403
    employees = Employee.query.order_by(Employee.employee_id.asc()).all()
    return jsonify([e.to_dict() for e in employees]), 200


@app.route('/api/transfers', methods=['GET'])
@jwt_required()
def get_transfers():
    identity = current_identity()
    if is_admin(identity):
        transfers = Transfer.query.order_by(Transfer.date.desc()).all()
    else:
        account_numbers = [
            a.account_number for a in Account.query.filter_by(customer_id=identity['id']).all()
        ]
        transfers = (Transfer.query
                     .filter(Transfer.sender_account_no.in_(account_numbers))
                     .order_by(Transfer.date.desc())
                     .all())
    return jsonify([t.to_dict() for t in transfers]), 200


@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({'status': 'OK', 'message': 'NBMS Flask API is running.'}), 200


@app.route('/api', methods=['GET'])
def api_index():
    return jsonify({
        'status': 'OK',
        'name': 'National Bank Management System API',
        'health': '/api/health',
        'frontend': '/'
    }), 200


@app.route('/', methods=['GET'])
def serve_frontend_index():
    return send_from_directory(FRONTEND_DIR, 'index.html')


@app.route('/<path:filename>', methods=['GET'])
def serve_frontend_asset(filename):
    target = FRONTEND_DIR / filename
    if target.is_file():
        return send_from_directory(FRONTEND_DIR, filename)
    return send_from_directory(FRONTEND_DIR, 'index.html')


@app.errorhandler(404)
def not_found(e):
    return jsonify({'message': 'Endpoint not found.'}), 404

@app.errorhandler(500)
def server_error(e):
    return jsonify({'message': 'Internal server error.'}), 500


# ──────────────────────────────────────────────────────────────────────────────
if __name__ == '__main__':
    with app.app_context():
        db.create_all()   # create tables if they don't exist
    app.run(host='0.0.0.0', debug=app.config['DEBUG'], port=5000)
