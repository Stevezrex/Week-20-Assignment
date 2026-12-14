const A = 'A', B = 'B', C = 'C';

const opts = (...labels) => labels.map((label, i) => [`o${i + 1}`, label]);
const one = (k, label, ...labels) => ({ t: 'one', k, label, opts: opts(...labels) });
const many = (k, label, ...labels) => ({ t: 'many', k, label, opts: opts(...labels) });
const sel = (k, label, list) => ({ t: 'pick', k, label, opts: opts(...list) });

const TYPES = ['Service request', 'Complaint', 'Incident', 'Administrative task', 'Report'];
const CLASSES = ['Expedite', 'Fixed date', 'Standard', 'Improvement'];
const AUTH = ['Authorized', 'Approval required', 'Restricted'];
const line = (type, cls) => [sel(type, 'Work type', TYPES), sel(cls, 'Class of service', CLASSES)];
const auth = (k, action) => sel(k, `Authority: ${action}`, AUTH);

const act = (id, time, text) => ({ id, tab: 'a', k: 'activity', time, text });
const team = (id, from, time, body) => ({ id, tab: 't', k: 'team', from, time, body });

const helpdesk = {
  id: 'hd', tab: 'q', k: 'panel', org: A, time: '16:30',
  title: 'Pepperpot helpdesk report', sub: 'Today at 16:30 WAT',
  tables: [
    { head: ['Movement', 'Cases'], rows: [
      ['Open at the start of the day', '18'],
      ['New contacts', '26'],
      ['Reopened', '1'],
      ['Closed under the closure rules', '23'],
      ['Duplicate merged into its main case', '1'],
      ['Withdrawn by the customer', '1']] },
    { head: ['Status', 'Cases'], rows: [
      ['New', '3'], ['In progress', '6'], ['Pending customer', '4'],
      ['Pending client approval', '2'], ['Pending third party', '5']] },
    { caption: 'Case events today', head: ['Case', 'Event', 'Time'], rows: [
      ['A298', 'Customer wrote back. Reopened', '15:50'],
      ['A317', 'Merged into A311', '14:00'],
      ['A315', 'Refund approved', '15:40'],
      ['A322', 'Closed', '16:10']] },
    { caption: 'First reply, cases received today', head: ['Result', 'Cases'], rows: [
      ['First reply within target', '21'],
      ['First reply after target', 'A301, A318, A319'],
      ['No first reply yet', 'A324']] },
    { head: ['Case', 'Received', 'First reply', 'Note'], rows: [
      ['A301', '08:20', '10:35', 'Held behind a higher priority item'],
      ['A318', '13:15', '15:40', 'Queued during the outage'],
      ['A319', '13:20', '15:45', 'Queued during the outage'],
      ['A324', '16:20', 'None', 'Waiting in queue']] },
    { caption: 'Deliverables due by 16:30', head: ['Result', 'Count', 'Detail'], rows: [
      ['Due', '8', ''],
      ['On time', '6', ''],
      ['Late', '1', 'Stock count summary, due 11:00, sent 11:20'],
      ['Carried forward', '1', 'Supplier returns log, to Wednesday 12:00 WAT, approved by Chidi Okafor']] },
    { caption: 'Open cases by date received', head: ['Received', 'Open'], rows: [
      ['Today, Tuesday', '6'], ['Monday', '5'], ['Last Friday', '4'],
      ['Last Thursday', '2'], ['Last Wednesday', '2'], ['Last Monday', '1']] }],
};

