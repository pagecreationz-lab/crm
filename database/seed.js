import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { pool } from '../server/db.js';

const client = await pool.connect();
try {
  await client.query('begin');
  const organization = await client.query(`insert into organizations (name, slug) values ($1,$2) on conflict (slug) do update set name=excluded.name returning id`, ['Ease Home','ease-home']);
  const organizationId = organization.rows[0].id;
  const demoUsers = [
    ['Super Admin','superadmin@easehome.com','Super@123','super_admin'],
    ['Admin','admin@easehome.com','Admin@123','admin'],
    ['Manager','manager@easehome.com','Manager@123','manager'],
    ['User','user@easehome.com','User@123','user']
  ];
  const userIds = {};
  for (const [name,email,password,role] of demoUsers) {
    const hash = await bcrypt.hash(password, 12);
    const result = await client.query(`insert into users (organization_id,name,email,password_hash,role) values ($1,$2,$3,$4,$5) on conflict (organization_id,email) do update set name=excluded.name,password_hash=excluded.password_hash,role=excluded.role returning id`, [organizationId,name,email,hash,role]);
    userIds[email] = result.rows[0].id;
  }
  const defaultPermissions={admin:{crm_records:'edit',customer_records:'edit',property_records:'edit',security:'view',reports:'view',white_label:'edit'},manager:{crm_records:'edit',customer_records:'edit',property_records:'edit',security:'none',reports:'view',white_label:'none'},user:{crm_records:'view',customer_records:'edit',property_records:'view',security:'none',reports:'view',white_label:'none'}};
  for(const[role,permissions]of Object.entries(defaultPermissions))await client.query(`insert into role_permissions (organization_id,role,permissions) values ($1,$2,$3::jsonb) on conflict (organization_id,role) do update set permissions=excluded.permissions`,[organizationId,role,JSON.stringify(permissions)]);
  const existing = await client.query('select count(*)::int as count from accounts where organization_id=$1',[organizationId]);
  if (!existing.rows[0].count) {
    const accountRows = [['Northstar Labs','Software','San Francisco, CA',124,2400000,'Prospect'],['Cloudpeak','Technology','Seattle, WA',380,8700000,'Customer'],['Lumina Health','Healthcare','Boston, MA',215,5100000,'Prospect'],['Orbit Media','Media','New York, NY',78,1800000,'Customer']];
    for (const row of accountRows) await client.query(`insert into accounts (organization_id,name,industry,location,employees,annual_revenue,status,owner_id) values ($1,$2,$3,$4,$5,$6,$7,$8)`,[organizationId,...row,userIds['superadmin@easehome.com']]);
    const accounts = await client.query('select id,name from accounts where organization_id=$1',[organizationId]);
    const accountId = Object.fromEntries(accounts.rows.map(row=>[row.name,row.id]));
    const leads = [['Arun Kumar','arun@example.com','+91 98400 10201','Website','Qualified','Interested','Madipakkam','Resale'],['Nisha Rao','nisha@example.com','+91 98400 10202','Facebook','New','Not Interested','Medavakkam','New'],['Vijay Shah','vijay@example.com','+91 98400 10203','Referral','Contacted','Interested','Madipakkam','New']];
    for (const row of leads) await client.query(`insert into leads (organization_id,name,email,phone,source,status,interest_status,location,enquiry_type,owner_id) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,[organizationId,...row,userIds['user@easehome.com']]);
    const contacts = [['Maya Patel','maya@cloudpeak.com','+1 415 555 0109','Customer','Cloudpeak'],['Lucas Brown','lucas@orbit.media','+1 917 555 0127','Active','Orbit Media']];
    for (const [name,email,phone,status,account] of contacts) await client.query(`insert into contacts (organization_id,account_id,owner_id,name,email,phone,status) values ($1,$2,$3,$4,$5,$6,$7)`,[organizationId,accountId[account],userIds['admin@easehome.com'],name,email,phone,status]);
    const deals = [['Cloudpeak Enterprise','Cloudpeak',145000,'Qualification',30],['Lumina Team Rollout','Lumina Health',82000,'Proposal',60],['Orbit Media Renewal','Orbit Media',48000,'Negotiation',80],['Aster Annual Plan',null,65000,'Closed Won',100]];
    for (const [name,account,value,stage,probability] of deals) await client.query(`insert into deals (organization_id,account_id,owner_id,name,value,stage,probability,close_date) values ($1,$2,$3,$4,$5,$6,$7,current_date+30)`,[organizationId,account?accountId[account]:null,userIds['superadmin@easehome.com'],name,value,stage,probability]);
    const tasks = [['Follow up with Cloudpeak procurement','Call','High',false],['Send Lumina revised proposal','Email','High',false],['Prepare Q4 pipeline review','Task','Medium',false],['Update lead source attribution','Task','Low',true]];
    for (const [title,type,priority,completed] of tasks) await client.query(`insert into tasks (organization_id,owner_id,title,activity_type,priority,due_at,completed) values ($1,$2,$3,$4,$5,now()+interval '1 day',$6)`,[organizationId,userIds['user@easehome.com'],title,type,priority,completed]);
    const campaigns = [['Q4 Product Launch','Email','Active',8420,297,12000],['Executive Webinar','Webinar','Planning',1200,148,5500],['Customer Referral Program','Referral','Active',3670,412,8000]];
    for (const row of campaigns) await client.query(`insert into campaigns (organization_id,name,campaign_type,status,recipients,responses,budget) values ($1,$2,$3,$4,$5,$6,$7)`,[organizationId,...row]);
    const properties = [['PR_0094','Sujai Public School Back Side','Apartment','Medavakkam Vadakapattu','East',2,null,null,'Apartment','Builder Seenivasan','9444338777',18930000,'2026-11-14','https://images.unsplash.com/photo-1600585154340-be6161a56a0c','https://example.com/lake-view-video.mp4','Available'],['PR_0093','Jayanagar Patta Plot','Plot','Sithalapakkam Jayanagar','North',0,40,60,'Plot','CP Surendar','9384092542',8400000,'2026-11-04','https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde','https://example.com/greenwood-video.mp4','Available'],['PR_0092','Avadi Kansmmpalayam','Plot','Avadi','West',0,30,50,'Plot','CP Surendar','9384092542',2600000,'2026-11-04','https://images.unsplash.com/photo-1522708323590-d24dbb6b0267','https://example.com/urban-nest-video.mp4','Reserved']];
    for (const row of properties) await client.query(`insert into properties (organization_id,property_code,title,listing_type,location,facing,available_units,area_length,area_breadth,project_type,owner_name,owner_contact,price,visit_date,image_url,video_url,status,owner_id) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)`,[organizationId,...row,userIds['superadmin@easehome.com']]);
    const inspections = [['Lake View Residency','Suresh B','Good','Completed','Ready for visits'],['Greenwood Villas','Anu K','Excellent','Scheduled','Builder handover inspection']];
    for (const row of inspections) await client.query(`insert into inspections (organization_id,property_name,inspector,inspection_date,condition,status,notes,owner_id) values ($1,$2,$3,current_date,$4,$5,$6,$7)`,[organizationId,...row,userIds['admin@easehome.com']]);
    const visits = [['Arun Kumar','Lake View Residency','Raji','Scheduled',''],['Vijay Shah','Greenwood Villas','Anu','Completed','Interested in price negotiation'],['Nisha Rao','Urban Nest','Kavi','No Show','Customer did not attend']];
    for (const row of visits) await client.query(`insert into visits (organization_id,customer_name,property_name,executive,visit_date,status,feedback,owner_id) values ($1,$2,$3,$4,current_date,$5,$6,$7)`,[organizationId,...row,userIds['admin@easehome.com']]);
    const bookings = [['BK-1001','Vijay Shah','Greenwood Villas',250000,'Booked'],['BK-1002','Priya Menon','Lake View Residency',175000,'Registered'],['BK-1003','Arun Kumar','Palm County',100000,'Pending']];
    for (const row of bookings) await client.query(`insert into bookings (organization_id,booking_code,customer_name,property_name,amount,booking_date,status,owner_id) values ($1,$2,$3,$4,$5,current_date,$6,$7)`,[organizationId,...row,userIds['superadmin@easehome.com']]);
    const mediaRows = [['Lake View brochure','Brochure','Lake View Residency','Website','Published','https://example.com/brochure'],['Greenwood walkthrough','Video','Greenwood Villas','YouTube','Published','https://example.com/video']];
    for (const row of mediaRows) await client.query(`insert into media (organization_id,title,media_type,property_name,channel,status,url) values ($1,$2,$3,$4,$5,$6,$7)`,[organizationId,...row]);
    const followups = [['Arun Kumar','Discuss site visit','High','Pending'],['Vijay Shah','Share revised quotation','High','Pending'],['Priya Menon','Registration documents','Medium','Completed']];
    for (const row of followups) await client.query(`insert into followups (organization_id,customer_name,subject,followup_date,priority,status,owner_id) values ($1,$2,$3,current_date,$4,$5,$6)`,[organizationId,...row,userIds['user@easehome.com']]);
  }
  const masterItems = [
    ['lead_via','Website','WEB',null,null,'Organic website enquiry'],['lead_via','Facebook','FB',null,null,'Facebook campaigns'],['lead_via','Referral','REF',null,null,'Partner referral'],
    ['builders','Ease Builders','BLD-01',null,null,'Primary builder partner'],['builders','South Homes','BLD-02',null,null,'Villa developments'],
    ['brokers','Chennai Realty','BRK-01',null,null,'+91 98400 22001'],['nearby_location','OMR IT Corridor','LOC-01',null,null,'12 minutes drive'],
    ['telecaller_status','Connected','CALL-01',null,null,'Customer answered'],['telecaller_status','Call Back','CALL-02',null,null,'Follow-up required'],
    ['amenities','Gym/Fitness Center',null,null,null,null],['amenities','Clubhouse',null,null,null,null],['amenities','24/7 Security',null,null,null,null],['amenities','Parking Garage',null,null,null,null],['amenities','Playground',null,null,null,null],['amenities','High-Speed Internet',null,null,null,null],['amenities','Pet-Friendly Facilities',null,null,null,null],
    ['zone','Center',null,null,null,null],['zone','North',null,null,null,null],['zone','West',null,null,null,null],['zone','East',null,null,null,null],['zone','South',null,null,null,null],
    ['facing','South - West',null,null,null,null],['facing','North - West',null,null,null,null],['facing','South - East',null,null,null,null],['facing','North - South',null,null,null,null],['facing','North - East',null,null,null,null],['facing','West',null,null,null,null],
    ['districts','Chennai','CHN',null,null,'Tamil Nadu'],['registrations','Sale Deed','REG-01',1,0,'Standard sale registration'],
    ['tax','GST','GST',5,0,'Applicable tax rate'],['tax','TDS','TDS',1,0,'Property TDS'],['stamp_duty','Tamil Nadu Stamp Duty','SD-TN',7,0,'State stamp duty'],
    ['social_media','Facebook','FACEBOOK',null,null,'Lead generation channel'],['social_media','Instagram','INSTAGRAM',null,null,'Visual marketing channel']
  ];
  for (const row of masterItems) await client.query(`insert into master_items (organization_id,category,name,code,percentage,amount,status,notes) values ($1,$2,$3,$4,$5,$6,'Active',$7) on conflict (organization_id,category,name) do update set code=excluded.code,percentage=excluded.percentage,amount=excluded.amount,notes=excluded.notes`,[organizationId,...row]);
  const builders = [
    ['AGPBD0054/01-09-2026','RAMKI','ramki@vsbproperties.com','8807171285','VSB PROPERTIES',0,'2026-10-05','-'],
    ['AGPBD0053/29-08-2026','ABINESH','abinesh@viphousing.com','7305401438','VIP HOUSING',0,'2026-09-02','-'],
    ['AGPBD0052/29-08-2026','EDWIN','edwin@arproperties.com','9965243138','AR PROPERTIES',0,'2026-09-04','NEXT WEEK FOLLOW UP'],
    ['AGPBD0051/26-08-2026','SATHISH','sathish@unitconstruction.com','9786809249','UNIT CONSTRUCTION',0,'2026-08-26','TODAY PROMOTION SHOOT'],
    ['AGPBD0050/25-08-2026','KARTHIK','karthik@greenhomes.com','9840011255','GREEN HOMES',2,'2026-08-30','Share new inventory']
  ];
  for (const row of builders) await client.query(`insert into builders (organization_id,builder_id,name,email,phone,company_name,property_count,followup_date,remarks,status) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,'Active') on conflict (organization_id,builder_id) do update set name=excluded.name,email=excluded.email,phone=excluded.phone,company_name=excluded.company_name,property_count=excluded.property_count,followup_date=excluded.followup_date,remarks=excluded.remarks`,[organizationId,...row]);
  const brokers = [
    ['AGPBR0012','SURESH KUMAR','suresh@chennairealty.in','9840022001','CHENNAI REALTY',3,'2026-12-05','Share OMR inventory'],['AGPBR0011','PRIYA RAJ','priya@metroproperties.in','9840022002','METRO PROPERTIES',1,'2026-12-08','Customer site visit pending'],['AGPBR0010','MOHAN DAS','mohan@tamilhomes.in','9840022003','TAMIL HOMES',2,'2026-12-10','Send revised price sheet'],['AGPBR0009','KAVITHA S','kavitha@southrealty.in','9840022004','SOUTH REALTY',0,'2026-12-12','Introductory follow-up']
  ];
  for (const row of brokers) await client.query(`insert into brokers (organization_id,broker_id,name,email,phone,company_name,property_count,followup_date,remarks,status) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,'Active') on conflict (organization_id,broker_id) do update set name=excluded.name,email=excluded.email,phone=excluded.phone,company_name=excluded.company_name,property_count=excluded.property_count,followup_date=excluded.followup_date,remarks=excluded.remarks`,[organizationId,...row]);
  const nearbyLocations = [
    ['Perumbakkam','Chennai','Locality','600100'],['Sithalapakkam','Chengalpattu','Town','600126'],['Madipakkam','Chennai','Locality','600091'],['Adambakkam','Chennai','Locality','600088'],['Mappedu','Tiruvallur','Village','631402'],['Perumattanallur','Chengalpattu','Village','603202'],['Vengambakkam','Chengalpattu','Village','600127'],['Coimbatore','Coimbatore','City','641001'],['Madurai','Madurai','City','625001'],['Tiruchirappalli','Tiruchirappalli','City','620001'],['Salem','Salem','City','636001'],['Tirunelveli','Tirunelveli','City','627001']
  ];
  for (const row of nearbyLocations) await client.query(`insert into nearby_locations (organization_id,name,district,place_type,pincode,status) values ($1,$2,$3,$4,$5,'Active') on conflict (organization_id,name,district,pincode) do update set place_type=excluded.place_type,status='Active'`,[organizationId,...row]);
  const telecallerStatuses = [['TEL-001','New Enquiry'],['TEL-002','Call Not Answered'],['TEL-003','Call Back Requested'],['TEL-004','Interested'],['TEL-005','Not Interested'],['TEL-006','Site Visit Scheduled'],['TEL-007','Site Visit Completed'],['TEL-008','Price Discussion'],['TEL-009','Booking Follow-up'],['TEL-010','Registration Follow-up']];
  for (const row of telecallerStatuses) await client.query(`insert into telecaller_statuses (organization_id,status_id,name,status) values ($1,$2,$3,'Active') on conflict (organization_id,status_id) do update set name=excluded.name,status='Active'`,[organizationId,...row]);
  await client.query('commit');
  console.log('Demo CRM data seeded.');
} catch (error) {
  await client.query('rollback');
  throw error;
} finally {
  client.release();
  await pool.end();
}
