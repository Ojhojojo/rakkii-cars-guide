<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

type RoleId =
  | 'all'
  | 'sales_advisor'
  | 'purchaser'
  | 'job_controller'
  | 'technician'
  | 'general_manager'
  | 'owner'
  | 'bdo'

interface RoleMeta {
  id: Exclude<RoleId, 'all'>
  label: string
  short: string
  color: string
  hubs: string
  sidebar: string
  canDo: string[]
  restricted: string[]
  tabs: Record<TabKey, TabAccess>
}

type TabKey =
  | 'overview'
  | 'estimate'
  | 'insurance'
  | 'jo'
  | 'canvass'
  | 'parts_buy'
  | 'pay'
  | 'release'
  | 'files'

type TabAccess = 'own' | 'view' | 'hidden'

interface WorkflowStage {
  id: string
  step: number
  title: string
  statusBadge: string
  lane: 'main' | 'parts'
  primaryRoles: Exclude<RoleId, 'all'>[]
  stepInRoles: Exclude<RoleId, 'all'>[]
  summary: string
  whatHappens: string[]
  gates: string[]
  overrideRule: string
  nextHint: string
}

interface DefaultSettingItem {
  id: string
  group: string
  name: string
  whatItDoes: string
  recommended: string
  needsInput?: boolean
  placeholder?: string
}

interface SignOffDecision {
  choice: 'keep' | 'change'
  note: string
}

const STORAGE_KEY = 'rakkii.guide.walkthrough.signoff.v1'

const TAB_COLUMNS: { key: TabKey; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'estimate', label: 'Estimate' },
  { key: 'insurance', label: 'Insurance' },
  { key: 'jo', label: 'JO' },
  { key: 'canvass', label: 'Canvass' },
  { key: 'parts_buy', label: 'Parts buy' },
  { key: 'pay', label: 'Pay' },
  { key: 'release', label: 'Release' },
  { key: 'files', label: 'Files' }
]

const ROLES: RoleMeta[] = [
  {
    id: 'owner',
    label: 'Owner',
    short: 'Owner',
    color: '#00A8E8',
    hubs: 'Workshop, Sales, Finance, HR, Admin, Me',
    sidebar: 'Full access across all hubs including Shop Settings, Team, Job P&L, and Month Close.',
    canDo: [
      'Full job lifecycle, pricing, inline Unit cost & Unit sell edits, Canvass approval, and vehicle release',
      'Confirm/reject payment proofs, record payments, issue/void billings & credit notes, approve/pay outside agent fees',
      'Override any hard gate (Start-work documents, Parts arrival, QC photos, Release / Margin / Estimate fee) with an audit reason',
      'Manage Shop Settings, Team roles, master Parts catalog, Payroll, P&L, and Month Close'
    ],
    restricted: ['Does not clock in or file leave (owner account)'],
    tabs: {
      overview: 'own',
      estimate: 'own',
      insurance: 'own',
      jo: 'own',
      canvass: 'own',
      parts_buy: 'own',
      pay: 'own',
      release: 'own',
      files: 'own'
    }
  },
  {
    id: 'general_manager',
    label: 'General Manager',
    short: 'GM',
    color: '#0060B0',
    hubs: 'Workshop, Sales, Finance, HR, Me',
    sidebar: 'Full day-to-day operations across Workshop, Sales, Finance, and HR.',
    canDo: [
      'Approve Canvass to buy parts, edit work-line Unit cost & Unit sell, and approve/pay outside agent fees',
      'Confirm/reject customer payment proofs, record payments, and handle credit release with open balance',
      'Override hard gates (Start-work docs, Parts arrival, QC photos, handover signature) with a logged reason',
      'Manage master Parts catalog, HR directory/payroll/leave, and void billings or release contractor bonds (when enabled in Settings)'
    ],
    restricted: [
      'Admin hub (Shop Settings & Team setup)',
      'Job P&L, Month Close, and Demo toggle (Owner only)'
    ],
    tabs: {
      overview: 'own',
      estimate: 'own',
      insurance: 'own',
      jo: 'own',
      canvass: 'own',
      parts_buy: 'own',
      pay: 'own',
      release: 'own',
      files: 'own'
    }
  },
  {
    id: 'sales_advisor',
    label: 'Sales Advisor',
    short: 'Sales',
    color: '#0E7490',
    hubs: 'Sales, Workshop, Me',
    sidebar:
      'Sales: My pipeline, My commission, Monitoring, Agent fees, Insurance. Workshop: Shop board, + New job, Customer activity, Calendar, Job history, Customers, Forms.',
    canDo: [
      'Create jobs in Ops (auto-assigned to themselves across every channel, including Website; anonymous bookings from the public website start unassigned) and manage their own inquiries and estimates',
      'Add unpriced needed parts on Estimate & Canvass (+ Add part for canvass) and send to Partsman / Purchaser',
      'View supplier quotes on Canvass and Unit cost on Estimate read-only (Owner-locked rule to base customer sell prices on cost)',
      'Post customer billing statements, upload customer payment proofs for Owner/GM confirmation, request outside agent fee payouts, and release own paid jobs once QC & Parts pass'
    ],
    restricted: [
      'JO tab (hidden — cannot assign technicians, run bay checklists, or approve QC)',
      'Parts & Inventory hub, Parts buy tab, entering/editing supplier quotes or Unit cost',
      'Recording direct payments, credit release with open balance, other reps’ jobs, Finance, and HR'
    ],
    tabs: {
      overview: 'own',
      estimate: 'own',
      insurance: 'own',
      jo: 'hidden',
      canvass: 'view',
      parts_buy: 'hidden',
      pay: 'own',
      release: 'own',
      files: 'own'
    }
  },
  {
    id: 'purchaser',
    label: 'Partsman / Purchaser',
    short: 'Purchaser',
    color: '#7C3AED',
    hubs: 'Workshop (Parts & Inventory), Me',
    sidebar: 'Parts & Inventory (catalog view, Restock POs, stock Receive), Quick Search, and Me.',
    canDo: [
      'Gather supplier quotes on Canvass (Suppliers A–D), choose winning supplier, and click Submit for approval',
      'Receive Parts ready to order alerts and manage Parts buy tab (order tracking, upload supplier receipt, Mark arrived)',
      'Create & receive shop Restock POs and receive inventory stock'
    ],
    restricted: [
      'Shop board, Customers, New job, Estimate/Sell prices, Job margins, LOA pesos, Pay, Release, and JO tabs',
      'Master Part catalog edits / manual stock adjustments (Owner/GM only)',
      'Canvass approval (Owner/GM only) and Cash / Pay supplier fund release'
    ],
    tabs: {
      overview: 'hidden',
      estimate: 'hidden',
      insurance: 'hidden',
      jo: 'hidden',
      canvass: 'own',
      parts_buy: 'own',
      pay: 'hidden',
      release: 'hidden',
      files: 'hidden'
    }
  },
  {
    id: 'job_controller',
    label: 'Job Controller',
    short: 'JC',
    color: '#D97706',
    hubs: 'Workshop, Me',
    sidebar: 'Dashboard, Shop board, Calendar, Job history, Backjobs, Contractor jobs, Forms.',
    canDo: [
      'Assign technicians on the JO tab, schedule bay dates, manage work checklists, contractors (scope), and backjobs',
      'Start work (including Cash settlement / no LOA on Insurance jobs), add mid-repair extra work lines on Estimate, and check read-only Parts arrival status on Overview & JO',
      'Review QC photos, flag QC rework (Back to shop), approve QC once photos + parts arrive, and release paid vehicles'
    ],
    restricted: [
      'Customers, Customer activity, Parts & Inventory, Canvass tab, Parts buy tab, and Pay tab (all hidden)',
      'Creating new jobs, billing/payments, contractor payouts, Finance, Sales, HR, and gate overrides'
    ],
    tabs: {
      overview: 'own',
      estimate: 'own',
      insurance: 'own',
      jo: 'own',
      canvass: 'hidden',
      parts_buy: 'hidden',
      pay: 'hidden',
      release: 'own',
      files: 'own'
    }
  },
  {
    id: 'technician',
    label: 'Technician',
    short: 'Tech',
    color: '#059669',
    hubs: 'Workshop (Shop board), Me',
    sidebar: 'Shop board (assigned & open jobs), Calendar, Job history, Forms, and Me (Clock, Payslip, Leave).',
    canDo: [
      'View assigned jobs on JO & Files tabs, tick work checklists, log surrendered parts with photos, and see read-only Parts status (no pesos)',
      'Move assigned jobs to Waiting for parts, Back to shop, or Send to QC, and upload the 4 QC photos'
    ],
    restricted: [
      'All money, Estimate, Sell/Cost/Margin figures, LOA pesos, Pay, Release, Canvass, Parts buy, Customers, Finance, Sales, and HR',
      'Approving QC (must be Job Controller, General Manager, or Owner) and editing unassigned jobs'
    ],
    tabs: {
      overview: 'hidden',
      estimate: 'hidden',
      insurance: 'hidden',
      jo: 'own',
      canvass: 'hidden',
      parts_buy: 'hidden',
      pay: 'hidden',
      release: 'hidden',
      files: 'own'
    }
  },
  {
    id: 'bdo',
    label: 'Business Development Officer',
    short: 'BDO',
    color: '#475569',
    hubs: 'Workshop, Sales, Finance (limited), Me',
    sidebar:
      'Workshop: Shop board (read-only), Calendar, Job history, Customers, Insurers. Sales: Pipeline, Monitoring. Finance: Who owes us, Blanket POs.',
    canDo: [
      'Manage the Insurers directory and billing rules, and set up / track Blanket POs and Receivables (Who owes us)',
      'Monitor Sales pipeline, shop board, and job history read-only'
    ],
    restricted: [
      'Creating or editing jobs, Canvass, Parts & Inventory, Cash/Expenses/Payables, billing/recording payments, and HR'
    ],
    tabs: {
      overview: 'view',
      estimate: 'view',
      insurance: 'view',
      jo: 'view',
      canvass: 'hidden',
      parts_buy: 'hidden',
      pay: 'view',
      release: 'hidden',
      files: 'view'
    }
  }
]