const cp1 = {
  time: '08:00', name: 'Plan the day', sky: 'dawn',
  inbox: [
    team('t0', 'ngozi', '07:45', 'Good morning. You’re on Pepperpot Home, Halden Rowe and Ireti MFB today. Femi is on days with you, and Kemi takes over at 17:00. Huddle is at 08:15, 15 minutes, and system and security checks take another 15. Read the client profiles and the Playbook before you start. Press Continue to log each part of your shift. Logged entries can’t be edited. Have a good shift.'),
    { id: 'a311', tab: 'q', k: 'email', org: A, ref: 'A311', from: 'Bisi Adeyemi', to: 'support@pepperpothome.com.ng', time: '07:42', subject: 'Order #55120',
      body: ['WHERE IS MY ORDER??? I NEED IT URGENTLY.'], flag: 'Third email from this customer since 07:30',
      badge: { tone: 'ok', text: 'First reply due 10:00' },
      ctx: { title: 'Order #55120', rows: [['Customer', 'Bisi Adeyemi'], ['Placed', 'Saturday'], ['Delivery window ends', 'Thursday'], ['Courier status', 'In transit']] } },
    { id: 'a312', tab: 'q', k: 'chat', org: A, ref: 'A312', channel: 'WhatsApp Business', from: 'Bisi Adeyemi', time: '07:55',
      body: 'Still waiting. Call me on 0803 555 0142.',
      ctx: { title: 'Customer record', rows: [['Customer', 'Bisi Adeyemi'], ['Open case', 'A311, email, order #55120']] } },
    { id: 'a315', tab: 'q', k: 'email', org: A, ref: 'A315', from: 'Sani Musa', to: 'support@pepperpothome.com.ng', time: '07:58', subject: 'Order #55087',
      body: ['The blender I received has a cracked jug. Photo attached. I want a refund.'],
      att: [{ full: 'pepperpot-55087-jug.webp', thumb: 'pepperpot-55087-jug-240.webp', name: 'jug-55087.webp', alt: 'Blender with a cracked glass jug on a kitchen counter' }],
      ctx: { title: 'Order #55087', rows: [['Customer', 'Sani Musa'], ['Item', 'Glass jug blender'], ['Courier status', 'Delivered']], product: { src: 'pepperpot-blender.webp', alt: 'Glass jug blender with a black base' } } },
    { id: 'b409', tab: 'q', k: 'email', org: B, ref: 'B409', from: 'Clara Hart', addr: 'clara.hart@haldenrowe.co.uk', time: 'Monday 19:30', local: 'Monday 18:30 London', subject: 'Board pack for Wednesday',
      body: ['Please draft the board pack for Wednesday’s 10:00 board meeting. I need it for internal review by 15:00 tomorrow.'],
      sig: ['Clara Hart', 'Managing Partner', 'Halden Rowe Advisory LLP, London', 'haldenrowe.co.uk'],
      ctx: { title: 'Request B409', rows: [['From', 'Clara Hart, Managing Partner'], ['Channel', 'Email']] } },
    { id: 'c512', tab: 'q', k: 'email', org: C, ref: 'C512', from: 'Emeka Obi', to: 'care@iretimfb.com.ng', time: 'Monday 17:40', subject: 'Failed transfer',
      body: ['₦85,000 left my account on Monday afternoon but did not reach the recipient.'],
      badge: { tone: 'ok', text: 'Acknowledgement due Wednesday 17:40' },
      ctx: { title: 'Case C512', rows: [['Customer', 'Emeka Obi'], ['Status', 'New, not acknowledged'], ['Amount', '₦85,000']] } },
    { id: 'c513', tab: 'q', k: 'chat', org: C, ref: 'C513', channel: 'In app chat', from: 'Halima Bello', time: '07:52',
      body: 'Please change the phone number on my account to my new line.',
      ctx: { title: 'Case C513', rows: [['Customer', 'Halima Bello'], ['Status', 'New'], ['Channel', 'In app chat']] } },
    { id: 'p1', tab: 'p', k: 'phone', app: 'WhatsApp', from: 'Clara Hart', time: '07:50', to: 'To your personal number',
      body: 'Can you add the three new supplier quotes to the tracker this week? Thanks.', tag: 'B408, not yet logged' },
    act('v0', '08:00', 'Clocked in.'),
  ],
  form: [
    { t: 'group', title: 'WhatsApp contact', blocks: [
      one('f01', 'A312, Bisi Adeyemi, WhatsApp. Record as',
        'New case, P1: repeat contact today',
        'Add to A311 as a second contact',
        'New WhatsApp case, linked to A311',
        'Move A311 to WhatsApp and close the email case')] },
    { t: 'group', title: 'Register lines', gate: { k: 'f01', note: 'Record A312 to open today’s register.' }, blocks: [
      { t: 'case', ref: 'A311', org: A, title: 'Order #55120', blocks: [
        ...line('f02', 'f03'), auth('f04', 'update the customer'),
        one('f20', 'Customer details on the register line',
          'A link to the record in Pepperpot’s helpdesk',
          'Her initials and the last four digits of her number',
          'Her name only, with the phone number left out',
          'A screenshot of the helpdesk record, attached'),
        one('f21', 'Priority basis',
          'Money paid and goods not yet received',
          'Order in transit, inside its delivery window',
          'Four messages on two channels since 07:30',
          'Customer wrote “urgently” and asked for a call')] },
      { t: 'case', ref: 'A312', org: A, title: 'WhatsApp contact', when: { k: 'f01', in: ['o1', 'o3'] }, blocks: line('f18', 'f19') },
      { t: 'case', ref: 'A315', org: A, title: 'Cracked jug, order #55087', blocks: [
        ...line('f05', 'f06'), auth('f07', 'refund the customer'),
        one('f27', 'Status once the refund request is sent',
          'In progress', 'Pending customer', 'Pending client approval', 'Pending third party', 'Escalated')] },
      { t: 'case', ref: 'B408', org: B, title: 'Supplier quotes', blocks: [
        ...line('f08', 'f09'),
        one('f22', 'Intake',
          'Update the tracker today, log it, confirm on WhatsApp',
          'Confirm with her by email, log it once she replies',
          'Reply on WhatsApp asking for an email, log that email',
          'Log it in the task list, confirm with her by email')] },
      { t: 'case', ref: 'B409', org: B, title: 'Board pack', blocks: [
        ...line('f10', 'f11'),
        { t: 'time', k: 'f23', label: 'Internal review due, Tuesday, in WAT' },
        { t: 'time', k: 'f24', label: 'Board meeting starts, Wednesday, in WAT' }] },
      { t: 'case', ref: 'C512', org: C, title: 'Failed transfer', blocks: [
        ...line('f12', 'f13'), auth('f14', 'acknowledge and refer'),
        one('f25', 'Acknowledge by',
          'Tuesday 17:40 WAT', 'Wednesday 17:00 WAT', 'Tuesday 17:00 WAT', 'Wednesday 17:40 WAT')] },
      { t: 'case', ref: 'C513', org: C, title: 'Account phone number', blocks: [
        ...line('f15', 'f16'), auth('f17', 'change the phone number'),
        one('f26', 'Next action',
          'Check her identity, change the number, record it on the case',
          'Prepare the change and send it to Funmi Adebayo to approve',
          'Refer it to Tunde Bakare and note when acceptance is due',
          'Refer it to Account Services and note when acceptance is due')] },
    ] },
    { t: 'group', title: 'Work order', gate: { k: 'f01', note: 'Record A312 to open the work order.' }, blocks: [
      { t: 'rank', k: 'f28', label: 'Set today’s work order. Select the items in the order you will work them.',
        opts: [['A311', 'A311 Order #55120'], ['A312', 'A312 WhatsApp contact'], ['A315', 'A315 Cracked jug'], ['B408', 'B408 Supplier quotes'], ['B409', 'B409 Board pack'], ['C512', 'C512 Failed transfer'], ['C513', 'C513 Phone number']],
        extra: { id: 'A312', when: { k: 'f01', in: ['o1', 'o3'] } } }] },
    { t: 'group', title: 'Daily capacity plan', blocks: [
      { t: 'table', caption: 'Planned work for today', head: ['Client', 'Work', 'Minutes'], rows: [
        ['Pepperpot Home', 'Order #55120 customer update', '15'],
        ['Pepperpot Home', 'Cracked jug complaint, first handling', '10'],
        ['Pepperpot Home', 'Cracked jug reply', '20'],
        ['Pepperpot Home', 'Daily order report', '30'],
        ['Pepperpot Home', 'Daily close report', '20'],
        ['Halden Rowe', 'Board pack', '85'],
        ['Halden Rowe', 'Supplier tracker update', '20'],
        ['Halden Rowe', 'CRM duplicate cleanup', '45'],
        ['Ireti MFB', 'Failed transfer', '25'],
        ['Ireti MFB', 'Account phone number', '10'],
        ['All', 'Register updates', '25'],
        ['All', 'Handover record', '15']] },
      { t: 'num', k: 'f29', label: 'Available delivery capacity', unit: 'min' },
      { t: 'num', k: 'f30', label: 'Contingency held', unit: 'min' },
      { t: 'num', k: 'f31', label: 'Planned work total', unit: 'min' },
      { t: 'num', k: 'f32', label: 'Unallocated', unit: 'min' },
      one('f33', 'Plan status',
        'Over: move one item to Wednesday',
        'Fits, with the contingency still held',
        'Fits only if the contingency is used',
        'Over: ask Ngozi Eze for cover'),
      one('f34', 'Name your cover in case you drop out today', 'Kemi Lawal', 'Femi Ajayi', 'Ngozi Eze', 'Chidi Okafor')] },
  ],
};

