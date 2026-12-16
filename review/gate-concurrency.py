"""Exercise concurrent gate requests against a disposable database."""
import os
import subprocess
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
os.environ.setdefault('PGHOST', '/tmp')
os.environ.setdefault('PGPORT', '55439')
os.environ.setdefault('PGDATABASE', 'postgres')

def sql(statement):
    result = subprocess.run(['psql', '-XAt', '-v', 'ON_ERROR_STOP=1', '-c', statement], capture_output=True, text=True)
    if result.returncode:
        raise RuntimeError(result.stderr)
    return result.stdout.strip()

fixture = (Path(__file__).with_name('gate-verification.sql')).read_text()
fixture = fixture[fixture.index('begin;'):fixture.index('set local role authenticated;')]
sql(fixture + 'commit;')
try:
    def verify(code):
        return sql("begin; set local role authenticated; select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000002',true); select public.verify_visitor_code('" + code + "')->>'status'; commit;").splitlines()[-2]
    for code in ['A01IO9', 'B10OI8']:
        with ThreadPoolExecutor(max_workers=10) as pool:
            results = list(pool.map(verify, [code] * 10))
        assert results.count('ok') == 1, results
        assert results.count('denied') == 9, results
    assert sql("select count(*) from public.entry_logs where code in ('A01IO9','B10OI8')") == '2'
    print('PASS: 20 simultaneous gate requests create exactly one entry and one exit')
finally:
    sql("delete from public.estates where id='d2000000-0000-4000-8000-000000000001'; delete from auth.users where id in ('d1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000002');")
