const organizationId = 1;
const users = [
  { id:1, organization_id:organizationId, name:'Super Admin', email:'superadmin@easehome.com', password:'Super@123', role:'super_admin', is_active:true },
  { id:2, organization_id:organizationId, name:'Admin', email:'admin@easehome.com', password:'Admin@123', role:'admin', is_active:true },
  { id:3, organization_id:organizationId, name:'User', email:'user@easehome.com', password:'User@123', role:'user', is_active:true },
  { id:4, organization_id:organizationId, name:'Manager', email:'manager@easehome.com', password:'Manager@123', role:'manager', is_active:true }
];
const rolePermissions={admin:{crm_records:'edit',customer_records:'edit',property_records:'edit',security:'view',reports:'view',white_label:'edit'},manager:{crm_records:'edit',customer_records:'edit',property_records:'edit',security:'none',reports:'view',white_label:'none'},user:{crm_records:'view',customer_records:'edit',property_records:'view',security:'none',reports:'view',white_label:'none'}};

const records = {
  leads:[
    {id:1,name:'Arun Kumar',email:'arun@example.com',phone:'9840291328',source:'Website',status:'Call Back',interest_status:'Interested',project_name:'Sethu Apartment',property_type:'Apartment',price:14100000,added_by:'Asha',manager_name:'Maya Nair',team_leader:'Testing Team Leader',telecaller:'Asha',remark:'Details shared',followup_date:'2026-12-09',executive_remarks:'-',owner_id:1},
    {id:2,name:'Nisha Rao',email:'nisha@example.com',phone:'9840213507',source:'Facebook',status:'Not Interested',interest_status:'Not Interested',project_name:'Tulip',property_type:'Apartment',price:8300000,added_by:'Asha',manager_name:'Maya Nair',team_leader:'Testing Team Leader',telecaller:'Asha',remark:'Tomorrow call back',followup_date:'2026-12-09',executive_remarks:'-',owner_id:3},
    {id:3,name:'Vijay Shah',email:'vijay@example.com',phone:'9944626980',source:'Referral',status:'Qualified',interest_status:'Interested',project_name:'Sathvika Garden',property_type:'Apartment',price:36684000,added_by:'Asha',manager_name:'Maya Nair',team_leader:'Testing Team Leader',telecaller:'Asha',remark:'Update shared',followup_date:'2026-12-13',executive_remarks:'-',owner_id:2},
    {id:4,name:'Priya Menon',email:'priya@example.com',phone:'8778097693',source:'Walk-in',status:'Interested',interest_status:'Interested',project_name:'Sathvika Garden',property_type:'Apartment',price:36684000,added_by:'Asha',manager_name:'Maya Nair',team_leader:'Testing Team Leader',telecaller:'Asha',remark:'WhatsApp shared',followup_date:'2026-12-13',executive_remarks:'-',owner_id:1},
    {id:5,name:'Karthik S',email:'karthik@example.com',phone:'9884024654',source:'Campaign',status:'Not Interested',interest_status:'Not Interested',project_name:'Tulip',property_type:'Apartment',price:8300000,added_by:'Asha',manager_name:'Maya Nair',team_leader:'Testing Team Leader',telecaller:'Asina MT',remark:'Details shared',followup_date:'2026-12-12',executive_remarks:'-',owner_id:3},
    {id:6,name:'Deepa R',email:'deepa@example.com',phone:'9003011006',source:'Website',status:'Site Visit',interest_status:'Interested',enquiry_type:'Site Visit',project_name:'Blue Horizon Apartments',manual_property_details:'Blue Horizon Apartments',property_type:'Apartment',preferred_locations:['Medavakkam'],facing:'East',budget:8000000,price:7850000,added_by:'Admin',manager_name:'Manager',team_leader:'Sales Team A',telecaller:'Telecaller',remark:'Site visit confirmed',followup_date:'2026-12-12',site_visit_date:'2026-12-13',site_visit_time:'10:30',executive_remarks:'Call before visit',owner_id:3},
    {id:7,name:'Saravanan M',email:'saravanan@example.com',phone:'9003011007',source:'Referral',status:'Customer Not Come',interest_status:'Interested',enquiry_type:'Customer Not Came',project_name:'Jayanagar Premium Plot',manual_property_details:'Jayanagar Premium Plot',property_type:'Plot',preferred_locations:['Sithalapakkam Jayanagar'],facing:'North',budget:9000000,price:8400000,added_by:'Manager',manager_name:'Manager',team_leader:'Sales Team B',telecaller:'Telecaller',remark:'Customer requested reschedule',followup_date:'2026-12-12',site_visit_date:'2026-12-11',site_visit_time:'15:00',executive_remarks:'Follow up today',owner_id:3},
    {id:8,name:'Meena K',email:'meena@example.com',phone:'9003011008',source:'Facebook',status:'Site Visit Done',interest_status:'Interested',enquiry_type:'Site Visit Done',project_name:'Avadi Family House',manual_property_details:'Avadi Family House',property_type:'House',preferred_locations:['Avadi'],facing:'West',budget:7000000,price:6900000,added_by:'Admin',manager_name:'Manager',team_leader:'Sales Team A',telecaller:'Telecaller',remark:'Visit completed successfully',followup_date:'2026-12-13',site_visit_date:'2026-12-11',site_visit_time:'11:00',executive_remarks:'Price discussion pending',owner_id:3},
    {id:9,name:'Rahul V',email:'rahul@example.com',phone:'9003011009',source:'Instagram',status:'Interested',interest_status:'Interested',enquiry_type:'Future Buy',manual_property_details:'Blue Horizon Apartments',property_type:'Apartment',preferred_locations:['Medavakkam','Sholinganallur'],facing:'East',amenities:'Clubhouse|Parking Garage',budget:9000000,added_by:'Telecaller',manager_name:'Manager',team_leader:'Sales Team A',telecaller:'Telecaller',remark:'Looking to buy within three months',followup_date:'2026-12-12',executive_remarks:'Share matching properties',owner_id:3}
  ],
  contacts:[
    {id:1,name:'Maya Patel',email:'maya@cloudpeak.com',phone:'+1 415 555 0109',status:'Customer',owner_id:1,account_name:'Cloudpeak'},
    {id:2,name:'Lucas Brown',email:'lucas@orbit.media',phone:'+1 917 555 0127',status:'Active',owner_id:2,account_name:'Orbit Media'}
  ],
  accounts:[
    {id:1,name:'Northstar Labs',industry:'Software',location:'San Francisco, CA',employees:124,annual_revenue:2400000,status:'Prospect',owner_id:1},
    {id:2,name:'Cloudpeak',industry:'Technology',location:'Seattle, WA',employees:380,annual_revenue:8700000,status:'Customer',owner_id:1},
    {id:3,name:'Lumina Health',industry:'Healthcare',location:'Boston, MA',employees:215,annual_revenue:5100000,status:'Prospect',owner_id:2},
    {id:4,name:'Orbit Media',industry:'Media',location:'New York, NY',employees:78,annual_revenue:1800000,status:'Customer',owner_id:3}
  ],
  deals:[
    {id:1,name:'Cloudpeak Enterprise',account_name:'Cloudpeak',value:145000,stage:'Qualification',probability:30,owner_id:1},
    {id:2,name:'Lumina Team Rollout',account_name:'Lumina Health',value:82000,stage:'Proposal',probability:60,owner_id:2},
    {id:3,name:'Orbit Media Renewal',account_name:'Orbit Media',value:48000,stage:'Negotiation',probability:80,owner_id:3},
    {id:4,name:'Aster Annual Plan',account_name:'Aster Group',value:65000,stage:'Closed Won',probability:100,owner_id:3}
  ],
  tasks:[
    {id:1,title:'Follow up with Cloudpeak procurement',activity_type:'Call',priority:'High',due_at:new Date(Date.now()+3600000).toISOString(),completed:false,owner_id:1},
    {id:2,title:'Send Lumina revised proposal',activity_type:'Email',priority:'High',due_at:new Date(Date.now()+7200000).toISOString(),completed:false,owner_id:2},
    {id:3,title:'Prepare Q4 pipeline review',activity_type:'Task',priority:'Medium',due_at:new Date(Date.now()+86400000).toISOString(),completed:false,owner_id:3}
  ],
  campaigns:[
    {id:1,name:'Q4 Product Launch',campaign_type:'Email',status:'Active',recipients:8420,responses:297,budget:12000},
    {id:2,name:'Executive Webinar',campaign_type:'Webinar',status:'Planning',recipients:1200,responses:148,budget:5500},
    {id:3,name:'Customer Referral Program',campaign_type:'Referral',status:'Active',recipients:3670,responses:412,budget:8000}
  ],
  properties:[
    {id:1,property_code:'PR_1001',title:'Blue Horizon Apartments',listing_type:'Apartment',location:'Medavakkam',facing:'East',available_units:6,area_length:null,area_breadth:null,area_sqft:null,project_type:'Apartment',owner_name:'Ease Builders',owner_contact:'9444338777',price:7850000,visit_date:'2026-12-14',image_url:'https://images.unsplash.com/photo-1600585154340-be6161a56a0c',video_url:'https://www.youtube.com/watch?v=Scxs7L0vhZ4',status:'Available',owner_id:1,created_at:'2026-12-10T04:37:23Z'},
    {id:2,property_code:'PR_1002',title:'Jayanagar Premium Plot',listing_type:'Plot',location:'Sithalapakkam Jayanagar',facing:'North',available_units:0,area_length:40,area_breadth:60,area_sqft:2400,project_type:'Plot',owner_name:'CP Surendar',owner_contact:'9384092542',price:8400000,visit_date:'2026-12-15',image_url:'https://images.unsplash.com/photo-1500382017468-9049fed747ef',video_url:'https://www.youtube.com/watch?v=Scxs7L0vhZ4',status:'Available',owner_id:2,created_at:'2026-12-10T11:06:52Z'},
    {id:3,property_code:'PR_1003',title:'Avadi Family House',listing_type:'House',location:'Avadi',facing:'West',available_units:0,area_length:30,area_breadth:50,area_sqft:1500,project_type:'Villa',owner_name:'Green Homes',owner_contact:'9884024654',price:6900000,visit_date:'2026-12-16',image_url:'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde',video_url:'https://www.youtube.com/watch?v=Scxs7L0vhZ4',status:'Available',owner_id:3,created_at:'2026-12-11T10:48:57Z'},
    {id:4,property_code:'PR_1004',title:'OMR Commercial Space',listing_type:'Commercial',location:'Sholinganallur',facing:'South-East',available_units:0,area_length:50,area_breadth:80,area_sqft:4000,project_type:'Commercial',owner_name:'Metro Properties',owner_contact:'9840022002',price:24500000,visit_date:'2026-12-17',image_url:'https://images.unsplash.com/photo-1497366754035-f200968a6e72',video_url:'https://www.youtube.com/watch?v=Scxs7L0vhZ4',status:'Available',owner_id:1,created_at:'2026-12-11T10:42:05Z'}
  ],
  inspections:[
    {id:1,property_name:'Lake View Residency',inspector:'Suresh B',inspection_date:'2026-11-29',condition:'Good',status:'Completed',notes:'Ready for customer visits',owner_id:1},
    {id:2,property_name:'Greenwood Villas',inspector:'Anu K',inspection_date:'2026-12-01',condition:'Excellent',status:'Scheduled',notes:'Builder handover inspection',owner_id:2}
  ],
  visits:[
    {id:1,customer_name:'Dinesh',phone:'9597868207',property_name:'Kumaran Theatre Backside',property_type:'Apartment',price:6700000,added_by:'Asha',manager_name:'Maya Nair',team_leader:'Testing Team Leader',telecaller:'Asha',status:'Scheduled',feedback:'Tomorrow cab back',followup_date:'2026-12-10',executive_remarks:'-',visit_date:'2026-12-10',owner_id:1},
    {id:2,customer_name:'Rajan',phone:'9841987438',property_name:'Kumaran Theatre Backside',property_type:'Apartment',price:6700000,added_by:'Asha',manager_name:'Maya Nair',team_leader:'Testing Team Leader',telecaller:'Asha',status:'Completed',feedback:'Saturday call back site visit',followup_date:'2026-12-13',executive_remarks:'Visit completed',visit_date:'2026-12-13',owner_id:2},
    {id:3,customer_name:'Nisha Rao',phone:'9840213507',property_name:'Urban Nest',property_type:'Apartment',price:4800000,added_by:'Asina MT',manager_name:'Maya Nair',team_leader:'Testing Team Leader',telecaller:'Asina MT',status:'No Show',feedback:'Customer did not attend',followup_date:'2026-12-14',executive_remarks:'Reschedule',visit_date:'2026-12-14',owner_id:3}
  ],
  bookings:[
    {id:1,booking_code:'BK-1001',customer_name:'Prakash',phone:'9500190019',property_name:'Avenue',property_type:'Plot',price:5815000,added_by:'Asina MT',manager_name:'Maya Nair',team_leader:'Testing Team Leader',telecaller:'Asina MT',status:'Booked',feedback:'Shared details pon 5000',followup_date:'2026-12-02',executive_remarks:'-',amount:250000,booking_date:'2026-11-20',owner_id:2},
    {id:2,booking_code:'BK-1002',customer_name:'Priya Menon',phone:'9840010204',property_name:'Lake View Residency',property_type:'Apartment',price:7200000,added_by:'Asha',manager_name:'Maya Nair',team_leader:'Testing Team Leader',telecaller:'Asha',status:'Registered',feedback:'Documents collected',followup_date:'2026-12-05',executive_remarks:'Registration ready',amount:175000,booking_date:'2026-11-22',owner_id:1},
    {id:3,booking_code:'BK-1003',customer_name:'Arun Kumar',phone:'9840010201',property_name:'Palm County',property_type:'Plot',price:6500000,added_by:'Asha',manager_name:'Maya Nair',team_leader:'Testing Team Leader',telecaller:'Asha',status:'Pending',feedback:'Payment follow-up',followup_date:'2026-12-06',executive_remarks:'-',amount:100000,booking_date:'2026-11-25',owner_id:1}
  ],
  media:[
    {id:1,media_code:'MED-001',title:'Lake View Walkthrough',media_type:'Property Walkthrough',shoot_date:'2026-11-20',upload_date:'2026-11-22',ig_reels:'https://instagram.com/',fb_reels:'https://facebook.com/',yt_shorts:'https://youtube.com/',yt_full:'https://youtube.com/',fb_full:'https://facebook.com/',status:'Published',remarks:'All platforms live'},
    {id:2,media_code:'MED-002',title:'Greenwood Site Progress',media_type:'Site Progress',shoot_date:'2026-11-24',upload_date:'2026-11-26',ig_reels:'https://instagram.com/',fb_reels:'https://facebook.com/',yt_shorts:'https://youtube.com/',yt_full:'https://youtube.com/',fb_full:'',status:'Published',remarks:'FB full pending'},
    {id:3,media_code:'MED-003',title:'Palm County Promo',media_type:'Promotional Reel',shoot_date:'2026-11-28',upload_date:'',ig_reels:'',fb_reels:'',yt_shorts:'',yt_full:'',fb_full:'',status:'Draft',remarks:'Editing in progress'}
  ],
  followups:[
    {id:1,customer_name:'Arun Kumar',phone:'9840010201',property_name:'Palm County',property_type:'Plot',price:6500000,added_by:'Asha',manager_name:'Maya Nair',team_leader:'Testing Team Leader',telecaller:'Asha',feedback:'Discuss site visit',followup_date:'2026-12-12',followup_status:'Pending',executive_remarks:'Call before noon',priority:'High',status:'Pending',owner_id:1},
    {id:2,customer_name:'Vijay Shah',phone:'9840010203',property_name:'Greenwood Villas',property_type:'Villa',price:12500000,added_by:'Asha',manager_name:'Maya Nair',team_leader:'Testing Team Leader',telecaller:'Asha',feedback:'Share revised quotation',followup_date:'2026-12-12',followup_status:'Details shared',executive_remarks:'WhatsApp quotation',priority:'High',status:'Pending',owner_id:2},
    {id:3,customer_name:'Priya Menon',phone:'9840010204',property_name:'Lake View Residency',property_type:'Apartment',price:7200000,added_by:'Asha',manager_name:'Maya Nair',team_leader:'Testing Team Leader',telecaller:'Asha',feedback:'Registration documents',followup_date:'2026-12-02',executive_remarks:'Completed',priority:'Medium',status:'Completed',owner_id:1}
  ],
  builders:[
    {id:201,builder_id:'AGPBD0054/01-09-2026',name:'RAMKI',email:'ramki@vsbproperties.com',phone:'8807171285',company_name:'VSB PROPERTIES',property_count:0,followup_date:'2026-10-05',remarks:'-',status:'Active'},
    {id:202,builder_id:'AGPBD0053/29-08-2026',name:'ABINESH',email:'abinesh@viphousing.com',phone:'7305401438',company_name:'VIP HOUSING',property_count:0,followup_date:'2026-09-02',remarks:'-',status:'Active'},
    {id:203,builder_id:'AGPBD0052/29-08-2026',name:'EDWIN',email:'edwin@arproperties.com',phone:'9965243138',company_name:'AR PROPERTIES',property_count:0,followup_date:'2026-09-04',remarks:'NEXT WEEK FOLLOW UP',status:'Active'},
    {id:204,builder_id:'AGPBD0051/26-08-2026',name:'SATHISH',email:'sathish@unitconstruction.com',phone:'9786809249',company_name:'UNIT CONSTRUCTION',property_count:0,followup_date:'2026-08-26',remarks:'TODAY PROMOTION SHOOT',status:'Active'},
    {id:205,builder_id:'AGPBD0050/25-08-2026',name:'KARTHIK',email:'karthik@greenhomes.com',phone:'9840011255',company_name:'GREEN HOMES',property_count:2,followup_date:'2026-08-30',remarks:'Share new inventory',status:'Active'}
  ],
  brokers:[
    {id:301,broker_id:'AGPBR0012',name:'SURESH KUMAR',email:'suresh@chennairealty.in',phone:'9840022001',company_name:'CHENNAI REALTY',property_count:3,followup_date:'2026-12-05',remarks:'Share OMR inventory',status:'Active'},
    {id:302,broker_id:'AGPBR0011',name:'PRIYA RAJ',email:'priya@metroproperties.in',phone:'9840022002',company_name:'METRO PROPERTIES',property_count:1,followup_date:'2026-12-08',remarks:'Customer site visit pending',status:'Active'},
    {id:303,broker_id:'AGPBR0010',name:'MOHAN DAS',email:'mohan@tamilhomes.in',phone:'9840022003',company_name:'TAMIL HOMES',property_count:2,followup_date:'2026-12-10',remarks:'Send revised price sheet',status:'Active'},
    {id:304,broker_id:'AGPBR0009',name:'KAVITHA S',email:'kavitha@southrealty.in',phone:'9840022004',company_name:'SOUTH REALTY',property_count:0,followup_date:'2026-12-12',remarks:'Introductory follow-up',status:'Active'}
  ],
  nearby_locations:[
    {id:401,name:'Perumbakkam',district:'Chennai',place_type:'Locality',pincode:'600100',status:'Active'},
    {id:402,name:'Sithalapakkam',district:'Chengalpattu',place_type:'Town',pincode:'600126',status:'Active'},
    {id:403,name:'Madipakkam',district:'Chennai',place_type:'Locality',pincode:'600091',status:'Active'},
    {id:404,name:'Adambakkam',district:'Chennai',place_type:'Locality',pincode:'600088',status:'Active'},
    {id:405,name:'Mappedu',district:'Tiruvallur',place_type:'Village',pincode:'631402',status:'Active'},
    {id:406,name:'Perumattanallur',district:'Chengalpattu',place_type:'Village',pincode:'603202',status:'Active'},
    {id:407,name:'Vengambakkam',district:'Chengalpattu',place_type:'Village',pincode:'600127',status:'Active'},
    {id:408,name:'Coimbatore',district:'Coimbatore',place_type:'City',pincode:'641001',status:'Active'},
    {id:409,name:'Madurai',district:'Madurai',place_type:'City',pincode:'625001',status:'Active'},
    {id:410,name:'Tiruchirappalli',district:'Tiruchirappalli',place_type:'City',pincode:'620001',status:'Active'},
    {id:411,name:'Salem',district:'Salem',place_type:'City',pincode:'636001',status:'Active'},
    {id:412,name:'Tirunelveli',district:'Tirunelveli',place_type:'City',pincode:'627001',status:'Active'}
  ],
  telecaller_statuses:[
    {id:501,status_id:'TEL-001',name:'New Enquiry',status:'Active'},
    {id:502,status_id:'TEL-002',name:'Call Not Answered',status:'Active'},
    {id:503,status_id:'TEL-003',name:'Call Back Requested',status:'Active'},
    {id:504,status_id:'TEL-004',name:'Interested',status:'Active'},
    {id:505,status_id:'TEL-005',name:'Not Interested',status:'Active'},
    {id:506,status_id:'TEL-006',name:'Site Visit Scheduled',status:'Active'},
    {id:507,status_id:'TEL-007',name:'Site Visit Completed',status:'Active'},
    {id:508,status_id:'TEL-008',name:'Price Discussion',status:'Active'},
    {id:509,status_id:'TEL-009',name:'Booking Follow-up',status:'Active'},
    {id:510,status_id:'TEL-010',name:'Registration Follow-up',status:'Active'}
  ],
  notification_logs:[
    {id:601,customer_name:'Rahul V',phone:'9003011009',channel:'WhatsApp',property_type:'Apartment',project_name:'Blue Horizon Apartments',project_type:'Apartment',project_location:'Medavakkam',sent_at:'2026-12-12T09:30:00Z',status:'Sent'},
    {id:602,customer_name:'Deepa R',phone:'9003011006',channel:'SMS',property_type:'Plot',project_name:'Jayanagar Premium Plot',project_type:'Plot',project_location:'Sithalapakkam Jayanagar',sent_at:'2026-12-12T10:15:00Z',status:'Sent'}
  ],
  master_items:[
    {id:101,category:'lead_via',name:'Website',code:'WEB',status:'Active',notes:'Organic website enquiry'},
    {id:102,category:'lead_via',name:'Facebook',code:'FB',status:'Active',notes:'Facebook campaigns'},
    {id:103,category:'lead_via',name:'Referral',code:'REF',status:'Active',notes:'Customer and partner referrals'},
    {id:104,category:'builders',name:'Ease Builders',code:'BLD-01',status:'Active',notes:'Primary builder partner'},
    {id:105,category:'builders',name:'South Homes',code:'BLD-02',status:'Active',notes:'Villa developments'},
    {id:106,category:'brokers',name:'Chennai Realty',code:'BRK-01',status:'Active',notes:'+91 98400 22001'},
    {id:107,category:'brokers',name:'Metro Properties',code:'BRK-02',status:'Active',notes:'+91 98400 22002'},
    {id:108,category:'nearby_location',name:'OMR IT Corridor',code:'LOC-01',status:'Active',notes:'12 minutes drive'},
    {id:109,category:'nearby_location',name:'Airport',code:'LOC-02',status:'Active',notes:'25 minutes drive'},
    {id:110,category:'telecaller_status',name:'Connected',code:'CALL-01',status:'Active',notes:'Customer answered'},
    {id:111,category:'telecaller_status',name:'Call Back',code:'CALL-02',status:'Active',notes:'Follow-up required'},
    {id:112,category:'amenities',name:'Gym/Fitness Center',status:'Active'},
    {id:113,category:'amenities',name:'Clubhouse',status:'Active'},
    {id:125,category:'amenities',name:'24/7 Security',status:'Active'},
    {id:126,category:'amenities',name:'Parking Garage',status:'Active'},
    {id:127,category:'amenities',name:'Playground',status:'Active'},
    {id:128,category:'amenities',name:'High-Speed Internet',status:'Active'},
    {id:129,category:'amenities',name:'Pet-Friendly Facilities',status:'Active'},
    {id:114,category:'zone',name:'Center',status:'Active'},
    {id:130,category:'zone',name:'North',status:'Active'},
    {id:131,category:'zone',name:'West',status:'Active'},
    {id:132,category:'zone',name:'East',status:'Active'},
    {id:133,category:'zone',name:'South',status:'Active'},
    {id:115,category:'facing',name:'South - West',status:'Active'},
    {id:116,category:'facing',name:'North - West',status:'Active'},
    {id:134,category:'facing',name:'South - East',status:'Active'},
    {id:135,category:'facing',name:'North - South',status:'Active'},
    {id:136,category:'facing',name:'North - East',status:'Active'},
    {id:137,category:'facing',name:'West',status:'Active'},
    {id:117,category:'districts',name:'Chennai',code:'CHN',status:'Active',notes:'Tamil Nadu'},
    {id:118,category:'districts',name:'Chengalpattu',code:'CGL',status:'Active',notes:'Tamil Nadu'},
    {id:119,category:'registrations',name:'Sale Deed',code:'REG-01',percentage:1,amount:0,status:'Active',notes:'Standard sale registration'},
    {id:120,category:'tax',name:'GST',code:'GST',percentage:5,amount:0,status:'Active',notes:'Applicable tax rate'},
    {id:121,category:'tax',name:'TDS',code:'TDS',percentage:1,amount:0,status:'Active',notes:'Property TDS'},
    {id:122,category:'stamp_duty',name:'Tamil Nadu Stamp Duty',code:'SD-TN',percentage:7,amount:0,status:'Active',notes:'State stamp duty'},
    {id:123,category:'social_media',name:'Facebook',code:'FACEBOOK',status:'Active',notes:'Lead generation channel'},
    {id:124,category:'social_media',name:'Instagram',code:'INSTAGRAM',status:'Active',notes:'Visual marketing channel'}
  ]
};