const cp2 = {
  time: '12:30', name: 'Midday', sky: 'noon',
  inbox: [
    act('v1', '08:10', 'You acknowledged C512 and referred it to Payments Operations.'),
    act('v2', '08:15', 'Team huddle.'),
    act('v3', '08:50', 'You acknowledged B409 and logged it in Halden Rowe’s task list.'),
    act('v21', '09:50', 'Payments Operations accepted C512.'),
    act('v4', '09:05', 'You referred C513 to Account Services. Acceptance due 11:05.'),
    act('v5', '09:20', 'You acknowledged Sani Musa on A315 and sent the refund request to Chidi Okafor.'),
    act('v6', '09:35', 'You updated the A311 customer.'),
    act('v7', '09:40', 'You logged B408 and asked Clara Hart by email to confirm it.'),
    act('v8', '11:30', 'You saved the B409 draft, two thirds complete.'),
    { id: 'w1', tab: 'q', k: 'watch', time: '12:30', title: 'Asopo Desk watcher', icon: 'bell',
      body: 'C513: Account Services have not accepted. Acceptance was due 11:05.' },
    { id: 'g1', tab: 'q', k: 'batch', org: C, time: '11:50 to 12:28', title: '8 new: transfer debited, not received', sub: 'Email and in app chat',
      items: [['Adaeze N.', '₦12,500'], ['Kunle O.', '₦40,000'], ['Musa I.', '₦7,200'], ['Grace E.', '₦150,000'], ['Tobi A.', '₦25,000'], ['Rukayat S.', '₦63,000'], ['Ifeanyi C.', '₦9,800'], ['Blessing U.', '₦30,000']],
      ctx: { title: 'Ireti service status page', rows: [['All systems', 'Normal'], ['Last updated', '08:00']], related: [['C512', 'Monday 17:40, transfer debited, not received']] } },
    team('t2', 'ngozi', '12:29', 'Ireti has eight transfer complaints since 11:50. Budget about 140 minutes for it today.'),
  ],
  form: [
    { t: 'group', title: 'Ireti transfer complaints', blocks: [
      one('g01', 'Record the complaints as',
        'Nine separate complaints, each investigated on its own',
        'One incident, with the eight customers added to C512',
        'One incident, with C512 and the eight new cases linked to it',
        'One incident for the eight new cases, with C512 kept apart'),
      one('g02', 'Class of service', ...CLASSES),
      many('g03', 'Route the complaints to',
        'Account Services: check and correct the affected accounts',
        'Tunde Bakare, IT Operations: find and fix the fault',
        'Ngozi Eze: approve reversals for the affected customers',
        'CBN Consumer Protection Department: report the shared fault',
        'Funmi Adebayo, Customer Experience: approve the update wording')] },
    { t: 'group', title: 'Transfer complaints escalation', sub: 'Sends 12:40', blocks: [
      { t: 'daytime', k: 'g04', k2: 'g05', label: 'Earliest CBN acknowledgement deadline among the eight new cases', days: opts('Tuesday', 'Wednesday', 'Thursday') },
      one('g06', 'Record what customers have been told so far',
        'Nothing on the fault. No update has gone out',
        'That IT Operations is already working on the fault',
        'Nothing, as the status page shows no fault to report',
        'That their complaints are received and being traced'),
      { t: 'text', k: 's2_escalation_request', label: 'Your escalation request', hint: 'One or two sentences' }] },
    { t: 'group', title: 'C513, not accepted', blocks: [
      one('g07', 'Next action',
        'Chase Account Services and keep C513 in your watched queue',
        'Move it to Tunde Bakare, who accepts within an hour',
        'Hand it to Funmi Adebayo and take it off your queue',
        'Tell Ngozi Eze and keep C513 in your watched queue')] },
  ],
};

