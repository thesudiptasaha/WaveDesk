export const DEFAULT_CHANNELS = [
  'The Wave 24',
  'The Wave World',
  'The Wave Money',
  'The Wave Sports',
  'The Wave Faith',
  'The Wave Life',
  'The Wave Glam',
];

export const PLATFORMS = [
  { id: 'web', label: 'Web Portal' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'x', label: 'X (Twitter)' },
  { id: 'threads', label: 'Threads' },
  { id: 'telegram', label: 'Telegram' },
  { id: 'whatsapp', label: 'WhatsApp' },
];

export const ROLE_LABEL = { owner: 'Owner', manager: 'Manager', general: 'General' };

/* Chip colours follow the phase: grey = script, red = production, golden yellow = video edit, green = ready to publish, blue = published, pale yellow = on hold, black = dropped, teal = scheduled on the platform. */
export const STATUS_META = {
  Draft: { tone: 'text-zinc-300 bg-zinc-500/15 ring-zinc-400/25', dot: 'bg-zinc-400' },
  'Script Submitted': { tone: 'text-zinc-300 bg-zinc-500/15 ring-zinc-400/25', dot: 'bg-zinc-400' },
  'Ready for Shoot': { tone: 'text-red-300 bg-red-500/15 ring-red-400/25', dot: 'bg-red-400' },
  'Ready for Live': { tone: 'text-rose-300 bg-rose-500/15 ring-rose-400/25', dot: 'bg-rose-400' },
  'On Air': { tone: 'text-red-200 bg-red-600/25 ring-red-400/40', dot: 'bg-red-500', live: true },
  Shooting: { tone: 'text-red-300 bg-red-500/15 ring-red-400/25', dot: 'bg-red-400', live: true },
  'Assign Editor': { tone: 'text-amber-500 bg-amber-500/15 ring-amber-400/25', dot: 'bg-amber-500' },
  Editing: { tone: 'text-amber-500 bg-amber-500/15 ring-amber-400/25', dot: 'bg-amber-500', live: true },
  'Video Review': { tone: 'text-amber-500 bg-amber-500/15 ring-amber-400/25', dot: 'bg-amber-500' },
  'Ready to Publish': { tone: 'text-emerald-300 bg-emerald-500/15 ring-emerald-400/25', dot: 'bg-emerald-400' },
  Scheduled: { tone: 'text-teal-300 bg-teal-500/15 ring-teal-400/25', dot: 'bg-teal-400' },
  Published: { tone: 'text-sky-300 bg-sky-500/15 ring-sky-400/25', dot: 'bg-sky-400' },
  'On Hold': { tone: 'text-yellow-200 bg-yellow-400/10 ring-yellow-300/25', dot: 'bg-yellow-300' },
  Dropped: { tone: 'text-zinc-300 bg-zinc-950 ring-zinc-500/50', dot: 'bg-zinc-500' },
  'Re-Shoot': { tone: 'text-red-300 bg-red-500/15 ring-red-400/25', dot: 'bg-red-400' },
};
export const ALL_STATUSES = Object.keys(STATUS_META);

export const APP_NAME = 'WaveDesk';
export const APP_CREDIT = 'Programmer, Developer, Architect, Product Manager — Sudipta Shaha';
export const APP_COPYRIGHT = '\u00A9 2026 Sudipta Shaha';
export const APP_CONTACT_EMAIL = 'sudipto.pro.i@gmail.com';
export const SCRIPT_WORDS_PER_MINUTE = 130;

export const PRODUCTION_LOOKBACK_DAYS = 14;
/* The types counted in the Production log (owner, 2026-12-29; Show and Podcast added later the same day). The Production report counts Explainer, Package, Live and Recorded Live only. Live is counted by its live times (no shoot), Package is the voice recording. */
export const PRODUCTION_LOG_TYPES = ['EXPLAINER', 'PACKAGE', 'LIVE', 'RECORDED LIVE', 'SHOW', 'PODCAST'];
export const PRODUCTION_CONTENT_TYPES = ['EXPLAINER', 'PACKAGE', 'RECORDED LIVE', 'SOT', 'SHOW', 'PODCAST'];
export const PRODUCTION_EXCLUDED_STATUSES = ['Published', 'Dropped', 'On Hold'];
export const PRODUCTION_WAITING_STATUSES = ['Ready for Shoot', 'Shooting', 'Re-Shoot'];
export const PRODUCTION_POST_SHOOT_STATUSES = [
  'Assign Editor',
  'Editing',
  'Video Review',
  'Ready for Live',
  'On Air',
  'Ready to Publish',
  'Scheduled',
];

