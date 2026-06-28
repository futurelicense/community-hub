-- Oya Fix / Med / Glow / Wash service verticals on artisans
alter table public.artisans
  add column if not exists vertical text not null default 'fix';

comment on column public.artisans.vertical is 'Service hub: fix | med | glow | wash';

create index if not exists artisans_vertical_idx on public.artisans (vertical);

update public.artisans set vertical = 'wash' where category ilike '%clean%' and vertical = 'fix';

-- Platform-wide providers (visible to all estates via estate_id is null)
insert into public.artisans (estate_id, name, category, vertical, rating, jobs_count, rate_from, eta, distance, verified, emergency, emoji)
select v.estate_id, v.name, v.category, v.vertical, v.rating, v.jobs_count, v.rate_from, v.eta, v.distance, v.verified, v.emergency, v.emoji
from (
  values
    (null::uuid, 'Nurse Amaka', 'Home nursing', 'med', 4.9, 186, 15000, '45 min', 'At home', true, true, '🩺'),
    (null, 'PhysioPlus Lagos', 'Physiotherapy', 'med', 4.8, 94, 18000, '1 hr', 'At home', true, false, '💪'),
    (null, 'MedDrop Pharmacy', 'Pharmacy delivery', 'med', 4.7, 320, 2500, '30 min', 'Estate gate', true, true, '💊'),
    (null, 'CareLink NG', 'Elder care', 'med', 4.9, 67, 22000, '2 hrs', 'At home', true, false, '❤️'),
    (null, 'Glow Studio by Titi', 'Hair styling', 'glow', 5.0, 412, 12000, '1 hr', 'At home', true, false, '💇'),
    (null, 'BeautyOnCall', 'Makeup & glam', 'glow', 4.9, 278, 18000, '1.5 hrs', 'At home', true, false, '💄'),
    (null, 'Zen Spa Mobile', 'Spa & massage', 'glow', 4.8, 156, 25000, '1 hr', 'At home', true, false, '🧖'),
    (null, 'Polished Nails NG', 'Nails', 'glow', 4.7, 203, 8000, '45 min', 'At home', true, false, '💅'),
    (null, 'FreshFold Laundry', 'Wash & fold', 'wash', 4.9, 890, 6000, '24 hrs', 'Pickup', true, false, '👕'),
    (null, 'Press & Go', 'Ironing only', 'wash', 4.8, 445, 4500, 'Same day', 'Pickup', true, false, '👔'),
    (null, 'Sparkle Deep Clean', 'Deep cleaning', 'wash', 4.9, 312, 18000, '3 hrs', 'At home', true, false, '✨'),
    (null, 'AutoShine Estate', 'Car wash', 'wash', 4.7, 128, 5000, '45 min', 'Parking', true, false, '🚗')
) as v(estate_id, name, category, vertical, rating, jobs_count, rate_from, eta, distance, verified, emergency, emoji)
where not exists (
  select 1 from public.artisans a
  where a.estate_id is not distinct from v.estate_id
    and a.name = v.name
    and a.vertical = v.vertical
);