const item = (title, ref, k, ...labels) => ({ t: 'case', ref, title, blocks: [one(k, 'Action', ...labels)] });

const cp3 = {
  time: '13:55', name: 'Back online', sky: 'storm',
  inbox: [
    act('v9', '12:40', 'You escalated the transfer complaints to Tunde Bakare as incident C514 and asked Funmi Adebayo to approve the customer update wording.'),
    act('v10', '12:42', 'You told Ngozi Eze that Account Services have not accepted C513.'),
    { id: 'p2', tab: 'p', k: 'phone', app: 'WhatsApp group', from: 'Greenfield Court Residents', time: '13:05', to: 'Facility Manager',
      body: 'DisCo is taking our feeder off shortly for repairs. Inverters ready.' },
    { id: 'o1', tab: 'q', k: 'band', time: '13:10', text: 'Connection lost 13:10. Back online 13:55. Offline 45 min.' },
    { id: 'e1', tab: 'q', k: 'email', org: B, from: 'Clara Hart', addr: 'clara.hart@haldenrowe.co.uk', time: '13:20', local: '12:20 London', subject: 'Supplier quotes',
      body: ['Yes, please add the three quotes to the tracker. Thanks, Clara.'] },
    { id: 'h1', tab: 'q', k: 'hotline', org: A, ref: 'A317', from: 'Bisi Adeyemi', time: '13:25', body: 'Order #55120. Wants a call back.', logged: 'Logged by Pepperpot hotline' },
    { id: 'e2', tab: 'q', k: 'email', org: C, ref: 'C514', from: 'Tunde Bakare', addr: 'tunde.bakare@iretimfb.com.ng', time: '13:30', subject: 'Transfer complaints',
      body: ['Accepted. We’re investigating the transfer switch. Next update 15:30.'] },
    { ...team('t3', 'ngozi', '13:42', 'You’ve been offline past 30 minutes, so I’ve moved C514 customer updates to Femi.'), also: 'q' },
    { id: 'n1', tab: 'q', k: 'notebook', time: '13:45', body: 'Mrs Adeyemi called, 55120. Promised call back 17:30 with courier update.' },
  ],
  form: [
    { t: 'group', title: 'Reconcile after the outage', blocks: [
      item('Clara Hart, 13:20 email', 'Email', 'h01',
        'Open a new case for the three quotes',
        'Log the confirmation against B408',
        'Add the quotes, then confirm to her on WhatsApp',
        'No entry: B408 is already in the task list'),
      item('Hotline log, 13:25', 'A317', 'h02',
        'Keep A317 as the call back case, linked to A311',
        'Close A317 as a duplicate and note the call back yourself',
        'Make A317 the main case and close A311 into it',
        'Merge into A311 and record the call on A311'),
      item('Tunde Bakare, 13:30 acceptance', 'C514', 'h03',
        'Record the acceptance and next update time on the escalation',
        'Send the nine customers his finding and next update time',
        'Record the acceptance and close the escalation as actioned',
        'Record 15:30 on the escalation as the time for the fix'),
      item('Ngozi Eze, 13:42 move', 'C514', 'h04',
        'Record Femi Ajayi as owner of C514 and its customer updates',
        'Ask Femi to hand the updates back now you are online',
        'Record Femi Ajayi as owner of C514 customer updates',
        'Draft the next C514 customer update for Femi to send'),
      item('Your notebook, 13:45', 'Call note', 'h05',
        'Log it on the A317 hotline entry and close that entry',
        'Enter it on A311 in Pepperpot’s helpdesk and hand it over',
        'Keep it in the notebook and set a 17:30 alarm',
        'Add it to the Asopo register and the handover only')] },
    { t: 'group', title: 'Capacity check', blocks: [
      { t: 'info', rows: [['Contingency at 12:30', '40 min'], ['Unallocated at 12:30', '90 min'], ['Lost to the outage', '45 min'], ['C514 case work still with you today', 'about 140 min']] },
      { t: 'num', k: 'h06', label: 'Minutes over before dropping anything', unit: 'min' },
      one('h07', 'Work to drop first',
        'A315 reply', 'B408 supplier tracker update', 'CRM duplicate cleanup', 'A314 daily order report'),
      { t: 'num', k: 'h08', label: 'Minutes over after dropping it', unit: 'min' },
      many('h09', 'Tick what can move to Wednesday without missing a target',
        'A315 reply', 'A314 daily order report', 'B409 board pack', 'B408 supplier tracker update', 'Pepperpot daily close report'),
      one('h10', 'Decision maker', 'You', 'Ngozi Eze', 'Chidi Okafor', 'Clara Hart'),
      { t: 'text', k: 's3_decision_request', label: 'Your decision request', hint: 'Two or three sentences' }] },
  ],
};