const STAGES: WorkflowStage[] = [
  {
    id: 'intake',
    step: 1,
    title: 'New Job & Intake',
    statusBadge: 'Booked / Inquiry',
    lane: 'main',
    primaryRoles: ['sales_advisor'],
    stepInRoles: ['general_manager', 'owner'],
    summary: 'Customer and vehicle are logged; Sales Advisor is automatically assigned on every channel.',
    whatHappens: [
      'Sales Advisor (or GM/Owner) opens + New job and picks Private, Insurance, Corporate, Government, or Bidding.',
      'When a Sales Advisor creates a job in Ops, they are auto-assigned across every channel (including Website) as advisor & commission owner and can attach an outside referral agent; anonymous bookings from the public website start unassigned.',
      'If parts need sourcing, ticking Needs parts canvass opens the Canvass and Parts buy tabs immediately.'
    ],
    gates: ['Insurance jobs require selecting an Insurer before creation.'],
    overrideRule: 'No override needed — straightforward intake.',
    nextHint: 'Add work lines on Estimate (or request unpriced parts for Canvass).'
  },
  {
    id: 'canvass',
    step: 2,
    title: 'Parts Canvass',
    statusBadge: 'For canvass',
    lane: 'parts',
    primaryRoles: ['purchaser', 'owner', 'general_manager'],
    stepInRoles: ['sales_advisor'],
    summary: 'Purchaser gathers supplier quotes (A–D) and submits; Owner or General Manager approves to buy.',
    whatHappens: [
      'Sales Advisor adds needed parts without prices on Estimate or Canvass (+ Add part for canvass) and sends for canvass.',
      'Partsman / Purchaser gets notified, enters supplier quotes, picks the winner, and clicks Submit for approval.',
      'Owner or General Manager reviews prices and clicks Approve to buy parts (moves job to Quoted and updates part Unit costs on Estimate).',
      'On pre-LOA Insurance jobs only, Copy costs to estimate lets staff check margin before the LOA arrives without approving ordering.'
    ],
    gates: ['Only Owner or General Manager can approve canvass to buy parts.'],
    overrideRule: 'Owner / GM can unlock or trigger Round 2 Re-Canvass if supplier prices change or go stale.',
    nextHint: 'Sales Advisor sees supplier Unit costs read-only and sets customer sell prices.'
  },
  {
    id: 'quote_auth',
    step: 3,
    title: 'Estimate & Approval',
    statusBadge: 'Quoted → Authorized',
    lane: 'main',
    primaryRoles: ['sales_advisor'],
    stepInRoles: ['job_controller', 'general_manager', 'owner'],
    summary: 'Finalize customer estimate, collect approval / LOA / Blanket PO, and authorize work.',
    whatHappens: [
      'Sales Advisor sets sell prices on labor & canvassed parts, saves the estimate, and sends it to the customer.',
      'Customer approves online (or staff approves on file). Insurance jobs record LOA (or Job Controller / GM / Owner starts Cash settlement / no LOA directly from the Insurance tab).',
      'Corporate / Government jobs link a Blanket PO (clears both the PO amount and PO file gates) or record an approved PO.'
    ],
    gates: [
      'Start-work document gate: Sent/approved quote (or PDF), plus Insurance LOA, Corporate/Gov PO or Blanket PO, or Bidding Notice of Award.',
      'Gross margin floor check (defaults to Warn at 30%; can be set to Block).'
    ],
    overrideRule: 'Owner / General Manager can override start-work document or margin gates with a logged reason.',
    nextHint: 'Moving to Authorized or Under repair auto-creates Parts buy rows and notifies Purchaser.'
  },
  {
    id: 'parts_buy',
    step: 4,
    title: 'Auto Parts Buy & Arrival',
    statusBadge: 'Parts buy',
    lane: 'parts',
    primaryRoles: ['purchaser'],
    stepInRoles: ['general_manager', 'owner'],
    summary: 'Approved canvass parts auto-populate in Parts buy when authorized; Purchaser tracks delivery to Arrived.',
    whatHappens: [
      'Once Canvass is approved AND the job reaches Authorized or Under repair, the app auto-creates To pay rows in Parts buy and sends a Parts ready to order alert to Partsman / Purchaser.',
      'If shop setting requires funds release first, Owner/GM releases funds before delivery.',
      'Partsman / Purchaser uploads the supplier receipt and clicks Mark arrived. Read-only Parts status (zero pesos) updates live on Overview & JO for JC, Tech, and Sales.'
    ],
    gates: [
      'Hard gate on Approve QC and Release car: all canvassed/ordered parts must be Arrived (or Returned/cancelled).',
      'Existing shop catalog stock parts are automatically exempt.'
    ],
    overrideRule: 'Owner / General Manager can override the Parts arrival gate with a reason (e.g. customer supplied own part).',
    nextHint: 'Once parts arrive, bay work finishes cleanly and QC can be approved.'
  },
  {
    id: 'repair',
    step: 5,
    title: 'Bay Repair (JO)',
    statusBadge: 'Under repair',
    lane: 'main',
    primaryRoles: ['job_controller', 'technician'],
    stepInRoles: ['general_manager', 'owner'],
    summary: 'Job Controller assigns technicians and oversees the bay; Technicians execute checklists and send to QC.',
    whatHappens: [
      'Job Controller assigns Technicians on the JO tab, sets target dates, tracks contractors/backjobs, and adds any mid-repair extra scope on Estimate.',
      'Assigned Technicians follow work checklists, log surrendered old parts with photos, park in Waiting for parts if needed, and click Send to QC when done.'
    ],
    gates: ['Mandatory Quality check step — jobs cannot skip straight from Under repair to Ready for pickup.'],
    overrideRule: 'Job Controller, GM, or Owner can step in to move status on behalf of a technician.',
    nextHint: 'Upload the 4 QC photos and verify all parts arrived.'
  },
  {
    id: 'qc',
    step: 6,
    title: 'Quality Check (QC)',
    statusBadge: 'Quality check',
    lane: 'main',
    primaryRoles: ['job_controller', 'technician'],
    stepInRoles: ['general_manager', 'owner'],
    summary: '4 QC photos and all required parts must clear before moving to Ready for pickup.',
    whatHappens: [
      'Technician or Job Controller uploads the 4 required QC photos (Front, Rear, Left, Right).',
      'Job Controller (or GM / Owner) inspects the vehicle and either flags QC rework (Back to shop with reason) or clicks Approve QC.',
      'Approving QC moves the job to Ready for pickup, hides any prior rework alert, and emails the customer a direct zero-login /pay link with their pickup authorization letter (and printable billing statement once posted).'
    ],
    gates: [
      'Hard gate: 4 QC photos uploaded.',
      'Hard gate: All canvassed / ordered job parts marked Arrived.',
      'Only Job Controller, General Manager, or Owner can approve or fail QC.'
    ],
    overrideRule: 'Owner / General Manager can override QC photos or Parts arrival gate with a logged reason.',
    nextHint: 'Bill customer and confirm payment before releasing the car.'
  },
  {
    id: 'billing',
    step: 7,
    title: 'Billing & Payment',
    statusBadge: 'Ready · Pay',
    lane: 'main',
    primaryRoles: ['owner', 'general_manager', 'sales_advisor'],
    stepInRoles: [],
    summary: 'Post billing statement, collect payment (or proof), and confirm full settlement.',
    whatHappens: [
      'Sales Advisor (or Owner/GM) posts the Customer Billing Statement (non-BIR internal statement; BIR invoice no. linked separately when issued).',
      'Customer opens their zero-login /pay link to view/print the Billing Statement and pay; Sales Advisor can also upload payment proof for Owner/GM confirmation.',
      'Owner or General Manager confirms payment proof or records Cash/Card/GCash/Bank payment (Cash & Card receipt photo optional; records who received payment; stamps Date Paid automatically when balance reaches ₱0).'
    ],
    gates: [
      'Job Controller is locked out of billing and payment recording (Pay tab hidden).',
      'When Hold release until customer paid is On, full payment is required before standard release.'
    ],
    overrideRule: 'Credit release with an open balance is restricted to General Manager or Owner (Sales & JC are blocked).',
    nextHint: 'Once paid in full (or credit-released by GM/Owner), release the vehicle.'
  },
  {
    id: 'release',
    step: 8,
    title: 'Release & Done',
    statusBadge: 'Released → Done',
    lane: 'main',
    primaryRoles: ['job_controller', 'sales_advisor'],
    stepInRoles: ['general_manager', 'owner'],
    summary: 'Complete the release checklist, hand over keys, and close out financials & commissions.',
    whatHappens: [
      'Release checklist verifies: LOA on file (insurance), Job parts arrived, Customer bill posted, Payment settled (or GM/Owner credit release), and Customer handover signature.',
      'Job Controller or Sales Advisor (on own paid job) clicks Release car. Vehicle cannot release while on Temporary pull-out.',
      'Owner or General Manager collects any remaining insurer/corporate AR, approves any Outside Agent fee request, and marks the job Done.'
    ],
    gates: [
      'Hard gates: Parts arrived, LOA number on insurance jobs, Customer bill posted, Full payment (unless GM/Owner credit release), Handover signature.'
    ],
    overrideRule: 'Owner / General Manager can override handover signature or parts gate with a reason, and perform credit release.',
    nextHint: 'Job complete — commissions & agent fees become eligible per shop rules.'
  }
]

