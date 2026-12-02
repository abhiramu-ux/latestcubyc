-- Defaults copied from CUBYC_Fest_2027_Sponsorship_Tracker.xlsx → Setup sheet

insert into public.seasons (name, starts_on, is_current) values ('CUBYC 2027', '2026-11-11', true);
insert into public.settings (id, current_season_id) select 1, id from public.seasons where name = 'CUBYC 2027';

insert into public.stages (name, position, kind) values
  ('Not contacted', 1, 'open'), ('Email sent', 2, 'open'), ('Follow-up 1', 3, 'open'),
  ('Follow-up 2', 4, 'open'), ('Follow-up 3', 5, 'open'), ('Replied', 6, 'open'),
  ('Call or meeting scheduled', 7, 'open'), ('Proposal sent', 8, 'open'), ('Negotiation', 9, 'open'),
  ('Verbally agreed', 10, 'open'), ('Agreement signed', 11, 'closed'), ('Payment received', 12, 'closed'),
  ('Declined', 13, 'dead'), ('Cold', 14, 'dead');

insert into public.deal_types (name, position) values ('Sponsorship', 1), ('General Partner', 2);

insert into public.categories (name, position) values
  ('Consumer goods & packaged food', 1), ('Snacks & beverages (non-aerated, non-caffeinated)', 2),
  ('Mobile brand', 3), ('Mobile network operator', 4), ('Broadband provider', 5), ('Bikes & e-bikes', 6),
  ('Cars & EVs', 7), ('Bags', 8), ('Notebooks & stationery', 9), ('Cameras', 10), ('Watches', 11),
  ('Earphones', 12), ('Footwear', 13), ('Local business near campus', 14), ('Hotel / accommodation', 15),
  ('Airline', 16), ('Cab & travel', 17), ('Health & hospital', 18), ('Media house', 19),
  ('Radio station', 20), ('NGO', 21), ('Student network', 22), ('Other', 23);
update public.categories set exclusive = true
  where name in ('Mobile brand','Mobile network operator','Broadband provider','Bikes & e-bikes','Cars & EVs','Airline');

insert into public.tiers (name, deal_type, brochure_price, slots, position, default_deliverables) values
  ('Title sponsor', 'Sponsorship', 4000000, 1, 1, array['Name in fest title on all material','Logo on main stage backdrop','Logo on all banners and standees','Prime stall','Social media posts (5)','Stage announcements every session','Logo on website']),
  ('Co-title sponsor', 'Sponsorship', 3000000, 1, 2, array['Logo on main stage backdrop','Logo on all banners','Stall','Social media posts (4)','Stage announcements']),
  ('Powered by partner', 'Sponsorship', 2000000, 1, 3, array['"Powered by" on banners','Stall','Social media posts (3)','Stage announcements']),
  ('Co-powered by partner', 'Sponsorship', 1500000, 2, 4, array['Logo on banners','Stall','Social media posts (2)']),
  ('Associate sponsor', 'Sponsorship', 1000000, null, 5, array['Logo on banners','Social media post (1)']),
  ('Event partner', 'Sponsorship', 700000, null, 6, array['Logo at partnered event','Mention at partnered event','Social media post (1)']),
  ('General partner – Accommodation', 'General Partner', null, null, 7, array['Logo on partner wall','Social media mention']),
  ('General partner – Airline', 'General Partner', null, null, 8, array['Logo on partner wall','Social media mention']),
  ('General partner – Health', 'General Partner', null, null, 9, array['Logo on partner wall','Social media mention']),
  ('General partner – NGO', 'General Partner', null, null, 10, array['Logo on partner wall','Social media mention']),
  ('General partner – Food & Beverage', 'General Partner', null, null, 11, array['Logo on partner wall','Social media mention']),
  ('General partner – Merchandise', 'General Partner', null, null, 12, array['Logo on partner wall','Social media mention']),
  ('General partner – Media', 'General Partner', null, null, 13, array['Logo on partner wall','Social media mention']),
  ('General partner – Radio', 'General Partner', null, null, 14, array['Logo on partner wall','Social media mention']),
  ('General partner – Travel', 'General Partner', null, null, 15, array['Logo on partner wall','Social media mention']),
  ('General partner – Outreach', 'General Partner', null, null, 16, array['Logo on partner wall','Social media mention']),
  ('Stall / add-on (per guideline rates)', 'Sponsorship', null, null, 17, array['Stall']),
  ('Other (check with team lead)', 'Sponsorship', null, null, 18, '{}');