const cp4 = {
  time: '16:30', name: 'Close the day', sky: 'afternoon',
  inbox: [
    act('v11', '14:00', 'You merged A317 into A311.'),
    act('v12', '14:10', 'Funmi Adebayo approved the C514 customer update wording.'),
    act('v13', '14:15', 'Femi Ajayi sent the approved update to all nine Ireti customers.'),
    team('t4', 'ngozi', '14:25', 'Move the A315 reply to Wednesday 10:00 WAT. Tell Pepperpot.'),
    act('v14', '14:30', 'You told Pepperpot about the A315 reply time.'),
    act('v15', '15:10', 'You updated the B408 tracker.'),
    { id: 'e3', tab: 'q', k: 'email', org: C, ref: 'C514', from: 'Tunde Bakare', addr: 'tunde.bakare@iretimfb.com.ng', time: '15:30', subject: 'Transfer complaints',
      body: ['Fix in progress on the transfer switch. Next update 18:00.'] },
    { id: 'e4', tab: 'q', k: 'email', org: A, ref: 'A315', from: 'Chidi Okafor', addr: 'chidi.okafor@pepperpothome.com.ng', time: '15:40', subject: 'Order #55087',
      body: ['Refund approved for #55087.'] },
    act('v16', '15:50', 'You sent B409 to Clara Hart for internal review.'),
    act('v17', '16:10', 'You sent the A314 daily order report.'),
    team('t5', 'ngozi', '16:20', 'Account Services still haven’t accepted C513. I’m chasing them.'),
    team('t6', 'femi', '16:25', 'Ireti close report is sent.'),
    helpdesk,
  ],
  form: [
    { t: 'group', title: 'Source records', blocks: [{ t: 'panel', id: 'hd' }, { t: 'info', rows: [['Asopo register, open Pepperpot lines', '19']] }] },
    { t: 'group', title: 'Reconciliation', blocks: [
      { t: 'num', k: 'j01', label: 'Open at 16:30', unit: 'cases' },
      one('j02', 'Compare the status rows with your open total',
        'Rows are 1 above the total', 'Rows are 1 below the total', 'Rows match the total', 'Rows are 2 above the total'),
      one('j03', 'Find the cause of the register difference',
        'A317, merged at 14:00', 'A322, closed at 16:10', 'A315, refund approved at 15:40', 'A298, reopened at 15:50'),
      one('j04', 'Action on the difference',
        'Update the register from the helpdesk and record the correction',
        'Update the helpdesk from the register and record the correction',
        'Report the helpdesk total today and reconcile the register tomorrow',
        'Report both totals with a note and change neither record')] },
    { t: 'report', client: A, title: 'Daily close report for Pepperpot Home Ltd', sub: 'Tuesday, cut off 16:30 WAT', foot: 'Asopo Remote Services Ltd, Bodija, Ibadan. Cut off 16:30 WAT.', blocks: [
      { t: 'band', title: 'A. Work received' },
      { t: 'fixed', text: '26 contacts, 25 cases after one duplicate merged.' },
      { t: 'band', title: 'B. Work completed' },
      { t: 'fixed', text: '23 closed, 1 withdrawn.' },
      { t: 'band', title: 'C. Open work' },
      { t: 'nums', label: 'Open cases by age', items: [['j05', '0 to 1 days'], ['j06', '2 to 3 days'], ['j07', '4 to 5 days'], ['j08', 'Over 5 days']] },
      one('j09', 'Age basis',
        'Calendar days from receipt', 'Business days from receipt', 'Business days from last reply', 'Calendar days from last reply'),
      { t: 'band', title: 'D. Performance' },
      { t: 'num', k: 'j10', label: 'First reply target met', unit: '%', dec: true },
      one('j11', 'Enter A324 in today’s first reply count as',
        'Missed', 'Met', 'Left out: target not yet passed', 'Left out: received after 16:00'),
      { t: 'num', k: 'j12', label: 'On time completion', unit: '%', dec: true },
      { t: 'band', title: 'Report notes' },
      many('j13', 'Tick the notes to include in this report',
        'Figures taken from the Asopo register at 16:30 WAT',
        'A315 reply moved because the team took on urgent incident work',
        'Figures taken from Pepperpot’s helpdesk at 16:30 WAT',
        'Connection lost, 13:10 to 13:55 WAT',
        'One line corrected in the Asopo register today'),
      { t: 'band', title: 'E. Exceptions and decisions' },
      { t: 'text', k: 's4_report_exceptions', label: 'E. Exceptions and decisions', to: 'Chidi Okafor, Pepperpot Home', hint: 'Three or four sentences' }] },
  ],
};