/* Production page (N206): a shoot entry has no content type; this is the label shown where the type would be */
export const SHOOT_ENTRY_NO_TYPE = 'No type yet';

export const PRODUCTION_LABELS = {
  pageTitle: 'Production',
  pageSubtitle: 'What to shoot, what was shot, and the files that are still to follow',
  backToRundown: 'Back to Rundown',
  allChannels: 'All Channels',
  onlyMine: 'Only mine',
  loading: 'Loading production work...',
  cameraNotSet: 'Camera Operator not set',
  filesDeliveredBtn: 'Files delivered',
  markFixedBtn: 'Mark fixed',
  statWaiting: 'Waiting for shoot',
  statShotToday: 'Shot today',
  statFilesPending: 'Files delivered pending',
  statProblems: 'Problem marks',
  today: 'Today',
  statTotal: 'Shoots',
  statShot: 'Shooting / shot',
  statFollow: 'Files to follow up',
  bands: {
    notime: { title: 'No time set', empty: '' },
    overdue: { title: 'Planned earlier, not shot yet', empty: '' },
    followup: { title: 'Still open from earlier days', empty: '' },
    day: { title: 'Shoots', empty: 'No shoots planned for this day.' },
  },
  board: {
    presets: [
      { id: 'today', label: 'Today' },
      { id: 'yesterday', label: 'Yesterday' },
      { id: 'last7', label: 'Last 7 days' },
      { id: 'custom', label: 'Custom' },
    ],
    toShoot: { title: 'To shoot', empty: 'Nothing is waiting to be shot.' },
    groups: { today: 'Today', older: 'Earlier days, not shot yet', future: 'Coming up', notime: 'No time set' },
    log: { title: 'Production log', titleToday: "Today's production", empty: 'Nothing was shot in this time range.' },
    followup: { title: 'Files follow-up', subtitle: 'Shot before this time range, files still to come' },
    report: { title: 'Daily Production Report', open: 'Show report', close: 'Hide report' },
    stats: { toShoot: 'To shoot', shootingNow: 'Shooting now', shot: 'Shot in this range', followup: 'Files to follow up' },
    cols: { no: 'No.', time: 'Time', shoot: 'Shoot', type: 'Type', crew: 'Credit', credit: 'Credit', steps: 'Steps', files: 'Files', productionManager: 'Production Manager', producer: 'Producer', writer: 'Writer', presenter: 'Presenter' },
    addEntry: 'Add shoot entry',
    makeContent: 'Make content',
    contentMade: 'Content made',
    cancelShoot: 'Cancel shoot',
    startShoot: 'Start shoot',
    finishShoot: 'Finish shoot',
    edit: 'Edit',
    noPlay: 'No script to play',
    entryTag: 'No content',
  },
  entry: {
    addTitle: 'Add shoot entry',
    editTitle: 'Edit shoot entry',
    subtitle: 'A shoot with no content type yet. It gets its own content ID now. Use Make content when you know the type.',
    idLabel: 'Content ID',
    title: 'Title',
    titlePlaceholder: 'Audition: new presenters',
    titleRequired: 'Write a title (up to 200 characters)',
    start: 'Planned start',
    end: 'Planned end',
    endBeforeStart: 'The end is before the start',
    location: 'Location',
    locationPlaceholder: 'Studio 2',
    note: 'Note',
    notePlaceholder: 'Anything the crew should know',
    add: 'Add shoot',
    delete: 'Delete entry',
  },
  sections: {
    waiting: {
      title: 'Waiting for shoot',
      empty: 'No shoots waiting right now.',
    },
    shooting: {
      title: 'Shooting now',
      empty: 'Nothing is shooting right now.',
    },
    shotToday: {
      title: 'Shot today',
      empty: 'No shoots finished today yet.',
    },
    filesPending: {
      title: 'Files delivered pending',
      empty: 'All recent shoots have files delivered.',
    },
    problems: {
      title: 'Problem marks',
      empty: 'No open file problems from editing.',
    },
    reshoot: {
      title: 'Re-shoot / corrections',
      empty: 'No re-shoots requested.',
    },
  },
};

/* Publish page (N179) */
export const PUBLISH_STATUSES = ['Ready to Publish', 'Scheduled'];
/* Contents shown on the Post-Production page: waiting for an editor, being edited, waiting for review. */
export const POST_STATUSES = ['Assign Editor', 'Editing', 'Video Review'];

