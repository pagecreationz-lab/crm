import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';
import path from 'node:path';
import fs from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { pool } from './db.js';
import { clearSession, issueSession, readSession, requireAuth, requireRole } from './auth.js';
import { demoStore } from './demo-store.js';
import { propertyThumbnail } from './property-preview.js';

const app = express();
const port = Number(process.env.PORT || 4173);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const uploadRoot = process.env.VERCEL ? path.join(process.env.TMPDIR||process.env.TEMP||'/tmp','ease-home-crm-uploads') : path.join(root,'uploads');
await fs.mkdir(uploadRoot,{recursive:true});
const allowDevelopmentStore = process.env.NODE_ENV !== 'production' && !process.env.VERCEL;
// Production always queries the pool so a failed cold start cannot disable a warm instance.
let usePostgres = true;
if (allowDevelopmentStore) {
  try {
    await pool.query('select 1');
  } catch {
    usePostgres = false;
    console.warn('PostgreSQL is unavailable; using the empty in-memory development store.');
  }
}

app.use(cors({ origin: ['http://localhost:5173','http://127.0.0.1:5173'], credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

const DEFAULT_PERMISSIONS={admin:{crm_records:'edit',customer_records:'edit',property_records:'edit',security:'view',reports:'view',white_label:'edit'},manager:{crm_records:'edit',customer_records:'edit',property_records:'edit',security:'none',reports:'view',white_label:'none'},team_leader:{crm_records:'view',customer_records:'edit',property_records:'view',security:'none',reports:'view',white_label:'none'},user:{crm_records:'view',customer_records:'edit',property_records:'view',security:'none',reports:'view',white_label:'none'}};
function isRestrictedTelecallerCapability(role,capability){return role==='user'&&['security','white_label'].includes(capability)}
async function organizationPermissions(organizationId){
  const merged=structuredClone(DEFAULT_PERMISSIONS);
  const saved=usePostgres
    ? (await pool.query(`select role,permissions from role_permissions where organization_id=$1`,[organizationId])).rows
    : Object.entries(demoStore.permissions()).map(([role,permissions])=>({role,permissions}));
  for(const row of saved)merged[row.role]={...merged[row.role],...row.permissions};
  for(const capability of Object.keys(merged.user)){
    if(isRestrictedTelecallerCapability('user',capability))merged.user[capability]='none';
  }
  return merged;
}
const TEAM_ROLES = ['admin', 'manager', 'team_leader', 'user'];
const ACCOUNT_ROLES = ['super_admin', ...TEAM_ROLES];

// Log authenticated API activity that does not already have a specific audit event.
app.use('/api', (request, response, next) => {
  const json = response.json.bind(response);
  response.json = async body => {
    const path = request.route?.path;
    const background = request.method === 'GET' && ['/api/auth/me','/api/notifications','/api/uploads/:filename','/api/property-preview/:id'].includes(path);
    if (request.user && path && !request.auditRecorded && !background) {
      const action = path.endsWith('/import') ? 'import'
        : path === '/api/uploads' ? 'upload'
        : {GET:'view', POST:'create', PATCH:'update', DELETE:'delete'}[request.method];
      const resource = request.params.resource || path.split('/')[2];
      const id = /^\d{1,18}$/.test(request.params.id || '') ? request.params.id : null;
      if (action) {
        try {
          await audit(request, action, resource, id, { route:path, outcome:response.statusCode });
        } catch (error) {
          console.error('Could not record audit activity', error.code || error.name);
        }
      }
    }
    return json(body);
  };
  next();
});
function requireCapability(capability,write=false){return async(request,response,next)=>{if(request.user.role==='super_admin')return next();const permissions=await organizationPermissions(request.user.organizationId);const level=permissions[request.user.role]?.[capability]||'none';if(level==='none'||(write&&level!=='edit'))return response.status(403).json({error:'Insufficient permission'});next()}}
function resourceCapability(resource){if(resource==='properties')return'property_records';if(['leads','notification_logs'].includes(resource))return'customer_records';return'crm_records'}
function requireResourceCapability(write=false){return async(request,response,next)=>{if(request.user.role==='super_admin')return next();const resource=request.params.resource;const permissions=await organizationPermissions(request.user.organizationId);const level=permissions[request.user.role]?.[resourceCapability(resource)]||'none';if(level==='none'||(write&&level!=='edit'))return response.status(403).json({error:'Insufficient permission'});next()}}

app.get('/api/health', async (_request, response) => {
  if (!usePostgres) return response.json({ ok:true, database:'development-memory', postgresConfigured:true });
  const result = await pool.query('select now() as database_time');
  response.json({ ok: true, database: 'postgresql', databaseTime: result.rows[0].database_time });
});

app.post('/api/auth/login', async (request, response) => {
  const { email, password } = request.body;
  if (!email || !password) return response.status(400).json({ error: 'Email and password are required' });
  let user;
  if (usePostgres) {
    const result = await pool.query(`select id,organization_id,name,email,password_hash,role from users where email=$1 and is_active=true limit 1`, [email]);
    user = result.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) return response.status(401).json({ error: 'Incorrect email or password' });
  } else {
    user = demoStore.authenticate(email,password);
    if (!user) return response.status(401).json({ error: 'Incorrect email or password' });
  }
  issueSession(response, user);
  request.user = {sub:user.id, organizationId:user.organization_id};
  await audit(request, 'login', 'users', user.id);
  response.json({ user: publicUser(user) });
});

app.post('/api/auth/logout', async (request, response) => {
  try { request.user = readSession(request); } catch { /* Clear expired sessions too. */ }
  if (request.user) await audit(request, 'logout', 'users', request.user.sub).catch(error => console.error('Could not record logout', error.code || error.name));
  clearSession(response);
  response.json({ ok: true });
});
app.get('/api/auth/me', requireAuth, async (request, response) => {
  if (!usePostgres) {
    const user=demoStore.user(request.user.sub);
    return user ? response.json({user:publicUser(user)}) : response.status(401).json({error:'User no longer exists'});
  }
  const result = await pool.query(`select id,organization_id,name,email,role from users where id=$1 and organization_id=$2`, [request.user.sub, request.user.organizationId]);
  if (!result.rows[0]) return response.status(401).json({ error: 'User no longer exists' });
  response.json({ user: publicUser(result.rows[0]) });
});

async function readStaffDirectory(actor) {
  const staff = usePostgres
    ? (await pool.query('select id,name,email,role,manager_name,team_leader from users where organization_id=$1 and is_active=true order by name', [actor.organizationId])).rows
    : demoStore.users();
  const selfOnly = actor.role === 'user';
  const data = staff.filter(person => person.role === 'user' && (!selfOnly || String(person.id) === String(actor.sub)))
    .map(({ id, name, email, manager_name, team_leader }) => ({ id, name, email, manager_name, team_leader }));
  return {
    data,
    managers: selfOnly ? [] : staff.filter(person => person.role === 'manager').map(person => person.name),
    teamLeaders: selfOnly ? [] : staff.filter(person => person.role === 'team_leader').map(person => person.name)
  };
}
app.get('/api/telecallers', requireAuth, requireCapability('customer_records'), async(request,response)=>response.json(await readStaffDirectory(request.user)));

app.patch('/api/telecallers/:id', requireAuth, requireRole('super_admin','admin'), async (request, response) => {
  const assignment = await resolveNewStaffAssignment(request.user.organizationId, 'user', request.body, true);
  const {manager_name:manager,team_leader:leader} = assignment;
  if (!usePostgres) {
    const caller = demoStore.users().find(person => person.role === 'user' && String(person.id) === request.params.id);
    if (!caller) throw httpError(404, 'Telecaller not found');
    return response.json({ data: demoStore.updateUser(caller.id, { manager_name: manager, team_leader: leader }) });
  }
  const result = await pool.query(`update users set manager_name=$1, team_leader=$2
    where organization_id=$3 and id=$4 and role='user' and is_active=true
    returning id,name,manager_name,team_leader`, [manager, leader, request.user.organizationId, request.params.id]);
  if (!result.rowCount) throw httpError(404, 'Telecaller not found');
  await audit(request, 'update', 'users', request.params.id);
  response.json({ data: result.rows[0] });
});

async function readNotifications(actor) {
  if(!usePostgres){const metrics=demoStore.dashboard().metrics;const now=new Date().toISOString();const data=[['today-followups','Today follow-ups',metrics.todayFollowups,'followups_today'],['pending-followups','Pending follow-ups on other dates',metrics.pendingFollowups,'pending_followups'],['partner-followups','Builder/Broker follow-ups',metrics.partnerFollowups,'partner_followups']].filter(([, ,count])=>count>0).map(([id,title,count,route])=>({id,type:'pending_work',title,count,route,persistent:true,read_at:null,created_at:now,message:`${count} ${count===1?'record requires':'records require'} attention. This item stays until the work is completed.`}));return {data,unread:data.reduce((sum,item)=>sum+item.count,0)};}
  const assignedScope=actor.role==='user'?' and owner_id=$2':'';
  const assignedValues=actor.role==='user'?[actor.organizationId,actor.sub]:[actor.organizationId];
  const [result,todayFollowups,pendingFollowups,partnerFollowups,interested,siteVisits,noShows,bookings]=await Promise.all([
    pool.query(`select n.*,l.name as customer_name,l.phone from crm_notifications n left join leads l on l.id=n.lead_id where n.organization_id=$1 and n.user_id=$2 order by n.created_at desc limit 50`,[actor.organizationId,actor.sub]),
    pool.query(`select count(*)::int as count from followups where organization_id=$1 and followup_date=current_date and coalesce(followup_status,status,'Pending') not in ('Completed','Cancelled')${assignedScope}`,assignedValues),
    pool.query(`select count(*)::int as count from followups where organization_id=$1 and followup_date is not null and followup_date<>current_date and coalesce(followup_status,status,'Pending') not in ('Completed','Cancelled')${assignedScope}`,assignedValues),
    pool.query(`select ((select count(*) from builders where organization_id=$1 and followup_date is not null)+(select count(*) from brokers where organization_id=$1 and followup_date is not null))::int as count`,[actor.organizationId]),
    pool.query(`select count(*)::int as count from leads where organization_id=$1 and (status='Interested' or (interest_status='Interested' and coalesce(status,'') not in ('Not Interested','Site Visit','Scheduled','Customer Not Come','No Show','Site Visit Done','Completed')))${assignedScope}`,assignedValues),
    pool.query(`select count(*)::int as count from leads where organization_id=$1 and status in ('Site Visit','Scheduled')${assignedScope}`,assignedValues),
    pool.query(`select count(*)::int as count from leads where organization_id=$1 and status in ('Customer Not Come','No Show')${assignedScope}`,assignedValues),
    pool.query(`select count(*)::int as count from bookings where organization_id=$1 and status in ('Pending','Booked')${assignedScope}`,assignedValues)
  ]);
  const now=new Date().toISOString();
  const pending=[
    {id:'today-followups',type:'pending_work',title:'Today follow-ups',count:todayFollowups.rows[0].count,route:'followups_today'},
    {id:'pending-followups',type:'pending_work',title:'Pending follow-ups on other dates',count:pendingFollowups.rows[0].count,route:'pending_followups'},
    {id:'partner-followups',type:'pending_work',title:'Builder/Broker follow-ups',count:partnerFollowups.rows[0].count,route:'partner_followups'},
    {id:'pending-interested',type:'pending_work',title:'Interested enquiries',count:interested.rows[0].count,route:'interested'},
    {id:'pending-site-visits',type:'pending_work',title:'Site visits awaiting outcome',count:siteVisits.rows[0].count,route:'site_visits'},
    {id:'pending-no-shows',type:'pending_work',title:'Customer-not-came follow-ups',count:noShows.rows[0].count,route:'no_show'},
    {id:'pending-bookings',type:'pending_work',title:'Bookings awaiting registration',count:bookings.rows[0].count,route:'bookings'}
  ].filter(item=>item.count>0).map(item=>({...item,persistent:true,read_at:null,created_at:now,message:`${item.count} ${item.count===1?'record requires':'records require'} attention. This item stays until the work is completed.`}));
  const unread=result.rows.filter(item=>!item.read_at).length+pending.reduce((total,item)=>total+item.count,0);
  return {data:[...pending,...result.rows],unread,pending:pending.reduce((total,item)=>total+item.count,0)};
}
app.get('/api/notifications', requireAuth, async(request,response)=>response.json(await readNotifications(request.user)));

app.patch('/api/notifications/:id/read', requireAuth, async(request,response)=>{
  if(!usePostgres)return response.json({ok:true});
  const result=await pool.query(`update crm_notifications set read_at=coalesce(read_at,now()) where id=$1 and organization_id=$2 and user_id=$3 returning *`,[request.params.id,request.user.organizationId,request.user.sub]);
  if(!result.rowCount)return response.status(404).json({error:'Notification not found'});
  response.json({data:result.rows[0]});
});

app.post('/api/notifications/read-all', requireAuth, async(request,response)=>{
  if(usePostgres)await pool.query(`update crm_notifications set read_at=now() where organization_id=$1 and user_id=$2 and read_at is null`,[request.user.organizationId,request.user.sub]);
  response.json({ok:true});
});

app.delete('/api/notifications/:id', requireAuth, async(request,response)=>{
  if(!usePostgres)return response.json({ok:true});
  const result=await pool.query(`delete from crm_notifications where id=$1 and organization_id=$2 and user_id=$3 returning id`,[request.params.id,request.user.organizationId,request.user.sub]);
  if(!result.rowCount)return response.status(404).json({error:'Notification not found'});
  response.json({ok:true});
});

async function readDashboard(organizationId) {
  if (!usePostgres) return demoStore.dashboard();
  const [leads, pipeline, won, tasks, recentDeals, realEstate] = await Promise.all([
    pool.query('select count(*)::int as count from leads where organization_id=$1',[organizationId]),
    pool.query(`select coalesce(sum(value),0)::numeric as total from deals where organization_id=$1 and stage not in ('Closed Won','Closed Lost')`,[organizationId]),
    pool.query(`select coalesce(sum(value),0)::numeric as total from deals where organization_id=$1 and stage='Closed Won'`,[organizationId]),
    pool.query('select count(*)::int as count from tasks where organization_id=$1 and completed=false',[organizationId]),
    pool.query(`select d.id,d.name,d.value,d.stage,d.probability,a.name as account_name,u.name as owner_name from deals d left join accounts a on a.id=d.account_id left join users u on u.id=d.owner_id where d.organization_id=$1 order by d.created_at desc limit 5`,[organizationId]),
    pool.query(`select
      (select count(*)::int from properties where organization_id=$1 and status='Available') as properties,
      (select count(*)::int from leads where organization_id=$1 and (status='Interested' or (interest_status='Interested' and coalesce(status,'') not in ('Not Interested','Site Visit','Scheduled','Customer Not Come','No Show','Site Visit Done','Completed')))) as interested,
      (select count(*)::int from leads where organization_id=$1 and (status='Not Interested' or (interest_status='Not Interested' and coalesce(status,'') not in ('Interested','Site Visit','Scheduled','Customer Not Come','No Show','Site Visit Done','Completed')))) as "notInterested",
      (select count(*)::int from leads where organization_id=$1 and status in ('Site Visit','Scheduled')) as "siteVisits",
      (select count(*)::int from leads where organization_id=$1 and status in ('Site Visit Done','Completed')) as "visitDone",
      (select count(*)::int from bookings where organization_id=$1 and status='Booked') as bookings,
      (select count(*)::int from bookings where organization_id=$1 and status='Registered') as registrations,
      (select count(*)::int from followups where organization_id=$1 and followup_date=current_date and coalesce(followup_status,status,'Pending') not in ('Completed','Cancelled')) as "todayFollowups",
      (select count(*)::int from followups where organization_id=$1 and followup_date is not null and followup_date<>current_date and coalesce(followup_status,status,'Pending') not in ('Completed','Cancelled')) as "pendingFollowups",
      ((select count(*) from builders where organization_id=$1 and followup_date is not null)+(select count(*) from brokers where organization_id=$1 and followup_date is not null))::int as "partnerFollowups"`,[organizationId])
  ]);
  return { metrics:{ leads:leads.rows[0].count,pipeline:Number(pipeline.rows[0].total),won:Number(won.rows[0].total),openTasks:tasks.rows[0].count,...realEstate.rows[0] }, recentDeals:recentDeals.rows };
}
app.get('/api/dashboard', requireAuth, async(request,response)=>{
  if(usePostgres) await syncLeadDatedFollowups(request.user.organizationId);
  response.json(await readDashboard(request.user.organizationId));
});

const resources = {
  leads: { table:'leads', fields:['name','company','email','phone','alt_phone','alt_email','source','status','interest_status','location','preferred_locations','enquiry_type','budget','manual_property_details','project_name','property_type','amenities','facing','zone','price','added_by','manager_name','team_leader','telecaller','remark','followup_date','executive_remarks','site_visit_date','site_visit_time','owner_id'], select:`r.*,u.name as owner_name`, joins:'left join users u on u.id=r.owner_id' },
  contacts: { table:'contacts', fields:['name','email','phone','status','account_id','owner_id'], select:`r.*,a.name as account_name,u.name as owner_name`, joins:'left join accounts a on a.id=r.account_id left join users u on u.id=r.owner_id' },
  accounts: { table:'accounts', fields:['name','industry','location','employees','annual_revenue','status','owner_id'], select:`r.*,u.name as owner_name`, joins:'left join users u on u.id=r.owner_id' },
  deals: { table:'deals', fields:['name','value','stage','probability','close_date','account_id','owner_id'], select:`r.*,a.name as account_name,u.name as owner_name`, joins:'left join accounts a on a.id=r.account_id left join users u on u.id=r.owner_id' },
  tasks: { table:'tasks', fields:['title','activity_type','priority','due_at','completed','owner_id'], select:`r.*,u.name as owner_name`, joins:'left join users u on u.id=r.owner_id' },
  campaigns: { table:'campaigns', fields:['name','campaign_type','status','recipients','responses','budget'], select:'r.*', joins:'' },
  properties: { table:'properties', fields:['property_code','title','builder','location','facing','property_type','bhk','price','listing_type','available_units','area_length','area_breadth','project_type','owner_name','owner_contact','visit_date','image_url','video_url','status','owner_id'], select:`r.*,u.name as assigned_owner_name`, joins:'left join users u on u.id=r.owner_id' },
  inspections: { table:'inspections', fields:['property_name','inspector','inspection_date','condition','status','notes','owner_id'], select:`r.*,u.name as owner_name`, joins:'left join users u on u.id=r.owner_id' },
  visits: { table:'visits', fields:['customer_name','property_name','property_type','price','added_by','manager_name','team_leader','telecaller','phone','executive','visit_date','status','feedback','followup_date','executive_remarks','owner_id'], select:`r.*,u.name as owner_name`, joins:'left join users u on u.id=r.owner_id' },
  bookings: { table:'bookings', fields:['booking_code','customer_name','property_name','property_type','price','added_by','manager_name','team_leader','telecaller','phone','feedback','followup_date','executive_remarks','amount','booking_date','status','owner_id'], select:`r.*,u.name as owner_name`, joins:'left join users u on u.id=r.owner_id' },
  media: { table:'media', fields:['media_code','title','media_type','shoot_date','upload_date','ig_reels','fb_reels','yt_shorts','yt_full','fb_full','status','remarks','property_name','channel','url'], select:'r.*', joins:'' },
  followups: { table:'followups', fields:['customer_name','property_name','property_type','price','added_by','manager_name','team_leader','telecaller','phone','feedback','followup_date','executive_remarks','subject','priority','status','followup_status','lead_id','property_id','match_reason','dnd','owner_id'], select:`r.*,u.name as owner_name`, joins:'left join users u on u.id=r.owner_id' },
  master_items: { table:'master_items', fields:['category','name','code','percentage','amount','status','notes'], select:'r.*', joins:'' },
  builders: { table:'builders', fields:['builder_id','name','email','phone','company_name','property_count','followup_date','remarks','status'], select:'r.*', joins:'' },
  brokers: { table:'brokers', fields:['broker_id','name','email','phone','company_name','property_count','followup_date','remarks','status'], select:'r.*', joins:'' },
  nearby_locations: { table:'nearby_locations', fields:['name','district','place_type','full_address','pincode','status'], select:'r.*', joins:'' },
  telecaller_statuses: { table:'telecaller_statuses', fields:['status_id','name','status'], select:'r.*', joins:'' },
  notification_logs: { table:'notification_logs', fields:['customer_name','phone','channel','property_type','project_name','project_type','project_location','sent_at','status'], select:'r.*', joins:'' }
};

const workspaceResources=['leads','properties','inspections','visits','bookings','media','followups','campaigns','master_items','builders','brokers','nearby_locations','telecaller_statuses','notification_logs'];

app.get('/api/workspace', requireAuth, async(request,response)=>{
  const actor=request.user;
  const organizationId=actor.organizationId;
  const permissions=await organizationPermissions(organizationId);
  const canView=capability=>actor.role==='super_admin'||['view','edit'].includes(permissions[actor.role]?.[capability]);
  const allowed=workspaceResources.filter(resource=>canView(resourceCapability(resource)));
  if(usePostgres){
    await syncLeadDatedFollowups(organizationId);
    if(allowed.includes('followups')) await syncPropertyMatchFollowups(organizationId);
  }
  const [dashboard,notifications,entries,staffDirectory,users]=await Promise.all([
    readDashboard(organizationId),
    readNotifications(actor),
    Promise.all(allowed.map(async resource=>[resource,await readResource(resource,organizationId)])),
    canView('customer_records')?readStaffDirectory(actor):null,
    canView('security')?readUsers(organizationId):null
  ]);
  const store=Object.fromEntries(entries);
  if(staffDirectory){store.staffDirectory=staffDirectory;store.telecallers=staffDirectory.data;}
  if(users) store.users=users;
  response.json({store,metrics:dashboard.metrics,permissions,notifications});
});

app.get('/api/permissions', requireAuth, async(request,response)=>response.json({data:await organizationPermissions(request.user.organizationId)}));

app.get('/api/audit-logs', requireAuth, requireRole('super_admin'), async (request, response) => {
  if (!usePostgres) return response.status(503).json({error:'Audit logs require PostgreSQL'});
  const organization = request.user.organizationId;
  const active = await pool.query("select 1 from users where organization_id=$1 and id=$2 and role='super_admin' and is_active=true", [organization, request.user.sub]);
  if (!active.rowCount) return response.status(403).json({error:'Insufficient permission'});
  const cursor = String(request.query.before || '');
  if (cursor && !/^\d{1,19}$/.test(cursor)) throw httpError(400, 'Invalid audit page cursor');
  const {rows} = await pool.query(`select a.id,a.action,a.entity_type,a.entity_id,a.created_at,
    coalesce(a.metadata->>'actor_name',u.name) as actor_name, a.user_id,
    a.metadata->>'route' as route, a.metadata->>'outcome' as outcome
    from audit_logs a left join users u on u.id=a.user_id and u.organization_id=a.organization_id
    where a.organization_id=$1 and ($2::numeric is null or a.id<$2::numeric)
    order by a.id desc limit 51`, [organization, cursor || null]);
  response.json({data:rows.slice(0,50), next:rows.length>50 ? rows[49].id : null});
});

app.post('/api/activity', requireAuth, async (request, response) => {
  const {action, page} = request.body;
  if (!['open_page','export_csv','download_template','print_report','apply_brand'].includes(action)
      || typeof page !== 'string' || !/^[a-z_]{1,64}$/.test(page)) {
    throw httpError(400, 'Invalid activity');
  }
  await audit(request, action, page, null, {route:'CRM interface'});
  response.status(204).end();
});

app.patch('/api/permissions', requireAuth, requireRole('super_admin'), async(request,response)=>{
  const allowedRoles=TEAM_ROLES;const allowedCapabilities=['crm_records','customer_records','property_records','security','reports','white_label'];const allowedLevels=['none','view','edit'];const updates={};
  for(const role of allowedRoles){const candidate=request.body?.[role];if(!candidate)continue;updates[role]={};for(const capability of allowedCapabilities){if(allowedLevels.includes(candidate[capability]))updates[role][capability]=isRestrictedTelecallerCapability(role,capability)?'none':candidate[capability]}}
  if(!Object.keys(updates).length)return response.status(400).json({error:'No valid permission updates supplied'});
  if(!usePostgres){demoStore.updatePermissions(updates);return response.json({data:await organizationPermissions(request.user.organizationId)})}
  for(const[role,permissions]of Object.entries(updates))await pool.query(`insert into role_permissions (organization_id,role,permissions) values ($1,$2,$3::jsonb) on conflict (organization_id,role) do update set permissions=role_permissions.permissions || excluded.permissions,updated_at=now()`,[request.user.organizationId,role,JSON.stringify(permissions)]);
  await audit(request,'update','role_permissions',request.user.organizationId);
  response.json({data:await organizationPermissions(request.user.organizationId)});
});

app.post('/api/uploads', requireAuth, requireCapability('property_records',true), express.raw({type:['image/*','video/*','application/octet-stream'],limit:'100mb'}), async(request,response)=>{
  const mime=String(request.headers['content-type']||'').split(';')[0];const isImage=mime.startsWith('image/');const isVideo=mime.startsWith('video/');if(!isImage&&!isVideo)return response.status(400).json({error:'Only image and video files are supported'});if(!Buffer.isBuffer(request.body)||!request.body.length)return response.status(400).json({error:'Upload is empty'});
  const extension={"image/jpeg":'.jpg',"image/png":'.png',"image/webp":'.webp',"image/gif":'.gif',"video/mp4":'.mp4',"video/webm":'.webm',"video/quicktime":'.mov'}[mime]||(isImage?'.img':'.video');
  const filename = `${randomUUID()}${extension}`;
  if (usePostgres) {
    await pool.query('insert into property_uploads (filename,organization_id,content_type,content) values ($1,$2,$3,$4)', [filename,request.user.organizationId,mime,request.body]);
  } else {
    await fs.writeFile(path.join(uploadRoot,filename),request.body);
  }
  response.status(201).json({url:`/uploads/${filename}`,kind:isImage?'image':'video'});
});

async function servePropertyUpload(request, response) {
  const filename = request.params.filename;
  if (!/^[a-f0-9-]{36}\.[a-z0-9]+$/i.test(filename)) return response.sendStatus(404);
  if (usePostgres) {
    const {rows} = await pool.query('select content_type,content from property_uploads where filename=$1 and organization_id=$2', [filename,request.user.organizationId]);
    if (rows[0]) {
      response.set('Cache-Control','private, no-store');
      response.set('X-Content-Type-Options','nosniff');
      response.set('Content-Security-Policy',"sandbox; default-src 'none'");
      return response.type(rows[0].content_type).send(rows[0].content);
    }
    const legacy = await pool.query('select 1 from properties where organization_id=$1 and (image_url=$2 or video_url=$2) limit 1', [request.user.organizationId,`/uploads/${filename}`]);
    if (!legacy.rowCount) return response.sendStatus(404);
  }
  return response.sendFile(filename, {root:uploadRoot, headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"sandbox; default-src 'none'"}}, error => {
    if (error && !response.headersSent) response.sendStatus(error.status === 404 ? 404 : 500);
  });
}

app.get('/api/uploads/:filename', requireAuth, requireCapability('property_records'), servePropertyUpload);
app.get('/uploads/:filename', requireAuth, requireCapability('property_records'), servePropertyUpload);

app.get('/api/property-preview/:id', requireAuth, requireCapability('property_records'), async (request,response) => {
  if (!/^\d{1,18}$/.test(request.params.id)) return response.sendStatus(404);
  const property = usePostgres
    ? (await pool.query('select image_url from properties where id=$1 and organization_id=$2', [request.params.id,request.user.organizationId])).rows[0]
    : demoStore.list('properties').find(item => String(item.id) === request.params.id);
  if (!property) return response.sendStatus(404);
  response.set('Cache-Control','private, no-store');
  response.json({thumbnail:await propertyThumbnail(property.image_url)});
});
async function readUsers(organizationId) {
  if (!usePostgres) return demoStore.users();
  const result = await pool.query(`select id,name,email,role,manager_name,team_leader,is_active,created_at from users where organization_id=$1 order by name`,[organizationId]);
  return result.rows;
}
app.get('/api/users', requireAuth, requireCapability('security'), async(request,response)=>response.json({data:await readUsers(request.user.organizationId)}));

app.post('/api/users', requireAuth, requireCapability('security',true), async (request,response) => {
  const {name,email,password,role} = request.body;
  if(!name||!email||!password||!ACCOUNT_ROLES.includes(role))return response.status(400).json({error:'Name, email, password and a valid role are required'});
  if(role==='super_admin' && request.user.role!=='super_admin') throw httpError(403, 'Only Super Admin can grant that role');
  const assignment = await resolveNewStaffAssignment(request.user.organizationId, role, request.body);
  if(!usePostgres)return response.status(201).json({data:demoStore.createUser({name,email,password,role,...assignment})});
  const passwordHash=await bcrypt.hash(password,12);
  const result=await pool.query(`insert into users (organization_id,name,email,password_hash,role,is_active,manager_name,team_leader) values ($1,$2,$3,$4,$5,true,$6,$7) returning id,organization_id,name,email,role,is_active,created_at,manager_name,team_leader`,[request.user.organizationId,name,email.toLowerCase(),passwordHash,role,assignment.manager_name,assignment.team_leader]);
  await audit(request,'create','users',result.rows[0].id);
  response.status(201).json({data:result.rows[0]});
});

app.patch('/api/users/:id', requireAuth, requireCapability('security',true), async (request,response) => {
  const {name,email,password,role}=request.body;
  if(role&&!ACCOUNT_ROLES.includes(role))return response.status(400).json({error:'Invalid role'});
  if(role==='super_admin' && request.user.role!=='super_admin') throw httpError(403, 'Only Super Admin can grant that role');
  await protectSuperAdminAccount(request);
  const existing = usePostgres
    ? (await pool.query('select role from users where id=$1 and organization_id=$2',[request.params.id,request.user.organizationId])).rows[0]
    : demoStore.user(request.params.id);
  if (!existing) return response.status(404).json({error:'User not found'});
  const assignmentChanged = Object.hasOwn(request.body,'manager_id') || Object.hasOwn(request.body,'team_leader_id') || (role && role !== existing.role);
  const assignment = assignmentChanged ? await resolveNewStaffAssignment(request.user.organizationId,role || existing.role,request.body) : {};
  if(!usePostgres){const user=demoStore.updateUser(request.params.id,{name,email,password,role,...assignment});return user?response.json({data:user}):response.status(404).json({error:'User not found'})}
  const fields=[];const values=[];
  for(const [field,value] of Object.entries({name,email:email?.toLowerCase(),role,...assignment})){if(value!==undefined&&value!==''){fields.push(`${field}=$${fields.length+1}`);values.push(value)}}
  if(password){fields.push(`password_hash=$${fields.length+1}`);values.push(await bcrypt.hash(password,12))}
  if(!fields.length)return response.status(400).json({error:'No valid user fields supplied'});
  values.push(request.params.id,request.user.organizationId);
  const result=await pool.query(`update users set ${fields.join(',')} where id=$${fields.length+1} and organization_id=$${fields.length+2} returning id,organization_id,name,email,role,is_active,created_at,manager_name,team_leader`,values);
  if(!result.rowCount)return response.status(404).json({error:'User not found'});
  await audit(request,'update','users',request.params.id);
  response.json({data:result.rows[0]});
});

app.delete('/api/users/:id', requireAuth, requireCapability('security',true), async (request,response) => {
  if(String(request.params.id)===String(request.user.sub))return response.status(400).json({error:'You cannot delete your own account'});
  await protectSuperAdminAccount(request);
  if(!usePostgres)return demoStore.removeUser(request.params.id)?response.json({ok:true}):response.status(404).json({error:'User not found'});
  const result=await pool.query(`delete from users where id=$1 and organization_id=$2 returning id`,[request.params.id,request.user.organizationId]);
  if(!result.rowCount)return response.status(404).json({error:'User not found'});
  await audit(request,'delete','users',request.params.id);
  response.json({ok:true});
});

app.get('/api/leads/:id/history', requireAuth, requireCapability('customer_records'), async(request,response)=>{
  if(!usePostgres)return response.json({data:[]});
  const lead=await pool.query('select id from leads where id=$1 and organization_id=$2',[request.params.id,request.user.organizationId]);
  if(!lead.rowCount)return response.status(404).json({error:'Customer not found'});
  const result=await pool.query(`select h.*,u.name as updated_by from lead_history h left join users u on u.id=h.user_id where h.organization_id=$1 and h.lead_id=$2 order by h.sequence_no asc,h.created_at asc`,[request.user.organizationId,request.params.id]);
  response.json({data:result.rows});
});

app.post('/api/leads/schedule-followups', requireAuth, requireCapability('customer_records',true), async(request,response)=>{
  const leadIds=[...new Set((Array.isArray(request.body?.leadIds)?request.body.leadIds:[]).map(Number).filter(Number.isInteger))];
  if(!leadIds.length)return response.status(400).json({error:'Select at least one customer enquiry'});
  if(!usePostgres)return response.status(201).json({scheduled:leadIds.length,skipped:0});
  const result=await pool.query(`insert into followups (organization_id,owner_id,customer_name,property_name,property_type,price,added_by,manager_name,team_leader,telecaller,phone,feedback,followup_date,executive_remarks,subject,priority,status,followup_status,lead_id,dnd)
    select l.organization_id,l.owner_id,l.name,coalesce(l.project_name,l.manual_property_details),l.property_type,l.price,l.added_by,l.manager_name,l.team_leader,l.telecaller,l.phone,
      coalesce(nullif(l.remark,''),'Customer enquiry follow-up'),current_date,l.executive_remarks,'Customer enquiry follow-up','High','Pending','Pending',l.id,false
    from leads l
    where l.organization_id=$1 and l.id=any($2::bigint[]) and nullif(regexp_replace(l.phone,'\D','','g'),'') is not null
      and not exists (select 1 from followups f where f.organization_id=l.organization_id and f.lead_id=l.id and f.followup_date=current_date and f.match_reason is null)
    returning id`,[request.user.organizationId,leadIds]);
  await audit(request,'schedule','followups',request.user.organizationId);
  response.status(201).json({scheduled:result.rowCount,skipped:leadIds.length-result.rowCount});
});

async function readResource(resource, organizationId, query='') {
  const config = resources[resource];
  if(!usePostgres) return demoStore.list(resource,query);
  const search=String(query||'').trim();
  const values=[organizationId];
  let filter = 'r.organization_id=$1';
  if (search) { values.push(`%${search}%`); filter += ` and row_to_json(r)::text ilike $${values.length}`; }
  const result = await pool.query(`select ${config.select} from ${config.table} r ${config.joins} where ${filter} order by r.created_at asc,r.id asc limit 200`, values);
  return result.rows;
}
app.get('/api/:resource', requireAuth, requireResourceCapability(), async(request,response)=>{
  const resource=request.params.resource;
  if(!resources[resource]) return response.status(404).json({error:'Unknown resource'});
  if(usePostgres && resource==='followups'){
    await syncLeadDatedFollowups(request.user.organizationId);
    await syncPropertyMatchFollowups(request.user.organizationId);
  }
  response.json({data:await readResource(resource,request.user.organizationId,request.query.search)});
});

app.post('/api/:resource/import', requireAuth, requireResourceCapability(true), async (request,response) => {
  const config=resources[request.params.resource];
  if(!config)return response.status(404).json({error:'Unknown resource'});
  const rows=Array.isArray(request.body.rows)?request.body.rows:[];
  if(!rows.length||rows.length>5000)return response.status(400).json({error:'Import must contain between 1 and 5000 records'});
  const payloads=rows.map(row=>pick(row,config.fields)).filter(row=>Object.keys(row).length);
  if(request.params.resource==='leads') {
    for (const payload of payloads) {
      applyEnquiryTypeRouting(normalizeLeadFields(payload));
      await applyCustomerAssignment(request.user, payload);
    }
  }
  if(!payloads.length)return response.status(400).json({error:'No valid import fields found'});
  if(request.params.resource==='leads'&&payloads.some(payload=>!normalizeMobile(payload.phone)))return response.status(400).json({error:'Primary mobile number is required for every customer'});
  if(request.params.resource==='followups'&&payloads.some(payload=>!normalizeMobile(payload.phone)))return response.status(400).json({error:'Mobile number is required for every follow-up'});
  if(!usePostgres){payloads.forEach(payload=>demoStore.create(request.params.resource,payload,request.user.sub));return response.status(201).json({imported:payloads.length})}
  const client=await pool.connect();
  try{await client.query('begin');for(const payload of payloads){if(request.params.resource==='leads'){const duplicate=await findDuplicateLead(request.user.organizationId,payload.phone,null,client);if(duplicate)throw httpError(409,duplicateLeadMessage(duplicate))}const fields=['organization_id',...Object.keys(payload)];const values=[request.user.organizationId,...Object.values(payload)];const placeholders=values.map((_,index)=>`$${index+1}`);const inserted=await client.query(`insert into ${config.table} (${fields.join(',')}) values (${placeholders.join(',')}) returning *`,values);if(request.params.resource==='leads'){await recordLeadHistory(client,request.user,inserted.rows[0],'Imported');await syncLeadFollowup(client,inserted.rows[0])}}await client.query('commit');if(['leads','properties'].includes(request.params.resource))await syncPropertyMatchFollowups(request.user.organizationId);response.status(201).json({imported:payloads.length})}catch(error){await client.query('rollback');throw error}finally{client.release()}
});

app.post('/api/:resource', requireAuth, requireResourceCapability(true), async (request, response) => {
  const config = resources[request.params.resource];
  if (!config) return response.status(404).json({ error: 'Unknown resource' });
  const payload = pick(request.body, config.fields);
  if(request.params.resource==='leads')applyEnquiryTypeRouting(normalizeLeadFields(payload));
  if(request.params.resource==='leads'&&!normalizeMobile(payload.phone))return response.status(400).json({error:'Primary mobile number is required'});
  if(request.params.resource==='followups'&&!normalizeMobile(payload.phone))return response.status(400).json({error:'Mobile number is required for every follow-up'});
  if(request.params.resource==='followups')payload.dnd=payload.followup_status==='DND';
  if (request.params.resource === 'properties') validatePropertyMedia(payload, true);
  if (request.params.resource === 'leads') await applyCustomerAssignment(request.user, payload);
  if (!usePostgres) {const record=demoStore.create(request.params.resource,payload,request.user.sub);if(request.params.resource==='leads')demoStore.syncLeadFollowup(record);return response.status(201).json({data:record});}
  if(request.params.resource==='leads'){const duplicate=await findDuplicateLead(request.user.organizationId,payload.phone);if(duplicate)return response.status(409).json({error:duplicateLeadMessage(duplicate),duplicate:{id:duplicate.id,name:duplicate.name,telecaller:duplicate.telecaller||duplicate.owner_name||'Unassigned'}})}
  if (config.fields.includes('owner_id') && !payload.owner_id && (request.params.resource!=='leads'||request.user.role==='user')) payload.owner_id = request.user.sub;
  const fields = ['organization_id', ...Object.keys(payload)];
  const values = [request.user.organizationId, ...Object.values(payload)];
  const placeholders = values.map((_,index)=>`$${index+1}`);
  const result = await pool.query(`insert into ${config.table} (${fields.join(',')}) values (${placeholders.join(',')}) returning *`, values);
  if(request.params.resource==='leads'){await recordLeadHistory(pool,request.user,result.rows[0],'Customer created');await syncLeadFollowup(pool,result.rows[0]);await notifyLeadEvent(pool,request.user,result.rows[0],{type:'lead_created',title:'New lead received',message:`${result.rows[0].name} (${result.rows[0].phone}) was added and assigned to ${result.rows[0].telecaller||'a Telecaller'}.`})}
  await audit(request, 'create', config.table, result.rows[0].id);
  if(['leads','properties'].includes(request.params.resource))await syncPropertyMatchFollowups(request.user.organizationId);
  response.status(201).json({ data: result.rows[0] });
});

app.patch('/api/:resource/:id', requireAuth, requireResourceCapability(true), async (request, response) => {
  const config = resources[request.params.resource];
  if (!config) return response.status(404).json({ error: 'Unknown resource' });
  const payload = pick(request.body, config.fields);
  if (request.params.resource === 'leads') {
    normalizeLeadFields(payload);
    await applyCustomerAssignment(request.user, payload, true);
  }
  let currentLead=null;
  if(request.params.resource==='leads'&&usePostgres){
    const current=await pool.query('select r.*,u.name as owner_name from leads r left join users u on u.id=r.owner_id where r.id=$1 and r.organization_id=$2',[request.params.id,request.user.organizationId]);
    currentLead=current.rows[0];
    if(currentLead){
      const routed={enquiry_type:Object.hasOwn(payload,'enquiry_type')?payload.enquiry_type:currentLead.enquiry_type};
      applyEnquiryTypeRouting(routed);
      if(Object.hasOwn(payload,'enquiry_type')||currentLead.status!==routed.status||currentLead.interest_status!==routed.interest_status){payload.status=routed.status;payload.interest_status=routed.interest_status}
    }
    if(Object.hasOwn(payload,'phone')&&!normalizeMobile(payload.phone))return response.status(400).json({error:'Primary mobile number is required'});
    if(Object.hasOwn(payload,'phone')&&normalizeMobile(payload.phone)!==normalizeMobile(currentLead?.phone)){const duplicate=await findDuplicateLead(request.user.organizationId,payload.phone,request.params.id);if(duplicate)return response.status(409).json({error:duplicateLeadMessage(duplicate),duplicate:{id:duplicate.id,name:duplicate.name,telecaller:duplicate.telecaller||duplicate.owner_name||'Unassigned'}})}
  }
  if(request.params.resource==='followups'&&Object.hasOwn(payload,'phone')&&!normalizeMobile(payload.phone))return response.status(400).json({error:'Mobile number is required for every follow-up'});
  if(request.params.resource==='followups'&&Object.hasOwn(payload,'followup_status'))payload.dnd=payload.followup_status==='DND';
  if (request.params.resource === 'properties') validatePropertyMedia(payload, false);
  if (!usePostgres) {
    const record=demoStore.update(request.params.resource,request.params.id,payload);
    if(record&&request.params.resource==='leads')demoStore.syncLeadFollowup(record);
    return record ? response.json({data:record}) : response.status(404).json({error:'Record not found'});
  }
  const entries = Object.entries(payload);
  if (!entries.length) return response.status(400).json({ error: 'No valid fields supplied' });
  const values = entries.map(([,value])=>value);
  values.push(request.params.id, request.user.organizationId);
  const set = entries.map(([field],index)=>`${field}=$${index+1}`).join(',');
  const result = await pool.query(`update ${config.table} set ${set} where id=$${entries.length+1} and organization_id=$${entries.length+2} returning *`, values);
  if (!result.rowCount) return response.status(404).json({ error: 'Record not found' });
  if(request.params.resource==='leads'){
    await recordLeadHistory(pool,request.user,result.rows[0],currentLead?.status===result.rows[0].status?'Customer updated':'Status changed');
    await syncLeadFollowup(pool,result.rows[0]);
    if(String(currentLead?.owner_id||'')!==String(result.rows[0].owner_id||''))await notifyAssignedTelecaller(pool,request.user,result.rows[0]);
    const enquiryChanged=currentLead?.enquiry_type!==result.rows[0].enquiry_type||currentLead?.status!==result.rows[0].status;
    if(enquiryChanged){
      const outcome=result.rows[0].enquiry_type||result.rows[0].status||'Updated';
      const completed=['Details shared','Site Visit Done','Completed','Not Interested'].includes(outcome);
      await notifyLeadEvent(pool,request.user,result.rows[0],{type:completed?'enquiry_completed':'enquiry_updated',title:completed?'Enquiry completed':'Enquiry updated',message:`${result.rows[0].name} enquiry is now ${outcome}.`});
    }
  }
  await audit(request, 'update', config.table, request.params.id);
  if(['leads','properties'].includes(request.params.resource))await syncPropertyMatchFollowups(request.user.organizationId);
  response.json({ data: result.rows[0] });
});

app.delete('/api/:resource/:id', requireAuth, requireResourceCapability(true), async (request, response) => {
  const config = resources[request.params.resource];
  if (!config) return response.status(404).json({ error: 'Unknown resource' });
  if(request.params.resource==='notification_logs'&&request.user.role!=='super_admin')return response.status(403).json({error:'Only Super Admin can delete property notification history'});
  if (!usePostgres) return demoStore.remove(request.params.resource,request.params.id) ? response.json({ok:true}) : response.status(404).json({error:'Record not found'});
  const result = await pool.query(`delete from ${config.table} where id=$1 and organization_id=$2 returning id`,[request.params.id,request.user.organizationId]);
  if (!result.rowCount) return response.status(404).json({ error: 'Record not found' });
  await audit(request, 'delete', config.table, request.params.id);
  response.json({ ok:true });
});

app.use('/uploads',(_request,response)=>response.sendStatus(404));
app.use(express.static(path.join(root,'dist')));
app.get('/{*splat}', (_request,response)=>response.sendFile(path.join(root,'dist','index.html')));

app.use((error, request, response, next) => {
  const code = error.code || error.errors?.[0]?.code || '';
  const unavailable = /^(08...|28...|53...|57P0[123]|3D000|ECONNREFUSED|ECONNRESET|ETIMEDOUT|EHOSTUNREACH|ENETUNREACH|ENOTFOUND|EAI_AGAIN|EPIPE|SELF_SIGNED_CERT_IN_CHAIN|UNABLE_TO_VERIFY_LEAF_SIGNATURE)$/.test(code)
    || /timeout exceeded when trying to connect|connection terminated|tenant or user not found|password authentication failed/i.test(error.message);
  if (!unavailable) return next(error);
  console.error('PostgreSQL connection failed', code || 'connection error');
  if (request.path === '/api/health') {
    return response.status(503).json({ ok:false, database:'unavailable', postgresConfigured:true });
  }
  response.status(503).json({ error:'Database temporarily unavailable. Please try again shortly.' });
});

app.use((error,_request,response,_next)=>{console.error(error);if(error.code==='23505')return response.status(409).json({error:'Primary mobile number already exists'});if(error.code==='23502')return response.status(400).json({error:error.message||'A required field is missing'});response.status(error.status||500).json({error:error.status?error.message:'Unexpected server error'});});

export default app;

if(!process.env.VERCEL){
  const httpServer=app.listen(port,'0.0.0.0',()=>console.log(`Ease Home CRM API running at http://localhost:${port}`));
  httpServer.ref();
  const runtimeKeepAlive=setInterval(()=>{},60*60*1000);
  httpServer.on('close',()=>clearInterval(runtimeKeepAlive));
}

function validatePropertyMedia(payload, creating) {
  for (const [field, label] of [['image_url', 'image'], ['video_url', 'video']]) {
    if (!Object.hasOwn(payload, field) && !(creating && field === 'image_url')) continue;
    const value = String(payload[field] ?? '').trim();
    if (!value && field === 'video_url') {
      payload[field] = null;
      continue;
    }
    const url = URL.canParse(value) ? new URL(value) : null;
    const uploaded = /^\/uploads\/[\w-]+\.[a-z0-9]+$/i.test(value);
    if (!uploaded && !(url && /^https?:\/\//i.test(value))) {
      throw httpError(400, `Provide a property ${label} link or upload a file.`);
    }
    payload[field] = value;
  }
}

function pick(source, allowed) {
  const numericFields=new Set(['price','amount','budget','percentage','property_count','available_units','annual_revenue','value','probability','employees','recipients','responses']);
  return Object.fromEntries(Object.entries(source)
    .filter(([key,value])=>allowed.includes(key)&&value!==undefined)
    .map(([key,value])=>[
      key,
      value===''&&(/(_date|_time|_at)$/.test(key)||numericFields.has(key))?null:value
    ]));
}
function applyEnquiryTypeRouting(payload){
  if(payload.enquiry_type==='Site Visit'){payload.status='Site Visit';payload.interest_status='Interested'}
  else if(payload.enquiry_type==='Customer Not Came'){payload.status='Customer Not Come';payload.interest_status='Interested'}
  else if(payload.enquiry_type==='Site Visit Done'){payload.status='Site Visit Done';payload.interest_status='Interested'}
  else if(payload.enquiry_type==='Not Interested'){payload.status='Not Interested';payload.interest_status='Not Interested'}
  else if(['No response','Details shared','DND','Interested'].includes(payload.enquiry_type)){payload.status=payload.enquiry_type;payload.interest_status='Interested'}
  else if(['Enquiry only','Future Buy'].includes(payload.enquiry_type)){payload.status='Interested';payload.interest_status='Interested'}
  return payload;
}
function normalizeLeadFields(payload){
  for(const key of ['preferred_locations','amenities']){
    if(!Object.hasOwn(payload,key))continue;
    const value=payload[key];
    const values=Array.isArray(value)?value:String(value||'').split('|');
    payload[key]=[...new Set(values.map(item=>String(item||'').trim()).filter(Boolean))];
  }
  if(Object.hasOwn(payload,'preferred_locations'))payload.location=payload.preferred_locations[0]||null;
  return payload;
}
function normalizeMobile(value){return String(value||'').replace(/\D/g,'')}
function duplicateLeadMessage(lead){return `Mobile number already exists for ${lead.name}. Assigned Telecaller: ${lead.telecaller||lead.owner_name||'Unassigned'}`}
function httpError(status,message){const error=new Error(message);error.status=status;return error}
async function resolveNewStaffAssignment(organizationId, role, payload, allowNames = false) {
  const assignment = {manager_name:null,team_leader:null};
  const needed = role === 'team_leader' ? [['manager_id','manager','manager_name','Manager']]
    : role === 'user' ? [['manager_id','manager','manager_name','Manager'],['team_leader_id','team_leader','team_leader','Team Leader']] : [];
  for (const [key,expectedRole,field,label] of needed) {
    const id = String(payload[key] ?? '');
    const legacyName = allowNames && !Object.hasOwn(payload,key) ? String(payload[field] ?? '').trim() : '';
    if (!/^\d{1,18}$/.test(id) && !legacyName) throw httpError(400, `Select an existing ${label}`);
    const members = usePostgres
      ? (await pool.query(`select name,manager_name from users where ${legacyName?'name':'id'}=$1 and organization_id=$2 and role=$3 and is_active=true limit 2`,[legacyName || id,organizationId,expectedRole])).rows
      : demoStore.users().filter(person => (legacyName ? person.name===legacyName : String(person.id)===id) && person.role===expectedRole && person.is_active!==false);
    const member = members.length === 1 ? members[0] : null;
    if (!member) throw httpError(400, `Selected ${label} is no longer available`);
    if (expectedRole === 'team_leader' && member.manager_name !== assignment.manager_name) {
      throw httpError(400, 'Select a Team Leader assigned to the selected Manager');
    }
    assignment[field] = member.name;
  }
  return assignment;
}

async function applyCustomerAssignment(actor, payload, editing = false) {
  const admin = ['super_admin', 'admin'].includes(actor.role);
  const selfAssigned = actor.role === 'user' && !editing;
  if (!admin) {
    for (const key of ['owner_id', 'manager_name', 'team_leader', 'telecaller']) delete payload[key];
  }
  if (selfAssigned) payload.owner_id = actor.sub;
  if (!Object.hasOwn(payload, 'owner_id')) return;
  if (!payload.owner_id) {
    payload.owner_id = null;
    payload.telecaller = null;
    return;
  }
  const caller = usePostgres
    ? (await pool.query(`select name,manager_name,team_leader from users
        where id=$1 and organization_id=$2 and role='user' and is_active=true`,
      [payload.owner_id, actor.organizationId])).rows[0]
    : demoStore.users().find(person => person.role === 'user' && String(person.id) === String(payload.owner_id));
  if (!caller) throw httpError(400, 'Assigned Telecaller was not found');
  payload.telecaller = caller.name;
  for (const key of ['manager_name', 'team_leader']) {
    if (!Object.hasOwn(payload, key)) payload[key] = caller[key] || null;
  }
}
async function notifyAssignedTelecaller(client,actor,lead){
  if(!lead.owner_id)return;
  const assigned=await client.query(`select id,role from users where id=$1 and organization_id=$2 and is_active=true`,[lead.owner_id,actor.organizationId]);
  if(assigned.rows[0]?.role!=='user')return;
  await client.query(`insert into crm_notifications (organization_id,user_id,lead_id,type,title,message) values ($1,$2,$3,'lead_assignment','Customer enquiry assigned',$4)`,[actor.organizationId,lead.owner_id,lead.id,`${lead.name} (${lead.phone}) has been assigned to you for follow-up.`]);
}
async function notifyLeadEvent(client,actor,lead,{type,title,message}){
  const recipients=await client.query(`select distinct id from users where organization_id=$1 and is_active=true and (role in ('super_admin','admin','manager') or id=$2)`,[actor.organizationId,lead.owner_id||null]);
  for(const recipient of recipients.rows){
    await client.query(`insert into crm_notifications (organization_id,user_id,lead_id,type,title,message) values ($1,$2,$3,$4,$5,$6)`,[actor.organizationId,recipient.id,lead.id,type,title,message]);
  }
}
async function findDuplicateLead(organizationId,phone,excludeId=null,client=pool){
  const mobile=normalizeMobile(phone);if(!mobile)return null;
  const values=[organizationId,mobile];let exclude='';if(excludeId!==null){values.push(excludeId);exclude=` and r.id<>$${values.length}`}
  const result=await client.query(`select r.id,r.name,r.telecaller,u.name as owner_name from leads r left join users u on u.id=r.owner_id where r.organization_id=$1 and regexp_replace(r.phone,'\D','','g')=$2${exclude} order by r.created_at asc,r.id asc limit 1`,values);
  return result.rows[0]||null;
}
async function recordLeadHistory(client,user,lead,eventType){
  const sequence=await client.query('select coalesce(max(sequence_no),0)+1 as next from lead_history where organization_id=$1 and lead_id=$2',[user.organizationId,lead.id]);
  const remarks=[lead.remark,lead.executive_remarks].filter(value=>String(value||'').trim()).join(' | ');
  await client.query(`insert into lead_history (organization_id,lead_id,user_id,sequence_no,event_type,status,remarks,followup_date,telecaller) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,[user.organizationId,lead.id,user.sub,sequence.rows[0].next,eventType,lead.status,remarks||null,lead.followup_date||null,lead.telecaller||null]);
}
async function syncLeadFollowup(client,lead){
  if(!lead.followup_date)return;
  const followupStatus=['No response','Details shared','DND'].includes(lead.status)?lead.status:'Pending';
  const values=[lead.organization_id,lead.id];
  const existing=await client.query(`select id from followups where organization_id=$1 and lead_id=$2 and match_reason is null and coalesce(followup_status,status,'Pending') not in ('Completed','Cancelled') order by id desc limit 1`,values);
  const fields=[lead.owner_id||null,lead.name,lead.project_name||lead.manual_property_details||null,lead.property_type||null,Number(lead.price)||0,lead.added_by||null,lead.manager_name||null,lead.team_leader||null,lead.telecaller||null,lead.phone,lead.remark||'Customer enquiry follow-up',lead.followup_date,lead.executive_remarks||null,followupStatus,followupStatus==='DND'];
  if(existing.rowCount){await client.query(`update followups set owner_id=$1,customer_name=$2,property_name=$3,property_type=$4,price=$5,added_by=$6,manager_name=$7,team_leader=$8,telecaller=$9,phone=$10,feedback=$11,followup_date=$12,executive_remarks=$13,subject='Customer enquiry follow-up',priority='High',status='Pending',followup_status=$14,dnd=$15 where id=$16`,[...fields,existing.rows[0].id]);return existing.rows[0].id}
  const inserted=await client.query(`insert into followups (organization_id,owner_id,customer_name,property_name,property_type,price,added_by,manager_name,team_leader,telecaller,phone,feedback,followup_date,executive_remarks,subject,priority,status,followup_status,lead_id,dnd) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'Customer enquiry follow-up','High','Pending',$15,$16,$17) returning id`,[lead.organization_id,...fields.slice(0,13),followupStatus,lead.id,followupStatus==='DND']);
  return inserted.rows[0].id;
}
async function syncLeadDatedFollowups(organizationId){
  // Only reconcile enquiries whose current follow-up is missing or out of sync.
  const leads=await pool.query(`select l.* from leads l
    left join lateral (select * from followups where organization_id=l.organization_id and lead_id=l.id
      and match_reason is null and coalesce(followup_status,status,'Pending') not in ('Completed','Cancelled')
      order by id desc limit 1) f on true
    where l.organization_id=$1 and l.followup_date is not null and (
      f.id is null or
      row(f.owner_id,f.customer_name,f.property_name,f.property_type,f.price,f.added_by,f.manager_name,
        f.team_leader,f.telecaller,f.phone,f.feedback,f.followup_date,f.executive_remarks,f.subject,f.priority,
        f.status,f.followup_status,f.dnd)
      is distinct from
      row(l.owner_id,l.name,coalesce(nullif(l.project_name,''),nullif(l.manual_property_details,'')),
        nullif(l.property_type,''),coalesce(l.price,0),nullif(l.added_by,''),nullif(l.manager_name,''),
        nullif(l.team_leader,''),nullif(l.telecaller,''),l.phone,coalesce(nullif(l.remark,''),'Customer enquiry follow-up'),
        l.followup_date,nullif(l.executive_remarks,''),'Customer enquiry follow-up','High','Pending',
        case when l.status in ('No response','Details shared','DND') then l.status else 'Pending' end,
        coalesce(l.status='DND',false))) order by l.id asc`,[organizationId]);
  for(const lead of leads.rows)await syncLeadFollowup(pool,lead);
}
async function syncPropertyMatchFollowups(organizationId){
  await pool.query(`insert into followups (organization_id,owner_id,customer_name,property_name,property_type,price,added_by,manager_name,team_leader,telecaller,phone,feedback,followup_date,executive_remarks,subject,priority,status,followup_status,lead_id,property_id,match_reason,dnd)
    select l.organization_id,l.owner_id,l.name,p.title,coalesce(p.project_type,p.property_type,p.listing_type),p.price,l.added_by,l.manager_name,l.team_leader,l.telecaller,l.phone,
      'Budget, location and property type matched',current_date,l.remark,'Matched property: '||p.title,'High','Pending','Property Match',l.id,p.id,'Budget + location + property type',false
    from leads l join properties p on p.organization_id=l.organization_id and p.status='Available'
    where l.organization_id=$1 and nullif(regexp_replace(l.phone,'\D','','g'),'') is not null
      and l.budget is not null and p.price<=l.budget
      and (exists(select 1 from unnest(coalesce(l.preferred_locations,'{}'::text[])) selected_location where lower(btrim(selected_location))=lower(btrim(p.location)))
        or (cardinality(coalesce(l.preferred_locations,'{}'::text[]))=0 and nullif(btrim(l.location),'') is not null and lower(btrim(l.location))=lower(btrim(p.location))))
      and nullif(btrim(l.property_type),'') is not null
      and lower(btrim(l.property_type)) in (lower(btrim(coalesce(p.project_type,''))),lower(btrim(coalesce(p.property_type,''))),lower(btrim(coalesce(p.listing_type,''))))
    on conflict (organization_id,lead_id,property_id) where match_reason is not null do update set
      customer_name=excluded.customer_name,property_name=excluded.property_name,property_type=excluded.property_type,price=excluded.price,
      telecaller=excluded.telecaller,phone=excluded.phone,feedback=excluded.feedback,
      followup_date=case when followups.status in ('Pending','No response','Details shared') then current_date else followups.followup_date end
    where row(followups.customer_name,followups.property_name,followups.property_type,followups.price,
      followups.telecaller,followups.phone,followups.feedback,followups.followup_date)
      is distinct from row(excluded.customer_name,excluded.property_name,excluded.property_type,excluded.price,
      excluded.telecaller,excluded.phone,excluded.feedback,
      case when followups.status in ('Pending','No response','Details shared') then current_date else followups.followup_date end)`,[organizationId]);
}
function publicUser(user) { return { id:user.id,name:user.name,email:user.email,role:user.role,organizationId:user.organization_id }; }
async function protectSuperAdminAccount(request) {
  if (request.user.role === 'super_admin') return;
  const target = usePostgres
    ? (await pool.query('select role from users where organization_id=$1 and id=$2', [request.user.organizationId, request.params.id])).rows[0]
    : demoStore.user(request.params.id);
  if (target?.role === 'super_admin') throw httpError(403, 'Only Super Admin can manage that account');
}

async function audit(request, action, entityType, entityId, metadata = {}) {
  if (!usePostgres) return;
  await pool.query(`insert into audit_logs (organization_id,user_id,action,entity_type,entity_id,metadata)
    select $1,u.id,$3,$4,$5,$6::jsonb || jsonb_build_object('actor_name',u.name,'actor_role',u.role)
    from users u where u.organization_id=$1 and u.id=$2`,
  [request.user.organizationId,request.user.sub,action,entityType,entityId,JSON.stringify(metadata)]);
  request.auditRecorded = true;
}
