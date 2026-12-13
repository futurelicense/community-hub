import os
os.environ.setdefault("PGHOST", "/tmp")
os.environ.setdefault("PGPORT", "55439")
os.environ.setdefault("PGDATABASE", "postgres")
"""Run after migrate.py against the disposable PostgreSQL database."""
import subprocess
from concurrent.futures import ThreadPoolExecutor

def sql(statement):
    result = subprocess.run(['psql', '-v', 'ON_ERROR_STOP=1', '-Atc', statement], capture_output=True, text=True)
    if result.returncode: raise RuntimeError(result.stderr)
    return result.stdout.strip()

uid='55555555-5555-4555-8555-555555555555'
eid='66666666-6666-4666-8666-666666666666'
mid='77777777-7777-4777-8777-777777777777'
sql(f"""
insert into auth.users(id,email) values ('{uid}','concurrency@example.com');
insert into public.estates(id,name,slug) values ('{eid}','Concurrency test','concurrency-test');
insert into public.estate_members(id,estate_id,user_id,role) values ('{mid}','{eid}','{uid}','resident');
insert into public.wallet_accounts(estate_id,member_id,balance) values ('{eid}','{mid}',0);
insert into public.wallet_topup_intents(reference,member_id,amount_kobo) values ('concurrent-a','{mid}',10000),('concurrent-b','{mid}',20000);
""")
try:
    def credit(index):
        ref, amount = ('concurrent-a',10000) if index % 2 else ('concurrent-b',20000)
        return sql(f"set role service_role; select public.credit_verified_paystack_topup('{ref}','{uid}',{amount});")
    with ThreadPoolExecutor(max_workers=10) as pool:
        list(pool.map(credit, range(10)))
    balance=sql(f"select balance from public.wallet_accounts where member_id='{mid}'")
    count=sql(f"select count(*) from public.wallet_transactions where wallet_id=(select id from public.wallet_accounts where member_id='{mid}')")
    assert float(balance) == 300, balance
    assert count == '2', count
    print('PASS: 10 concurrent requests for two references produce two credits, balance 300')
finally:
    sql(f"delete from public.wallet_topup_intents where member_id='{mid}'; delete from auth.users where id='{uid}'; delete from public.estates where id='{eid}';")