const DEFAULT_SETTINGS: DefaultSettingItem[] = [
  // Group 1: Job Start & Document Gates
  {
    id: 'insurance_require_loa',
    group: '1. Job Start & Document Gates',
    name: 'Insurance requires LOA before start',
    whatItDoes: 'Requires LOA number/amount & file before starting repair (unless marked Cash settlement / no LOA).',
    recommended: 'On (Recommended)'
  },
  {
    id: 'corporate_require_po',
    group: '1. Job Start & Document Gates',
    name: 'Corporate requires Approved PO or Blanket PO',
    whatItDoes: 'Blocks starting Corporate jobs until an approved PO or linked Blanket PO is on file.',
    recommended: 'On (Recommended)'
  },
  {
    id: 'gov_require_po',
    group: '1. Job Start & Document Gates',
    name: 'Government requires Approved PO or Blanket PO',
    whatItDoes: 'Blocks starting Government jobs until a PO or linked Blanket PO is recorded.',
    recommended: 'On (Recommended)'
  },
  {
    id: 'gov_require_bac',
    group: '1. Job Start & Document Gates',
    name: 'Government requires BAC resolution',
    whatItDoes: 'Optional extra hard gate requiring a BAC resolution file before starting Government jobs.',
    recommended: 'Off'
  },
  {
    id: 'bidding_require_award',
    group: '1. Job Start & Document Gates',
    name: 'Bidding requires Notice of Award',
    whatItDoes: 'Blocks starting Bidding jobs until the Notice of Award document is uploaded.',
    recommended: 'On (Recommended)'
  },
  {
    id: 'estimate_fee',
    group: '1. Job Start & Document Gates',
    name: 'Estimate fee & Insurance applicability',
    whatItDoes: 'Fee charged when issuing an estimate (set ₱0 to turn off). Fleet, Corporate, Government, Bidding, and Blanket PO jobs are always exempt.',
    recommended: '₱700 · Applies to Insurance: On'
  },

  // Group 2: Parts, Canvass & Quality Check
  {
    id: 'qc_photos',
    group: '2. Parts, Canvass & Quality Check',
    name: 'Required QC photos before Ready',
    whatItDoes: 'Number of QC photos (Front, Rear, Left, Right) required before Approve QC.',
    recommended: '4 photos'
  },
  {
    id: 'require_finance_release',
    group: '2. Parts, Canvass & Quality Check',
    name: 'Require Owner/GM fund release before Parts Arrived',
    whatItDoes: 'When On, Partsman / Purchaser cannot mark a part Arrived until Owner/GM clicks Release funds.',
    recommended: 'Off (faster receiving; turn On for strict cash control)'
  },
  {
    id: 'canvass_stale_days',
    group: '2. Parts, Canvass & Quality Check',
    name: 'Canvass re-canvass stale days',
    whatItDoes: 'Days after Round 1 canvass before prompting a post-LOA Re-Canvass check.',
    recommended: '10 days'
  },
  {
    id: 'supplier_terms',
    group: '2. Parts, Canvass & Quality Check',
    name: 'Default supplier payment term & due-soon warning',
    whatItDoes: 'Default term when ordering parts and how many days before due date Payables flags them.',
    recommended: 'COD (30 days for terms) · Warn 3 days before due'
  },
  {
    id: 'post_supplier_expenses',
    group: '2. Parts, Canvass & Quality Check',
    name: 'Auto-post supplier payments to Shop Expenses',
    whatItDoes: 'Recording a supplier payment automatically logs a Parts expense so P&L stays in sync.',
    recommended: 'On (Recommended)'
  },

  // Group 3: Billing, Deposits & Payment
  {
    id: 'default_tax_mode',
    group: '3. Billing, Deposits & Payment',
    name: 'Default Tax mode on new jobs',
    whatItDoes: 'Starting tax setting on + New job (can still be changed per job).',
    recommended: 'VAT'
  },
  {
    id: 'hold_customer_paid',
    group: '3. Billing, Deposits & Payment',
    name: 'Hold vehicle release until customer paid in full',
    whatItDoes: 'Blocks Sales Advisor & Job Controller from releasing unpaid vehicles (GM/Owner can still credit-release).',
    recommended: 'On (Recommended)'
  },
  {
    id: 'hold_insurer_paid',
    group: '3. Billing, Deposits & Payment',
    name: 'Hold vehicle release until insurer paid',
    whatItDoes: 'Normally Off so customers can pick up once participation is paid while insurer settles later.',
    recommended: 'Off'
  },
  {
    id: 'down_payment',
    group: '3. Billing, Deposits & Payment',
    name: 'Default Down payment % & blocking rule',
    whatItDoes: 'Deposit percent and blocking rule (None / Warn / Block before starting work) per non-insurance nature (Private, Corporate, Government, Bidding). Insurance jobs are always exempt.',
    recommended: '50% · Non-blocking (advisory) — can switch to Warn or Block'
  },
  {
    id: 'payment_terms_transmittal',
    group: '3. Billing, Deposits & Payment',
    name: 'Default Days to pay & Billing transmittal reminder',
    whatItDoes: 'Default credit term on billings and days before flagging an untransmitted billing.',
    recommended: '30 days · Warn after 2 days untransmitted'
  },
  {
    id: 'storage_fee',
    group: '3. Billing, Deposits & Payment',
    name: 'Storage grace days & daily storage rate (₱/day)',
    whatItDoes: 'Days after Ready for pickup before suggesting a daily storage fee.',
    recommended: '7 grace days · Daily rate: Not set yet',
    needsInput: true,
    placeholder: 'e.g. ₱500/day after 7 days (or leave off)'
  },

  // Group 4: Margin, Commissions & Outside Agent Fees
  {
    id: 'margin_floor',
    group: '4. Margin, Commissions & Outside Agent Fees',
    name: 'Minimum gross margin floor & action',
    whatItDoes: 'Checks estimate gross margin against your target floor.',
    recommended: '30% · Warn only (or switch to Block with Owner/GM override)'
  },
  {
    id: 'staff_commission',
    group: '4. Margin, Commissions & Outside Agent Fees',
    name: 'In-house Staff Commission rate & approval',
    whatItDoes: 'Paid to the staff member selected in “Commission goes to” once the customer pays in full (every channel earns unless excluded).',
    recommended: 'On · 5% on customer paid · Approval step: Off'
  },
  {
    id: 'agent_fee_default',
    group: '4. Margin, Commissions & Outside Agent Fees',
    name: 'Outside Agent Fee default rate & timing',
    whatItDoes: 'Separate from staff commission. Sales requests payout; Owner/GM approves & pays.',
    recommended: 'Enabled · Due on Release · Auto-post to Expenses: On · Default rate: None (per job)',
    needsInput: true,
    placeholder: 'e.g. Keep per-job, or set default % / ₱'
  },

  // Group 5: General Manager & Contractor Delegation
  {
    id: 'gm_void_billing',
    group: '5. General Manager & Contractor Delegation',
    name: 'General Manager may void billings & credit notes',
    whatItDoes: 'Lets General Manager void posted billings and issue/void credit notes without waiting on Owner.',
    recommended: 'On'
  },
  {
    id: 'gm_release_bond',
    group: '5. General Manager & Contractor Delegation',
    name: 'General Manager may release contractor bonds',
    whatItDoes: 'Lets General Manager pay out contractor retention bonds (Owner always can).',
    recommended: 'On'
  },
  {
    id: 'contractor_bond',
    group: '5. General Manager & Contractor Delegation',
    name: 'Default Contractor bond % & acknowledgement',
    whatItDoes: 'Default retention bond % on contractor lines and whether signed handover is required.',
    recommended: '5% bond · Signed acknowledgement: Off'
  },

  // Group 6: Shop Profile & Customer Alerts
  {
    id: 'shop_hours_reminders',
    group: '6. Shop Profile & Customer Alerts',
    name: 'Operating hours & PMS service reminders',
    whatItDoes: 'Displayed on public booking/portal and triggers optional 3/6/12-month PMS reminders after release.',
    recommended: 'Mon–Sat 8:00 AM – 6:00 PM (Sun Closed) · Reminders: On'
  },
  {
    id: 'portal_email_alerts',
    group: '6. Shop Profile & Customer Alerts',
    name: 'Email shop inbox on every customer portal action',
    whatItDoes: 'When On, emails shop inbox on every online approval/proof (in-app Customer Activity already tracks all).',
    recommended: 'Off (avoid inbox noise; use in-app bell & Customer Activity)'
  },
  {
    id: 'stale_inquiries',
    group: '6. Shop Profile & Customer Alerts',
    name: 'Stale inquiry warning & auto-close',
    whatItDoes: 'Flags idle inquiries on dashboard after X days; optionally auto-marks them Lost.',
    recommended: 'Warn at 30 days · Auto-close: Off'
  }
]

