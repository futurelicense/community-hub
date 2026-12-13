import os
os.environ.setdefault("PGHOST", "/tmp")
os.environ.setdefault("PGPORT", "55439")
os.environ.setdefault("PGDATABASE", "postgres")
from pathlib import Path
import subprocess
root=Path(__file__).resolve().parents[1]
for file in [root/'review/database-bootstrap.sql', *sorted((root/'supabase/migrations').glob('*.sql'))]:
    result=subprocess.run(['psql','-v','ON_ERROR_STOP=1','-f',str(file)],capture_output=True,text=True)
    print(file.name, 'PASS' if result.returncode == 0 else result.stderr[-2000:])
    if result.returncode: raise SystemExit(1)
