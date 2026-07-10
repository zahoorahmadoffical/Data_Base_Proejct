import urllib.request, json

BASE = 'http://localhost:5000/api'

# 1. Login
data = json.dumps({'username': 'customer', 'password': 'Password123'}).encode()
req = urllib.request.Request(BASE + '/login', data=data,
                             headers={'Content-Type': 'application/json'}, method='POST')
resp = json.loads(urllib.request.urlopen(req).read())
token = resp['token']
print("JWT Token obtained:", token[:40] + "...")

headers = {'Authorization': 'Bearer ' + token}

# 2. Accounts
r = urllib.request.Request(BASE + '/accounts', headers=headers)
accounts = json.loads(urllib.request.urlopen(r).read())
print("\nAccounts (%d found):" % len(accounts))
for a in accounts:
    print(f"  {a['account_type']:<10} | {a['account_number']} | PKR {float(a['balance']):,.2f}")

# 3. Transactions
r = urllib.request.Request(BASE + '/transactions', headers=headers)
txns = json.loads(urllib.request.urlopen(r).read())
print("\nTransactions (%d found):" % len(txns))
for t in txns[:3]:
    print(f"  {t['transaction_type']:<12} | PKR {float(t['amount']):,.2f} | {t['description']}")

# 4. Loans
r = urllib.request.Request(BASE + '/loans', headers=headers)
loans = json.loads(urllib.request.urlopen(r).read())
print("\nLoans (%d found):" % len(loans))
for l in loans:
    print(f"  {l['loan_type']:<15} | PKR {float(l['principal_amount']):,.0f} | {l['status']}")

# 5. Cards
r = urllib.request.Request(BASE + '/cards', headers=headers)
cards = json.loads(urllib.request.urlopen(r).read())
print("\nCards (%d found):" % len(cards))
for c in cards:
    print("  %-20s | ...%s | %s" % (c['card_type'], c['card_number'][-4:], c['status']))

# 6. Beneficiaries
r = urllib.request.Request(BASE + '/beneficiaries', headers=headers)
benes = json.loads(urllib.request.urlopen(r).read())
print("\nBeneficiaries (%d found):" % len(benes))
for b in benes:
    print("  %-20s | %s" % (b['full_name'], b['bank_name']))

print("\nAll endpoints verified! Flask is connected to SQLite database.")