const selectedRole = ref<RoleId>('all')
const activeStageId = ref<string>('intake')
const accessView = ref<'matrix' | 'cards'>('matrix')
const decisions = ref<Record<string, SignOffDecision>>({})
const copyFeedback = ref('')

function defaultDecisions(): Record<string, SignOffDecision> {
  const map: Record<string, SignOffDecision> = {}
  for (const item of DEFAULT_SETTINGS) {
    map[item.id] = {
      choice: item.needsInput ? 'change' : 'keep',
      note: ''
    }
  }
  return map
}

decisions.value = defaultDecisions()

onMounted(() => {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved) {
      const parsed = JSON.parse(saved) as Record<string, SignOffDecision>
      decisions.value = { ...defaultDecisions(), ...parsed }
    }
  } catch {
    // Ignore storage errors in private browsing.
  }
})

function persistDecisions() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(decisions.value))
  } catch {
    // Ignore storage errors.
  }
}

function setChoice(id: string, choice: 'keep' | 'change') {
  decisions.value[id] = {
    choice,
    note: decisions.value[id]?.note ?? ''
  }
  persistDecisions()
}

function setNote(id: string, note: string) {
  decisions.value[id] = {
    choice: 'change',
    note
  }
  persistDecisions()
}

function resetSignOff() {
  decisions.value = defaultDecisions()
  persistDecisions()
  copyFeedback.value = 'Reset to recommended defaults.'
  setTimeout(() => (copyFeedback.value = ''), 2500)
}

const activeStage = computed(
  () => STAGES.find((s) => s.id === activeStageId.value) ?? STAGES[0]
)

const mainStages = computed(() => STAGES.filter((s) => s.lane === 'main'))
const partsStages = computed(() => STAGES.filter((s) => s.lane === 'parts'))

function stageMatchesRole(stage: WorkflowStage): boolean {
  if (selectedRole.value === 'all') return true
  if (selectedRole.value === 'bdo') return false
  return (
    stage.primaryRoles.includes(selectedRole.value) ||
    stage.stepInRoles.includes(selectedRole.value)
  )
}

function stageIsPrimaryForRole(stage: WorkflowStage): boolean {
  if (selectedRole.value === 'all' || selectedRole.value === 'bdo') return false
  return stage.primaryRoles.includes(selectedRole.value)
}

function roleLabel(id: Exclude<RoleId, 'all'>): string {
  return ROLES.find((r) => r.id === id)?.label ?? id
}

function roleColor(id: Exclude<RoleId, 'all'>): string {
  return ROLES.find((r) => r.id === id)?.color ?? '#0060B0'
}

const groupedSettings = computed(() => {
  const groups: { title: string; items: DefaultSettingItem[] }[] = []
  for (const item of DEFAULT_SETTINGS) {
    let grp = groups.find((g) => g.title === item.group)
    if (!grp) {
      grp = { title: item.group, items: [] }
      groups.push(grp)
    }
    grp.items.push(item)
  }
  return groups
})