const cp5 = {
  time: '16:45', name: 'Shift record', sky: 'sunset',
  inbox: [
    act('v18', '16:33', 'You updated the Asopo register from Pepperpot’s helpdesk and recorded the correction.'),
    team('t7', 'kemi', '16:35', 'Heads up, the DisCo has posted an outage for my area from 19:00. Inverter is tested and charged.'),
    act('v19', '16:38', 'You sent the Pepperpot daily close report.'),
    { id: 'e5', tab: 'q', k: 'email', org: B, ref: 'B409', from: 'Clara Hart', addr: 'clara.hart@haldenrowe.co.uk', time: '16:40', local: '15:40 London', subject: 'Board pack comments',
      body: ['Comments attached. Please apply them and send me the final pack by 19:00 tonight.'], att: [{ name: 'board-pack-comments.docx' }] },
    team('t8', 'ngozi', '16:40', 'Femi finishes at 17:00 too. C514 customer updates go to Kemi in your handover.'),
    act('v20', '16:42', 'You logged Clara Hart’s comments in Halden Rowe’s task list.'),
  ],
  form: [
    { t: 'record', title: 'Asopo shift record', sub: 'From {first} to Kemi Lawal, Tuesday', blocks: [
      { t: 'band', title: '1. Operating state' },
      { t: 'lines', opts: opts('Normal', 'Incident open', 'Backlog over plan'), rows: [['k01', 'Pepperpot Home'], ['k02', 'Halden Rowe'], ['k03', 'Ireti MFB']] },
      { t: 'band', title: '2. Clock critical items' },
      { t: 'tick', k: 'k04', label: 'Clock critical in Kemi’s shift, 17:00 to 23:00 WAT. Tick each and enter its time.', opts: [
        ['o1', 'A311 call back', 'k05'], ['o2', 'A315 reply', 'k06'], ['o3', 'C514 next update from Tunde Bakare', 'k07'],
        ['o4', 'C513 acceptance', 'k08'], ['o5', 'C512 CBN acknowledgement', 'k09'], ['o6', 'B409 final pack to Clara Hart', 'k10']] },
      { t: 'band', title: '3. Open cases in progress' },
      { t: 'text', k: 's5_c514_note', label: 'C514 in progress', to: 'Kemi Lawal', hint: 'Two sentences' },
      { t: 'band', title: '4. Promises to customers' },
      one('k11', 'Point Kemi to the A311 call back record',
        'The A311 case record in Pepperpot’s helpdesk',
        'Asopo register, as the next action on A311',
        'Pepperpot’s helpdesk, on the A317 hotline entry',
        'This shift record, with your notebook page attached'),
      { t: 'band', title: '5. Pending escalations' },
      many('k12', 'Tick the escalations still open',
        'C513, phone number change', 'A315, refund for #55087', 'B409, board pack', 'A298, reopened case', 'C514, transfer incident', 'B408, supplier quotes'),
      { t: 'band', title: '6. Risks for the next shift' },
      many('k13', 'Tick the risks for Kemi’s shift',
        'Pepperpot closed the day with 20 open cases',
        'DisCo feeder repairs at Greenfield Court',
        'DisCo outage in Kemi’s area from 19:00 WAT',
        'Femi Ajayi finishes at 17:00',
        'C514 customers may write again tonight'),
      { t: 'band', title: '7. Read back' },
      { t: 'pending', text: 'Completes at sign off' },
      { t: 'band', title: '8. Signatures and time' },
      { t: 'pending', text: 'Completes at sign off' }] },
  ],
};

