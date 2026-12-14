"""Generate Supabase public schema types using psql and the migrated catalog.
Usage: PGHOST=/tmp PGPORT=55439 PGDATABASE=postgres python3 scripts/generate-database-types.py
"""
from pathlib import Path
import json
import subprocess


def query(statement):
    result = subprocess.run(['psql', '-XAt', '-v', 'ON_ERROR_STOP=1', '-c', statement], capture_output=True, text=True, check=True)
    return json.loads(result.stdout)


enums = query("""select coalesce(json_object_agg(typname, labels order by typname), '{}') from (
 select t.typname, json_agg(e.enumlabel order by e.enumsortorder) labels from pg_type t
 join pg_namespace n on n.oid=t.typnamespace join pg_enum e on e.enumtypid=t.oid
 where n.nspname='public' group by t.typname) s""")


def ts_type(name):
    if name.endswith('[]'):
        return f'({ts_type(name[:-2])})[]'
    if name in enums:
        return ' | '.join(json.dumps(label) for label in enums[name])
    if name in ('json', 'jsonb'):
        return 'Json'
    if name in ('boolean', 'bool'):
        return 'boolean'
    if name in ('smallint', 'integer', 'bigint', 'numeric', 'real', 'double precision', 'int2', 'int4', 'int8', 'float4', 'float8') or name.startswith(('numeric(', 'decimal(')):
        return 'number'
    if name == 'void':
        return 'undefined'
    return 'string'


tables = query("""select json_agg(json_build_object('name', c.relname, 'columns', (
 select json_agg(json_build_object('name',a.attname,'type',format_type(a.atttypid,null),
 'nullable',not a.attnotnull,'default',a.atthasdef or a.attidentity <> '' or a.attgenerated <> '') order by a.attnum)
 from pg_attribute a where a.attrelid=c.oid and a.attnum>0 and not a.attisdropped), 'relations', (
 select coalesce(json_agg(json_build_object('foreignKeyName',con.conname,'columns',(
 select json_agg(a.attname order by k.i) from unnest(con.conkey) with ordinality k(attnum,i)
 join pg_attribute a on a.attrelid=c.oid and a.attnum=k.attnum), 'referencedRelation',target.relname,
 'referencedColumns',(select json_agg(a.attname order by k.i) from unnest(con.confkey) with ordinality k(attnum,i)
 join pg_attribute a on a.attrelid=target.oid and a.attnum=k.attnum), 'isOneToOne', exists (
 select 1 from pg_constraint u where u.conrelid=c.oid and u.contype in ('u','p') and u.conkey=con.conkey)) order by con.conname), '[]')
 from pg_constraint con join pg_class target on target.oid=con.confrelid
 join pg_namespace tn on tn.oid=target.relnamespace
 where con.conrelid=c.oid and con.contype='f' and tn.nspname='public')) order by c.relname)
 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r'""")
functions = query("""select json_agg(json_build_object('name',p.proname,'defaults',p.pronargdefaults,
 'returns',format_type(p.prorettype,null),'set',p.proretset,'args',(
 select coalesce(json_agg(json_build_object('name',p.proargnames[k.i],'mode',coalesce(p.proargmodes[k.i],'i'),
 'type',format_type(k.type,null)) order by k.i),'[]')
 from unnest(coalesce(p.proallargtypes,p.proargtypes::oid[])) with ordinality k(type,i))) order by p.proname, p.pronargs, p.oid::regprocedure::text)
 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public' and p.prokind='f' and p.prorettype <> 'trigger'::regtype
 and not exists(select 1 from pg_depend d where d.objid=p.oid and d.deptype='e')""")
lines = ['// Generated from the migrated public schema. Run scripts/generate-database-types.py to refresh.',
 'export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];',
 'export type Database = { public: { Tables: {']
for table in tables:
    lines.append(f'{table["name"]}: {{')
    for variant in ['Row', 'Insert', 'Update']:
        lines.append(f'{variant}: {{')
        for col in table['columns']:
            optional = variant == 'Update' or (variant == 'Insert' and (col['nullable'] or col['default']))
            lines.append(f'{col["name"]}{"?" if optional else ""}: {ts_type(col["type"])}{" | null" if col["nullable"] else ""};')
        lines.append('};')
    lines.append('Relationships: [')
    for relation in table['relations']:
        lines.append('{'+ ';'.join(f'{key}: {json.dumps(value)}' for key,value in relation.items()) + '},')
    lines.append(']; };')
lines.append('}; Views: { [_ in never]: never }; Functions: {')
by_name={}
for fn in functions:
    args=[a for a in fn['args'] if a['mode'] in ('i','b','v')]
    fields=[f'{arg["name"] or "arg"+str(i)}{"?" if i >= len(args)-fn["defaults"] else ""}: {ts_type(arg["type"])} | null' for i,arg in enumerate(args)]
    arg_type='{'+ ';'.join(fields)+'}' if fields else 'Record<string, never>'
    outputs=[a for a in fn['args'] if a['mode'] in ('o','b','t')]
    returns='{'+ ';'.join(f'{a["name"]}: {ts_type(a["type"])} | null' for a in outputs)+'}' if outputs else ts_type(fn['returns'])
    if fn['set']: returns=f'({returns})[]'
    by_name.setdefault(fn['name'],[]).append('{ Args: '+arg_type+'; Returns: '+returns+' }')
for name,overloads in by_name.items():
    lines.append(f'{name}: '+ ' | '.join(overloads)+';')
lines.extend(['}; Enums: {'])
for name in enums:lines.append(f'{name}: {ts_type(name)};')
lines.extend(['}; CompositeTypes: { [_ in never]: never }; }; };'])
out=Path(__file__).resolve().parents[1]/'src/lib/supabase/schema.generated.ts'
out.write_text('\n'.join(lines)+'\n')
print(f'Generated {len(tables)} tables, {len(functions)} functions, {len(enums)} enums')