const signOffStats = computed(() => {
  let kept = 0
  let changed = 0
  let pendingInput = 0
  for (const item of DEFAULT_SETTINGS) {
    const dec = decisions.value[item.id]
    if (!dec || dec.choice === 'keep') {
      kept++
    } else if (dec.note.trim()) {
      changed++
    } else {
      pendingInput++
    }
  }
  return { kept, changed, pendingInput, total: DEFAULT_SETTINGS.length }
})

function buildSummaryText(): string {
  const lines: string[] = [
    'RAKKII CARS — GO-LIVE DEFAULT SETTINGS SIGN-OFF',
    'Shop: Roosevelt Main',
    `Summary: ${signOffStats.value.kept} kept as default · ${signOffStats.value.changed} changes requested · ${signOffStats.value.pendingInput} still needing input`,
    ''
  ]

  const changes: string[] = []
  const pending: string[] = []
  const kept: string[] = []

  for (const item of DEFAULT_SETTINGS) {
    const dec = decisions.value[item.id]
    if (!dec || dec.choice === 'keep') {
      kept.push(`- ${item.name}: KEEP (${item.recommended})`)
    } else if (dec.note.trim()) {
      changes.push(`- ${item.name}: CHANGE → ${dec.note.trim()} (was: ${item.recommended})`)
    } else {
      pending.push(`- ${item.name}: NEEDS OWNER INPUT (${item.recommended})`)
    }
  }

  if (changes.length) {
    lines.push('REQUESTED CHANGES:')
    lines.push(...changes, '')
  }
  if (pending.length) {
    lines.push('STILL NEEDS INPUT:')
    lines.push(...pending, '')
  }
  lines.push('CONFIRMED DEFAULTS:')
  lines.push(...kept)
  return lines.join('\n')
}

async function copySummary() {
  const text = buildSummaryText()
  try {
    await window.navigator.clipboard.writeText(text)
    copyFeedback.value = 'Sign-off summary copied to clipboard!'
  } catch {
    copyFeedback.value = 'Unable to copy automatically — please use Print / Save PDF.'
  }
  setTimeout(() => (copyFeedback.value = ''), 3500)
}

function printGuide() {
  window.print()
}
</script>