insert into public.decline_reasons (name, position) values
  ('Budget used up', 1), ('Wrong timing', 2), ('Not our audience', 3), ('No response', 4),
  ('Policy – no fest sponsorships', 5), ('Other', 6);

insert into public.lead_sources (name, position) values
  ('Cold call', 1), ('LinkedIn', 2), ('Email', 3), ('Alumni', 4), ('Faculty referral', 5),
  ('Personal network', 6), ('Research list', 7), ('Other', 8);

-- Plan of Action pt 12: do not pitch
insert into public.do_not_pitch_keywords (keyword) values
  ('alcohol'), ('beer'), ('whisky'), ('wine'), ('liquor'), ('brewery'), ('distillery'), ('tobacco'), ('cigarette'),
  ('vape'), ('aerated'), ('soda'), ('cola'), ('soft drink'), ('energy drink'), ('caffeinated'),
  ('red bull'), ('monster energy'), ('coca-cola'), ('pepsi'), ('tin can'), ('hair colour'), ('hair color'),
  ('skincare'), ('cosmetics'), ('makeup'), ('hostel'), ('coaching'), ('tuition'), ('test prep'),
  ('printed t-shirt'), ('round-neck t-shirt');

insert into public.outcomes (key, label, target_stage, reminder, needs_amount, needs_reason, position) values
  ('not_picked',    'Not picked up',                 null,                        'next_day',      false, false, 1),
  ('spoke',         'Spoke',                         null,                        'optional_date', false, false, 2),
  ('call_back',     'Asked to call back',            'Call or meeting scheduled', 'pick_date',     false, false, 3),
  ('meeting',       'Meeting booked',                'Call or meeting scheduled', 'pick_date',     false, false, 4),
  ('email_sent',    'Email sent',                    'Email sent',                'proposal_gap',  false, false, 5),
  ('proposal_sent', 'Proposal sent',                 'Proposal sent',             'proposal_gap',  true,  false, 6),
  ('no_reply',      'Followed up – no reply yet',    null,                        'proposal_gap',  false, false, 7),
  ('interested',    'Got back – interested',         'Replied',                   'optional_date', false, false, 8),
  ('negotiating',   'Negotiating',                   'Negotiation',               'optional_date', true,  false, 9),
  ('verbal',        'Verbally agreed',               'Verbally agreed',           'none',          true,  false, 10),
  ('declined',      'Declined',                      'Declined',                  'none',          false, true,  11);

insert into public.templates (name, kind, subject, body, position) values
  ('First pitch', 'email', 'Partnering with CUBYC Fest 2027, CHRIST University',
   E'Dear {contact_first_name},\n\nI am {member_name} from the sponsorship team of CUBYC Fest 2027 at CHRIST (Deemed to be University), Bangalore Yeshwanthpur Campus, on 4–5 February 2027.\n\nWe would love to explore a partnership with {company}. Our brochure is here: {brochure_link}\n\nCould we have a 10-minute call this week?\n\nRegards,\n{member_name}\n{member_phone}', 1),
  ('Proposal follow-up', 'email', 'Following up: CUBYC Fest 2027 proposal for {company}',
   E'Dear {contact_first_name},\n\nFollowing up on the proposal I shared for {company} as {tier} at CUBYC Fest 2027 ({quote}).\n\nHappy to walk you through it or adjust the package to suit your goals.\n\nRegards,\n{member_name}\n{member_phone}', 2),
  ('Call script', 'script', null,
   E'1. Hi {contact_first_name}, this is {member_name} from CHRIST University, Yeshwanthpur campus.\n2. We run CUBYC Fest on 4–5 Feb 2027, a large student crowd in Bengaluru.\n3. I think {company} could reach them through a stall, stage time or an event partnership.\n4. Can I send you our brochure on email or WhatsApp?\n5. When is a good time to follow up?', 3),
  ('Morning digest', 'digest', 'Your follow-ups for {date}',
   E'Good morning {member_name},\n\nYou have {due_count} follow-ups today and {overdue_count} overdue.', 4);
