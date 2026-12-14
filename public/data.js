export const PEOPLE = {
  ngozi: { name: 'Ngozi Eze', role: 'Portfolio Coordinator', hours: '08:00 to 17:00', tone: 'ngozi' },
  femi: { name: 'Femi Ajayi', role: 'Remote Support Operator', hours: '08:00 to 17:00', tone: 'femi' },
  kemi: { name: 'Kemi Lawal', role: 'Remote Support Operator', hours: '17:00 to 23:00', tone: 'kemi' },
};

export const BRIEFING = {
  from: 'ngozi',
  when: 'Tuesday 07:45 WAT',
  body: 'Good morning. You’re on Pepperpot Home, Halden Rowe and Ireti MFB today. Femi is on days with you, and Kemi takes over at 17:00. Huddle is at 08:15, 15 minutes, and system and security checks take another 15. Read the client profiles and the Playbook before you start. Press Continue to log each part of your shift. Logged entries can’t be edited. Have a good shift.',
};

export const NOTICES = {
  start: 'Starting your shift uses one of your three attempts.',
  reset: 'Reset clears this shift’s entries and restarts it from 08:00. Each attempt can be reset once.',
  logout: 'Logging out ends this shift and logs your latest entries. It uses this attempt.',
  submit: 'This signs you off and closes your shift.',
  taken: 'Your shift is open on another device. This screen has stopped saving.',
  mismatch: 'That name and email belong to different people on Asopo Desk. Check both and sign in again.',
  used_up: 'You have used all three attempts.',
  invalid_identity: 'Enter your full name and a complete email address.',
  offline: 'Waiting for signal',
};

export const CLIENTS = {
  A: {
    name: 'Pepperpot Home Ltd', short: 'Pepperpot Home', place: 'Lagos', logo: 'pepperpot-logo.svg', mark: 'pepperpot-mark.svg',
    rows: [
      ['Contacts and decision makers', 'Chidi Okafor, Head of Operations. Sets priorities and approves refunds.'],
      ['Scope and limits', 'Order, delivery and return enquiries. Daily order report. Daily close report. No price changes or cancellations.'],
      ['Approved channels', 'Email and the WhatsApp Business line. Pepperpot staffs its own hotline and logs calls to its helpdesk.'],
      ['Calendar and time zone', 'Monday to Friday, 08:00 to 18:00 WAT'],
      ['Service targets and clocks', 'First response within 2 business hours. Resolution within 2 business days. Waiting statuses do not pause the clock.'],
      ['Measures', 'First reply target: counts cases with a first reply, and cases past the target with none. On time completion: deliverables due by the cut off that were finished by their due time. One carried forward to a new date still counts as due.'],
      ['Case rules', 'One case per customer issue. Repeat contacts are recorded against the open case.'],
      ['Approvals', 'Authorized: acknowledge, update, check orders and courier status. Approval required: refunds and replacements, prepared by you and approved by Chidi Okafor. Restricted: price changes and cancellations.'],
      ['Escalation contacts', 'Chidi Okafor. Seun Ogunleye, Technical Lead, for site faults.'],
      ['Reports', 'Daily close: cut off 16:30 WAT, sent by 17:00 WAT, five sections, ages in business days from receipt. Figures come from Pepperpot’s system at the cut off.'],
      ['Information rules', 'Customer names, phone numbers and addresses stay in Pepperpot’s helpdesk.'],
      ['Continuity plan', 'Femi Ajayi by day. Kemi Lawal in the evening.'],
    ],
  },
  B: {
    name: 'Halden Rowe Advisory LLP', short: 'Halden Rowe', place: 'London', logo: 'halden-rowe-logo.svg', mark: 'halden-rowe-mark.svg',
    rows: [
      ['Contacts and decision makers', 'Clara Hart, Managing Partner'],
      ['Scope and limits', 'Board and meeting packs, supplier tracker, CRM upkeep'],
      ['Approved channels', 'Email only'],
      ['Calendar and time zone', 'Monday to Friday, 09:00 to 17:30 London time. London is on GMT, one hour behind WAT.'],
      ['Service targets and clocks', 'Acknowledge email within 4 business hours.'],
      ['Case rules', 'Every request is logged in Halden Rowe’s task list.'],
      ['Approvals', 'Authorized: tracker and CRM updates, drafting. Approval required: meeting packs, reviewed and approved by Clara Hart before release.'],
      ['Escalation contacts', 'Clara Hart'],
      ['Reports', 'Weekly update on Fridays'],
      ['Information rules', 'Board papers stay in Halden Rowe’s shared drive.'],
      ['Continuity plan', 'Femi Ajayi by day. Kemi Lawal in the evening.'],
    ],
  },
  C: {
    name: 'Ireti Microfinance Bank Ltd', short: 'Ireti MFB', place: 'Ibadan', logo: 'ireti-logo.svg', mark: 'ireti-mark.svg',
    rows: [
      ['Contacts and decision makers', 'Funmi Adebayo, Head of Customer Experience. Owns the service and approves customer update wording.'],
      ['Scope and limits', 'Complaints and enquiries from app and branch customers'],
      ['Approved channels', 'Email and in app chat'],
      ['Calendar and time zone', 'Monday to Friday, 08:00 to 17:00 WAT'],
      ['Service targets and clocks', 'Contract: acknowledge complaints within 48 hours, resolve within 5 business days. CBN Consumer Protection Regulations: acknowledge complaints within 24 hours.'],
      ['Case rules', 'One case per customer complaint. A shared failure is one incident with the cases linked to it.'],
      ['Approvals', 'Authorized: acknowledge, open cases, check records, refer. Restricted: changes to account details, reversals and refunds.'],
      ['Escalation contacts', 'Tunde Bakare, IT Operations Lead, for system faults: accepts within 1 hour. Payments Operations, for failed transfer traces: accepts within 2 hours. Account Services, for account changes: accepts within 2 hours.'],
      ['Reports', 'Daily close at 16:30 WAT'],
      ['Information rules', 'Never ask for or record PINs, passwords or one time passcodes.'],
      ['Continuity plan', 'Femi Ajayi by day. Kemi Lawal in the evening.'],
    ],
  },
};

export const PLAYBOOK = {
  title: 'Asopo Playbook: day shift',
  rules: [
    ['Shift', '08:00 to 17:00 WAT, with 60 minutes of breaks.'],
    ['Internal work today', 'Team huddle, 15 minutes. System and security checks, 15 minutes.'],
    ['Unplanned work over the last 30 days', '35 to 45 minutes a day.'],
    ['Contingency', 'Held for unplanned work. It is used before any planned work moves.'],
    ['Offline limit', '30 minutes. Past it, the Portfolio Coordinator reassigns your clock critical work.'],
    ['Trade offs between clients', 'Ngozi Eze decides. She is also the escalation manager.'],
    ['Escalations', 'Each one is accepted, or visible to the escalation manager. The case stays with you until it is accepted.'],
    ['Cover', 'Femi Ajayi by day. Kemi Lawal, 17:00 to 23:00 WAT.'],
    ['Portfolio register', 'Client code, reference, work type, priority, class of service, owner, status, target, next action, blocker. Customer details stay in each client’s own system.'],
    ['Call backs and offline notes', 'They go on the original case in the client’s system.'],
    ['Client reports', 'Each client sees only its own figures and events.'],
  ],
};