<template>
  <div class="rk-wrap">
    <!-- Hero Header -->
    <header class="rk-hero">
      <div class="rk-hero-copy">
        <span class="rk-kicker">Rakkii Cars · Client Walkthrough &amp; Sign-Off</span>
        <h1>Job Workflow, Subrole Access &amp; Go-Live Defaults</h1>
        <p>
          A live, interactive overview of how every job moves through <strong>Rakkii Ops</strong>,
          which lanes each team member sees, and the pre-configured shop defaults we can turn on for
          <strong>Roosevelt Main</strong> so you don't have to set everything up from scratch.
        </p>
      </div>
      <div class="rk-hero-actions no-print">
        <button type="button" class="rk-btn rk-btn-primary" @click="copySummary">
          Copy sign-off summary
        </button>
        <button type="button" class="rk-btn rk-btn-outline" @click="printGuide">
          Print / Save PDF
        </button>
        <p v-if="copyFeedback" class="rk-toast" role="status">{{ copyFeedback }}</p>
      </div>
    </header>

    <!-- Jump links -->
    <nav class="rk-jump no-print" aria-label="Walkthrough sections">
      <a href="#workflow-graph">1. Job Workflow Graph</a>
      <a href="#role-access">2. Subrole Access Matrix</a>
      <a href="#default-settings">3. Pre-Filled Default Settings</a>
    </nav>

    <!-- SECTION 1: WORKFLOW GRAPH -->
    <section id="workflow-graph" class="rk-section">
      <div class="rk-section-head">
        <div>
          <span class="rk-step-tag">Section 1</span>
          <h2>End-to-End Job Workflow &amp; Role Handoffs</h2>
          <p class="rk-sub">
            Click a <strong>subrole</strong> to highlight only the steps they own or step into.
            Click any <strong>stage box</strong> to inspect its exact rules and hard gates.
          </p>
        </div>
      </div>

      <!-- Role Filter Pills -->
      <div class="rk-role-filters no-print" role="group" aria-label="Filter workflow by subrole">
        <button
          type="button"
          class="rk-pill"
          :class="{ active: selectedRole === 'all' }"
          @click="selectedRole = 'all'"
        >
          All roles
        </button>
        <button
          v-for="role in ROLES"
          :key="role.id"
          type="button"
          class="rk-pill"
          :class="{ active: selectedRole === role.id }"
          :style="selectedRole === role.id ? { background: role.color, borderColor: role.color, color: '#fff' } : {}"
          @click="selectedRole = role.id"
        >
          <span class="rk-dot" :style="{ background: selectedRole === role.id ? '#fff' : role.color }"></span>
          {{ role.label }}
        </button>
      </div>

      <p v-if="selectedRole === 'bdo'" class="rk-bdo-note">
        <strong>Business Development Officer</strong> monitors the shop board, pipeline, insurers,
        receivables, and Blanket POs read-only — they do not move job statuses in the repair workflow.
      </p>

      <!-- Visual Flowchart Board -->
      <div class="rk-graph-board">
        <!-- Main Repair Lane -->
        <div class="rk-lane">
          <div class="rk-lane-label">Main Job Flow (Intake → Repair → Release)</div>
          <div class="rk-nodes-row">
            <template v-for="(stage, idx) in mainStages" :key="stage.id">
              <button
                type="button"
                class="rk-node"
                :class="{
                  selected: activeStageId === stage.id,
                  dimmed: !stageMatchesRole(stage),
                  primaryMatch: stageIsPrimaryForRole(stage)
                }"
                @click="activeStageId = stage.id"
              >
                <div class="rk-node-top">
                  <span class="rk-node-num">{{ stage.step }}</span>
                  <span class="rk-node-status">{{ stage.statusBadge }}</span>
                </div>
                <div class="rk-node-title">{{ stage.title }}</div>
                <div class="rk-node-owners">
                  <span
                    v-for="r in stage.primaryRoles"
                    :key="r"
                    class="rk-owner-chip"
                    :style="{ background: roleColor(r) }"
                  >
                    {{ roleLabel(r) }}
                  </span>
                </div>
                <div v-if="stage.gates.length" class="rk-gate-badge">
                  {{ stage.gates.length }} {{ stage.gates.length === 1 ? 'gate' : 'gates' }}
                </div>
              </button>
              <span v-if="idx < mainStages.length - 1" class="rk-arrow" aria-hidden="true">→</span>
            </template>
          </div>
        </div>

        <!-- Parallel Parts & Canvass Lane -->
        <div class="rk-lane rk-lane-parts">
          <div class="rk-lane-label">
            Parts Sourcing Lane (Auto-linked whenever a job needs parts — hard-gates QC &amp; Release)
          </div>
          <div class="rk-nodes-row rk-nodes-parts">
            <div class="rk-connector-note">Triggered from Step 1 / Estimate ↘</div>
            <template v-for="(stage, idx) in partsStages" :key="stage.id">
              <button
                type="button"
                class="rk-node rk-node-parts"
                :class="{
                  selected: activeStageId === stage.id,
                  dimmed: !stageMatchesRole(stage),
                  primaryMatch: stageIsPrimaryForRole(stage)
                }"
                @click="activeStageId = stage.id"
              >
                <div class="rk-node-top">
                  <span class="rk-node-num">{{ stage.step }}</span>
                  <span class="rk-node-status">{{ stage.statusBadge }}</span>
                </div>
                <div class="rk-node-title">{{ stage.title }}</div>
                <div class="rk-node-owners">
                  <span
                    v-for="r in stage.primaryRoles"
                    :key="r"
                    class="rk-owner-chip"
                    :style="{ background: roleColor(r) }"
                  >
                    {{ roleLabel(r) }}
                  </span>
                </div>
                <div v-if="stage.gates.length" class="rk-gate-badge">
                  {{ stage.gates.length }} {{ stage.gates.length === 1 ? 'gate' : 'gates' }}
                </div>
              </button>
              <span v-if="idx < partsStages.length - 1" class="rk-arrow" aria-hidden="true">→</span>
            </template>
            <div class="rk-connector-note">↗ Must arrive before Step 6 (Approve QC) &amp; Step 8 (Release)</div>
          </div>
        </div>
      </div>

      <!-- Stage Inspector Card -->
      <div class="rk-stage-detail">
        <div class="rk-stage-detail-head">
          <div>
            <span class="rk-detail-step">Step {{ activeStage.step }} · {{ activeStage.statusBadge }}</span>
            <h3>{{ activeStage.title }}</h3>
            <p>{{ activeStage.summary }}</p>
          </div>
          <div class="rk-detail-roles">
            <div>
              <span class="rk-meta-label">Primary Owner</span>
              <div class="rk-owner-list">
                <span
                  v-for="r in activeStage.primaryRoles"
                  :key="r"
                  class="rk-owner-chip"
                  :style="{ background: roleColor(r) }"
                >
                  {{ roleLabel(r) }}
                </span>
              </div>
            </div>
            <div v-if="activeStage.stepInRoles.length">
              <span class="rk-meta-label">Can Step In / Assist</span>
              <div class="rk-owner-list">
                <span
                  v-for="r in activeStage.stepInRoles"
                  :key="r"
                  class="rk-owner-chip rk-owner-soft"
                >
                  {{ roleLabel(r) }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div class="rk-stage-cols">
          <div>
            <h4>What happens here</h4>
            <ul>
              <li v-for="line in activeStage.whatHappens" :key="line">{{ line }}</li>
            </ul>
          </div>
          <div class="rk-gate-box">
            <h4>Hard gates &amp; overrides</h4>
            <ul>
              <li v-for="g in activeStage.gates" :key="g">{{ g }}</li>
            </ul>
            <p class="rk-override-line">
              <strong>Override rule:</strong> {{ activeStage.overrideRule }}
            </p>
            <p class="rk-next-line">
              <strong>Next handoff:</strong> {{ activeStage.nextHint }}
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- SECTION 2: SUBROLE ACCESS MATRIX -->
    <section id="role-access" class="rk-section">
      <div class="rk-section-head">
        <div>
          <span class="rk-step-tag">Section 2</span>
          <h2>Subrole Access &amp; Job Workspace Lanes</h2>
          <p class="rk-sub">
            Each team member only sees the sidebar links and job tabs they actually own — reducing
            confusion and preventing accidental clicks into other lanes.
          </p>
        </div>
        <div class="rk-view-toggle no-print">
          <button
            type="button"
            class="rk-btn"
            :class="accessView === 'matrix' ? 'rk-btn-primary' : 'rk-btn-outline'"
            @click="accessView = 'matrix'"
          >
            Job Tabs Matrix
          </button>
          <button
            type="button"
            class="rk-btn"
            :class="accessView === 'cards' ? 'rk-btn-primary' : 'rk-btn-outline'"
            @click="accessView = 'cards'"
          >
            Role Details
          </button>
        </div>
      </div>

      <!-- Matrix View -->
      <div v-show="accessView === 'matrix'" class="rk-table-wrap">
        <table class="rk-table">
          <thead>
            <tr>
              <th>Subrole</th>
              <th v-for="col in TAB_COLUMNS" :key="col.key">{{ col.label }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="role in ROLES" :key="role.id">
              <td class="rk-role-col">
                <span class="rk-dot" :style="{ background: role.color }"></span>
                <strong>{{ role.label }}</strong>
              </td>
              <td v-for="col in TAB_COLUMNS" :key="col.key" class="rk-cell-center">
                <span v-if="role.tabs[col.key] === 'own'" class="rk-badge-own">Full</span>
                <span v-else-if="role.tabs[col.key] === 'view'" class="rk-badge-view">View</span>
                <span v-else class="rk-badge-hidden">Hidden</span>
              </td>
            </tr>
          </tbody>
        </table>
        <div class="rk-legend">
          <span><span class="rk-badge-own">Full</span> Owns or edits this tab (within role rules)</span>
          <span>
            <span class="rk-badge-view">View</span> Read-only visibility (Sales Advisor sees Canvass
            quotes read-only + can request parts; sees Unit cost read-only on Estimate)
          </span>
          <span><span class="rk-badge-hidden">Hidden</span> Tab is hidden from this role</span>
        </div>
      </div>

      <!-- Role Cards View (also always shown when printing) -->
      <div v-show="accessView === 'cards'" class="rk-role-grid print-show">
        <article v-for="role in ROLES" :key="role.id" class="rk-role-card">
          <div class="rk-role-card-head" :style="{ borderLeftColor: role.color }">
            <h3>{{ role.label }}</h3>
            <span class="rk-hubs-pill">{{ role.hubs }}</span>
          </div>
          <p class="rk-role-sidebar"><strong>Sidebar:</strong> {{ role.sidebar }}</p>
          <div class="rk-role-lists">
            <div>
              <h4 class="rk-ok-head">Can do</h4>
              <ul>
                <li v-for="item in role.canDo" :key="item">{{ item }}</li>
              </ul>
            </div>
            <div>
              <h4 class="rk-lock-head">Hidden / Locked</h4>
              <ul>
                <li v-for="item in role.restricted" :key="item">{{ item }}</li>
              </ul>
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- SECTION 3: PRE-FILLED DEFAULT SETTINGS SIGN-OFF -->
    <section id="default-settings" class="rk-section">
      <div class="rk-section-head">
        <div>
          <span class="rk-step-tag">Section 3</span>
          <h2>Pre-Filled Shop Default Settings (Go-Live Sign-Off)</h2>
          <p class="rk-sub">
            We can pre-configure all <strong>{{ signOffStats.total }}</strong> settings below for
            <strong>Roosevelt Main</strong> before go-live. Review our recommended defaults — mark
            <strong>Change</strong> only on the items you want adjusted, then click
            <strong>Copy sign-off summary</strong>.
          </p>
        </div>
      </div>

      <!-- Live Sign-Off Stats Bar -->
      <div class="rk-stats-bar">
        <div class="rk-stat">
          <span class="rk-stat-num rk-stat-ok">{{ signOffStats.kept }}</span>
          <span class="rk-stat-lbl">Keep recommended default</span>
        </div>
        <div class="rk-stat">
          <span class="rk-stat-num rk-stat-brand">{{ signOffStats.changed }}</span>
          <span class="rk-stat-lbl">Changes noted</span>
        </div>
        <div class="rk-stat">
          <span class="rk-stat-num rk-stat-warn">{{ signOffStats.pendingInput }}</span>
          <span class="rk-stat-lbl">Still needs your input</span>
        </div>
        <div class="rk-stat-actions no-print">
          <button type="button" class="rk-btn rk-btn-primary" @click="copySummary">
            Copy sign-off summary
          </button>
          <button type="button" class="rk-btn rk-btn-text" @click="resetSignOff">Reset</button>
        </div>
      </div>

      <!-- Setting Groups -->
      <div v-for="group in groupedSettings" :key="group.title" class="rk-setting-group">
        <h3>{{ group.title }}</h3>
        <div class="rk-table-wrap">
          <table class="rk-table rk-settings-table">
            <thead>
              <tr>
                <th style="width: 24%">Setting</th>
                <th style="width: 31%">What it controls</th>
                <th style="width: 22%">Recommended Default</th>
                <th style="width: 23%">Owner Decision</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="item in group.items"
                :key="item.id"
                :class="{ 'rk-row-needs-input': item.needsInput && !decisions[item.id]?.note.trim() && decisions[item.id]?.choice === 'change' }"
              >
                <td>
                  <strong>{{ item.name }}</strong>
                  <span v-if="item.needsInput" class="rk-input-tag">Needs input</span>
                </td>
                <td class="rk-muted-cell">{{ item.whatItDoes }}</td>
                <td>
                  <span class="rk-default-pill">{{ item.recommended }}</span>
                </td>
                <td>
                  <div class="rk-decision-btns no-print">
                    <button
                      type="button"
                      class="rk-choice"
                      :class="{ activeKeep: decisions[item.id]?.choice === 'keep' }"
                      @click="setChoice(item.id, 'keep')"
                    >
                      Keep
                    </button>
                    <button
                      type="button"
                      class="rk-choice"
                      :class="{ activeChange: decisions[item.id]?.choice === 'change' }"
                      @click="setChoice(item.id, 'change')"
                    >
                      Change
                    </button>
                  </div>
                  <div v-if="decisions[item.id]?.choice === 'change'" class="rk-note-wrap">
                    <input
                      type="text"
                      class="rk-note-input"
                      :value="decisions[item.id]?.note ?? ''"
                      :placeholder="item.placeholder || 'Enter preferred value…'"
                      @input="setNote(item.id, ($event.target as HTMLInputElement).value)"
                    />
                  </div>
                  <div class="print-only">
                    <span v-if="decisions[item.id]?.choice === 'keep'">[✓] Keep default</span>
                    <span v-else>
                      [ ] Change: {{ decisions[item.id]?.note || '____________________' }}
                    </span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <footer class="rk-footer-bar no-print">
        <div>
          <strong>Ready to lock these in?</strong> Click <strong>Copy sign-off summary</strong> and
          paste into chat or email — we'll apply every confirmed default to Roosevelt Main before
          your team signs in.
        </div>
        <div class="rk-footer-btns">
          <button type="button" class="rk-btn rk-btn-primary" @click="copySummary">
            Copy sign-off summary
          </button>
          <button type="button" class="rk-btn rk-btn-outline" @click="printGuide">
            Print / Save PDF
          </button>
        </div>
      </footer>
    </section>
  </div>
</template>

<style scoped>
.rk-wrap {
  --rk-cyan: #00a8e8;
  --rk-royal: #0060b0;
  --rk-ink: #121416;
  --rk-soft: var(--vp-c-bg-soft, #f9f9f9);
  --rk-card: var(--vp-c-bg, #ffffff);
  --rk-border: var(--vp-c-divider, #e2e8f0);
  --rk-muted: var(--vp-c-text-2, #475569);

  max-width: 1240px;
  margin: 0 auto;
  padding: 28px 24px 72px;
  color: var(--vp-c-text-1, #121416);
}

/* Hero */
.rk-hero {
  background: linear-gradient(135deg, #121416 0%, #1c2430 65%, #00437a 100%);
  color: #ffffff;
  border-radius: 16px;
  padding: 28px 32px;
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18px;
}

.rk-hero-copy {
  max-width: 740px;
}

.rk-kicker {
  display: inline-block;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--rk-cyan);
  margin-bottom: 6px;
}

.rk-hero h1 {
  margin: 0 0 8px;
  font-size: 1.85rem;
  line-height: 1.2;
  color: #ffffff;
  border: 0;
  padding: 0;
}

.rk-hero p {
  margin: 0;
  color: #dbe7f3;
  font-size: 0.98rem;
  line-height: 1.55;
}

.rk-hero-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 200px;
}

.rk-toast {
  margin: 4px 0 0;
  font-size: 0.82rem;
  color: #7dd3fc;
  font-weight: 600;
}

/* Buttons */
.rk-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  padding: 9px 18px;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
  transition: transform 0.12s ease, opacity 0.12s ease, background 0.12s ease;
}

.rk-btn:hover {
  opacity: 0.92;
}

.rk-btn-primary {
  background: var(--rk-cyan);
  color: #121416;
}

.rk-btn-outline {
  background: transparent;
  border-color: rgba(255, 255, 255, 0.35);
  color: inherit;
}

.rk-section .rk-btn-outline {
  border-color: var(--rk-border);
  color: var(--vp-c-text-1);
}

.rk-btn-text {
  background: transparent;
  color: var(--rk-muted);
  padding: 8px 12px;
}

/* Jump Nav */
.rk-jump {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 28px;
}

.rk-jump a {
  padding: 7px 14px;
  border-radius: 999px;
  background: var(--rk-soft);
  border: 1px solid var(--rk-border);
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
  text-decoration: none;
}

.rk-jump a:hover {
  border-color: var(--rk-cyan);
  color: var(--rk-royal);
}

/* Sections */
.rk-section {
  margin-bottom: 44px;
  scroll-margin-top: 84px;
}

.rk-section-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
}

.rk-step-tag {
  display: inline-block;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--rk-royal);
  margin-bottom: 4px;
}

.rk-section h2 {
  margin: 0 0 6px;
  font-size: 1.45rem;
  border: 0;
  padding: 0;
}

.rk-sub {
  margin: 0;
  color: var(--rk-muted);
  font-size: 0.94rem;
  max-width: 780px;
}

/* Role Filters */
.rk-role-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 14px;
}

.rk-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 13px;
  border-radius: 999px;
  border: 1px solid var(--rk-border);
  background: var(--rk-card);
  color: var(--vp-c-text-1);
  font-size: 0.84rem;
  font-weight: 600;
  cursor: pointer;
}

.rk-pill.active {
  background: #121416;
  border-color: #121416;
  color: #ffffff;
}

.rk-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  display: inline-block;
  flex-shrink: 0;
}