/* Writers page (N196): scripts still being written or waiting for approval, and scripts approved in the last PRODUCTION_LOOKBACK_DAYS days. */
export const WRITER_OPEN_STATUSES = ['Draft', 'Script Submitted'];
export const WRITER_APPROVED_STATUSES = ['Ready for Shoot', 'Shooting', 'Assign Editor', 'Editing', 'Video Review', 'Ready for Live', 'On Air', 'Ready to Publish', 'Scheduled', 'Published', 'Re-Shoot'];
export const WRITER_NO_SCRIPT_TYPES = ['UNCUT', 'VOX POP', 'PHOTO CARD'];
export const WRITERS_LABELS = {
  pageTitle: 'Writers',
  pageSubtitle: 'Your scripts, scripts waiting for approval and scripts approved in the last 14 days',
  backToRundown: 'Back to Rundown',
  newContent: 'New Content',
  tabMine: 'My scripts',
  tabAll: "All writers' scripts",
  allChannels: 'All Channels',
  loading: 'Loading scripts...',
  empty: 'No scripts here right now.',
  noTime: 'No publish time',
  stages: { all: 'All', returned: 'Returned', draft: 'Draft', waiting: 'Waiting for approval', approved: 'Approved' },
  stageChip: { returned: 'Returned', draft: 'Draft', waiting: 'Waiting for approval', approved: 'Approved' },
  cols: { stage: 'Stage / Publish time', slug: 'Slug Name', credit: 'Credit', script: 'Script', action: 'Action' },
  words: 'words',
  savedAt: 'Saved',
  noScript: 'No script yet',
  returnedBy: 'Returned by',
  approvedBy: 'Approved by',
};

export const POST_LABELS = {
  pageTitle: 'Post-Production',
  pageSubtitle: 'Videos waiting for an editor, in editing or in review, in the order of the publish time',
  backToRundown: 'Back to Rundown',
  allChannels: 'All Channels',
  onlyMine: 'Only mine',
  loading: 'Loading post-production work...',
  statTotal: 'In post-production',
  statAssign: 'Needs an editor',
  statEditing: 'Editing',
  statReview: 'In review',
  empty: 'No videos in post-production right now.',
  noTime: 'No publish time',
  late: 'Publish time passed',
  filesReceivedBtn: 'Files received',
  cols: { publish: 'Publish time / Status', slug: 'Slug Name', credits: 'Credit', action: 'Action' },
};
export const PUBLISH_NEXT_WINDOW_MS = 2 * 60 * 60 * 1000;

export const PUBLISH_LABELS = {
  pageTitle: 'Publish',
  pageSubtitle: 'What goes out next, what needs an answer, and what already went out today',
  backToRundown: 'Back to Rundown',
  allChannels: 'All Channels',
  onlyMine: 'Only mine',
  loading: 'Loading publish work...',
  noPublisher: 'No Publisher',
  notScheduled: 'Not marked as scheduled',
  takeOver: 'Take over',
  answer: 'Answer',
  decide: 'Decide',
  statNext: 'Next 2 hours',
  statCheck: 'Did it go out?',
  statAttention: 'Ready, not scheduled',
  statToday: 'Published today',
  sections: {
    check: { title: 'Did it go out?', empty: 'Nothing is waiting for an answer.' },
    next: { title: 'Next 2 hours', empty: 'Nothing is due in the next 2 hours.' },
    attention: { title: 'Ready to Publish, not scheduled', empty: 'Everything ready has been scheduled.' },
    scheduled: { title: 'Scheduled', empty: 'Nothing else is scheduled.' },
    cards: { title: 'Photo Cards ready', empty: 'No Photo Cards are waiting to be published.' },
    today: { title: 'Published today', empty: 'Nothing has been published yet today.' },
  },
};

/* Work report (N180) */
/* The report box on the Production, Writers, Post-Production and Publish pages (N205) */
export const PAGE_REPORT_LABELS = { open: 'Show report', close: 'Hide report', titles: { writers: 'Writer Report', editors: 'Video Editor Report', production: 'Production Report', publishing: 'Publishing Report' } };

export const WORK_REPORT_LABELS = {
  pageTitle: 'Work Report',
  pageSubtitle: 'Who did how much work, by day. Print it as an A4 paper.',
  backToRundown: 'Rundown',
  writers: 'Writers',
  editors: 'Video Editors',
  production: 'Production',
  publishing: 'Publishing',
  daily: 'Daily Summary',
  content: 'Daily Content Summary',
  everybody: 'Everybody',
  print: 'Print report',
  loading: 'Loading the report...',
  empty: 'No work found in this range.',
  presets: [
    { id: 'today', label: 'Today' },
    { id: 'yesterday', label: 'Yesterday' },
    { id: 'last7', label: 'Last 7 days' },
    { id: 'thisMonth', label: 'This month' },
    { id: 'lastMonth', label: 'Last month' },
    { id: 'custom', label: 'Pick dates' },
  ],
};

