"""
=============================================================================
NATIONAL BANK MANAGEMENT SYSTEM - SQLAlchemy Database Models
Matches all 10 database tables from the project specification
=============================================================================
"""

from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime

db = SQLAlchemy()


class Branch(db.Model):
    __tablename__ = 'branches'

    branch_id   = db.Column(db.Integer, primary_key=True, autoincrement=True)
    name        = db.Column(db.String(100), nullable=False)
    code        = db.Column(db.String(20), unique=True, nullable=False)
    address     = db.Column(db.String(200))
    city        = db.Column(db.String(50))

    def to_dict(self):
        return {
            'branch_id': self.branch_id,
            'name':      self.name,
            'code':      self.code,
            'address':   self.address,
            'city':      self.city,
        }


class Customer(db.Model):
    __tablename__ = 'customers'

    customer_id   = db.Column(db.Integer, primary_key=True, autoincrement=True)
    full_name     = db.Column(db.String(100), nullable=False)
    father_name   = db.Column(db.String(100))
    cnic          = db.Column(db.String(20), unique=True, nullable=False)
    date_of_birth = db.Column(db.String(20))
    gender        = db.Column(db.String(10))
    email         = db.Column(db.String(120))
    phone         = db.Column(db.String(30))
    address       = db.Column(db.String(200))
    city          = db.Column(db.String(50))
    customer_type = db.Column(db.String(30), default='Individual')
    status        = db.Column(db.String(20), default='Active')

    # Back-relations
    login         = db.relationship('Login', backref='customer', uselist=False, cascade='all, delete-orphan')
    accounts      = db.relationship('Account', backref='customer', lazy=True, cascade='all, delete-orphan')
    loans         = db.relationship('Loan', backref='customer', lazy=True, cascade='all, delete-orphan')
    cards         = db.relationship('Card', backref='customer', lazy=True, cascade='all, delete-orphan')
    beneficiaries = db.relationship('Beneficiary', backref='customer', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'customer_id':   self.customer_id,
            'full_name':     self.full_name,
            'father_name':   self.father_name,
            'cnic':          self.cnic,
            'date_of_birth': self.date_of_birth,
            'gender':        self.gender,
            'email':         self.email,
            'phone':         self.phone,
            'address':       self.address,
            'city':          self.city,
            'customer_type': self.customer_type,
            'status':        self.status,
        }


class Login(db.Model):
    __tablename__ = 'login'

    login_id    = db.Column(db.Integer, primary_key=True, autoincrement=True)
    customer_id = db.Column(db.Integer, db.ForeignKey('customers.customer_id'), nullable=False)
    username    = db.Column(db.String(50), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    role        = db.Column(db.String(20), default='customer')

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)


class Employee(db.Model):
    __tablename__ = 'employees'

    employee_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    full_name   = db.Column(db.String(100), nullable=False)
    role        = db.Column(db.String(50))
    branch_id   = db.Column(db.Integer, db.ForeignKey('branches.branch_id'))

    def to_dict(self):
        return {
            'employee_id': self.employee_id,
            'full_name':   self.full_name,
            'role':        self.role,
            'branch_id':   self.branch_id,
        }


class Account(db.Model):
    __tablename__ = 'accounts'

    account_id     = db.Column(db.Integer, primary_key=True, autoincrement=True)
    customer_id    = db.Column(db.Integer, db.ForeignKey('customers.customer_id'), nullable=False)
    account_number = db.Column(db.String(30), unique=True, nullable=False)
    account_type   = db.Column(db.String(30), nullable=False)   # Savings / Current
    balance        = db.Column(db.Float, default=0.0)
    currency       = db.Column(db.String(10), default='PKR')
    branch         = db.Column(db.String(100))
    opened_date    = db.Column(db.String(20), default=lambda: datetime.utcnow().date().isoformat())
    status         = db.Column(db.String(20), default='Active')

    transactions   = db.relationship('Transaction', backref='account_rel',
                                     primaryjoin='Account.account_number == foreign(Transaction.account_number)',
                                     lazy=True)

    def to_dict(self):
        return {
            'account_id':     self.account_id,
            'customer_id':    self.customer_id,
            'account_number': self.account_number,
            'account_type':   self.account_type,
            'balance':        round(self.balance, 2),
            'currency':       self.currency,
            'branch':         self.branch,
            'opened_date':    self.opened_date,
            'status':         self.status,
        }