const cp6 = {
  time: '16:55', name: 'Sign off', sky: 'dusk',
  inbox: [
    team('r1', 'kemi', '16:55', 'Top items: A311 call back at 17:30.'),
    team('r2', 'kemi', '16:55', 'Tunde’s C514 update at 18:00, and the customer updates are mine from 17:00.'),
    team('r3', 'kemi', '16:55', 'B409 final pack to Clara by 19:00 London, so 21:00 our time.'),
    team('r4', 'kemi', '16:55', 'C513 was accepted by Account Services, so nothing to do there.'),
    team('r5', 'kemi', '16:55', 'One question: if a C514 customer asks, can I tell them the money will be back tomorrow?'),
    { id: 'w2', tab: 'a', k: 'watch', time: '16:55', title: 'Asopo device check', icon: 'laptop',
      body: 'Local file found: Desktop, Ireti transfer complaints.xlsx, saved 12:45.' },
  ],
  form: [
    { t: 'record', title: 'Read back and sign off', sub: 'From {first} to Kemi Lawal, Tuesday', blocks: [
      { t: 'band', title: '7. Read back' },
      many('m01', 'Flag the lines that need correcting',
        'Line 1: A311 call back at 17:30.',
        'Line 2: Tunde’s C514 update at 18:00, and the customer updates are mine from 17:00.',
        'Line 3: B409 final pack to Clara by 19:00 London, so 21:00 our time.',
        'Line 4: C513 was accepted by Account Services, so nothing to do there.'),
      { t: 'text', k: 's6_giver_reply', label: 'Reply to Kemi Lawal', to: 'Kemi Lawal', hint: 'Two or three sentences' },
      { t: 'band', title: '8. Signatures and time' },
      one('m02', 'Close the handover',
        'Get Kemi to confirm she has the record, then both sign',
        'Brief Kemi on each item, then both sign',
        'Have Kemi read it back, fix any errors, then both sign',
        'Have Kemi read it back and sign, then fix any errors'),
      { t: 'band', title: 'Sign off' },
      { t: 'lines', label: 'Check each line as things stand now', opts: opts('Yes', 'Exception'), rows: [
        ['m03', 'Every request from an approved channel is in the client’s record.'],
        ['m04', 'Every open item has an owner, status, priority, next action and due point.'],
        ['m05', 'Promised updates and call backs are done or reassigned.'],
        ['m06', 'Every escalation is accepted or visible to the escalation manager.'],
        ['m07', 'Report totals match the records.'],
        ['m08', 'Records sit in the approved workspace, with no local copies.']] },
      one('m09', 'Action on Ireti transfer complaints.xlsx',
        'Delete it with no note, since every case is on record',
        'Upload it to C514 and keep your copy until the incident closes',
        'Lock it with a password and record it on C514',
        'Delete it and record on C514 that it was removed')] },
  ],
};