/* Labels for the Reports page and the Production Report (screen text is English). */
export const REPORTS_LABELS = {
  title: 'Reports',
  subtitle: 'Work reports and data export in one place.',
  backToRundown: 'Rundown',
  tabs: { work: 'Work Report', data: 'Export & Backup' },
  data: {
    exportTitle: 'Rundown Export',
    exportText: 'Download the rundown as an Excel file.',
    exportBtn: 'Download Excel',
    backupTitle: 'Database Backup',
    backupText: 'Save a full backup of the database.',
    backupBtn: 'Open backup',
  },
};

/* Labels for podcast crew notices (screen text is English). */
export const CREW_NOTICE_LABELS = {
  title: 'Crew notice',
  plannedShoot: 'Planned shoot',
  setIn: 'Set the planned time in the Shoot box below.',
  help: 'Setting the time (or the crew) sends an in-app message to Set, Light, Makeup and, for a new podcast, Graphic.',
  lock: 'Only a Manager, Producer or Production Manager can set the planned shoot time',
  nobody: 'Nobody assigned',
  told: 'Told',
  toldManual: 'Told (by hand)',
  waiting: 'Not told yet',
  phone: 'Tell by phone',
  unassigned: 'Not assigned',
  noDate: 'No shoot time',
  late: 'LATE',
  markTold: 'Mark as told',
  boxTitle: 'Crew to tell',
};

/* Labels for the Podcasts setup page (screen text is English). */
export const PODCAST_LABELS = {
  title: 'Podcasts',
  subtitle: 'The list of podcast names. Choosing one for a new PODCAST fills the Slug name, and the next season and episode come with it.',
  nameLabel: 'Podcast name',
  channelLabel: 'Default channel',
  active: 'Active',
  add: 'Add podcast',
  empty: 'No podcast yet. Add the first one above.',
  nameNeeded: 'Write the podcast name (English letters and numbers only)',
  nameTaken: 'A podcast with this name already exists',
  nameHelp: 'The name becomes the Slug name, so it follows the Slug rule: English, upper case, up to 24 characters. Stopping a podcast hides it from new episodes; old contents stay as they are.',
  readOnly: 'Only the Owner, Managers and Producers can change this list.',
};

/* Labels for the speakers of an Uncut or SOT content (N218, screen text is English). */
export const SPEAKER_LABELS = {
  title: 'Speakers',
  hint: 'The people who speak in this footage. The place and time of the shoot are the Location and times above.',
  speaker: 'Speaker',
  name: 'Name',
  identity: 'Identity',
  designation: 'Designation',
  political: 'Political designation',
  namePlaceholder: 'Full name',
  identityPlaceholder: 'Who the person is, e.g. Resident of Mirpur',
  designationPlaceholder: 'e.g. Chairman, Teacher',
  politicalPlaceholder: 'e.g. MP, Dhaka-5',
  add: 'Add a speaker',
  addButton: '+ Add speaker',
  remove: 'Remove speaker',
  none: 'No speaker added yet.',
  nameRequired: 'Every speaker needs a name',
  tooMany: 'A content can have up to 20 speakers',
  locked: 'Only the Camera Operator, Producer, Production Manager, Multimedia Journalist (Uncut) or a Manager can change the speakers.',
  copy: 'Copy',
  copied: 'Copied',
};

/* Labels for the studio locations list in Setup and the shoot location picker (N215, screen text is English). */
export const LOCATION_LABELS = {
  existing: 'Studio locations',
  none: 'No locations yet. Add the places where you shoot.',
  hint: 'The shoot location picker shows this list and "Other". Removing a place here does not change any content that already uses it.',
  addPlaceholder: 'Studio 1, Studio 2, Outdoor ...',
  add: 'Add location',
  remove: 'Remove',
  readOnly: 'Only the Owner and Managers can change this list.',
  pick: 'Choose a place',
  other: 'Other...',
  otherPlaceholder: 'Write the place, e.g. Mirpur Stadium',
};

