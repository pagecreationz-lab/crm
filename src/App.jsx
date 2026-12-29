import React, { useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api.js';

const DEFAULT_BRAND={name:'Ease Home',short:'EH',color:'#43aaa8',accent:'#f3b61f',logo:''};
function loadBrand(){try{return{...DEFAULT_BRAND,...JSON.parse(localStorage.getItem('easehome_brand')||'{}')}}catch{return DEFAULT_BRAND}}
function BrandMark({brand,className=''}){return brand.logo?<img className={className} src={brand.logo} alt={`${brand.name} logo`}/>:<span className={className}>{brand.short}</span>}
const FIELD_OPTIONS={status:['Active','Inactive','New','Contacted','Qualified','Unqualified','No response','Details shared','DND','Available','Reserved','Sold','Scheduled','Completed','No Show','Pending','Booked','Registered','Cancelled','Published','Draft'],role:['super_admin','admin','manager','team_leader','user'],interest_status:['Interested','Not Interested','Undecided'],source:['Website','Facebook','Instagram','Referral','Walk-in','Campaign','Broker','Builder'],enquiry_type:['Enquiry only','Interested','No response','Details shared','DND','Site Visit','Customer Not Came','Site Visit Done','Future Buy','Not Interested'],listing_type:['Apartment','Plot','House','Commercial'],project_type:['Apartment','Villa','Plot','Commercial'],property_type:['Apartment','Villa','Plot','Commercial'],facing:['North','South','East','West','North-East','North-West','South-East','South-West'],condition:['Excellent','Good','Needs Attention'],priority:['Low','Medium','High'],media_type:['Property Walkthrough','Customer Testimonial','Project Update','Promotional Reel','Site Progress'],channel:['Website','Facebook','Instagram','YouTube','WhatsApp']};
const CUSTOMER_COLUMNS=[['manager_name','Manager'],['team_leader','Team Leader'],['telecaller','Telecaller'],['name','Name'],['phone','Mobile'],['status','Status'],['remark','Remark'],['followup_date','Follow-up Date'],['executive_remarks','Executive Remarks']];
const CUSTOMER_FIELDS=[['project_name','Project name'],['property_type','Property type'],['location','Location'],['price','Property price'],['added_by','Added by'],['manager_name','Manager'],['team_leader','Team leader'],['telecaller','Telecaller'],['name','Customer name'],['phone','Mobile'],['status','Status'],['remark','Remark'],['followup_date','Follow-up date'],['executive_remarks','Executive remarks']];
const VISIT_COLUMNS=[['manager_name','Manager'],['team_leader','Team Leader'],['telecaller','Telecaller'],['customer_name','Name'],['phone','Mobile'],['status','Status'],['feedback','Remark'],['followup_date','Follow-up Date'],['executive_remarks','Executive Remarks']];
const VISIT_FIELDS=[['property_name','Project name'],['property_type','Property type'],['price','Property price'],['added_by','Added by'],['manager_name','Manager'],['team_leader','Team leader'],['telecaller','Telecaller'],['customer_name','Customer name'],['phone','Mobile'],['status','Status'],['feedback','Remark'],['followup_date','Follow-up date'],['executive_remarks','Executive remarks']];
const FOLLOWUP_COLUMNS=VISIT_COLUMNS.map(field=>field[0]==='status'?['followup_status','Status']:field);
const FOLLOWUP_FIELDS=VISIT_FIELDS.map(field=>field[0]==='status'?['followup_status','Status']:field);
const ENQUIRY_COLUMNS=[['name','Name'],['phone','Mobile'],['email','Email'],['alt_phone','Alt Mobile'],['alt_email','Alt Email'],['source','Lead Via'],['manual_property_details','Property Details'],['enquiry_type','Enquiry Type'],['property_type','Property Type'],['preferred_locations','Preferred Locations'],['amenities','Amenities'],['facing','Facing'],['budget','Buying Budget'],['remark','Remarks'],['project_name','Property'],['site_visit_date','Site Visit Date'],['site_visit_time','Site Visit Time'],['property_notifications','Property Notifications']];
const ENQUIRY_FIELDS=[['name','Customer name'],['phone','Mobile'],['email','Email'],['alt_phone','Alt Mobile'],['alt_email','Alt Email'],['source','Lead Via'],['owner_id','Assigned Telecaller'],['manual_property_details','Property Details'],['enquiry_type','Enquiry Type'],['property_type','Property Type'],['preferred_locations','Locations'],['zone','Zone'],['amenities','Amenities (optional)'],['facing','Property Facing'],['site_visit_date','Site Visit Date'],['site_visit_time','Site Visit Time'],['budget','Buying Property Budget'],['remark','Remarks']];
const uniqueFields=items=>[...new Map(items.map(item=>[item[0],item])).values()];
function buildLocationOptions(properties=[],nearby=[]){const options=new Map();properties.forEach(item=>{if(item.location)options.set(item.location,{value:item.location,label:item.location})});nearby.forEach(item=>{if(!item.name)return;const generated=[item.name,item.district,item.pincode].filter(Boolean).join(', ');options.set(item.name,{value:item.name,label:item.full_address||generated||item.name})});return[...options.values()].sort((a,b)=>a.value.localeCompare(b.value))}
function activeMasterValues(masters=[],category){return[...new Set(masters.filter(item=>item.category===category&&item.status!=='Inactive').map(item=>item.name).filter(Boolean))].sort()}
function preferredMasterValues(values,fallback=[]){return values.length?values:fallback}
const ENQUIRY_WORKFLOW_COLUMNS=uniqueFields([...ENQUIRY_COLUMNS,...CUSTOMER_COLUMNS.filter(([key])=>key!=='status')]);
const ENQUIRY_WORKFLOW_FIELDS=uniqueFields([...ENQUIRY_FIELDS,...CUSTOMER_FIELDS.filter(([key])=>key!=='status')]);
function enquiryStage(record){const type=record.enquiry_type;if(type==='Not Interested')return'not_interested';if(type==='Site Visit')return'site_visit';if(type==='Customer Not Came')return'no_show';if(type==='Site Visit Done')return'visit_done';const status=record.status;if(status==='Interested')return'interested';if(status==='Not Interested')return'not_interested';if(['Site Visit','Scheduled'].includes(status))return'site_visit';if(['Customer Not Come','No Show'].includes(status))return'no_show';if(['Site Visit Done','Completed'].includes(status))return'visit_done';return record.interest_status==='Not Interested'?'not_interested':'interested'}
function applyEnquiryRouting(payload){const type=payload.enquiry_type;if(type==='Site Visit'){payload.status='Site Visit';payload.interest_status='Interested'}else if(type==='Customer Not Came'){payload.status='Customer Not Come';payload.interest_status='Interested'}else if(type==='Site Visit Done'){payload.status='Site Visit Done';payload.interest_status='Interested'}else if(type==='Not Interested'){payload.status='Not Interested';payload.interest_status='Not Interested'}else if(['No response','Details shared','DND','Interested'].includes(type)){payload.status=type;payload.interest_status='Interested'}else if(['Enquiry only','Future Buy'].includes(type)){payload.status='Interested';payload.interest_status='Interested'}return payload}
const MODULES={
 leads:{resource:'leads',title:'Lead Management',subtitle:'Capture, qualify and convert every property enquiry.',add:'Add lead',columns:ENQUIRY_WORKFLOW_COLUMNS,fields:ENQUIRY_WORKFLOW_FIELDS,required:['name','phone','manual_property_details','enquiry_type'],defaults:{enquiry_type:'Enquiry only',interest_status:'Interested',status:'Interested'},plainFirst:true},
 enquiry_details:{resource:'leads',title:'Enquiry Details',subtitle:'Collected customer enquiries with property requirements and notification actions.',add:'Add Customer',columns:ENQUIRY_COLUMNS,fields:ENQUIRY_FIELDS,required:['name','phone','manual_property_details','enquiry_type'],plainFirst:true},
 property_notifications_sent:{resource:'notification_logs',title:'Property Notifications',subtitle:'History of property details prepared for customers through SMS and WhatsApp.',add:'',columns:[['sent_at','Sent At'],['customer_name','Customer'],['phone','Mobile'],['channel','Channel'],['property_type','Property Type'],['project_name','Project Name'],['project_type','Project Type'],['project_location','Project Location'],['status','Status']],fields:[],plainFirst:true,readOnly:true},
 interested:{resource:'leads',title:'Interested Enquiries',subtitle:'Combined enquiry, property requirement and follow-up details for interested customers.',add:'Add Interested Enquiry',filter:r=>enquiryStage(r)==='interested',columns:ENQUIRY_WORKFLOW_COLUMNS,fields:ENQUIRY_WORKFLOW_FIELDS,required:['name','phone','manual_property_details','enquiry_type'],defaults:{enquiry_type:'Interested',interest_status:'Interested',status:'Interested'},plainFirst:true},
 not_interested:{resource:'leads',title:'Not Interested Enquiries',subtitle:'The same enquiry records moved here when their enquiry type becomes Not Interested.',add:'Add Not Interested Enquiry',filter:r=>enquiryStage(r)==='not_interested',columns:ENQUIRY_WORKFLOW_COLUMNS,fields:ENQUIRY_WORKFLOW_FIELDS,required:['name','phone','manual_property_details','enquiry_type'],defaults:{enquiry_type:'Not Interested',interest_status:'Not Interested',status:'Not Interested'},plainFirst:true},
 properties:{resource:'properties',title:'Available Property',subtitle:'Complete inventory with project ownership, availability, pricing and media.',add:'Add property',filter:r=>r.status==='Available',columns:[['listing_type','Project Type'],['created_at','Date'],['location','Location'],['property_code','Project ID'],['title','Project Name'],['available_units','Available Units'],['area_sqft','Area (sq ft)'],['owner_name','Owner Name'],['owner_contact','Owner Contact'],['price','Expected Price'],['visit_date','Visit Date'],['image_url','Image'],['video_url','Video'],['status','Status']],fields:[['listing_type','Project type'],['location','Location'],['facing','Facing'],['property_code','Project ID'],['title','Project name'],['available_units','Available units'],['area_dimensions','Area size (L × B in ft)'],['owner_name','Owner name'],['owner_contact','Owner contact'],['price','Expected price'],['visit_date','Visit date'],['image_url','Property image link or upload'],['video_url','Property video link or upload (optional)'],['status','Status']],required:['listing_type','location','property_code','title','owner_name','owner_contact','price','visit_date','image_url'],defaults:{status:'Available'},plainFirst:true},
 inspections:{resource:'inspections',title:'Property Inspection',subtitle:'Schedule, assign and document property quality inspections.',add:'New inspection',columns:[['property_name','Property'],['inspector','Inspector'],['inspection_date','Date'],['condition','Condition'],['status','Status'],['notes','Notes']],fields:[['property_name','Property name'],['inspector','Inspector'],['inspection_date','Inspection date'],['condition','Condition'],['status','Status'],['notes','Notes']]},
 site_visits:{resource:'leads',title:'Site Visit Enquiries',subtitle:'Enquired customers moved here when their enquiry type becomes Site Visit.',add:'Add Site Visit Enquiry',filter:r=>enquiryStage(r)==='site_visit',columns:ENQUIRY_WORKFLOW_COLUMNS,fields:ENQUIRY_WORKFLOW_FIELDS,required:['name','phone','manual_property_details','enquiry_type'],defaults:{enquiry_type:'Site Visit',interest_status:'Interested',status:'Site Visit'},plainFirst:true},
 no_show:{resource:'leads',title:'Customer Not Came',subtitle:'Site visit enquiries moved here when the customer does not attend.',add:'Add Missed Visit Enquiry',filter:r=>enquiryStage(r)==='no_show',columns:ENQUIRY_WORKFLOW_COLUMNS,fields:ENQUIRY_WORKFLOW_FIELDS,required:['name','phone','manual_property_details','enquiry_type'],defaults:{enquiry_type:'Customer Not Came',interest_status:'Interested',status:'Customer Not Come'},plainFirst:true},
 visit_done:{resource:'leads',title:'Site Visit Done',subtitle:'Site visit enquiries moved here after the visit is completed.',add:'Add Completed Visit Enquiry',filter:r=>enquiryStage(r)==='visit_done',columns:ENQUIRY_WORKFLOW_COLUMNS,fields:ENQUIRY_WORKFLOW_FIELDS,required:['name','phone','manual_property_details','enquiry_type'],defaults:{enquiry_type:'Site Visit Done',interest_status:'Interested',status:'Site Visit Done'},plainFirst:true},
 bookings:{resource:'bookings',title:'Booking Customers',subtitle:'Booking customers with assigned calling teams and follow-ups.',add:'New booking',filter:r=>r.status==='Booked',columns:VISIT_COLUMNS,fields:[['booking_code','Booking ID'],...VISIT_FIELDS,['amount','Advance amount'],['booking_date','Booking date']],defaults:{status:'Booked'}},
 registrations:{resource:'bookings',title:'Registration Customers',subtitle:'Registered customers, documents and follow-up ownership.',add:'New registration',filter:r=>r.status==='Registered',columns:VISIT_COLUMNS,fields:[['booking_code','Registration ID'],...VISIT_FIELDS,['amount','Amount'],['booking_date','Registration date']],defaults:{status:'Registered'}},
 followups_today:{resource:'followups',title:'Today Follow-ups',subtitle:'Customer follow-ups scheduled for today, including DND outcomes and matched-property notifications.',add:'Add follow-up',filter:r=>dateKey(r.followup_date)===today()&&isOpenFollowup(r),columns:[...FOLLOWUP_COLUMNS,['match_reason','Match Notification'],['call_action','Call']],fields:FOLLOWUP_FIELDS,fieldOptions:{followup_status:['Pending','No response','Details shared','DND','Completed','Cancelled','Property Match']},required:['customer_name','phone','followup_date','followup_status'],defaults:{followup_date:today(),status:'Pending',followup_status:'Pending'}},
 pending_followups:{resource:'followups',title:'Pending Follow-ups',subtitle:'Open customer follow-ups scheduled for dates other than today.',add:'Add follow-up',filter:r=>Boolean(dateKey(r.followup_date))&&dateKey(r.followup_date)!==today()&&isOpenFollowup(r),columns:[...FOLLOWUP_COLUMNS,['match_reason','Match Notification'],['call_action','Call']],fields:FOLLOWUP_FIELDS,fieldOptions:{followup_status:['Pending','No response','Details shared','DND','Completed','Cancelled','Property Match']},required:['customer_name','phone','followup_date','followup_status'],defaults:{status:'Pending',followup_status:'Pending'}},
 media:{resource:'media',title:'Media List',subtitle:'Track every video deliverable and social publishing format.',add:'Add media',columns:[['media_code','ID'],['title','Title'],['media_type','Video Type'],['shoot_date','Shoot Date'],['upload_date','Upload Date'],['ig_reels','IG Reels'],['fb_reels','FB Reels'],['yt_shorts','YT Shorts'],['yt_full','YT Full'],['fb_full','FB Full'],['status','Status'],['remarks','Remarks']],fields:[['media_code','Media ID'],['title','Title'],['media_type','Video type'],['shoot_date','Shoot date'],['upload_date','Upload date'],['ig_reels','IG Reels link'],['fb_reels','FB Reels link'],['yt_shorts','YT Shorts link'],['yt_full','YouTube full video link'],['fb_full','Facebook full video link'],['status','Status'],['remarks','Remarks']],plainFirst:true}
};
MODULES.media_report={...MODULES.media,title:'Media Report',subtitle:'Channel-ready media report with shoot, upload and platform delivery fields.',add:'Add Media Report'};
const MASTER_DEFS=[['lead_via','Lead Via'],['builders','Builders'],['brokers','Brokers'],['nearby_location','NearBy Location'],['telecaller_status','Telecaller Status'],['amenities','Amenities'],['zone','Zone'],['facing','Facing'],['districts','Districts'],['registrations','Registrations'],['tax','Tax'],['stamp_duty','Stamp Duty'],['social_media','Social Media Master']];
MASTER_DEFS.forEach(([category,label])=>{MODULES[`master_${category}`]={resource:'master_items',title:`${label} List`,subtitle:`Manage ${label.toLowerCase()} values used throughout the CRM.`,add:`Add New ${label}`,filter:r=>r.category===category,columns:[['name','Name'],['status','Status'],['notes','Notes']],fields:[['name',`${label} name`],['status','Status'],['notes','Notes']],defaults:{category,status:'Active'},plainFirst:true}});
MODULES.master_builders={resource:'builders',title:'Builders List',subtitle:'Manage builder contacts, companies, property inventory and follow-up activity.',add:'Add New Builder',columns:[['name','Name'],['builder_id','Builder ID'],['email','Email'],['phone','Phone'],['company_name','Company Name'],['property_count','Property'],['followup_date','Follow-up Date'],['remarks','Remarks'],['status','Status']],fields:[['name','Builder name'],['builder_id','Builder ID'],['email','Email'],['phone','Phone'],['company_name','Company name'],['property_count','Property count'],['followup_date','Follow-up date'],['remarks','Remarks'],['status','Status']],defaults:{property_count:0,status:'Active'}};
MODULES.master_brokers={resource:'brokers',title:'Brokers List',subtitle:'Manage broker contacts, companies, property inventory and follow-up activity.',add:'Add New Broker',columns:[['name','Name'],['broker_id','Broker ID'],['email','Email'],['phone','Phone'],['company_name','Company Name'],['property_count','Property'],['followup_date','Follow-up Date'],['remarks','Remarks'],['status','Status']],fields:[['name','Broker name'],['broker_id','Broker ID'],['email','Email'],['phone','Phone'],['company_name','Company name'],['property_count','Property count'],['followup_date','Follow-up date'],['remarks','Remarks'],['status','Status']],defaults:{property_count:0,status:'Active'},csv:true,templateRow:{name:'Sample Broker',broker_id:'BRK-0001',email:'broker@example.com',phone:'9876543210',company_name:'Sample Realty',property_count:0,followup_date:'2026-12-15',remarks:'Follow up next week',status:'Active'}};
MODULES.master_nearby_location={resource:'nearby_locations',title:'Nearby Locations List',subtitle:'Maintain Tamil Nadu places with complete searchable addresses and pincodes.',add:'Add New Location',columns:[['name','Place Name'],['district','District'],['full_address','Full Address'],['pincode','Pincode'],['status','Status']],fields:[['name','Place name'],['district','District'],['full_address','Full address'],['pincode','Pincode'],['status','Status']],defaults:{place_type:'Location',status:'Active'},csv:true,plainFirst:true,templateRow:{name:'Madipakkam',district:'Chennai',full_address:'Madipakkam, Chennai, Tamil Nadu 600091',pincode:'600091',status:'Active'}};
MODULES.master_telecaller_status={resource:'telecaller_statuses',title:'Telecaller Status List',subtitle:'Configure unique call outcomes used by the telecalling team.',add:'Add New Status',columns:[['status_id','ID'],['name','Status Name'],['status','Status']],fields:[['status_id','Status ID'],['name','Status name'],['status','Status']],defaults:{status:'Active'},csv:true,plainFirst:true,templateRow:{status_id:'TEL-001',name:'New Enquiry',status:'Active'}};
MODULES.master_amenities={resource:'master_items',title:'Amenities List',subtitle:'Maintain the amenities available across properties.',add:'Add New Amenity',filter:r=>r.category==='amenities',columns:[['name','Name']],fields:[['name','Amenity name']],defaults:{category:'amenities',status:'Active'},plainFirst:true};
MODULES.master_zone={resource:'master_items',title:'Zone List',subtitle:'Maintain active sales and property zones.',add:'Add New Zone',filter:r=>r.category==='zone',columns:[['name','Name'],['status','Status']],fields:[['name','Zone name'],['status','Status']],defaults:{category:'zone',status:'Active'},plainFirst:true};
MODULES.master_facing={resource:'master_items',title:'Facing Master List',subtitle:'Maintain property-facing directions.',add:'Add New Facing',filter:r=>r.category==='facing',columns:[['name','Name']],fields:[['name','Facing name']],defaults:{category:'facing',status:'Active'},plainFirst:true};
const NAV=[
 {group:'OVERVIEW'},
 {id:'dashboard',label:'Dashboard',icon:'⌂'},
 {group:'CRM OPERATIONS'},
 {id:'masters',label:'Masters',icon:'▤',children:[{id:'masters',label:'Master overview'},...MASTER_DEFS.map(([category,label])=>({id:`master_${category}`,label}))]},
 {id:'inspections',label:'Property Inspection',icon:'⌕'},
 {id:'leads',label:'Leads',icon:'◎'},
 {group:'SALES PIPELINE'},
 {id:'property_menu',label:'Properties',icon:'⌂',children:[
  {id:'properties',label:'Available Property'},
  {id:'interested',label:'Interested',count:'interested',hot:true},
  {id:'property_notifications_sent',label:'Property Notifications',count:'propertyNotifications',hot:true},
  {id:'not_interested',label:'Not Interested',count:'notInterested',hot:true},
  {id:'site_visits',label:'Site Visit',count:'siteVisits',hot:true},
  {id:'no_show',label:'Customer Not Came'},
  {id:'visit_done',label:'Site Visit Done',count:'visitDone',hot:true}
 ]},
 {id:'bookings',label:'Booking',icon:'◆',count:'bookings',hot:true},
 {id:'registrations',label:'Registration',icon:'▣',count:'registrations',hot:true},
 {id:'followups_menu',label:'Follow-ups',icon:'◷',children:[
  {id:'followups_today',label:'Today Follow-ups',count:'todayFollowups',hot:true},
  {id:'pending_followups',label:'Pending Follow-ups',count:'pendingFollowups',hot:true},
  {id:'partner_followups',label:'Builders/Brokers Follow-ups',count:'partnerFollowups',hot:true}
 ]},
 {id:'media_menu',label:'Media',icon:'▧',children:[
  {id:'media',label:'Media List'},
  {id:'media_report',label:'Media Report'}
 ]},
 {id:'reports_menu',label:'Reports',icon:'▦',children:[
  {id:'builder_report',label:'Builder wise Report'},
  {id:'inspection_report',label:'Inspection Report'},
  {id:'customer_report',label:'Customer Status Wise'},
  {id:'marketing_report',label:'Marketing Performance'}
 ]},
 {id:'white_label',label:'White-label Setup',icon:'⚙'},
 {id:'security',label:'Security Settings',icon:'♢'},
 {id:'audit_logs',label:'Audit and Logs',icon:'▤'}
];
const RESOURCES=['leads','properties','inspections','visits','bookings','media','followups','campaigns','master_items','builders','brokers','nearby_locations','telecaller_statuses','notification_logs'];
const USER_MODULE={resource:'users',title:'Team member',add:'Add Team Member',fields:[['name','Full name'],['email','Email address'],['password','Password'],['role','Role']],required:['name','email','role'],createRequired:['password']};
const STAFF_ROLES = ['admin','manager','team_leader','user'];
const STAFF_ASSIGNMENT_FIELDS = [['manager_id','Manager'],['team_leader_id','Team Leader']];

function staffOptions(users, role) {
  return users.filter(person => person.role === role && person.is_active !== false)
    .map(person => ({value:String(person.id),label:`${person.name} · ${person.email}`}));
}

function leadersForManager(users, managerId) {
  const manager = users.find(person => person.role === 'manager' && person.is_active !== false && String(person.id) === String(managerId));
  if (!manager) return [];
  return staffOptions(users.filter(person => person.manager_name === manager.name), 'team_leader');
}

function staffAssignmentConfig(users, member) {
  const manager = users.find(person => person.role === 'manager' && person.is_active !== false && person.name === member?.manager_name);
  const managerId = manager ? String(manager.id) : '';
  const leader = users.find(person => person.role === 'team_leader' && person.is_active !== false &&
    person.name === member?.team_leader && person.manager_name === manager?.name);
  return {
    staffAssignment: true,
    staffUsers: users,
    defaults: {manager_id:managerId,team_leader_id:leader ? String(leader.id) : ''},
    fieldOptions: {manager_id:staffOptions(users,'manager')}
  };
}

function addStaffModule(role, users = []) {
  const assignments = role === 'team_leader' ? STAFF_ASSIGNMENT_FIELDS.slice(0,1)
    : role === 'user' ? STAFF_ASSIGNMENT_FIELDS : [];
  const config = staffAssignmentConfig(users);
  const managers = config.fieldOptions.manager_id;
  const leaders = staffOptions(users,'team_leader');
  const missing = assignments.filter(([key]) => key === 'manager_id' ? !managers.length : !leaders.length).map(([,label])=>label);
  return {
    ...USER_MODULE,
    ...config,
    add: `Add ${roleName(role)}`,
    submitLabel: `Add ${roleName(role)}`,
    fields: [...USER_MODULE.fields,...assignments],
    required: [...USER_MODULE.required,...assignments.map(([key]) => key)],
    defaults: {...config.defaults,role},
    fieldOptions: {...config.fieldOptions,role:[role]},
    formDescription: missing.length ? `Create an active ${missing.join(' and ')} account first.` : undefined,
    readOnlyFields: ['role']
  };
}
const TEAM_FIELDS = [['manager_name', 'Manager'], ['team_leader', 'Team leader']];
const PROPERTY_NOTIFICATION_QUEUE = {
  resource:'leads',
  title:'Future Buy enquiries',
  subtitle:'Customer enquiries awaiting a property notification.',
  columns:[['name','Customer'], ['owner_name','Telecaller'], ['manual_property_details','Property'], ['property_notifications','Notify customer']],
  fields:[],
  plainFirst:true,
  readOnly:true
};

function pendingPropertyNotifications(leads, logs, user) {
  const phone = value => String(value ?? '').replace(/\D/g, '').slice(-10);
  return leads.filter(lead => {
    if (lead.enquiry_type !== 'Future Buy') return false;
    if (user.role === 'user' && String(lead.owner_id) !== String(user.id)) return false;
    const project = lead.project_name || lead.manual_property_details;
    return !logs.some(log => phone(log.phone) === phone(lead.phone) && log.project_name === project
      && Date.parse(log.sent_at) >= Date.parse(lead.updated_at || lead.created_at));
  });
}

function customerAssignmentForm(module, record, user, directory) {
  const editable = ['super_admin','admin'].includes(user.role);
  const caller = !record && user.role === 'user' ? directory.data?.find(item => String(item.id) === String(user.id)) : null;
  const fields = module.fields.filter(([key]) => key !== 'telecaller');
  return {
    ...module,
    fields: uniqueFields([...fields, ...TEAM_FIELDS]),
    defaults: {
      ...module.defaults,
      ...(caller && {owner_id: String(caller.id), manager_name: caller.manager_name, team_leader: caller.team_leader})
    },
    required: (module.required || []).filter(key => editable || key !== 'owner_id'),
    readOnlyFields: [...(module.readOnlyFields || []), ...(!editable ? ['owner_id', 'manager_name', 'team_leader'] : [])],
    fieldOptions: {...module.fieldOptions, manager_name: directory.managers || [], team_leader: directory.teamLeaders || []},
    assignmentCallers: directory.data || []
  };
}
const FULL_ACCESS={crm_records:'edit',customer_records:'edit',property_records:'edit',security:'edit',reports:'edit',white_label:'edit'};
const FALLBACK_ACCESS={admin:{crm_records:'edit',customer_records:'edit',property_records:'edit',security:'view',reports:'view',white_label:'edit'},manager:{crm_records:'edit',customer_records:'edit',property_records:'edit',security:'none',reports:'view',white_label:'none'},team_leader:{crm_records:'view',customer_records:'edit',property_records:'view',security:'none',reports:'view',white_label:'none'},user:{crm_records:'view',customer_records:'edit',property_records:'view',security:'none',reports:'view',white_label:'none'}};
function capabilityForResource(resource){if(resource==='properties')return'property_records';if(['leads','notification_logs'].includes(resource))return'customer_records';return'crm_records'}
const CUSTOMER_ROUTES=new Set(['leads','interested','property_notifications_sent','not_interested','site_visits','no_show','visit_done']);
const PROPERTY_ROUTES=new Set(['properties']);
const REPORT_ROUTES=new Set(['media_report','builder_report','inspection_report','customer_report','marketing_report']);
function capabilityForRoute(route){if(CUSTOMER_ROUTES.has(route))return'customer_records';if(PROPERTY_ROUTES.has(route))return'property_records';if(REPORT_ROUTES.has(route)||route==='reports_menu')return'reports';if(route==='security')return'security';if(route==='white_label')return'white_label';if(route==='dashboard')return null;return'crm_records'}
function filterNavigation(items,access){return items.flatMap(item=>{if(item.group)return[item];if(item.children){const children=filterNavigation(item.children,access).filter(child=>!child.group);return children.length?[{...item,children}]:[]}const capability=capabilityForRoute(item.id);return !capability||access[capability]!=='none'?[item]:[]})}

export default function App(){const[user,setUser]=useState(null);const[checking,setChecking]=useState(true);useEffect(()=>{api('/auth/me').then(r=>setUser(r.user)).catch(()=>{}).finally(()=>setChecking(false))},[]);if(checking)return <div className="app-loader"><span>EH</span><p>Loading your workspace</p></div>;return user?<CRM user={user} onLogout={()=>setUser(null)}/>:<Login onLogin={setUser}/>}

function Login({onLogin}){const[email,setEmail]=useState('');const[password,setPassword]=useState('');const[showPassword,setShowPassword]=useState(false);const[error,setError]=useState('');const[busy,setBusy]=useState(false);const[brand]=useState(loadBrand);async function submit(e){e.preventDefault();setBusy(true);setError('');try{const r=await api('/auth/login',{method:'POST',body:JSON.stringify({email,password})});onLogin(r.user)}catch(err){setError(err.message)}finally{setBusy(false)}}return <div className="login-page"><section className="login-visual"><div className="login-brand"><BrandMark brand={brand}/><strong>{brand.name}</strong></div><div><p className="kicker">EASE HOME REAL ESTATE CRM</p><h1>Property and customer management</h1><p className="login-copy">Manage property inventory, customer enquiries, site visits, follow-ups, bookings and reports from one business system.</p></div></section><section className="login-form-panel"><form onSubmit={submit} autoComplete="off"><div className="mobile-logo"><BrandMark brand={brand}/>{brand.name}</div><p className="kicker teal">ACCOUNT LOGIN</p><h2>Sign in</h2><p className="muted">Enter your account email and password.</p><label>Email address<input value={email} onChange={e=>setEmail(e.target.value)} type="email" required/></label><label>Password<div className="password-field"><input value={password} onChange={e=>setPassword(e.target.value)} type={showPassword?'text':'password'} required/><button type="button" aria-label={showPassword?'Hide password':'Show password'} aria-pressed={showPassword} onClick={()=>setShowPassword(value=>!value)}>{showPassword?'Hide':'Show'}</button></div></label><div className="login-row"><label className="remember"><input type="checkbox"/> Remember me</label><button type="button" className="link-button">Forgot password?</button></div>{error&&<div className="login-error">{error}</div>}<button className="primary-action full" disabled={busy}>{busy?'Signing in…':'Sign in'}</button></form></section></div>}

function CRM({user,onLogout}){
  const[route,setRoute]=useState(()=>new URLSearchParams(window.location.search).get('view')||'dashboard');const[store,setStore]=useState({});const[metrics,setMetrics]=useState({});const[permissions,setPermissions]=useState(FALLBACK_ACCESS);const[loading,setLoading]=useState(true);const[menu,setMenu]=useState(false);const[openNav,setOpenNav]=useState(null);const[openSubNav,setOpenSubNav]=useState(null);const[search,setSearch]=useState('');const[modal,setModal]=useState(null);const[historyLead,setHistoryLead]=useState(null);const[notifications,setNotifications]=useState([]);const[notificationOpen,setNotificationOpen]=useState(()=>['admin','manager','user'].includes(user.role));const assignmentNoticeShown=useRef(false);const[toast,setToast]=useState('');const[brand,setBrand]=useState(loadBrand);
  const access=user.role==='super_admin'?FULL_ACCESS:(permissions[user.role]||FALLBACK_ACCESS.user);
  const lastAuditedRoute = useRef(null);
  useEffect(() => {
    if (lastAuditedRoute.current === route) return;
    lastAuditedRoute.current = route;
    if (route !== 'audit_logs' || user.role === 'super_admin') recordActivity('open_page', route);
  }, [route, user.role]);
  useEffect(()=>{document.documentElement.style.setProperty('--brand',brand.color);document.documentElement.style.setProperty('--accent',brand.accent);document.title=`${brand.name} CRM`;localStorage.setItem('easehome_brand',JSON.stringify(brand))},[brand]);useEffect(()=>{refresh();const timer=setInterval(()=>api('/notifications').then(result=>setNotifications(result.data||[])).catch(()=>{}),30000);return()=>clearInterval(timer)},[]);
  async function refresh(){
    setLoading(true);
    try{
      const[dashboard,permissionResult,notificationResult]=await Promise.all([api('/dashboard'),api('/permissions'),api('/notifications')]);
      const nextPermissions=permissionResult.data||FALLBACK_ACCESS;setPermissions(nextPermissions);
      const currentAccess=user.role==='super_admin'?FULL_ACCESS:{...FALLBACK_ACCESS[user.role],...(nextPermissions[user.role]||{})};
      const next={};const allowedResources=RESOURCES.filter(resource=>user.role==='super_admin'||currentAccess[capabilityForResource(resource)]!=='none');
      const results=await Promise.all(allowedResources.map(resource=>api(`/${resource}`)));allowedResources.forEach((resource,index)=>next[resource]=results[index].data);
      if(currentAccess.customer_records!=='none'){
        next.staffDirectory=await api('/telecallers');
        next.telecallers=next.staffDirectory.data;
      }
      if(currentAccess.security!=='none'){try{next.users=(await api('/users')).data}catch{next.users=[]}}
      const assignedNotifications=notificationResult.data||[];setNotifications(assignedNotifications);
      if(user.role==='user'&&notificationResult.unread>0&&!assignmentNoticeShown.current){assignmentNoticeShown.current=true;notify(`${notificationResult.unread} assigned customer notification${notificationResult.unread===1?'':'s'}`)}
      setStore(next);setMetrics(dashboard.metrics||{});
    }catch(e){notify(e.message)}finally{setLoading(false)}
  }
  function notify(text){setToast(text);setTimeout(()=>setToast(''),2400)}async function logout(){await api('/auth/logout',{method:'POST'});onLogout()}async function save(resource,record,values){try{await api(record?`/${resource}/${record.id}`:`/${resource}`,{method:record?'PATCH':'POST',body:JSON.stringify(values)});setModal(null);await refresh();notify(record?'Record updated':'Record created')}catch(e){notify(e.message)}}async function importRows(module,rows){try{const prepared=rows.map(row=>({...module.defaults,...row}));const result=await api(`/${module.resource}/import`,{method:'POST',body:JSON.stringify({rows:prepared})});await refresh();notify(`${result.imported} records imported`);return true}catch(e){notify(e.message);return false}}async function remove(resource,id){if(!confirm('Delete this record permanently?'))return;try{await api(`/${resource}/${id}`,{method:'DELETE'});setStore(current=>({...current,[resource]:(current[resource]||[]).filter(row=>String(row.id)!==String(id))}));await refresh();notify('Record deleted')}catch(e){notify(e.message)}}async function removeMany(resource,ids){if(!ids.length||!confirm(`Delete ${ids.length} selected records permanently?`))return false;try{await Promise.all(ids.map(id=>api(`/${resource}/${id}`,{method:'DELETE'})));const removed=new Set(ids.map(String));setStore(current=>({...current,[resource]:(current[resource]||[]).filter(row=>!removed.has(String(row.id)))}));await refresh();notify(`${ids.length} records deleted`);return true}catch(e){notify(e.message);return false}}async function updatePermissions(next){try{const result=await api('/permissions',{method:'PATCH',body:JSON.stringify(next)});setPermissions(result.data);notify('Role access updated')}catch(e){notify(e.message)}}function navigate(next){setRoute(next);setSearch('');setMenu(false)}
  async function readNotification(id){try{await api(`/notifications/${id}/read`,{method:'PATCH'});setNotifications(current=>current.map(item=>item.id===id?{...item,read_at:new Date().toISOString()}:item))}catch(error){notify(error.message)}}
  async function readAllNotifications(){try{await api('/notifications/read-all',{method:'POST'});setNotifications(current=>current.map(item=>item.persistent?item:{...item,read_at:item.read_at||new Date().toISOString()}))}catch(error){notify(error.message)}}
  async function dismissNotification(id){try{await api(`/notifications/${id}`,{method:'DELETE'});setNotifications(current=>current.filter(item=>item.id!==id))}catch(error){notify(error.message)}}
  function openNotification(item){if(item.persistent){navigate(item.route);setNotificationOpen(false);return}readNotification(item.id)}
  const unreadMessages=notifications.filter(item=>!item.persistent&&!item.read_at).length;
  const unreadNotifications=notifications.reduce((total,item)=>total+(item.persistent?Number(item.count)||0:!item.read_at?1:0),0);
  const active=MODULES[route];const visibleNav=user.role==='super_admin'?NAV:filterNavigation(NAV.filter(item=>item.id!=='audit_logs'),access);const canAddCustomer=user.role==='super_admin'||access.customer_records==='edit';
  const quickCustomerOptions={
    source:preferredMasterValues(activeMasterValues(store.master_items||[],'lead_via'),FIELD_OPTIONS.source),
    manual_property_details:(store.properties||[]).filter(item=>item.status==='Available').map(item=>item.title).filter(Boolean).sort(),
    preferred_locations:buildLocationOptions(store.properties||[],(store.nearby_locations||[]).filter(item=>item.status!=='Inactive')),
    enquiry_type:[...new Set([...FIELD_OPTIONS.enquiry_type,...(store.telecaller_statuses||[]).filter(item=>item.status!=='Inactive').map(item=>item.name).filter(Boolean)])],
    property_type:[...new Set((store.properties||[]).flatMap(item=>[item.property_type,item.project_type,item.listing_type]).filter(Boolean))].sort(),
    zone:activeMasterValues(store.master_items||[],'zone'),
    amenities:activeMasterValues(store.master_items||[],'amenities'),
    facing:preferredMasterValues(activeMasterValues(store.master_items||[],'facing'),FIELD_OPTIONS.facing),
    owner_id:(store.telecallers||[]).map(item=>({value:String(item.id),label:`${item.name} · ${item.email}`}))
  };
  const quickCustomerModule={...MODULES.enquiry_details,fieldOptions:quickCustomerOptions,searchableFields:['manual_property_details','preferred_locations','property_type'],multiSelectFields:['preferred_locations','amenities'],required:[...(MODULES.enquiry_details.required||[]),'owner_id'],defaults:{status:'Interested',interest_status:'Interested',enquiry_type:'Future Buy',owner_id:user.role==='user'?String(user.id):''}};
  const directory = store.staffDirectory || {};
  const propertyQueue = pendingPropertyNotifications(store.leads || [], store.notification_logs || [], user);
  let modalModule = modal?.module;
  if (modalModule?.resource === 'leads') modalModule = customerAssignmentForm(modalModule, modal.record, user, directory);
  return <div className="crm-shell">
    <aside className={`rail ${menu?'open':''}`}><div className="rail-brand"><BrandMark brand={brand}/><div><strong>{brand.name}</strong><small>REAL ESTATE CRM</small></div><button onClick={()=>setMenu(false)}>×</button></div><SidebarNav items={visibleNav} route={route} metrics={{...metrics, propertyNotifications:propertyQueue.length}} openNav={openNav} setOpenNav={setOpenNav} openSubNav={openSubNav} setOpenSubNav={setOpenSubNav} navigate={navigate}/><div className="rail-user"><span>{initials(accountName(user))}</span><div><strong>{accountName(user)}</strong><small>{roleName(user.role)}</small></div><button onClick={logout} title="Sign out">↪</button></div></aside>
    <main className="workspace"><header className="topbar"><button className="menu-toggle" onClick={()=>setMenu(true)}>☰</button><div className="page-context"><small>WORKSPACE</small><strong>{active?.title||pageTitle(route)}</strong></div><div className="top-search"><span>⌕</span><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search this view"/></div><div className="notification-center"><button className={`icon-button notification-button ${unreadNotifications?'pending-glow':''}`} aria-label="Customer and enquiry notifications" onClick={()=>setNotificationOpen(current=>!current)}>♢{unreadNotifications>0&&<b>{unreadNotifications}</b>}</button>{notificationOpen&&<div className="notification-panel"><div className="notification-panel-head"><strong>Notifications</strong><span>{unreadMessages>0&&<button onClick={readAllNotifications}>Mark messages read</button>}<button className="notification-close" aria-label="Close notifications" onClick={()=>setNotificationOpen(false)}>×</button></span></div>{notifications.length?notifications.map(item=><article className={`${item.read_at?'':'unread'} ${item.persistent?'persistent':''}`.trim()} key={item.id}><button className="notification-content" onClick={()=>openNotification(item)}><span className="notification-title">{item.title}{item.persistent&&<b>{item.count}</b>}</span><p>{item.message}</p><small>{item.persistent?'Open pending list':formatDateTime(item.created_at)}</small></button>{!item.persistent&&<button className="notification-dismiss" aria-label={`Dismiss ${item.title}`} title="Dismiss notification" onClick={()=>dismissNotification(item.id)}>×</button>}</article>):<p className="notification-empty">No customer or enquiry notifications.</p>}</div>}</div>{canAddCustomer&&<button className="quick-add" onClick={()=>setModal({module:quickCustomerModule})}>＋ Add customer</button>}</header><section className="workspace-body">{loading?<Loading/>:<>{route==='property_notifications_sent'&&access.customer_records!=='none'&&<DataModule module={PROPERTY_NOTIFICATION_QUEUE} rows={propertyQueue} properties={store.properties||[]} search={search} user={user} notify={notify} refresh={refresh}/>}<Content route={route} store={store} metrics={metrics} search={search} user={user} access={access} permissions={permissions} updatePermissions={updatePermissions} brand={brand} setBrand={setBrand} open={(module,record)=>setModal({module,record})} history={setHistoryLead} remove={remove} removeMany={removeMany} importRows={importRows} notify={notify} refresh={refresh} go={setRoute}/></> }</section><footer>© 2026 {brand.name}. White-label CRM platform.</footer></main>
    {modal&&<RecordModal module={modalModule} record={modal.record} onClose={()=>setModal(null)} onSave={save}/>} {historyLead&&<CustomerHistoryModal lead={historyLead} onClose={()=>setHistoryLead(null)}/>}<div className={`toast ${toast?'show':''}`}>{toast}</div>
  </div>
}

function SidebarNav({items,route,metrics,openNav,setOpenNav,openSubNav,setOpenSubNav,navigate}){
  function pendingCount(item){if(item.count)return Math.max(0,Number(metrics[item.count])||0);return(item.children||[]).reduce((total,child)=>total+pendingCount(child),0)}
  function link(child,className=''){
    const count=pendingCount(child);
    return <button className={`${className} ${route===child.id?'active':''} ${count?'pending-glow':''}`.trim()} key={child.id} onClick={()=>navigate(child.id)}><span>{child.label}</span>{count>0&&<b className={child.hot?'hot':''}>{count}</b>}</button>
  }
  return <nav>{items.map((item,index)=>{
    if(item.group)return <p className="nav-heading" key={`${item.group}${index}`}>{item.group}</p>;
    if(item.children){
      const expanded=openNav===item.id;
      const parentActive=item.children.some(child=>child.id===route||child.children?.some(grandchild=>grandchild.id===route));
      const count=pendingCount(item);
      return <div className="nav-tree" key={item.id}><button className={`${parentActive?'active parent':''} ${count?'pending-glow':''}`.trim()} aria-expanded={expanded} onClick={()=>setOpenNav(current=>current===item.id?null:item.id)}><i>{item.icon}</i><span>{item.label}</span>{count>0&&<b className="hot">{count}</b>}<em>{expanded?'⌃':'⌄'}</em></button>{expanded&&<div className="nav-children">{item.children.map(child=>{
        if(!child.children)return link(child);
        const subExpanded=openSubNav===child.id;
        const subActive=child.children.some(grandchild=>grandchild.id===route);
        const childCount=pendingCount(child);
        return <div className="nav-subtree" key={child.id}><button className={`${subActive?'active parent':''} ${childCount?'pending-glow':''}`.trim()} aria-expanded={subExpanded} onClick={()=>setOpenSubNav(current=>current===child.id?null:child.id)}><span>{child.label}</span>{childCount>0&&<b className="hot">{childCount}</b>}<em>{subExpanded?'⌃':'⌄'}</em></button>{subExpanded&&<div className="nav-grandchildren">{child.children.map(grandchild=>link(grandchild))}</div>}</div>
      })}</div>}</div>
    }
    const count=pendingCount(item);
    return <button className={`${route===item.id?'active':''} ${count?'pending-glow':''}`.trim()} key={item.id} onClick={()=>navigate(item.id)}><i>{item.icon}</i><span>{item.label}</span>{count>0&&<b className={item.hot?'hot':''}>{count}</b>}</button>
  })}</nav>
}

function Content({route,store,metrics,search,user,access,permissions,updatePermissions,brand,setBrand,open,history,remove,removeMany,importRows,notify,refresh,go}){if(route==='audit_logs')return user.role==='super_admin'?<AuditLogs search={search}/>:<AccessDenied/>;if(route==='dashboard')return <Dashboard store={store} metrics={metrics} go={go}/>;if(route==='partner_followups'){const canEdit=user.role==='super_admin'||access.crm_records==='edit';return access.crm_records==='none'?<AccessDenied/>:<PartnerFollowups builders={store.builders||[]} brokers={store.brokers||[]} search={search} canEdit={canEdit} open={open} remove={remove}/>}if(MODULES[route]){const module=MODULES[route];const capability=capabilityForResource(module.resource);const level=user.role==='super_admin'?'edit':access[capability]||'none';const canEdit=user.role==='super_admin'||level==='edit';return level==='none'?<AccessDenied/>:<DataModule module={module} rows={store[module.resource]||[]} properties={store.properties||[]} masters={store.master_items||[]} nearbyLocations={store.nearby_locations||[]} telecallerStatuses={store.telecaller_statuses||[]} telecallers={store.telecallers||[]} search={search} user={{...user,displayName:accountName(user)}} canCreate={canEdit} canModify={canEdit} canAddCustomer={user.role==='super_admin'||access.customer_records==='edit'} open={open} history={history} remove={remove} removeMany={removeMany} importRows={importRows} notify={notify} refresh={refresh}/>}if(route==='masters')return access.crm_records==='none'?<AccessDenied/>:<Masters properties={store.properties||[]} go={go}/>;if(route==='security')return access.security==='none'?<AccessDenied/>:<Security users={store.users||[]} current={user} editable={user.role==='super_admin'||access.security==='edit'} permissions={permissions} updatePermissions={updatePermissions} open={open} remove={remove}/>;if(route==='white_label')return access.white_label==='none'?<AccessDenied/>:<WhiteLabel brand={brand} setBrand={setBrand} notify={notify} readOnly={access.white_label!=='edit'}/>;if(access.reports==='none')return <AccessDenied/>;return <Report type={route} store={store}/>}

function PartnerFollowups({builders,brokers,search,canEdit,open,remove}){
  const rows=[...builders.map(row=>({...row,partner_type:'Builder',partner_id:row.builder_id,_resource:'builders'})),...brokers.map(row=>({...row,partner_type:'Broker',partner_id:row.broker_id,_resource:'brokers'}))]
    .filter(row=>dateKey(row.followup_date))
    .filter(row=>!search||Object.values(row).join(' ').toLowerCase().includes(search.toLowerCase()))
    .sort((a,b)=>dateKey(a.followup_date).localeCompare(dateKey(b.followup_date))||Number(a.id)-Number(b.id));
  function edit(row){open(row._resource==='builders'?MODULES.master_builders:MODULES.master_brokers,row)}
  return <><PageHeader title="Builders/Brokers Follow-ups" subtitle="Follow-up schedule for builder and broker partners."/><div className="filter-bar"><div><b>{rows.length}</b><span>records in this view</span></div><div className="filter-note">Builder and broker follow-ups are maintained separately from customer follow-ups.</div></div><div className="data-card wide-card"><div className="table-wrap"><table><thead><tr><th>S.No</th><th>Type</th><th>Name</th><th>Partner ID</th><th>Company</th><th>Phone</th><th>Email</th><th>Follow-up Date</th><th>Remarks</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.length?rows.map((row,index)=><tr key={`${row._resource}-${row.id}`}><td>{index+1}</td><td><Badge value={row.partner_type}/></td><td>{display(row.name)}</td><td>{display(row.partner_id)}</td><td>{display(row.company_name)}</td><td>{display(row.phone)}</td><td>{display(row.email)}</td><td>{formatDate(row.followup_date)}</td><td>{display(row.remarks)}</td><td><Badge value={row.status}/></td><td>{canEdit?<div className="actions"><button onClick={()=>edit(row)}>Edit</button><button className="danger" onClick={()=>remove(row._resource,row.id)}>Delete</button></div>:<span className="read-only">View only</span>}</td></tr>):<tr><td className="empty-row" colSpan="11">No builder or broker follow-ups scheduled.</td></tr>}</tbody></table></div></div></>
}
function Dashboard({store,metrics,go}){const leads=store.leads||[],properties=store.properties||[],visits=store.visits||[],bookings=store.bookings||[];const byType=countBy(leads,'enquiry_type'),byLocation=countBy(leads,'location'),byExecutive=countBy(visits,'executive'),byBooking=countBy(bookings,'status'),byInterest=countBy(leads,'interest_status');const followupTotal=(Number(metrics.todayFollowups)||0)+(Number(metrics.pendingFollowups)||0)+(Number(metrics.partnerFollowups)||0);return <><div className="dashboard-head"><div><p className="eyebrow">LIVE SALES COMMAND CENTER</p><h1>Real estate overview</h1><p>Monitor inventory, customer intent and field execution in real time.</p></div><button className="primary-action" onClick={()=>go('leads')}>Open lead pipeline</button></div><div className="stat-strip"><Stat label="Active leads" value={metrics.leads||leads.length} icon="◎" onClick={()=>go('leads')}/><Stat label="Available properties" value={metrics.properties||properties.filter(p=>p.status==='Available').length} icon="⌂" onClick={()=>go('properties')}/><Stat label="Interested" value={metrics.interested||0} icon="♥" onClick={()=>go('interested')}/><Stat label="Pending follow-ups" value={followupTotal} icon="◷" onClick={()=>go('pending_followups')}/><Stat label="Bookings" value={(metrics.bookings||0)+(metrics.registrations||0)} icon="◆" onClick={()=>go('bookings')}/></div><div className="chart-grid"><ChartCard title="Enquiry Type" caption="New and resale demand"><Donut data={byType} colors={['#329de0','#ff5b7d','#f3b61f']}/></ChartCard><ChartCard title="Location Wise" caption="Lead distribution by locality"><Bars data={byLocation} color="#4caf50"/></ChartCard><ChartCard title="Telecaller" caption="Site visits by executive"><Bars data={byExecutive} color="#9c27b0"/></ChartCard><ChartCard title="Field Executive" caption="Completed field activity"><Bars data={byExecutive} color="#ff9800"/></ChartCard><ChartCard title="Booking Status" caption="Booked, registered and pending"><Donut data={byBooking} colors={['#4caf50','#2998df','#ffbd14','#e8505b']}/></ChartCard><ChartCard title="Interest Status" caption="Customer intent split"><Donut data={byInterest} colors={['#00c853','#df0000','#f3b61f']}/></ChartCard></div></>}
function DataModule({module,rows,properties=[],masters=[],nearbyLocations=[],telecallerStatuses=[],telecallers=[],search,user,canCreate=false,canModify=false,canAddCustomer=false,open,history,remove,removeMany,importRows,notify,refresh}){
  const[selected,setSelected]=useState(new Set());
  const[propertyFilters,setPropertyFilters]=useState({location:'',type:'',typeSearch:'',facing:'',minBudget:'',maxBudget:''});
  const fileInput=useRef(null);
  const mayCreate=canCreate&&!module.readOnly;
  const mayModify=canModify&&!module.readOnly;
  const canDelete=module.resource==='notification_logs'?user.role==='super_admin':mayModify;
  const propertyMode=module.resource==='properties'&&module.title==='Available Property';
  const existingPropertyOptions=useMemo(()=>properties.filter(property=>property.status==='Available').map(property=>property.title).filter(Boolean).sort(),[properties]);
  const enquiryFieldOptions=useMemo(()=>({
    source:preferredMasterValues(activeMasterValues(masters,'lead_via'),FIELD_OPTIONS.source),
    manual_property_details:existingPropertyOptions,
    preferred_locations:buildLocationOptions(properties,nearbyLocations.filter(item=>item.status!=='Inactive')),
    enquiry_type:[...new Set([...FIELD_OPTIONS.enquiry_type,...telecallerStatuses.filter(item=>item.status!=='Inactive').map(item=>item.name).filter(Boolean)])],
    property_type:[...new Set(properties.flatMap(item=>[item.property_type,item.project_type,item.listing_type]).filter(Boolean))].sort(),
    zone:activeMasterValues(masters,'zone'),
    facing:preferredMasterValues(activeMasterValues(masters,'facing'),FIELD_OPTIONS.facing),
    amenities:activeMasterValues(masters,'amenities'),
    owner_id:telecallers.map(item=>({value:String(item.id),label:`${item.name} · ${item.email}`}))
  }),[properties,nearbyLocations,masters,telecallerStatuses,existingPropertyOptions,telecallers]);
  const propertyRows=useMemo(()=>rows.filter(row=>!module.filter||module.filter(row)),[rows,module]);
  const filterOptions=useMemo(()=>({
    locations:[...new Set(propertyRows.map(row=>row.location).filter(Boolean))].sort(),
    types:[...new Set(propertyRows.map(row=>row.listing_type).filter(Boolean))].sort(),
    facings:[...new Set(propertyRows.map(row=>row.facing).filter(Boolean))].sort()
  }),[propertyRows]);
  const filtered=useMemo(()=>rows.filter(row=>{
    if(module.filter&&!module.filter(row))return false;
    if(search&&!Object.values(row).join(' ').toLowerCase().includes(search.toLowerCase()))return false;
    if(!propertyMode)return true;
    if(propertyFilters.location&&row.location!==propertyFilters.location)return false;
    if(propertyFilters.type&&row.listing_type!==propertyFilters.type)return false;
    if(propertyFilters.typeSearch&&!`${row.listing_type||''} ${row.property_type||''} ${row.project_type||''} ${row.title||''}`.toLowerCase().includes(propertyFilters.typeSearch.toLowerCase()))return false;
    if(propertyFilters.facing&&row.facing!==propertyFilters.facing)return false;
    if(propertyFilters.minBudget!==''&&Number(row.price)<Number(propertyFilters.minBudget))return false;
    if(propertyFilters.maxBudget!==''&&Number(row.price)>Number(propertyFilters.maxBudget))return false;
    return true;
  }),[rows,search,module,propertyMode,propertyFilters]);
  useEffect(()=>{setSelected(new Set());setPropertyFilters({location:'',type:'',typeSearch:'',facing:'',minBudget:'',maxBudget:''})},[module.resource,module.title]);
  useEffect(()=>setSelected(current=>new Set([...current].filter(id=>rows.some(row=>row.id===id)))),[rows]);
  const allSelected=filtered.length>0&&filtered.every(row=>selected.has(row.id));
  function toggle(id){setSelected(current=>{const next=new Set(current);next.has(id)?next.delete(id):next.add(id);return next})}
  function toggleAll(){setSelected(current=>{const next=new Set(current);if(allSelected)filtered.forEach(row=>next.delete(row.id));else filtered.forEach(row=>next.add(row.id));return next})}
  function setPropertyFilter(key,value){setPropertyFilters(current=>({...current,[key]:value}))}
  function openCustomerDetails(){
    const property=rows.find(row=>selected.has(row.id));
    const defaults={status:'New',interest_status:'Interested',added_by:user.name||user.displayName||'',enquiry_type:property?'Enquiry only':'Future Buy',owner_id:user.role==='user'?String(user.id):''};
    if(property)Object.assign(defaults,{project_name:property.title,property_type:property.listing_type,preferred_locations:property.location?[property.location]:[],facing:property.facing,price:property.price});
    const propertyFields=[['project_name','Selected Property'],['property_type','Property Type'],['preferred_locations','Property Location'],['facing','Facing'],['price','Property Price']];
    const fields=property?MODULES.enquiry_details.fields.filter(([key])=>key!=='manual_property_details').flatMap(field=>field[0]==='source'?[field,...propertyFields]:[field]):MODULES.enquiry_details.fields;
    open({...MODULES.enquiry_details,title:'Add Customer',subtitle:property?`Customer enquiry for ${property.title}.`:'Choose an existing property for this future-buy enquiry.',add:'Add Customer',submitLabel:'Save Customer',fields,fieldOptions:enquiryFieldOptions,searchableFields:['manual_property_details','preferred_locations','property_type'],multiSelectFields:['preferred_locations','amenities'],readOnlyFields:property?propertyFields.map(([key])=>key):[],required:[...(MODULES.enquiry_details.required||[]),'owner_id'],defaults});
  }
  function openNewRecord(){
    if(module.resource==='leads'&&module.fields.some(([key])=>key==='manual_property_details')){
      const enquiryType=module.defaults?.status==='Customer Not Come'?'Customer Not Came':module.defaults?.status==='Site Visit Done'?'Site Visit Done':module.defaults?.status==='Site Visit'?'Site Visit':module.defaults?.status==='Not Interested'?'Not Interested':module.defaults?.enquiry_type||'Future Buy';
      return open({...module,fieldOptions:{...(module.fieldOptions||{}),...enquiryFieldOptions},searchableFields:['manual_property_details','preferred_locations','property_type'],multiSelectFields:['preferred_locations','amenities'],required:[...(module.required||[]),'owner_id'],defaults:{...(module.defaults||{}),enquiry_type:enquiryType,owner_id:module.defaults?.owner_id||(user.role==='user'?String(user.id):'')}});
    }
    open(module)
  }
  function openRecord(record){
    if(module.resource==='leads'&&module.fields.some(([key])=>key==='manual_property_details'))return open({...module,fieldOptions:{...(module.fieldOptions||{}),...enquiryFieldOptions},searchableFields:['manual_property_details','preferred_locations','property_type'],multiSelectFields:['preferred_locations','amenities'],required:[...(module.required||[]),'owner_id']},record);
    open(module,record)
  }
  async function bulkDelete(){if(await removeMany(module.resource,[...selected]))setSelected(new Set())}
  async function scheduleToday(){try{const result=await api('/leads/schedule-followups',{method:'POST',body:JSON.stringify({leadIds:[...selected]})});setSelected(new Set());await refresh?.();notify(`${result.scheduled} customer${result.scheduled===1?'':'s'} added to Today Follow-ups${result.skipped?` · ${result.skipped} already scheduled`:''}`)}catch(error){notify(error.message||'Could not schedule follow-ups')}}
  function exportCsv(){recordActivity('export_csv',module.resource);const cols=module.columns.map(c=>c[0]);downloadCsv(`${module.resource}.csv`,['S.No',...module.columns.map(c=>c[1])],filtered.map((row,index)=>[index+1,...cols.map(key=>row[key]??'')]))}
  function downloadTemplate(){recordActivity('download_template',module.resource);const keys=module.fields.map(([key])=>key);downloadCsv(`${module.resource}-import-template.csv`,keys,[keys.map(key=>module.templateRow?.[key]??module.defaults?.[key]??'')])}
  async function handleImport(event){const file=event.target.files?.[0];event.target.value='';if(!file)return;try{const parsed=parseCsvText(await file.text());const allowed=new Set(module.fields.map(([key])=>key));const cleaned=parsed.map(row=>Object.fromEntries(Object.entries(row).filter(([key])=>allowed.has(key)))).filter(row=>Object.values(row).some(value=>value!==''));if(!cleaned.length)throw new Error('The CSV has no importable records');await importRows(module,cleaned)}catch(error){notify(error.message||'CSV import failed')}}
  async function recordPropertyNotification(row,channel,property){
    try{
      await api('/notification_logs',{method:'POST',body:JSON.stringify({customer_name:row.name,phone:row.phone,channel,property_type:property.listing_type||property.property_type||'',project_name:property.title,project_type:property.project_type||'',project_location:property.location||'',sent_at:new Date().toISOString(),status:'Sent'})});
      await refresh?.();
      notify(`${channel} property notification recorded`)
    }catch(error){notify(error.message||'Could not record notification')}
  }
  function cell(row,key,index){
    if(['preferred_locations','amenities'].includes(key)){const fallback=key==='preferred_locations'?row.location:'';const items=Array.isArray(row[key])?row[key]:String(row[key]||fallback||'').split('|').filter(Boolean);return items.length?<div className="table-chips">{items.map(item=><span key={item}>{item}</span>)}</div>:<span className="read-only">Not selected</span>}
    if(module.resource==='leads'&&['phone','alt_phone'].includes(key)){
      const digits=String(row[key]||'').replace(/\D/g,'');
      return digits?<div className="lead-phone"><span>{row[key]}</span><a className="call-action" href={`tel:${digits}`}>☎ Call</a></div>:<span className="read-only">Not provided</span>;
    }
    if(['email','alt_email'].includes(key)){
      const email=String(row[key]||'').trim();
      return email?<div className="lead-email"><span>{email}</span><a className="email-action" href={`mailto:${email}`}>✉ Email</a></div>:<span className="read-only">Not provided</span>;
    }
    if(index===0&&!module.plainFirst)return <div className="identity"><span>{initials(row[key])}</span><strong>{display(row[key])}</strong></div>;
    if(key==='property_notifications'){
      if(row.enquiry_type!=='Future Buy')return <span className="read-only">Not required</span>;
      const digits=String(row.phone||'').replace(/\D/g,'');
      if(!digits)return <span className="read-only">Mobile required</span>;
      const property=properties.find(item=>item.title===(row.project_name||row.manual_property_details));
      if(!property)return <span className="read-only">Property unavailable</span>;
      const whatsappNumber=digits.length===10?`91${digits}`:digits;
      const propertyType=property.listing_type||property.property_type||'—';
      const projectType=property.project_type||'—';
      const message=`Ease Home Property Details\nProperty Type: ${propertyType}\nProject Name: ${property.title}\nProject Type: ${projectType}\nProject Location: ${property.location||'—'}`;
      return <div className="notification-links"><a href={`sms:${digits}?body=${encodeURIComponent(message)}`} onClick={()=>recordPropertyNotification(row,'SMS',property)}>SMS</a><a href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer" onClick={()=>recordPropertyNotification(row,'WhatsApp',property)}>WhatsApp</a></div>;
    }
    if(key==='property_count')return <span className="property-count">{Number(row[key]||0)} {Number(row[key])===1?'Property':'Properties'}</span>;
    if(key==='call_action'){const digits=String(row.phone||'').replace(/\D/g,'');return digits?<a className="call-action" href={`tel:${digits}`}>☎ Call</a>:<span className="form-error">Mobile required</span>}
    if(key==='image_url')return <a className="media-link" href={row[key]} target="_blank" rel="noreferrer">View image</a>;
    if(key==='video_url')return <a className="media-link" href={row[key]} target="_blank" rel="noreferrer">Watch video</a>;
    if(key==='percentage'&&row[key]!=null&&row[key]!=='')return `${row[key]}%`;
    if(isMoney(key))return money(row[key]);
    if(isStatus(key))return <Badge value={row[key]}/>;
    if(isDateKey(key))return formatDate(row[key]);
    return display(row[key])
  }
  return <>
    <PageHeader title={module.title} subtitle={module.subtitle}>
      {module.csv&&<><input ref={fileInput} className="csv-file-input" type="file" accept=".csv,text/csv" onChange={handleImport}/><button className="secondary-action" onClick={downloadTemplate}>Download Template</button>{mayModify&&<button className="secondary-action" onClick={()=>fileInput.current?.click()}>Import CSV</button>}</>}
      <button className="secondary-action" onClick={exportCsv}>Export CSV</button>
      {propertyMode&&canAddCustomer&&<button className="secondary-action next-customer" onClick={openCustomerDetails}>Add Customer</button>}
      {mayCreate&&<button className="primary-action" onClick={openNewRecord}>{propertyMode?'Add Property':`＋ ${module.add}`}</button>}
    </PageHeader>
    {propertyMode&&<div className="property-filters">
      <label>Location<select value={propertyFilters.location} onChange={event=>setPropertyFilter('location',event.target.value)}><option value="">All Locations</option>{filterOptions.locations.map(value=><option key={value}>{value}</option>)}</select></label>
      <label>Project Type<select value={propertyFilters.type} onChange={event=>setPropertyFilter('type',event.target.value)}><option value="">All Project Types</option>{filterOptions.types.map(value=><option key={value}>{value}</option>)}</select></label>
      <label>Project Type Search<input type="search" placeholder="Search project type" value={propertyFilters.typeSearch} onChange={event=>setPropertyFilter('typeSearch',event.target.value)}/></label>
      <label>Facing<select value={propertyFilters.facing} onChange={event=>setPropertyFilter('facing',event.target.value)}><option value="">All Facings</option>{filterOptions.facings.map(value=><option key={value}>{value}</option>)}</select></label>
      <label>Min Budget<span className="currency-input"><span>₹</span><input type="number" min="0" placeholder="Min" value={propertyFilters.minBudget} onChange={event=>setPropertyFilter('minBudget',event.target.value)}/></span></label>
      <label>Max Budget<span className="currency-input"><span>₹</span><input type="number" min="0" placeholder="Max" value={propertyFilters.maxBudget} onChange={event=>setPropertyFilter('maxBudget',event.target.value)}/></span></label>
      <button className="secondary-action" onClick={()=>setPropertyFilters({location:'',type:'',typeSearch:'',facing:'',minBudget:'',maxBudget:''})}>Reset</button>
    </div>}
    <div className="filter-bar"><div><b>{filtered.length}</b><span>records in this view</span></div>{selected.size?<div className="bulk-actions"><strong>{selected.size} selected</strong>{module.resource==='leads'&&mayModify&&<button className="bulk-followup" onClick={scheduleToday}>Add to Today Follow-ups</button>}<button onClick={()=>setSelected(new Set())}>Clear</button>{canDelete&&<button className="bulk-delete" onClick={bulkDelete}>Delete selected</button>}</div>:<div className="filter-note">Select one or more rows · Add to Today Follow-ups · Instant export</div>}</div>
    {propertyMode?<section className="property-results" aria-label="Available properties">
      {filtered.length>0&&<div className="property-results-head"><span/><label className="select-all-cards"><input type="checkbox" aria-label="Select all visible properties" checked={allSelected} onChange={toggleAll}/> Select all</label></div>}
      {filtered.length?<div className="property-card-grid">{filtered.map((row,rowIndex)=><article key={row.id} className={`property-listing-card ${selected.has(row.id)?'selected':''} ${mayModify?'clickable':''}`} role={mayModify?'button':undefined} tabIndex={mayModify?0:undefined} onClick={event=>{if(mayModify&&!event.target.closest('a,button,input,label'))openRecord(row)}} onKeyDown={event=>{if(mayModify&&event.target===event.currentTarget&&['Enter',' '].includes(event.key)){event.preventDefault();openRecord(row)}}}>
        <div className="property-card-media">
          <PropertyImage key={row.image_url || ''} propertyId={row.id} url={row.image_url} title={row.title || `Property ${rowIndex+1}`}/>
          <label className="property-card-select"><input type="checkbox" aria-label={`Select ${row.title||`property ${rowIndex+1}`}`} checked={selected.has(row.id)} onChange={()=>toggle(row.id)}/><span>{selected.has(row.id)?'✓':rowIndex+1}</span></label>
          <span className="property-card-status"><Badge value={row.status||'Available'}/></span>
        </div>
        <div className="property-card-body">
          <div className="property-card-price">{money(row.price)}</div>
          <h3>{display(row.title)}</h3>
          <p className="property-card-kind">{row.listing_type||'Property'}</p>
          <div className="property-card-specs">
            {row.facing&&<span>{row.facing} facing</span>}
            {row.listing_type==='Apartment'&&row.available_units!==null&&row.available_units!==undefined&&<span>{row.available_units} {Number(row.available_units)===1?'unit':'units'}</span>}
            {row.listing_type!=='Apartment'&&Number(row.area_sqft)>0&&<span>{Number(row.area_sqft).toLocaleString('en-IN')} sq ft ({display(row.area_length)} × {display(row.area_breadth)} ft)</span>}
            {row.property_code&&<span>{row.property_code}</span>}
          </div>
          <div className="property-card-location"><span>⌖</span><strong>{display(row.location)}</strong></div>
          <div className="property-card-meta"><span>Owner: {display(row.owner_name)}</span>{row.visit_date&&<span>Visit: {formatDate(row.visit_date)}</span>}</div>
        </div>
        <div className="property-card-footer">
          <div className="property-media-actions">{row.image_url&&<a href={row.image_url} target="_blank" rel="noreferrer">View image</a>}{row.video_url&&<a href={row.video_url} target="_blank" rel="noreferrer">Watch video</a>}</div>
          {mayModify?<div className="actions"><button onClick={()=>openRecord(row)}>Edit</button><button className="danger" onClick={()=>remove(module.resource,row.id)}>Delete</button></div>:<span className="read-only">View only</span>}
        </div>
      </article>)}</div>:<div className="property-empty"><span>⌂</span><h3>No matching properties</h3><p>Adjust the filters or add the first property to this view.</p></div>}
    </section>:<div className={`data-card ${module.columns.length>5?'wide-card':''}`}><div className="table-wrap"><table><thead><tr><th className="select-column"><input type="checkbox" aria-label="Select all visible records" checked={allSelected} onChange={toggleAll}/></th><th className="serial-column">S.No</th>{module.columns.map(([,label])=><th key={label}>{label}</th>)}<th>Actions</th></tr></thead><tbody>{filtered.length?filtered.map((row,rowIndex)=><tr key={row.id} className={selected.has(row.id)?'selected-row':''}><td className="select-column"><input type="checkbox" aria-label={`Select ${row.name||row.title||`record ${rowIndex+1}`}`} checked={selected.has(row.id)} onChange={()=>toggle(row.id)}/></td><td className="serial-column">{rowIndex+1}</td>{module.columns.map(([key],index)=><td key={key}>{cell(row,key,index)}</td>)}<td>{mayModify?<div className="actions">{module.resource==='leads'&&<button onClick={()=>history(row)}>History</button>}<button onClick={()=>openRecord(row)}>Edit</button><button className="danger" onClick={()=>remove(module.resource,row.id)}>Delete</button></div>:canDelete?<div className="actions">{module.resource==='leads'&&<button onClick={()=>history(row)}>History</button>}<button className="danger" onClick={()=>remove(module.resource,row.id)}>Delete</button></div>:module.resource==='leads'?<div className="actions"><button onClick={()=>history(row)}>History</button></div>:<span className="read-only">View only</span>}</td></tr>):<tr><td className="empty-row" colSpan={module.columns.length+3}>No matching records. Add the first one to this view.</td></tr>}</tbody></table></div></div>}
  </>
}
function Masters({properties,go}){return <><PageHeader title="Masters" subtitle="Reusable business data that powers every CRM workflow."><button className="primary-action" onClick={()=>go('properties')}>Manage properties</button></PageHeader><div className="master-grid"><MasterCard title="Builders" icon="▦" data={countBy(properties,'builder')}/><MasterCard title="Locations" icon="⌖" data={countBy(properties,'location')}/><MasterCard title="Property Types" icon="⌂" data={countBy(properties,'property_type')}/><MasterCard title="Lead Sources" icon="◎" data={{Website:18,Referral:12,Campaign:9,'Walk-in':7}}/></div></>}
function MasterCard({title,icon,data}){return <article className="master-card"><div className="master-icon">{icon}</div><h3>{title}</h3><p>Shared across enquiries and reports</p><div className="chip-list">{Object.entries(data).map(([k,v])=><span key={k}>{k}<b>{v}</b></span>)}</div></article>}
function Security({users,current,editable=false,permissions,updatePermissions,open,remove}) {
  const isSuperAdmin = current.role === 'super_admin';
  const [selectedRole, setSelectedRole] = useState(null);
  const [teamSearch, setTeamSearch] = useState('');
  const [teamRole, setTeamRole] = useState('');
  const searchText = teamSearch.trim().toLowerCase();
  const filteredUsers = users.filter(member => (!teamRole || member.role === teamRole) &&
    [member.name,member.email,roleName(member.role),member.manager_name,member.team_leader]
      .some(value => String(value || '').toLowerCase().includes(searchText)));
  const rows = [
    ['CRM Operations menus','crm_records'], ['Customer enquiries','customer_records'],
    ['Property details','property_records'], ['Team accounts','security'],
    ['Reports','reports'], ['White-label brand','white_label']
  ];
  const canManage = member => editable && (isSuperAdmin || member.role !== 'super_admin');
  const canAssignTeam = member => ['super_admin','admin'].includes(current.role) && member.role === 'user';
  function editStaff(member) {
    const config = staffAssignmentConfig(users,member);
    open({
      ...USER_MODULE,
      ...config,
      editTitle: `Edit ${roleName(member.role)}`,
      fields: [...USER_MODULE.fields,...STAFF_ASSIGNMENT_FIELDS],
      fieldOptions: {...config.fieldOptions,role:isSuperAdmin ? FIELD_OPTIONS.role : STAFF_ROLES}
    }, member);
  }
  function assignTeam(member) {
    open({
      resource:'telecallers',
      editTitle:'Assign Telecaller team',
      fields:STAFF_ASSIGNMENT_FIELDS,
      staffRole:'user',
      ...staffAssignmentConfig(users,member)
    }, member);
  }
  function confirmRole(event) {
    event.preventDefault();
    if (!editable || !STAFF_ROLES.includes(selectedRole)) return;
    open(addStaffModule(selectedRole,users));
    setSelectedRole(null);
  }
  return <>
    <PageHeader title="Security Settings" className="security-page-header">
      {editable && <button type="button" className="primary-action" onClick={() => setSelectedRole('')}>Add</button>}
    </PageHeader>
    {editable && selectedRole !== null && <div className="modal-backdrop" onMouseDown={event => {if (event.target === event.currentTarget) setSelectedRole(null);}}>
      <div className="record-modal role-picker" role="dialog" aria-modal="true" aria-labelledby="role-picker-title" onKeyDown={event => {if (event.key === 'Escape') setSelectedRole(null);}}>
        <button type="button" className="close-modal" aria-label="Close role selector" onClick={() => setSelectedRole(null)}>×</button>
        <h2 id="role-picker-title">Select role</h2>
        <form onSubmit={confirmRole}>
          <div className="form-grid">
            <label>Role
              <select value={selectedRole} onChange={event => setSelectedRole(event.target.value)} required autoFocus>
                <option value="">Select a role</option>
                {STAFF_ROLES.map(role => <option key={role} value={role}>{roleName(role)}</option>)}
              </select>
            </label>
          </div>
          <div className="modal-actions">
            <button type="button" className="secondary-action" onClick={() => setSelectedRole(null)}>Cancel</button>
            <button className="primary-action" disabled={!STAFF_ROLES.includes(selectedRole)}>Confirm</button>
          </div>
        </form>
      </div>
    </div>}
    {isSuperAdmin && <PermissionEditor permissions={permissions} onSave={updatePermissions}/>}
    <div className="security-grid">
      <div className="security-card permission-matrix-card">
        <h3>Permission matrix</h3>
        <table><thead><tr><th>Capability</th><th>Super Admin</th>{STAFF_ROLES.map(role => <th key={role}>{roleName(role)}</th>)}</tr></thead>
          <tbody>{rows.map(([label,key]) => <tr key={key}><td>{label}</td><td>Full</td>{STAFF_ROLES.map(role => <td key={role}>{roleName(permissions[role]?.[key] || 'none')}</td>)}</tr>)}</tbody>
        </table>
        <p className="session-note">Signed in as <b>{current.email}</b></p>
      </div>
      <div className="security-card">
        <div className="card-title">
          <div><h3>Team access</h3><p>{users.length} active CRM accounts</p></div>
          <Badge value={editable?'Full control':'View only'}/>
        </div>
        <div className="team-search">
          <label>Search team<input type="search" placeholder="Name, email, role or assigned team" value={teamSearch} onChange={event => setTeamSearch(event.target.value)}/></label>
          <label>Role<select value={teamRole} onChange={event=>setTeamRole(event.target.value)}><option value="">All roles</option>{['super_admin',...STAFF_ROLES].map(role=><option key={role} value={role}>{roleName(role)}</option>)}</select></label>
        </div>
        {filteredUsers.length === 0 && <p className="read-only">No matching team members.</p>}
        {filteredUsers.map(member => <div className="team-row" key={member.id}>
          <span>{initials(accountName(member))}</span>
          <div>
            <strong>{member.name}</strong><small>{member.email}</small>
            {member.manager_name && <small>Manager: {member.manager_name}</small>}
            {member.team_leader && <small>Team Leader: {member.team_leader}</small>}
          </div>
          <Badge value={roleName(member.role)}/>
          {(canManage(member) || canAssignTeam(member)) && <div className="actions">
            {canAssignTeam(member) && <button onClick={() => assignTeam(member)}>Assign team</button>}
            {canManage(member) && <>
              <button aria-label={`Edit ${member.name}`} onClick={() => editStaff(member)}>Edit</button>
              {String(member.id)!==String(current.id) && <button className="danger" aria-label={`Delete ${member.name}`} onClick={() => remove('users',member.id)}>Delete</button>}
            </>}
          </div>}
        </div>)}
      </div>
    </div>
  </>;
}
function PermissionEditor({permissions,onSave}){const[draft,setDraft]=useState(()=>structuredClone({...FALLBACK_ACCESS,...permissions}));useEffect(()=>setDraft(structuredClone({...FALLBACK_ACCESS,...permissions})),[permissions]);const capabilities=[['crm_records','CRM Operations menus'],['customer_records','Customer enquiries'],['property_records','Property details'],['security','Security settings'],['reports','Reports'],['white_label','White-label brand']];const roles=['admin','manager','team_leader','user'];function change(role,key,value){setDraft(current=>({...current,[role]:{...current[role],[key]:value}}))}return <form className="permission-editor" onSubmit={e=>{e.preventDefault();onSave(Object.fromEntries(roles.map(role=>[role,draft[role]])))}}><div className="permission-grid"><b>Capability</b>{roles.map(role=><b key={role}>{roleName(role)}</b>)}{capabilities.map(([key,label])=><React.Fragment key={key}><span>{label}</span>{roles.map(role=><select key={role} aria-label={`${roleName(role)} – ${label}`} value={draft[role]?.[key]||'none'} onChange={e=>change(role,key,e.target.value)}><option value="none">No access</option><option value="view">View only</option><option value="edit">View & edit</option></select>)}</React.Fragment>)}</div><button className="primary-action">Save access</button></form>}
function AccessDenied(){return <div className="access-denied"><span>◇</span><h2>Security settings are restricted</h2><p>Only Super Admin and Admin accounts can view this area.</p></div>}
function WhiteLabel({brand,setBrand,notify,readOnly=false}){const[draft,setDraft]=useState(brand);const[logoError,setLogoError]=useState('');useEffect(()=>setDraft(brand),[brand]);function chooseLogo(e){const file=e.target.files?.[0];if(!file)return;setLogoError('');if(!['image/png','image/jpeg','image/webp','image/svg+xml'].includes(file.type)){setLogoError('Choose a PNG, JPG, WEBP or SVG image.');e.target.value='';return}if(file.size>1500000){setLogoError('Logo must be smaller than 1.5 MB.');e.target.value='';return}const reader=new FileReader();reader.onload=()=>setDraft(current=>({...current,logo:String(reader.result)}));reader.onerror=()=>setLogoError('The logo could not be read. Please try another file.');reader.readAsDataURL(file)}function save(e){e.preventDefault();if(readOnly)return;setBrand(draft);recordActivity('apply_brand','white_label');notify('White-label settings applied')}return <><PageHeader title="White-label Setup" subtitle={readOnly?'View-only brand access.':'Make the CRM completely yours—brand, colors and identity.'}/><form className="brand-editor" onSubmit={save}><div className="brand-preview" style={{background:draft.color}}><BrandMark brand={draft}/><h2>{draft.name}</h2><p>REAL ESTATE CRM</p></div><div className="brand-fields"><label>Brand name<input disabled={readOnly} value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label><label>Logo initials<input disabled={readOnly} value={draft.short} maxLength="3" onChange={e=>setDraft({...draft,short:e.target.value.toUpperCase()})}/></label><label>Primary color<input disabled={readOnly} type="color" value={draft.color} onChange={e=>setDraft({...draft,color:e.target.value})}/></label><label>Accent color<input disabled={readOnly} type="color" value={draft.accent} onChange={e=>setDraft({...draft,accent:e.target.value})}/></label><div className="brand-logo-upload"><strong>Brand logo</strong><p>Upload a PNG, JPG, WEBP or SVG logo (maximum 1.5 MB).</p>{!readOnly&&<label className="logo-file-button">Choose logo<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={chooseLogo}/></label>}{draft.logo&&<button type="button" className="secondary-action" disabled={readOnly} onClick={()=>setDraft({...draft,logo:''})}>Remove logo</button>}{logoError&&<small className="form-error">{logoError}</small>}</div>{!readOnly&&<button className="primary-action">Apply brand</button>}</div></form></>}
function Report({type,store}){const configs={media_report:{title:'Media Report',sub:'Channel and publishing performance',rows:store.media||[],group:'channel',category:'Channel',date:'created_at'},builder_report:{title:'Builder wise Report',sub:'Inventory grouped by builder',rows:store.properties||[],group:'builder',category:'Builder',date:'created_at'},inspection_report:{title:'Inspection Report',sub:'Inspection completion and property condition',rows:store.inspections||[],group:'status',category:'Inspection Status',date:'inspection_date'},customer_report:{title:'Customer Status Wise Report',sub:'Lead interest and pipeline outcomes',rows:store.leads||[],group:'interest_status',category:'Customer Status',date:'created_at'},marketing_report:{title:'Marketing Performance',sub:'Campaign status and response overview',rows:store.campaigns||[],group:'status',category:'Campaign Status',date:'created_at'}};const config=configs[type]||{title:'Report',sub:'Business intelligence overview',rows:[],group:'status',category:'Category',date:'created_at'};const[category,setCategory]=useState('');const[fromDate,setFromDate]=useState('');const[toDate,setToDate]=useState('');const[applied,setApplied]=useState({category:'',fromDate:'',toDate:''});useEffect(()=>{setCategory('');setFromDate('');setToDate('');setApplied({category:'',fromDate:'',toDate:''})},[type]);const categories=[...new Set(config.rows.map(row=>row[config.group]).filter(Boolean))].sort();const filtered=config.rows.filter(row=>{const date=dateKey(row[config.date]||row.created_at);const from=toIsoDate(applied.fromDate);const to=toIsoDate(applied.toDate);return(!applied.category||row[config.group]===applied.category)&&(!from||date>=from)&&(!to||date<=to)});const data=countBy(filtered,config.group);const total=Object.values(data).reduce((a,b)=>a+b,0);function search(e){e.preventDefault();setApplied({category,fromDate,toDate})}function reset(){setCategory('');setFromDate('');setToDate('');setApplied({category:'',fromDate:'',toDate:''})}return <><PageHeader title={config.title} subtitle={config.sub}><button className="secondary-action" onClick={()=>{recordActivity('print_report',type);window.print()}}>Print report</button></PageHeader><form className="report-filters" onSubmit={search}><label>{config.category}<select value={category} onChange={e=>setCategory(e.target.value)}><option value="">All {config.category}</option>{categories.map(value=><option key={value}>{value}</option>)}</select></label><label>From Date<input type="date" value={fromDate} onChange={e=>setFromDate(e.target.value)}/></label><label>To Date<input type="date" value={toDate} onChange={e=>setToDate(e.target.value)}/></label><div><button className="primary-action">⌕ Search</button><button type="button" className="secondary-action" onClick={reset}>Reset</button></div></form><div className="report-layout"><ChartCard title={config.title} caption={`${total} matching records`}><Donut data={data} colors={['#43aaa8','#329de0','#ffbd14','#ef5b6b','#8d5fd3']}/></ChartCard><div className="report-table"><h3>Breakdown</h3>{Object.entries(data).length?Object.entries(data).map(([key,value])=><div key={key}><span>{key}</span><b>{value}</b><i style={{width:`${total?value/total*100:0}%`}}/></div>):<p className="no-report-data">No records match the selected filters.</p>}</div></div></>}
async function uploadMediaFile(file){const response=await fetch('/api/uploads',{method:'POST',credentials:'include',headers:{'Content-Type':file.type},body:file});const result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.error||'Upload failed');return result.url}
function RecordModal({module,record,onClose,onSave}){
  const initial={...(module.defaults||{}),...(record||{})};
  const fieldValue=(key,value)=>{
    if(key==='area_dimensions')return Number(initial.area_length)>0&&Number(initial.area_breadth)>0?`${initial.area_length} × ${initial.area_breadth}`:'';
    if(value===null||value===undefined)return'';
    if(isDateKey(key))return toIsoDate(value);
    if(key.includes('time'))return String(value).slice(0,5);
    return value;
  };
  const[values,setValues]=useState(Object.fromEntries(module.fields.map(([key])=>[key,fieldValue(key,initial[key])])));
  const[multiDraft,setMultiDraft]=useState({});
  const[uploading,setUploading]=useState({});
  const[uploadError,setUploadError]=useState('');
  const[areaCalculationVisible,setAreaCalculationVisible]=useState(false);
  const textareas=new Set(['remark','remarks','notes','feedback','executive_remarks']);
  const readOnlyFields=new Set(module.readOnlyFields||[]);
  const searchableFields=new Set(module.searchableFields||[]);
  const multiSelectFields=new Set(module.multiSelectFields||[]);
  const siteVisitStatuses=['Site Visit','Customer Not Come','Site Visit Done'];
  const siteVisitSelected=['Site Visit','Customer Not Came','Site Visit Done'].includes(values.enquiry_type)||siteVisitStatuses.includes(values.status);
  const isPropertyForm=module.resource==='properties';
  const isApartment=values.listing_type==='Apartment';
  const isAreaProperty=isPropertyForm&&Boolean(values.listing_type)&&!isApartment;
  const staffRole = values.role || module.staffRole;
  const visibleFields=module.fields.filter(([key])=>(!module.staffAssignment||key!=='manager_id'||['team_leader','user'].includes(staffRole))&&(!module.staffAssignment||key!=='team_leader_id'||staffRole==='user')&&(key!=='budget'||values.enquiry_type==='Future Buy')&&(key!=='manual_property_details'||!initial.project_name)&&(!['site_visit_date','site_visit_time'].includes(key)||siteVisitSelected)&&(key!=='available_units'||!isPropertyForm||isApartment)&&(key!=='area_dimensions'||isAreaProperty));
  function parseDimensions(value){const match=String(value||'').trim().match(/^(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)$/i);return match?{length:Number(match[1]),breadth:Number(match[2]),area:Number(match[1])*Number(match[2])}:null}
  const calculatedDimensions=parseDimensions(values.area_dimensions);
  function optionsFor(key) {
    if (module.staffAssignment && key === 'team_leader_id') return leadersForManager(module.staffUsers,values.manager_id);
    const options = module.fieldOptions?.[key] || FIELD_OPTIONS[key];
    const saved = initial[key];
    if (['owner_id','manager_name','team_leader'].includes(key) && saved && options && !options.some(option => String(optionValue(option)) === String(saved))) {
      return [...options, {value:String(saved), label:key==='owner_id'?(record?.owner_name || record?.telecaller || String(saved)):String(saved)}];
    }
    return options;
  }
  function optionValue(option){return typeof option==='object'?option.value:option}
  function optionLabel(option){return typeof option==='object'?option.label:roleName(option)}
  function selectedValues(key){const value=values[key];if(Array.isArray(value))return value;return String(value||'').split('|').map(item=>item.trim()).filter(Boolean)}
  function addSelectedValue(key){const raw=String(multiDraft[key]||'').trim();if(!raw)return;const option=(optionsFor(key)||[]).find(item=>optionValue(item).toLowerCase()===raw.toLowerCase()||optionLabel(item).toLowerCase()===raw.toLowerCase());const value=option?optionValue(option):raw;setValues(current=>({...current,[key]:[...new Set([...selectedValues(key),value])]}));setMultiDraft(current=>({...current,[key]:''}))}
  function removeSelectedValue(key,value){setValues(current=>({...current,[key]:selectedValues(key).filter(item=>item!==value)}))}
  function required(key){return(module.staffAssignment&&['manager_id','team_leader_id'].includes(key))||(key==='budget'&&values.enquiry_type==='Future Buy')||(isPropertyForm&&isApartment&&key==='available_units')||(isAreaProperty&&key==='area_dimensions')||(['site_visit_date','site_visit_time'].includes(key)&&siteVisitSelected)||module.required?.includes(key)||(!record&&module.createRequired?.includes(key))||['name','title','customer_name','property_name','property_code','booking_code','builder_id','broker_id','company_name','district','place_type','status_id'].includes(key)}
  function inputType(key){if(isDateKey(key))return'date';if(key.includes('time'))return'time';if(isMoney(key)||['percentage','property_count','available_units','area_length','area_breadth','area_sqft'].includes(key))return'number';if(key.includes('email'))return'email';if(key==='password')return'password';if(isUrlField(key)&&!['image_url','video_url'].includes(key))return'url';return'text'}
  function changeValue(key,value){setValues(current=>{const next={...current,[key]:value};if(module.staffAssignment&&key==='manager_id'&&value!==current.manager_id)next.team_leader_id='';if(module.staffAssignment&&key==='role'&&value!==current.role){next.manager_id='';next.team_leader_id='';}if (key === 'owner_id' && module.assignmentCallers) {const caller = module.assignmentCallers.find(item => String(item.id) === String(value));next.manager_name = caller?.manager_name || '';next.team_leader = caller?.team_leader || '';}if(key==='listing_type'){if(value==='Apartment')next.area_dimensions='';else next.available_units=''}return next});if(key==='area_dimensions'){setUploadError('');setAreaCalculationVisible(false)}}
  async function upload(key,file){if(!file)return;setUploadError('');setUploading(current=>({...current,[key]:true}));try{const url=await uploadMediaFile(file);setValues(current=>({...current,[key]:url}))}catch(error){setUploadError(error.message)}finally{setUploading(current=>({...current,[key]:false}))}}
  function submit(event){event.preventDefault();const numeric=['price','amount','budget','percentage','property_count','available_units'];const invalidDate=Object.entries(values).find(([key,value])=>isDateKey(key)&&value&&!toIsoDate(value));if(invalidDate){setUploadError(`${module.fields.find(([key])=>key===invalidDate[0])?.[1]||'Date'} must be a valid date.`);return}const payload={...(module.defaults||{}),...Object.fromEntries(Object.entries(values).map(([key,value])=>[key,isDateKey(key)&&value?toIsoDate(value):numeric.includes(key)&&value!==''?Number(value):value]))};if(module.staffAssignment){if(!['team_leader','user'].includes(staffRole)){delete payload.manager_id;delete payload.team_leader_id;}else if(staffRole==='team_leader'){delete payload.team_leader_id;}if(staffRole==='user'&&!leadersForManager(module.staffUsers,payload.manager_id).some(option=>option.value===String(payload.team_leader_id))){setUploadError('Select a Team Leader assigned to the selected Manager.');return;}}if(isPropertyForm){delete payload.area_dimensions;payload.project_type=payload.listing_type;if(payload.listing_type==='Apartment'){payload.area_length=null;payload.area_breadth=null;payload.area_sqft=null}else{const dimensions=parseDimensions(values.area_dimensions);if(!dimensions){setUploadError('Enter area size as length × breadth, for example 40 × 60.');return}payload.available_units=0;payload.area_length=dimensions.length;payload.area_breadth=dimensions.breadth;payload.area_sqft=dimensions.area}}const enquiryTypeChanged=!record||payload.enquiry_type!==initial.enquiry_type;if(enquiryTypeChanged)applyEnquiryRouting(payload);onSave(module.resource,record,payload)}
  return <div className="modal-backdrop" onMouseDown={event=>event.target===event.currentTarget&&onClose()}><div className="record-modal">
    <button className="close-modal" onClick={onClose}>×</button>
    <p className="kicker teal">{record?'UPDATE RECORD':'NEW RECORD'}</p>
    <h2>{record?(module.editTitle || 'Edit'):module.add}</h2>
    <p>{module.formDescription || (module.resource==='properties'?'Paste a media link or upload a local property file.':'Complete the fields below.')}</p>
    <form onSubmit={submit}><div className="form-grid">{visibleFields.map(([key,label])=><label key={key} className={`${key==='image_url'||key==='video_url'?'media-upload-field ':''}${textareas.has(key)?'textarea-field ':''}${readOnlyFields.has(key)?'readonly-field':''}`}>
      {label}
      {multiSelectFields.has(key)?<div className="multi-select"><div className="multi-select-input"><input list={`options-${key}`} value={multiDraft[key]||''} onChange={event=>setMultiDraft({...multiDraft,[key]:event.target.value})} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();addSelectedValue(key)}}} required={required(key)&&selectedValues(key).length===0} readOnly={readOnlyFields.has(key)} placeholder={`Search ${label.toLowerCase()} or full address`}/>{!readOnlyFields.has(key)&&<button type="button" onClick={()=>addSelectedValue(key)}>Add</button>}</div><datalist id={`options-${key}`}>{(optionsFor(key)||[]).map(option=><option key={optionValue(option)} value={optionValue(option)}>{optionLabel(option)}</option>)}</datalist><div className="selected-chips">{selectedValues(key).map(value=><span key={value}>{value}{!readOnlyFields.has(key)&&<button type="button" aria-label={`Remove ${value}`} onClick={()=>removeSelectedValue(key,value)}>×</button>}</span>)}</div></div>:optionsFor(key)&&searchableFields.has(key)?<><input list={`options-${key}`} value={values[key]} onChange={event=>changeValue(key,event.target.value)} required={required(key)} readOnly={readOnlyFields.has(key)} placeholder={`Search ${label.toLowerCase()}`}/><datalist id={`options-${key}`}>{optionsFor(key).map(option=><option key={optionValue(option)} value={optionValue(option)}>{optionLabel(option)}</option>)}</datalist></>:optionsFor(key)?<select value={values[key]} onChange={event=>changeValue(key,event.target.value)} required={required(key)} disabled={readOnlyFields.has(key)||(module.staffAssignment&&key==='team_leader_id'&&!values.manager_id)}><option value="">{module.staffAssignment&&key==='team_leader_id'?(values.manager_id?(optionsFor(key).length?'Select':'No Team Leaders for this Manager'):'Select Manager first'):'Select'}</option>{optionsFor(key).map(option=><option key={optionValue(option)} value={optionValue(option)}>{optionLabel(option)}</option>)}</select>:textareas.has(key)?<textarea value={values[key]} onChange={event=>changeValue(key,event.target.value)} required={required(key)} readOnly={readOnlyFields.has(key)}/>:<>{isMoney(key)?<span className="currency-input"><span>₹</span><input type={inputType(key)} value={values[key]} placeholder={key==='budget'?'Enter buying budget':''} onChange={event=>changeValue(key,event.target.value)} required={required(key)} readOnly={readOnlyFields.has(key)}/></span>:<input type={inputType(key)} min={['available_units','area_length','area_breadth','area_sqft'].includes(key)?'0':undefined} value={values[key]} placeholder={record&&key==='password'?'Leave blank to keep current password':key==='image_url'||key==='video_url'?'Paste a link or upload below':key==='area_sqft'?'Calculated automatically':''} onChange={event=>changeValue(key,event.target.value)} onBlur={()=>key==='area_dimensions'&&setAreaCalculationVisible(true)} required={required(key)} readOnly={readOnlyFields.has(key)}/>} {key==='area_dimensions'&&areaCalculationVisible&&calculatedDimensions&&<small className="area-calculation">Calculated area: {new Intl.NumberFormat('en-IN').format(calculatedDimensions.area)} sq ft</small>} {(key==='image_url'||key==='video_url')&&<span className="upload-choice"><span>{uploading[key]?'Uploading…':'or upload file'}</span><input type="file" accept={key==='image_url'?'image/*':'video/*'} disabled={uploading[key]} onChange={event=>upload(key,event.target.files?.[0])}/>{values[key]&&<small>Media ready</small>}</span>}</>}
    </label>)}</div>{uploadError&&<p className="form-error">{uploadError}</p>}<div className="modal-actions"><button type="button" className="secondary-action" onClick={onClose}>Cancel</button><button className="primary-action" disabled={Object.values(uploading).some(Boolean)}>{record?'Save changes':module.submitLabel||'Create record'}</button></div></form>
  </div></div>
}
function CustomerHistoryModal({lead,onClose}){const[items,setItems]=useState([]);const[loading,setLoading]=useState(true);const[error,setError]=useState('');const digits=String(lead.phone||'').replace(/\D/g,'');useEffect(()=>{let active=true;api(`/leads/${lead.id}/history`).then(result=>{if(active)setItems(result.data||[])}).catch(reason=>{if(active)setError(reason.message)}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[lead.id]);return <div className="modal-backdrop" onMouseDown={event=>event.target===event.currentTarget&&onClose()}><div className="record-modal history-modal"><button className="close-modal" onClick={onClose}>×</button><p className="kicker teal">CUSTOMER HISTORY</p><h2>{lead.name}</h2><div className="history-contact"><span>{lead.phone} · Assigned Telecaller: {lead.telecaller||lead.owner_name||'Unassigned'}</span>{digits&&<a className="call-action" href={`tel:${digits}`}>☎ Call customer</a>}</div>{loading?<Loading/>:error?<p className="form-error">{error}</p>:items.length?<div className="history-timeline">{items.map(item=><article key={item.id}><span>Status {item.sequence_no}</span><div><h3>{item.status||'Updated'}</h3><p>{item.remarks||'No remarks entered'}</p><small>{item.followup_date?`Follow-up: ${formatDate(item.followup_date)} · `:''}{item.telecaller?`Telecaller: ${item.telecaller} · `:''}{formatDateTime(item.created_at)}</small></div></article>)}</div>:<p className="read-only">No history entries yet.</p>}<div className="modal-actions"><button className="primary-action" onClick={onClose}>Close</button></div></div></div>}
function ChartCard({title,caption,children}){return <article className="chart-card"><div><h3>{title}</h3><p>{caption}</p></div>{children}</article>}
function Donut({data,colors}){const entries=Object.entries(data).filter(([,v])=>v>0);const total=entries.reduce((a,[,v])=>a+v,0)||1;let cursor=0;const stops=entries.map(([,v],i)=>{const start=cursor;cursor+=v/total*100;return `${colors[i%colors.length]} ${start}% ${cursor}%`}).join(',');return <div className="donut-wrap"><div className="donut-chart" style={{background:entries.length?`conic-gradient(${stops})`:'#e8edf2'}}><span><b>{total===1&&entries.length===0?0:total}</b>Total</span></div><div className="chart-legend">{entries.map(([k,v],i)=><div key={k}><i style={{background:colors[i%colors.length]}}/><span>{k}</span><b>{v}</b></div>)}</div></div>}
function Bars({data,color}){const entries=Object.entries(data);const max=Math.max(...entries.map(([,v])=>v),1);return <div className="bar-chart">{entries.length?entries.map(([k,v])=><div className="bar-column" key={k}><div className="bar-track"><i style={{height:`${v/max*100}%`,background:color}}><b>{v}</b></i></div><span>{k}</span></div>):<div className="no-chart">No data yet</div>}</div>}
function Stat({label,value,icon,onClick}){return <button type="button" className="stat-card" onClick={onClick} aria-label={`Open ${label}`}><span>{icon}</span><div><b>{value}</b><small>{label}</small></div></button>}
function PageHeader({title,subtitle,children,className=''}){return <div className={`page-header ${className}`.trim()}><div><p className="eyebrow">EASE HOME CRM</p><h1>{title}</h1>{subtitle&&<p>{subtitle}</p>}</div><div className="page-actions">{children}</div></div>}
function Badge({value}){const v=String(value||'');const kind=/available|active|interested|qualified|completed|published|registered|excellent|full|yes/i.test(v)?'good':/not interested|cancelled|no show|unqualified|inactive|no$/i.test(v)?'bad':/pending|scheduled|reserved|medium|draft/i.test(v)?'warn':'';return <span className={`badge ${kind}`}>{v||'—'}</span>}
function Loading(){return <div className="loading"><span>EH</span><p>Loading CRM data…</p></div>}
function countBy(rows,key){return rows.reduce((a,r)=>{const value=r[key]||'Unassigned';a[value]=(a[value]||0)+1;return a},{})}
function initials(name=''){return String(name).split(' ').map(x=>x[0]).slice(0,2).join('').toUpperCase()}
function display(v){return v===null||v===undefined||v===''?'—':String(v)}
function money(v){return new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(Number(v)||0)}
function isMoney(k){return ['price','amount','budget','annual_revenue','value'].includes(k)}
function isUrlField(k){return k.endsWith('_url')||['ig_reels','fb_reels','yt_shorts','yt_full','fb_full','url'].includes(k)}
function isStatus(k){return ['status','followup_status','interest_status','priority','condition'].includes(k)}
function isDateKey(key){return key==='date'||key.endsWith('_date')||key.endsWith('_at')}
function dateKey(value){if(!value)return'';const text=String(value).trim();const iso=text.match(/^(\d{4})-(\d{2})-(\d{2})/);if(iso)return`${iso[1]}-${iso[2]}-${iso[3]}`;const displayDate=text.match(/^(\d{2})-(\d{2})-(\d{4})$/);return displayDate?`${displayDate[3]}-${displayDate[2]}-${displayDate[1]}`:''}
function toIsoDate(value){const key=dateKey(value);if(!key)return'';const date=new Date(`${key}T00:00:00Z`);return Number.isNaN(date.getTime())||date.toISOString().slice(0,10)!==key?'':key}
function formatDate(value){const key=dateKey(value);if(!key)return display(value);const[year,month,day]=key.split('-');return`${day}-${month}-${year}`}
function formatDateTime(value){if(!value)return'—';const date=new Date(value);if(Number.isNaN(date.getTime()))return formatDate(value);return`${formatDate(value)} ${date.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}`}
function isOpenFollowup(row){return !['Completed','Cancelled'].includes(row.followup_status||row.status)}
function downloadCsv(filename,headers,rows){const encode=value=>`"${String(value??'').replaceAll('"','""')}"`;const csv=[headers.map(encode).join(','),...rows.map(row=>row.map(encode).join(','))].join('\n');const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));link.download=filename;link.click();URL.revokeObjectURL(link.href)}
function parseCsvText(text){const matrix=[];let row=[],cell='',quoted=false;const source=String(text).replace(/^\uFEFF/,'');for(let index=0;index<source.length;index++){const char=source[index];if(char==='"'){if(quoted&&source[index+1]==='"'){cell+='"';index++}else quoted=!quoted}else if(char===','&&!quoted){row.push(cell.trim());cell=''}else if((char==='\n'||char==='\r')&&!quoted){if(char==='\r'&&source[index+1]==='\n')index++;row.push(cell.trim());if(row.some(value=>value!==''))matrix.push(row);row=[];cell=''}else cell+=char}row.push(cell.trim());if(row.some(value=>value!==''))matrix.push(row);if(matrix.length<2)return[];const headers=matrix[0].map(value=>value.trim().toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,''));return matrix.slice(1).map(values=>Object.fromEntries(headers.map((header,index)=>[header,values[index]??''])))}
function roleName(role){return {super_admin:'Super Admin',admin:'Admin',manager:'Manager',team_leader:'Team Leader',user:'Telecaller',edit:'View & edit',view:'View only',none:'No access'}[role]||role}
function accountName(user){return roleName(user?.role)||user?.name||''}
function PropertyImage({propertyId, url, title}) {
  const [failed, setFailed] = useState(false);
  const [preview, setPreview] = useState(undefined);
  const previewRef = useRef(null);
  let source = url;
  let needsPreview = false;
  if (url) {
    try {
      const link = new URL(url);
      if (['youtube.com','www.youtube.com','m.youtube.com','youtu.be'].includes(link.hostname)) {
        const id = link.hostname === 'youtu.be' ? link.pathname.split('/')[1]
          : link.searchParams.get('v') || link.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1];
        if (/^[\w-]{11}$/.test(id || '')) source = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
      }
      needsPreview = ['instagram.com','www.instagram.com','facebook.com','www.facebook.com','m.facebook.com','fb.watch','www.nobroker.in','nobroker.in'].includes(link.hostname);
      if (needsPreview) source = preview;
    } catch { /* Relative uploaded file URLs remain valid. */ }
  }
  useEffect(() => {
    if (!needsPreview || !propertyId) return;
    let active = true;
    let started = false;
    const load = () => {
      if (started) return;
      started = true;
      api(`/property-preview/${encodeURIComponent(propertyId)}`)
        .then(result => { if (active) setPreview(result.thumbnail || null); })
        .catch(() => { if (active) setPreview(null); });
    };
    const observer = typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(entries => {
          if (entries.some(entry => entry.isIntersecting)) {
            observer.disconnect();
            load();
          }
        }, {rootMargin:'200px'})
      : null;
    if (observer && previewRef.current) observer.observe(previewRef.current);
    else load();
    return () => { active = false; observer?.disconnect(); };
  }, [needsPreview, propertyId, url]);
  const loadingPreview = needsPreview && preview === undefined;
  if (!source || failed) return <div ref={previewRef} className="property-image-placeholder"><span>⌂</span><small>{loadingPreview ? 'Loading preview…' : url ? 'Preview unavailable' : 'Property image'}</small>{url && <a href={url} target="_blank" rel="noreferrer">Open media link</a>}</div>;
  return <img src={source} alt={needsPreview ? `Linked page preview for ${title}` : title} loading="lazy" referrerPolicy={needsPreview ? 'no-referrer' : undefined} onError={() => setFailed(true)}/>;
}