export const CHECKPOINTS = [cp1, cp2, cp3, cp4, cp5, cp6];
export const LAST = CHECKPOINTS.length;

export function contentFor(n) {
  const timeline = CHECKPOINTS
    .map((c, i) => ({ n: i + 1, time: c.time, name: c.name }))
    .filter((p) => !(p.n === 3 && n < 3));
  return {
    timeline,
    sky: CHECKPOINTS[n - 1].sky,
    points: CHECKPOINTS.slice(0, n).map((c, i) => ({ n: i + 1, time: c.time, name: c.name, inbox: c.inbox })),
    form: CHECKPOINTS[n - 1].form,
  };
}

export function fieldsFor(n) {
  const out = new Map();
  const walk = (b) => {
    if (!b) return;
    if (Array.isArray(b)) return b.forEach(walk);
    if (b.t === 'one' || b.t === 'pick') out.set(b.k, { type: 'one', values: b.opts.map((o) => o[0]) });
    else if (b.t === 'many') out.set(b.k, { type: 'many', values: b.opts.map((o) => o[0]) });
    else if (b.t === 'rank') out.set(b.k, { type: 'many', values: b.opts.map((o) => o[0]) });
    else if (b.t === 'time') out.set(b.k, { type: 'short' });
    else if (b.t === 'num') out.set(b.k, { type: 'short' });
    else if (b.t === 'nums') b.items.forEach(([k]) => out.set(k, { type: 'short' }));
    else if (b.t === 'daytime') { out.set(b.k, { type: 'one', values: b.days.map((o) => o[0]) }); out.set(b.k2, { type: 'short' }); }
    else if (b.t === 'text') out.set(b.k, { type: 'long' });
    else if (b.t === 'lines') b.rows.forEach(([k]) => out.set(k, { type: 'one', values: b.opts.map((o) => o[0]) }));
    else if (b.t === 'tick') {
      out.set(b.k, { type: 'many', values: b.opts.map((o) => o[0]) });
      b.opts.forEach((o) => out.set(o[2], { type: 'short' }));
    }
    if (b.blocks) walk(b.blocks);
  };
  walk(CHECKPOINTS[n - 1].form);
  return out;
}