export const SETUP_LABELS = {
  title: 'Setup',
  subtitle: 'Channels, templates, shows, platforms, locations, sponsors and people, set up in one place.',
  backToRundown: 'Rundown',
  tabs: { channels: 'Channels', templates: 'Templates', shows: 'Shows', platforms: 'Platforms', locations: 'Locations', sponsors: 'Sponsors', team: 'Team & permissions', external: 'External people' },
  existingChannels: 'Existing channels',
  noChannels: 'No channels yet.',
};

/* Labels for the external person's home page (N202, screen text is English). */
export const EXTERNAL_HOME_LABELS = {
  hello: 'Hello',
  intro: 'These are the contents you are credited on. You see only your own work.',
  refresh: 'Refresh',
  signOut: 'Sign out',
  needAnswer: 'Waiting for your answer',
  current: 'Current and upcoming',
  past: 'Finished',
  emptyCurrent: 'Nothing is assigned to you right now.',
  emptyPast: 'No finished work yet.',
  yourRole: 'Your role',
  shoot: 'Shoot',
  place: 'Place',
  publishAt: 'Publish time',
  invitedBy: 'Invited by',
  note: 'Note',
  canCome: 'I can come',
  cannotCome: 'I cannot come',
  youCanCome: 'You said: can come',
  youCannotCome: 'You said: cannot come',
  changeAnswer: 'Change answer',
  closed: 'This invitation is closed',
  viewScript: 'View script',
  scriptTitle: 'Script',
  noScript: 'No script yet.',
  close: 'Close',
  loadError: 'Could not load your page. Check your connection and press Refresh.',
  answerError: 'Could not save your answer',
  /* N204: his own profile, messages, other shoots, print */
  myProfile: 'My profile',
  updatesTitle: 'Messages',
  markRead: 'Mark all as read',
  noUpdates: 'No messages yet.',
  timeChanged: 'Time changed',
  otherShoots: 'Other shoots (no content)',
  printScript: 'Print script',
  profile: {
    title: 'My profile',
    subtitle: 'Your full name is set by your manager, because your credits are saved under it. You can change the rest.',
    fullName: 'Full name',
    nickname: 'Nickname',
    screenNameBn: 'Screen name (Bangla)',
    screenNameEn: 'Screen name (English)',
    screenNameHint: 'Your full name as it is written on the video graphics. Video editors copy it from here.',
    phone: 'Phone',
    whatsapp: 'WhatsApp number',
    photo: 'Photo',
    choosePhoto: 'Choose photo',
    removePhoto: 'Remove photo',
    phoneHint: 'International format, like +8801712345678',
    notImage: 'Please choose an image file',
    saved: 'Saved',
    saveError: 'Could not save',
  },
};

/* Presenter Screen Name (N207) */
export const SCREEN_NAME_LABELS = {
  bn: 'Screen name (Bangla)',
  en: 'Screen name (English)',
  full: 'Full name',
  nick: 'Nickname',
  hint: 'Name on the video graphics, in Bangla and in English. Different from the nickname.',
  placeholderBn: 'e.g. রিনা আক্তার',
  placeholderEn: 'e.g. Rina Akter',
  notGiven: 'Screen name not given',
  popupTitle: 'Presenter names',
  popupSub: 'Copy a name and paste it into the video graphics.',
  copy: 'Copy',
  copied: 'Copied',
  presenters: 'Presenter',
  noPresenter: 'No presenter assigned',
  notInTeam: 'This name is not in the team list, so there is no screen name.',
};

/* Digital Asset Directory (N214): where the shared files of the station are kept. The value is saved in the database. */
export const ASSET_CATEGORIES = [
  { value: 'graphics', label: 'Graphics assets' },
  { value: 'archive_footage', label: 'Archive footage' },
  { value: 'software', label: 'Software & repositories' },
  { value: 'fonts', label: 'Fonts' },
  { value: 'music_sound', label: 'Music & sound' },
  { value: 'templates', label: 'Templates' },
  { value: 'other', label: 'Other' },
];

export const DIRECTORY_LABELS = {
  pageTitle: 'Directory',
  pageSubtitle: 'Staff contacts and where the shared files of the station are kept.',
  backToRundown: 'Rundown',
  tabStaff: 'Staff',
  tabAssets: 'Digital Assets',
  assetsHint: 'A folder path on a computer or a drive, or a link. Press Copy and paste it into File Explorer, a browser or the software.',
  assetsEmpty: 'No digital asset has been added yet.',
  assetsEmptyManager: 'No digital asset has been added yet. Press "+ Add asset" to write where your files are.',
  addAsset: '+ Add asset',
  searchAssets: 'Search title, place or note',
  allCategories: 'All',
};