.rk-bdo-note {
  padding: 10px 14px;
  border-radius: 10px;
  background: var(--rk-soft);
  border-left: 4px solid #475569;
  font-size: 0.9rem;
  margin: 0 0 14px;
}

/* Graph Board */
.rk-graph-board {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-bottom: 18px;
}

.rk-lane {
  background: var(--rk-soft);
  border: 1px solid var(--rk-border);
  border-radius: 14px;
  padding: 14px 16px;
}

.rk-lane-parts {
  border-style: dashed;
  border-color: #7c3aed66;
}

.rk-lane-label {
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--rk-muted);
  margin-bottom: 12px;
}

.rk-nodes-row {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  gap: 8px;
}

.rk-nodes-parts {
  align-items: center;
}

.rk-connector-note {
  font-size: 0.8rem;
  font-weight: 600;
  color: #6d28d9;
  background: #f5f3ff;
  border: 1px solid #ddd6fe;
  border-radius: 10px;
  padding: 8px 12px;
}

.dark .rk-connector-note {
  background: #2e1065;
  border-color: #6d28d9;
  color: #ddd6fe;
}

.rk-node {
  flex: 1 1 150px;
  min-width: 150px;
  text-align: left;
  background: var(--rk-card);
  border: 2px solid var(--rk-border);
  border-radius: 12px;
  padding: 12px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 6px;
  transition: border-color 0.14s ease, opacity 0.14s ease, box-shadow 0.14s ease;
}

.rk-node:hover {
  border-color: var(--rk-cyan);
}

.rk-node.selected {
  border-color: var(--rk-cyan);
  box-shadow: 0 0 0 3px rgba(0, 168, 232, 0.22);
}

.rk-node.primaryMatch {
  border-color: var(--rk-royal);
}

.rk-node.dimmed {
  opacity: 0.34;
}

.rk-node-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.rk-node-num {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: #121416;
  color: #ffffff;
  font-size: 0.75rem;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.rk-node-status {
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--rk-muted);
}

.rk-node-title {
  font-size: 0.94rem;
  font-weight: 700;
  color: var(--vp-c-text-1);
  line-height: 1.25;
}

.rk-node-owners {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: auto;
}

.rk-owner-chip {
  font-size: 0.7rem;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 999px;
  color: #ffffff;
}