class Loan(db.Model):
    __tablename__ = 'loans'

    loan_id          = db.Column(db.Integer, primary_key=True, autoincrement=True)
    customer_id      = db.Column(db.Integer, db.ForeignKey('customers.customer_id'), nullable=False)
    loan_type        = db.Column(db.String(50), nullable=False)
    principal_amount = db.Column(db.Float, nullable=False)
    interest_rate    = db.Column(db.Float, nullable=False)
    loan_term_months = db.Column(db.Integer, nullable=False)
    monthly_payment  = db.Column(db.Float)
    remaining_amount = db.Column(db.Float)
    status           = db.Column(db.String(20), default='Pending')

    def to_dict(self):
        return {
            'loan_id':          self.loan_id,
            'customer_id':      self.customer_id,
            'loan_type':        self.loan_type,
            'principal_amount': self.principal_amount,
            'interest_rate':    self.interest_rate,
            'loan_term_months': self.loan_term_months,
            'monthly_payment':  round(self.monthly_payment or 0, 2),
            'remaining_amount': round(self.remaining_amount or 0, 2),
            'status':           self.status,
        }


class Card(db.Model):
    __tablename__ = 'cards'

    card_id        = db.Column(db.Integer, primary_key=True, autoincrement=True)
    customer_id    = db.Column(db.Integer, db.ForeignKey('customers.customer_id'), nullable=False)
    account_number = db.Column(db.String(30))
    card_number    = db.Column(db.String(20), unique=True, nullable=False)
    card_type      = db.Column(db.String(30))
    expiry_date    = db.Column(db.String(10))
    daily_limit    = db.Column(db.Float, default=50000.0)
    status         = db.Column(db.String(20), default='Active')

    def to_dict(self):
        return {
            'card_id':        self.card_id,
            'customer_id':    self.customer_id,
            'account_number': self.account_number,
            'card_number':    self.card_number,
            'card_type':      self.card_type,
            'expiry_date':    self.expiry_date,
            'daily_limit':    self.daily_limit,
            'status':         self.status,
        }


class Beneficiary(db.Model):
    __tablename__ = 'beneficiaries'

    beneficiary_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    customer_id    = db.Column(db.Integer, db.ForeignKey('customers.customer_id'), nullable=False)
    full_name      = db.Column(db.String(100), nullable=False)
    account_number = db.Column(db.String(30), nullable=False)
    bank_name      = db.Column(db.String(100))

    def to_dict(self):
        return {
            'beneficiary_id': self.beneficiary_id,
            'customer_id':    self.customer_id,
            'full_name':      self.full_name,
            'account_number': self.account_number,
            'bank_name':      self.bank_name,
        }


class Transaction(db.Model):
    __tablename__ = 'transactions'

    transaction_id   = db.Column(db.Integer, primary_key=True, autoincrement=True)
    account_number   = db.Column(db.String(30), nullable=False)
    transaction_type = db.Column(db.String(30), nullable=False)   # Deposit / Withdrawal / Transfer
    amount           = db.Column(db.Float, nullable=False)
    balance_before   = db.Column(db.Float)
    balance_after    = db.Column(db.Float)
    description      = db.Column(db.String(200))
    reference_number = db.Column(db.String(30))
    date             = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'transaction_id':   self.transaction_id,
            'account_number':   self.account_number,
            'transaction_type': self.transaction_type,
            'amount':           round(self.amount, 2),
            'balance_before':   round(self.balance_before or 0, 2),
            'balance_after':    round(self.balance_after or 0, 2),
            'description':      self.description,
            'reference_number': self.reference_number,
            'date':             self.date.isoformat() if self.date else None,
        }


class Transfer(db.Model):
    __tablename__ = 'transfers'

    transfer_id        = db.Column(db.Integer, primary_key=True, autoincrement=True)
    sender_account_no  = db.Column(db.String(30), nullable=False)
    receiver_account_no= db.Column(db.String(30), nullable=False)
    receiver_bank_name = db.Column(db.String(100))
    receiver_bank_code = db.Column(db.String(20))
    amount             = db.Column(db.Float, nullable=False)
    transfer_type      = db.Column(db.String(20))   # Internal / Interbank
    status             = db.Column(db.String(20), default='Success')
    date               = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'transfer_id':         self.transfer_id,
            'sender_account_no':   self.sender_account_no,
            'receiver_account_no': self.receiver_account_no,
            'receiver_bank_name':  self.receiver_bank_name,
            'receiver_bank_code':  self.receiver_bank_code,
            'amount':              round(self.amount, 2),
            'transfer_type':       self.transfer_type,
            'status':              self.status,
            'date':                self.date.isoformat() if self.date else None,
        }
