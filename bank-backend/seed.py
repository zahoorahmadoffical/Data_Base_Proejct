"""
=============================================================================
NATIONAL BANK MANAGEMENT SYSTEM - Database Seed Script
Seeds realistic sample data into the SQLite database
Run: python seed.py
=============================================================================
"""

from app import app
from models import db, Branch, Customer, Login, Employee, Account, Loan, Card, Beneficiary, Transaction, Transfer
from datetime import datetime
import random
import string


def generate_account_number(prefix="PK70NBMS00"):
    digits = ''.join(random.choices(string.digits, k=12))
    return prefix + digits


def generate_card_number():
    return '4' + ''.join(random.choices(string.digits, k=15))


def seed_all():
    with app.app_context():
        db.drop_all()
        db.create_all()
        print("[OK] Tables created")

        # ── Branches ────────────────────────────────────────────────────────
        branches = [
            Branch(name="Main Headquarters",      code="NB001", address="Sector F-6, Islamabad",     city="Islamabad"),
            Branch(name="Lahore Mall Branch",      code="NB002", address="Gulberg III, Lahore",        city="Lahore"),
            Branch(name="Karachi Clifton Branch",  code="NB003", address="Clifton Block 5, Karachi",   city="Karachi"),
        ]
        db.session.add_all(branches)
        db.session.commit()
        print("[OK] Branches seeded")

        # ── Employees ───────────────────────────────────────────────────────
        employees = [
            Employee(full_name="Jane Smith",   role="Manager",  branch_id=1),
            Employee(full_name="Kamran Shah",  role="Cashier",  branch_id=1),
            Employee(full_name="Sara Iqbal",   role="Cashier",  branch_id=2),
        ]
        db.session.add_all(employees)
        db.session.commit()
        print("[OK] Employees seeded")

        # ── Customers ───────────────────────────────────────────────────────
        c1 = Customer(
            full_name="Muhammad Ali",   father_name="Tariq Ali",
            cnic="37405-1234567-1",     date_of_birth="1992-06-15",
            gender="Male",              email="ali@gmail.com",
            phone="+92 300 1234567",   address="House 23, Street 5, F-8",
            city="Islamabad",           customer_type="Individual",
            status="Active"
        )
        c2 = Customer(
            full_name="Ayesha Khan",    father_name="Sajid Khan",
            cnic="42101-9876543-2",     date_of_birth="1995-03-22",
            gender="Female",            email="ayesha@gmail.com",
            phone="+92 321 9876543",   address="Apartment 4B, Clifton View",
            city="Karachi",             customer_type="Individual",
            status="Active"
        )
        db.session.add_all([c1, c2])
        db.session.commit()

        # ── Login credentials ───────────────────────────────────────────────
        l1 = Login(customer_id=c1.customer_id, username="customer", role="customer")
        l1.set_password("Password123")

        l2 = Login(customer_id=c2.customer_id, username="ayesha", role="customer")
        l2.set_password("Password123")

        # Admin sentinel (linked to customer 1 for FK constraint)
        admin_login = Login(customer_id=c1.customer_id, username="admin", role="admin")
        admin_login.set_password("Password123")

        db.session.add_all([l1, l2, admin_login])
        db.session.commit()
        print("[OK] Customers & logins seeded")

        # ── Accounts ────────────────────────────────────────────────────────
        acc1_no = "PK70NBMS00000123456789"
        acc2_no = "PK70NBMS00000987654321"
        acc3_no = "PK70NBMS00000456123789"

        acc1 = Account(customer_id=c1.customer_id, account_number=acc1_no,
                       account_type="Savings",  balance=245000.00, currency="PKR",
                       branch="Main Headquarters (NB001)", opened_date="2024-01-15", status="Active")
        acc2 = Account(customer_id=c1.customer_id, account_number=acc2_no,
                       account_type="Current",  balance=62300.50,  currency="PKR",
                       branch="Main Headquarters (NB001)", opened_date="2024-04-10", status="Active")
        acc3 = Account(customer_id=c2.customer_id, account_number=acc3_no,
                       account_type="Savings",  balance=1500000.00,currency="PKR",
                       branch="Karachi Clifton Branch (NB003)", opened_date="2023-11-20", status="Active")

        db.session.add_all([acc1, acc2, acc3])
        db.session.commit()
        print("[OK] Accounts seeded")

        # ── Cards ────────────────────────────────────────────────────────────
        card1 = Card(customer_id=c1.customer_id, account_number=acc1_no,
                     card_number="4532718293847281", card_type="Visa Debit",
                     expiry_date="12/28", daily_limit=50000.00, status="Active")
        card2 = Card(customer_id=c1.customer_id, account_number=acc2_no,
                     card_number="5412759928374829", card_type="Mastercard Credit",
                     expiry_date="08/29", daily_limit=150000.00, status="Frozen")

        db.session.add_all([card1, card2])
        db.session.commit()
        print("[OK] Cards seeded")

        # ── Loans ────────────────────────────────────────────────────────────
        loan1 = Loan(customer_id=c1.customer_id, loan_type="Home Loan",
                     principal_amount=1500000, interest_rate=8.5,
                     loan_term_months=60, monthly_payment=30773,
                     remaining_amount=1120000, status="Approved")
        loan2 = Loan(customer_id=c1.customer_id, loan_type="Personal Loan",
                     principal_amount=200000, interest_rate=12.0,
                     loan_term_months=24, monthly_payment=9414,
                     remaining_amount=0, status="Paid")
        loan3 = Loan(customer_id=c2.customer_id, loan_type="Car Loan",
                     principal_amount=3500000, interest_rate=9.5,
                     loan_term_months=36, monthly_payment=112100,
                     remaining_amount=3200000, status="Approved")

        db.session.add_all([loan1, loan2, loan3])
        db.session.commit()
        print("[OK] Loans seeded")

        # ── Beneficiaries ────────────────────────────────────────────────────
        bene1 = Beneficiary(customer_id=c1.customer_id, full_name="Ayesha Khan",
                            account_number=acc3_no, bank_name="National Bank")
        bene2 = Beneficiary(customer_id=c1.customer_id, full_name="Fatima Noor",
                            account_number="HBL00998822331", bank_name="Habib Bank Limited")
        bene3 = Beneficiary(customer_id=c1.customer_id, full_name="Zayn Malik",
                            account_number="BAF0012293847", bank_name="Bank Alfalah")

        db.session.add_all([bene1, bene2, bene3])
        db.session.commit()
        print("[OK] Beneficiaries seeded")

        # ── Transactions ──────────────────────────────────────────────────────
        txns = [
            Transaction(account_number=acc1_no, transaction_type="Deposit",
                        amount=50000.00, balance_before=195000.00, balance_after=245000.00,
                        description="Cash deposit - Main Branch", reference_number="DEP100001",
                        date=datetime(2026, 6, 5, 10, 30)),
            Transaction(account_number=acc1_no, transaction_type="Transfer",
                        amount=5000.00, balance_before=250000.00, balance_after=245000.00,
                        description="Transfer to Kamran Shah", reference_number="TXN100002",
                        date=datetime(2026, 6, 6, 14, 20)),
            Transaction(account_number=acc2_no, transaction_type="Withdrawal",
                        amount=10000.00, balance_before=72300.50, balance_after=62300.50,
                        description="ATM Cash Withdrawal", reference_number="WTH100003",
                        date=datetime(2026, 6, 6, 18, 45)),
            Transaction(account_number=acc1_no, transaction_type="Deposit",
                        amount=30000.00, balance_before=215000.00, balance_after=245000.00,
                        description="Salary Credit", reference_number="DEP100004",
                        date=datetime(2026, 6, 1, 9, 0)),
            Transaction(account_number=acc1_no, transaction_type="Withdrawal",
                        amount=8000.00, balance_before=253000.00, balance_after=245000.00,
                        description="Utility Bills Payment", reference_number="WTH100005",
                        date=datetime(2026, 6, 4, 16, 30)),
        ]
        db.session.add_all(txns)

        # ── Transfers ─────────────────────────────────────────────────────────
        tf1 = Transfer(sender_account_no=acc1_no, receiver_account_no=acc3_no,
                       receiver_bank_name="National Bank", receiver_bank_code="NBMS",
                       amount=5000.00, transfer_type="Internal", status="Success",
                       date=datetime(2026, 6, 6, 14, 20))
        db.session.add(tf1)

        db.session.commit()
        print("[OK] Transactions & Transfers seeded")
        print("\nDatabase fully seeded! Ready to use.")
        print("   Customer login: customer / Password123")
        print("   Admin login:    admin   / Password123")


if __name__ == '__main__':
    seed_all()