.rk-owner-soft {
  background: var(--rk-soft);
  color: var(--vp-c-text-1);
  border: 1px solid var(--rk-border);
}

.rk-gate-badge {
  font-size: 0.72rem;
  font-weight: 700;
  color: #b45309;
  background: #fef3c7;
  border-radius: 6px;
  padding: 2px 7px;
  align-self: flex-start;
}

.dark .rk-gate-badge {
  background: #451a03;
  color: #fcd34d;
}

.rk-arrow {
  display: inline-flex;
  align-items: center;
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--rk-muted);
}

/* Stage Detail */
.rk-stage-detail {
  background: var(--rk-card);
  border: 1px solid var(--rk-border);
  border-top: 4px solid var(--rk-cyan);
  border-radius: 14px;
  padding: 20px 22px;
}

.rk-stage-detail-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 14px;
}

.rk-detail-step {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--rk-royal);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.rk-stage-detail h3 {
  margin: 4px 0 6px;
  font-size: 1.2rem;
}

.rk-stage-detail-head p {
  margin: 0;
  color: var(--rk-muted);
  font-size: 0.92rem;
}

.rk-detail-roles {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}

.rk-meta-label {
  display: block;
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  color: var(--rk-muted);
  margin-bottom: 5px;
}

.rk-owner-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.rk-stage-cols {
  display: grid;
  grid-template-columns: 1.15fr 1fr;
  gap: 18px;
}

.rk-stage-cols h4 {
  margin: 0 0 8px;
  font-size: 0.9rem;
}

.rk-stage-cols ul {
  margin: 0;
  padding-left: 18px;
  font-size: 0.9rem;
  line-height: 1.55;
}

.rk-gate-box {
  background: var(--rk-soft);
  border: 1px solid var(--rk-border);
  border-radius: 10px;
  padding: 14px 16px;
}

.rk-override-line,
.rk-next-line {
  margin: 10px 0 0;
  font-size: 0.86rem;
  line-height: 1.45;
}

/* Tables */
.rk-view-toggle {
  display: flex;
  gap: 8px;
}

.rk-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--rk-border);
  border-radius: 12px;
  background: var(--rk-card);
}

.rk-table {
  width: 100%;
  border-collapse: collapse;
  margin: 0;
  font-size: 0.88rem;
}

.rk-table th,
.rk-table td {
  padding: 11px 12px;
  border-bottom: 1px solid var(--rk-border);
  text-align: left;
  vertical-align: top;
}

.rk-table th {
  background: var(--rk-soft);
  font-size: 0.76rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--rk-muted);
  white-space: nowrap;
}

.rk-role-col {
  display: flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
}

.rk-cell-center {
  text-align: center !important;
}

.rk-badge-own,
.rk-badge-view,
.rk-badge-hidden {
  display: inline-block;
  font-size: 0.74rem;
  font-weight: 700;
  padding: 2px 9px;
  border-radius: 999px;
}

.rk-badge-own {
  background: #dcfce7;
  color: #166534;
}

.rk-badge-view {
  background: #e0f2fe;
  color: #075985;
}

.rk-badge-hidden {
  background: #f1f5f9;
  color: #64748b;
}

.dark .rk-badge-own {
  background: #14532d;
  color: #bbf7d0;
}

.dark .rk-badge-view {
  background: #0c4a6e;
  color: #bae6fd;
}

.dark .rk-badge-hidden {
  background: #1e293b;
  color: #94a3b8;
}

.rk-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  padding: 12px 14px;
  font-size: 0.82rem;
  color: var(--rk-muted);
  background: var(--rk-soft);
}

/* Role Cards */
.rk-role-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
  gap: 14px;
}

.rk-role-card {
  background: var(--rk-card);
  border: 1px solid var(--rk-border);
  border-radius: 12px;
  padding: 16px;
}

.rk-role-card-head {
  border-left: 4px solid var(--rk-cyan);
  padding-left: 10px;
  margin-bottom: 10px;
}

.rk-role-card-head h3 {
  margin: 0 0 4px;
  font-size: 1.05rem;
}

.rk-hubs-pill {
  font-size: 0.76rem;
  color: var(--rk-muted);
  font-weight: 600;
}

.rk-role-sidebar {
  font-size: 0.85rem;
  color: var(--rk-muted);
  margin: 0 0 12px;
}

.rk-role-lists {
  display: grid;
  gap: 10px;
}

.rk-role-lists h4 {
  margin: 0 0 4px;
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.rk-ok-head {
  color: #15803d;
}

.rk-lock-head {
  color: #b91c1c;
}

.rk-role-lists ul {
  margin: 0;
  padding-left: 18px;
  font-size: 0.85rem;
  line-height: 1.48;
}

/* Settings Sign-off */
.rk-stats-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 18px;
  padding: 14px 18px;
  border-radius: 12px;
  background: var(--rk-soft);
  border: 1px solid var(--rk-border);
  margin-bottom: 18px;
}

.rk-stat {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.rk-stat-num {
  font-size: 1.4rem;
  font-weight: 800;
}

.rk-stat-ok {
  color: #15803d;
}

.rk-stat-brand {
  color: var(--rk-royal);
}

.rk-stat-warn {
  color: #b45309;
}

.rk-stat-lbl {
  font-size: 0.84rem;
  color: var(--rk-muted);
}

.rk-stat-actions {
  margin-left: auto;
  display: flex;
  gap: 8px;
}

.rk-setting-group {
  margin-bottom: 22px;
}

.rk-setting-group h3 {
  margin: 0 0 10px;
  font-size: 1.05rem;
  color: var(--rk-royal);
}

.dark .rk-setting-group h3 {
  color: var(--rk-cyan);
}

.rk-muted-cell {
  color: var(--rk-muted);
  font-size: 0.85rem;
}

.rk-default-pill {
  display: inline-block;
  font-size: 0.82rem;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 8px;
  background: var(--rk-soft);
  border: 1px solid var(--rk-border);
}

.rk-input-tag {
  display: inline-block;
  margin-left: 6px;
  font-size: 0.7rem;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 999px;
  background: #fef3c7;
  color: #92400e;
}

.rk-row-needs-input {
  background: rgba(254, 243, 199, 0.25);
}

.rk-decision-btns {
  display: flex;
  gap: 6px;
}

.rk-choice {
  padding: 5px 12px;
  border-radius: 999px;
  border: 1px solid var(--rk-border);
  background: var(--rk-card);
  color: var(--vp-c-text-1);
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
}

.rk-choice.activeKeep {
  background: #15803d;
  border-color: #15803d;
  color: #ffffff;
}

.rk-choice.activeChange {
  background: var(--rk-royal);
  border-color: var(--rk-royal);
  color: #ffffff;
}

.rk-note-wrap {
  margin-top: 8px;
}

.rk-note-input {
  width: 100%;
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid var(--rk-border);
  background: var(--rk-card);
  color: var(--vp-c-text-1);
  font-size: 0.84rem;
}

.rk-note-input:focus {
  outline: 2px solid var(--rk-cyan);
  border-color: var(--rk-cyan);
}

.rk-footer-bar {
  margin-top: 24px;
  padding: 18px 22px;
  border-radius: 14px;
  background: var(--rk-soft);
  border: 1px solid var(--rk-border);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  font-size: 0.92rem;
}

.rk-footer-btns {
  display: flex;
  gap: 10px;
}

.print-only {
  display: none;
}

@media (max-width: 820px) {
  .rk-stage-cols {
    grid-template-columns: 1fr;
  }
  .rk-arrow {
    display: none;
  }
}

@media print {
  .no-print {
    display: none !important;
  }
  .print-only {
    display: block !important;
    font-size: 0.82rem;
  }
  .print-show {
    display: grid !important;
  }
  .rk-hero {
    background: #121416 !important;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .rk-node.dimmed {
    opacity: 1 !important;
  }
}
</style>
