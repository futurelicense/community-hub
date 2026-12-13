"""Build a SQL Editor deployment for an empty Supabase project, with CLI history."""
from pathlib import Path
import re
root=Path(__file__).resolve().parents[1]
files=sorted((root/'supabase/migrations').glob('*.sql'))
versions=[f.name.split('_',1)[0] for f in files]
if len(versions)!=len(set(versions)):raise SystemExit('Duplicate migration versions')
parts=['''-- Community Hub: run ONCE on a new/empty Supabase project using SQL Editor.
-- Includes all application migrations and records their versions for future CLI pushes.
-- Edge Functions must be deployed separately.
do $$ begin
 if to_regclass('public.profiles') is not null then
  raise exception 'Application tables already exist. Use versioned migrations instead of this fresh-install bundle.';
 end if;
end $$;
create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (
 version text primary key, statements text[], name text
);
''']
for file,version in zip(files,versions):
    body=file.read_text()
    body=re.sub(r'^\s*(?:begin|commit);\s*$', '', body, flags=re.M|re.I)
    # Enum values must be committed before a later statement can use them.
    enum_lines=re.findall(r'^alter type[^\n]+;',body,flags=re.M|re.I)
    body=re.sub(r'^alter type[^\n]+;','',body,flags=re.M|re.I)
    name=file.stem.split('_',1)[1]
    parts.extend([f'\n-- {file.name}\n',*enum_lines,'\nBEGIN;\n',body,
      f"\ninsert into supabase_migrations.schema_migrations(version,name) values ('{version}','{name}');\nCOMMIT;\n"])
output=root/'deployment/community-hub-fresh-install.sql';output.write_text('\n'.join(parts))
print(f'Prepared {len(files)} migrations in {output}')