function pageTitle(route){return NAV.find(n=>n.id===route)?.label||NAV.flatMap(n=>n.children||[]).find(n=>n.id===route)?.label||'Ease Home CRM'}

function recordActivity(action, page) {
  api('/activity', {method:'POST', body:JSON.stringify({action, page})}).catch(() => {});
}

function AuditLogs({search}) {
  const [page, setPage] = useState({data:[], next:null});
  const [cursor, setCursor] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api(cursor ? `/audit-logs?before=${cursor}` : '/audit-logs')
      .then(result => { if (active) setPage(result); })
      .catch(reason => { if (active) setError(reason.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [cursor, refresh]);

  const readable = value => String(value || '').replaceAll('_', ' ');
  const query = search.trim().toLowerCase();
  const rows = page.data.filter(row => !query || [
    row.actor_name, readable(row.action), readable(row.entity_type), row.entity_id, row.route, row.outcome
  ].some(value => String(value ?? '').toLowerCase().includes(query)));

  return <>
    <PageHeader title="Audit and Logs" subtitle="Review the actor, time and outcome of recorded CRM activity.">
      <button type="button" className="secondary-action" onClick={() => {setCursor(null);setRefresh(count=>count+1);}}>Refresh latest</button>
    </PageHeader>
    {loading ? <Loading/> : error ? <p className="form-error" role="alert">{error}</p> :
      <div className="data-card wide-card">
        <div className="table-wrap"><table>
          <thead><tr><th>Time</th><th>Team member</th><th>Action</th><th>Module</th><th>Record ID</th><th>Outcome</th></tr></thead>
          <tbody>{rows.length ? rows.map(row => <tr key={row.id}>
            <td>{new Date(row.created_at).toLocaleString('en-GB')}</td>
            <td>{row.actor_name || (row.user_id ? `User ${row.user_id}` : 'Unknown')}</td>
            <td>{readable(row.action)}</td><td>{readable(row.entity_type)}</td><td>{display(row.entity_id)}</td>
            <td>{row.outcome ? (Number(row.outcome) < 400 ? 'Success' : `HTTP ${row.outcome}`) : 'Recorded'}</td>
          </tr>) : <tr><td colSpan={6} className="empty-row">{query ? 'No matches on this page.' : 'No recorded activity.'}</td></tr>}</tbody>
        </table></div>
        {page.next && <div className="audit-pagination"><button type="button" className="secondary-action" onClick={() => setCursor(page.next)}>Older activity</button></div>}
      </div>}
  </>;
}
function today(){const date=new Date();const pad=value=>String(value).padStart(2,'0');return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}`}