export function seedSnapshot() {
  return {
    organizationId,
    users: structuredClone(users),
    permissions: structuredClone(rolePermissions),
    records: structuredClone(records)
  };
}

function decorate(row) {
  const owner = users.find(user=>String(user.id)===String(row.owner_id));
  return { ...row, owner_name:row.owner_name||owner?.name||null, assigned_owner_name:owner?.name||null, organization_id:organizationId, created_at:row.created_at || new Date().toISOString() };
}

export const demoStore = {
  permissions() { return structuredClone(rolePermissions); },
  updatePermissions(updates) { for(const[role,permissions]of Object.entries(updates))rolePermissions[role]={...rolePermissions[role],...permissions};return this.permissions(); },
  authenticate(email,password) { return users.find(user=>user.email.toLowerCase()===String(email).toLowerCase()&&user.password===password&&user.is_active) || null; },
  user(id) { return users.find(user=>String(user.id)===String(id)) || null; },
  users() { return users.map(({password,...user})=>user); },
  createUser(payload) { const user={id:Math.max(...users.map(row=>row.id))+1,organization_id:organizationId,is_active:true,...payload,email:String(payload.email).toLowerCase()};users.push(user);const{password,...safe}=user;return safe; },
  updateUser(id,payload) { const user=users.find(row=>String(row.id)===String(id));if(!user)return null;for(const[field,value]of Object.entries(payload)){if(value!==undefined&&value!=='')user[field]=field==='email'?String(value).toLowerCase():value}const{password,...safe}=user;return safe; },
  removeUser(id) { const index=users.findIndex(row=>String(row.id)===String(id));if(index<0)return false;users.splice(index,1);return true; },
  list(resource,search='') { const query=search.toLowerCase(); return (records[resource]||[]).filter(row=>!query||JSON.stringify(row).toLowerCase().includes(query)).map(decorate); },
  create(resource,payload,userId) { const collection=records[resource]; const record={id:Date.now(),...payload}; if (['leads','contacts','accounts','deals','tasks'].includes(resource)&&!record.owner_id) record.owner_id=Number(userId); collection.push(record); return decorate(record); },
  update(resource,id,payload) { const collection=records[resource]; const record=collection.find(row=>String(row.id)===String(id)); if(!record)return null; Object.assign(record,payload); return decorate(record); },
  syncLeadFollowup(lead) { if(!lead?.followup_date)return null;const status=['No response','Details shared','DND'].includes(lead.status)?lead.status:'Pending';let followup=records.followups.find(row=>String(row.lead_id)===String(lead.id)&&!row.match_reason&&!['Completed','Cancelled'].includes(row.followup_status||row.status));const values={owner_id:lead.owner_id||null,customer_name:lead.name,property_name:lead.project_name||lead.manual_property_details||null,property_type:lead.property_type||null,price:Number(lead.price)||0,added_by:lead.added_by||null,manager_name:lead.manager_name||null,team_leader:lead.team_leader||null,telecaller:lead.telecaller||null,phone:lead.phone,feedback:lead.remark||'Customer enquiry follow-up',followup_date:lead.followup_date,executive_remarks:lead.executive_remarks||null,subject:'Customer enquiry follow-up',priority:'High',status:'Pending',followup_status:status,lead_id:lead.id,dnd:status==='DND'};if(followup)Object.assign(followup,values);else{followup={id:Date.now()+1,...values};records.followups.push(followup)}return decorate(followup); },
  remove(resource,id) { const collection=records[resource]; const index=collection.findIndex(row=>String(row.id)===String(id)); if(index<0)return false; collection.splice(index,1); return true; },
  dashboard() { const deals=records.deals.map(decorate);const current=new Date().toISOString().slice(0,10);const open=followup=>!['Completed','Cancelled'].includes(followup.followup_status||followup.status);const stage=lead=>lead.status==='Interested'?'interested':['Site Visit','Scheduled'].includes(lead.status)?'site_visit':['Customer Not Come','No Show'].includes(lead.status)?'no_show':['Site Visit Done','Completed'].includes(lead.status)?'visit_done':lead.status==='Not Interested'||lead.interest_status==='Not Interested'?'not_interested':'interested'; return { metrics:{leads:records.leads.length,pipeline:deals.filter(d=>!d.stage.startsWith('Closed')).reduce((sum,d)=>sum+Number(d.value),0),won:deals.filter(d=>d.stage==='Closed Won').reduce((sum,d)=>sum+Number(d.value),0),openTasks:records.tasks.filter(t=>!t.completed).length,properties:records.properties.filter(p=>p.status==='Available').length,interested:records.leads.filter(l=>stage(l)==='interested').length,notInterested:records.leads.filter(l=>stage(l)==='not_interested').length,siteVisits:records.leads.filter(l=>stage(l)==='site_visit').length,visitDone:records.leads.filter(l=>stage(l)==='visit_done').length,bookings:records.bookings.filter(b=>b.status==='Booked').length,registrations:records.bookings.filter(b=>b.status==='Registered').length,todayFollowups:records.followups.filter(f=>f.followup_date===current&&open(f)).length,pendingFollowups:records.followups.filter(f=>f.followup_date&&f.followup_date!==current&&open(f)).length,partnerFollowups:[...records.builders,...records.brokers].filter(row=>row.followup_date).length},recentDeals:deals.slice(0,5) }; }
};
