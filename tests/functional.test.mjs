import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

class MemoryStorage {
  data = new Map();
  getItem(key) { return this.data.get(key) ?? null; }
  setItem(key, value) { this.data.set(key, String(value)); }
  removeItem(key) { this.data.delete(key); }
}

globalThis.localStorage = new MemoryStorage();
globalThis.window = { dispatchEvent() {} };
globalThis.CustomEvent = class CustomEvent { constructor(type) { this.type = type; } };
const { service } = await import('../src/services/app-service.js');
const { majorGroups, clubGroups, catalogUpdatedAt } = await import('../src/data/campus-options.js');
const { courseCatalog } = await import('../src/data/course-catalog.js');
const { avatarOptions, avatarBackgrounds, initialState } = await import('../src/data/mock-data.js');

test('every rendered action has a delegated UI handler', () => {
  const appSource = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  const renderedActions = new Set([...appSource.matchAll(/data-action="([^"]+)"/g)].map(([, action]) => action).filter((action) => !action.includes('${')));
  const handledActions = new Set([...appSource.matchAll(/case '([^']+)'/g)].map(([, action]) => action));
  assert.deepEqual([...renderedActions].filter((action) => !handledActions.has(action)), []);
});

function verifiedSession() {
  service.deleteAccount();
  service.signInSchoolEmail('demo@g.ncu.edu.tw');
}

test('mock school email sign-in accepts only NCU student addresses', () => {
  service.deleteAccount();
  assert.throws(() => service.signInSchoolEmail('not-an-email'), /@g\.ncu\.edu\.tw/);
  assert.throws(() => service.signInSchoolEmail('student@gmail.com'), /@g\.ncu\.edu\.tw/);
  service.signInSchoolEmail('student@g.ncu.edu.tw');
  assert.equal(service.state().session.verified, true);
  assert.equal(service.state().session.email, 'student@g.ncu.edu.tw');
});

test('skip and invite are distinct; sent invite can be cancelled and duplicates are blocked', () => {
  verifiedSession();
  service.skipCandidate('p1');
  assert.equal(service.state().outgoingInvites.length, 0);
  service.sendInvite('p1');
  assert.equal(service.state().outgoingInvites[0].status, 'pending');
  assert.throws(() => service.sendInvite('p1'), /已送出邀請/);
  service.cancelInvite(service.state().outgoingInvites[0].id);
  assert.equal(service.state().outgoingInvites[0].status, 'cancelled');
});

test('explore skip can be undone and safety actions record daily hides, blocks, and report reasons', () => {
  verifiedSession();
  service.skipCandidate('p1');
  assert.deepEqual(service.state().skippedToday.map(({ id }) => id), ['p1']);
  assert.ok(!service.state().dismissed.includes('p1'));
  service.undoSkipCandidate('p1');
  assert.deepEqual(service.state().skippedToday, []);

  service.markNotInterested('p2');
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  assert.deepEqual(service.state().notInterested, [{ id: 'p2', date: todayKey }]);

  service.block('p3');
  service.block('p3');
  assert.deepEqual(service.state().blocked, ['p3']);
  assert.throws(() => service.sendInvite('p3'), /已封鎖/);
  service.report('p4', '假帳號');
  assert.equal(service.state().lastReport.target, 'p4');
  assert.equal(service.state().lastReport.reason, '假帳號');

  service.respondToRequest('r1', true);
  service.markMatchedCandidate('p1');
  assert.equal(service.state().requests.find((request) => request.id === 'r1').status, 'accepted');
  assert.ok(service.state().friends.some((friend) => friend.nickname === '兔小方'));
  assert.ok(service.state().dismissed.includes('p1'));

  const invite = service.sendInvite('p5');
  assert.ok(service.state().dismissed.includes('p5'));
  service.withdrawInvite(invite.id);
  assert.ok(!service.state().dismissed.includes('p5'));
  assert.equal(service.state().outgoingInvites[0].status, 'cancelled');
});

test('explore card order, private metadata, 5-second invite feedback, match path, and end-state labels are present', () => {
  const appSource = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  const exploreMarkup = appSource.slice(appSource.indexOf('function renderExplore()'), appSource.indexOf('function renderExploreGender'));
  const orderedMarkers = ['explore-name-title', 'renderExploreCardMetadata', 'renderExploreCommonPoints', 'renderExploreTags', 'class="card-actions"'];
  assert.deepEqual([...orderedMarkers].sort((a, b) => exploreMarkup.indexOf(a) - exploreMarkup.indexOf(b)), orderedMarkers);
  assert.match(exploreMarkup, /今天先看到這裡/);
  assert.match(exploreMarkup, /去搜尋找人/);
  assert.match(exploreMarkup, /去揪團看活動/);
  assert.match(appSource, /function renderExploreCardGender\(person\) \{\s*return isExploreFieldPublic\(person, 'gender'\)/);
  const metadataRenderer = appSource.slice(appSource.indexOf('function renderExploreCardMetadata'), appSource.indexOf('const exploreTagGroups'));
  assert.match(metadataRenderer, /const academic = \[\['major','科系'/);
  assert.match(metadataRenderer, /const details = \[\['zodiac','星座'/);
  assert.doesNotMatch(metadataRenderer, /\['dorm'|\['courses'/);
  assert.match(appSource, /已用學校信箱驗證，是中央大學學生/);
  assert.match(appSource, /}, 5000\)/);
  assert.match(appSource, /match-start-chat/);
  assert.match(appSource, /withdraw-invite-feedback/);
});

test('incoming accept creates a friend; decline does not', () => {
  verifiedSession();
  const before = service.state().friends.length;
  service.respondToRequest('r1', true);
  service.respondToRequest('r2', false);
  assert.equal(service.state().requests.find((r) => r.id === 'r1').status, 'accepted');
  assert.equal(service.state().friends.length, before + 1);
  assert.ok(service.state().friends.some((f) => f.nickname === '兔小方'));
  service.state().friends = service.state().friends.filter((friend) => friend.personId !== 'p1');
  assert.throws(() => service.sendInvite('p1'), /已經是好友|已成為好友/);
  assert.equal(service.state().requests.find((r) => r.id === 'r2').status, 'declined');
});

test('messages send and recall only within five minutes', async () => {
  verifiedSession();
  const msg = await service.sendMessage('f1', '測試訊息');
  assert.equal(service.state().friends.find((f) => f.id === 'f1').messages.at(-1).text, '測試訊息');
  await service.recallMessage('f1', msg.id);
  assert.equal(service.state().friends.find((f) => f.id === 'f1').messages.at(-1).recalled, true);
  const oldNow = Date.now;
  try {
    Date.now = () => oldNow() + 6 * 60 * 1000;
    const expired = await service.sendMessage('f1', '過期訊息');
    Date.now = () => oldNow() + 12 * 60 * 1000;
    await assert.rejects(service.recallMessage('f1', expired.id), /超過 5 分鐘/);
  } finally { Date.now = oldNow; }
});

test('direct message sender guards duplicate submit and exposes same-id retry flow', () => {
  const appSource = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  const serviceSource = readFileSync(new URL('../src/services/app-service.js', import.meta.url), 'utf8');
  const repositorySource = readFileSync(new URL('../src/firebase/firebase-repository.js', import.meta.url), 'utf8');
  assert.match(appSource, /sendingFriendMessages\.has\(friendId\)[\s\S]*?sendingFriendMessages\.add\(friendId\)/);
  assert.match(appSource, /data-action="retry-message"/);
  assert.match(serviceSource, /status: firebaseMode \? 'sending' : 'sent'/);
  assert.match(serviceSource, /retryMessage\(friendId, messageId\)/);
  assert.match(repositorySource, /clientMessageId: message\.clientMessageId \|\| message\.id/);
  assert.match(repositorySource, /確認重送/);
});

test('profile privacy and theme update in the mock repository without local persistence', () => {
  verifiedSession();
  service.updateProfile({ nickname: '測試小熊', avatar: 'bear', avatarBg: '#F7C6DF' });
  service.updatePrivacy('dorm', 'hidden');
  service.setTheme('violet');
  assert.equal(service.state().profile.nickname, '測試小熊');
  assert.equal(service.state().profile.privacy.dorm, 'hidden');
  assert.equal(service.state().theme, 'violet');
  assert.equal(localStorage.getItem('campus-friends-prototype-v1'), null);
});

test('campus pickers include the complete unique university catalog snapshot', () => {
  const majors = Object.values(majorGroups).flat();
  const clubs = Object.values(clubGroups).flat();
  assert.equal(catalogUpdatedAt, '2026-12-07');
  assert.equal(majors.length, 30);
  assert.equal(new Set(majors).size, majors.length);
  assert.equal(clubs.length, 119);
  assert.equal(new Set(clubs).size, clubs.length);
  assert.ok(majors.includes('法律與政府學系'));
  assert.ok(majors.includes('華語文跨域應用學士學位學程'));
});

test('profile campus preferences save selectable major and multiple official clubs', () => {
  verifiedSession();
  const clubs = ['奇幻桌遊社 Fantasy Board Game', '登山社 NCU Mountaineering Club'];
  service.updateProfile({ major: '企業管理學系', clubs });
  assert.equal(service.state().profile.major, '企業管理學系');
  assert.deepEqual(service.state().profile.clubs, clubs);

  const appSource = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(appSource, /renderMajorPicker\(p\.major, '請選擇科系', 'profile', true\)/);
  assert.match(appSource, /data-action="open-choice-picker" data-choice="\$\{kind\}"/);
  assert.match(appSource, /先選學院，再選系所/);
  assert.match(appSource, /function renderChoicePicker\(\)/);
  assert.match(appSource, /data-action="choose-choice-category"/);
  assert.match(appSource, /data-choice-search/);
  assert.match(appSource, /<select name="major" required>/, 'initial setup uses its required major selector');
  const profileCardForm = appSource.slice(appSource.indexOf('function renderProfileCardEditor'), appSource.indexOf('function editProfileSection'));
  assert.match(profileCardForm, /renderMajorPicker\(p\.major, '請選擇科系', 'profile', true\)/, 'the editable profile form uses the major choice picker');
  assert.doesNotMatch(profileCardForm, /<select name="major"/, 'the profile form does not use a static major select');
  assert.match(appSource, /renderSearchClubPicker\(searchFilters\.club\)/);
  assert.match(appSource, /renderChoiceField\(\{ id: 'clubs-profile', kind: 'clubs-profile', name: 'clubs', label: '社團', selected, multiple: true/);
  assert.match(appSource, /data\.getAll\('clubs'\)/);
  assert.match(appSource, /function renderInterestPicker/);
  assert.ok(clubs.every((club) => Object.values(clubGroups).flat().includes(club)));
  assert.match(appSource, /function renderClubPicker\(selected = \[\]\)/);
  assert.match(appSource, /data\.getAll\('interests'\)/);
  assert.doesNotMatch(appSource, /<input name="major"/);
});

test('incoming and outgoing invite tabs render from declared navigation state', () => {
  const appSource = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(appSource, /let requestTab = 'received'/);
  assert.match(appSource, /case 'open-requests': requestMode = true; requestTab = 'received'; render\(\)/);
  assert.match(appSource, /data-action="request-tab" data-value="sent"/);
  assert.match(appSource, /const list = requestTab === 'received' \? reqs : sent/);
});

test('course picker supports searchable local choices by college and title or code', () => {
  const titles = courseCatalog.map((course) => course.title);
  assert.equal(courseCatalog.length, 18);
  assert.equal(new Set(titles).size, titles.length);
  assert.ok(titles.includes('資料結構'));
  assert.ok(titles.includes('程式設計'));

  const appSource = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(appSource, /data-course-filter="college"/);
  assert.match(appSource, /data-course-filter="query"/);
  assert.match(appSource, /\$\{course\.title\} \$\{course\.code\}/);
  assert.match(appSource, /data\.getAll\('courses'\)/);
  assert.match(appSource, /data\.getAll\('course'\)/);
  assert.doesNotMatch(appSource, /data-course-filter="(?:instructor|day|credits)"/);

  verifiedSession();
  service.updateProfile({ courses: ['資料結構', '程式設計'] });
  assert.deepEqual(service.state().profile.courses, ['資料結構', '程式設計']);
});

test('avatar editor offers eight original image roles without labels and the six approved backgrounds', () => {
  assert.equal(avatarOptions.length, 8);
  assert.equal(new Set(avatarOptions.map(({ id }) => id)).size, 8);
  assert.deepEqual(avatarOptions.map(({ image }) => image), ['cat.jpeg', 'dog.jpeg', 'bear.jpeg', 'rabbit.jpeg', 'bat.png', 'angel.png', 'person-default.jpeg', 'person-alt.png']);
  assert.deepEqual(avatarBackgrounds.map(({ value }) => value), ['#CBE4F6', '#F7C6DF', '#F7EEAC', '#B8DC9E', '#C4C4C4', '#383838']);

  const appSource = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.ok(appSource.includes('const avatarCharacter'));
  assert.ok(appSource.includes('const avatarAssetUrl'));
  assert.ok(appSource.includes('avatar-gray-background-'));
  assert.ok(appSource.includes('filter="url(#${filterId})"'));
  assert.ok(appSource.includes('x="0" y="0" width="100" height="100" preserveAspectRatio="xMidYMid meet"'));
  assert.doesNotMatch(appSource, /accessory|Emoji 單選/);
  const styles = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(styles, /\.avatar-preview \.avatar-character\{width:100%;height:100%;aspect-ratio:1\}/);
  const editor = appSource.slice(appSource.indexOf('function avatarEditor('), appSource.indexOf('function renderCampusProfile('));
  assert.match(editor, /data-action="avatar-option"/);
  const avatarChoices = editor.slice(editor.indexOf('avatarOptions.map'), editor.indexOf('avatar-background-picker'));
  assert.doesNotMatch(avatarChoices, /<span>\$\{label\}<\/span>/);
  assert.match(avatarChoices, /avatar-option-art/);
  assert.match(editor, /data-action="avatar-bg"/);
  assert.doesNotMatch(editor, /open-choice-picker/);
  assert.match(appSource, /function renderInlineThemeOptions\(\)/);
  assert.match(appSource, /preview\.outerHTML = `<div class="theme-grid"/);
});

test('tag pickers update selection and search in place while preserving modal scroll', () => {
  const appSource = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  const profileToggle = appSource.slice(appSource.indexOf("case 'toggle-profile-tag-option'"), appSource.indexOf("case 'toggle-profile-tag-custom'"));
  const choiceToggle = appSource.slice(appSource.indexOf("case 'choose-choice-option'"), appSource.indexOf("case 'confirm-choice-picker'"));
  const searchUpdater = appSource.slice(appSource.indexOf('function updateChoiceSearch'), appSource.indexOf('function showProfile'));
  assert.match(profileToggle, /updateProfileTagPanelSummary\(\)/);
  assert.doesNotMatch(profileToggle, /profileTagPanelMarkup\(\)/);
  assert.match(choiceToggle, /syncChoicePickerSelection\(\)/);
  assert.doesNotMatch(choiceToggle, /renderChoicePicker\(\)/);
  assert.match(searchUpdater, /ensureChoiceSearchResults\(\)/);
  assert.doesNotMatch(searchUpdater, /renderChoicePicker\(\)/);
  assert.match(appSource, /restoreModalScroll\(root, profileTagParentModalScroll\)/);
  assert.match(appSource, /restoreModalScroll\(root, choiceParentModalScroll\)/);
});

test('mock discovery contains 100 unique, varied candidate profiles', () => {
  const candidates = initialState.candidates;
  assert.equal(candidates.length, 100);
  assert.equal(new Set(candidates.map((person) => person.nickname)).size, 100);
  assert.equal(new Set(candidates.map((person) => person.avatar)).size, avatarOptions.length);
  assert.equal(new Set(candidates.map((person) => person.avatarBg)).size, avatarBackgrounds.length);
  assert.ok(new Set(candidates.map((person) => `${person.avatar}|${person.avatarBg}`)).size >= 40);
  for (const field of ['major','year','gender','zodiac','mbti','religion','hometown','courses','clubs','availability','interests','personalityTags','languages','dorm']) {
    assert.ok(candidates.every((person) => person[field] && (!Array.isArray(person[field]) || person[field].length)), `candidate missing ${field}`);
  }
  assert.ok(candidates.every((person) => !person.appearanceTags || Array.isArray(person.appearanceTags)), 'legacy appearance tags remain optional arrays during taxonomy migration');
  assert.ok(new Set(candidates.map((person) => person.interests.length)).size > 1);
  assert.ok(new Set(candidates.map((person) => person.personalityTags.length)).size > 1);
  assert.ok(candidates.every((person) => !person.appearanceTags?.length), 'appearance tags were removed or migrated into personality style');
  assert.equal(initialState.requests.filter((request) => request.status === 'pending').length, 10);
});

test('explore prioritizes shared tags and fills responsive row budgets', () => {
  const appSource = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(appSource, /function exploreTagRowsForViewport\(key\)[\s\S]*?if \(key === 'interests'\) return window\.innerHeight < 720 \? 3 : 4;[\s\S]*?return 2;/);
  assert.match(appSource, /const exploreTagGroups = \[[\s\S]*?'personalityTags', '個性與風格'/);
  assert.doesNotMatch(appSource.slice(appSource.indexOf('const exploreTagGroups ='), appSource.indexOf('function getVisibleTagRecords')), /appearanceTags/);
  assert.match(appSource, /if \(remaining === 1\) visibleCount = chips\.length/);
  assert.match(appSource, /more\.textContent = `\+\$\{remaining\}`/);
  assert.match(appSource, /function getCommonProfileValues\([\s\S]*?theirs\.filter\(\(value\) => mineValues\.has\(value\)\)/);
  assert.match(appSource, /data-action="toggle-explore-tag-group"/);
  assert.match(appSource, /aria-expanded="false"/);
  assert.match(appSource, /aria-expanded="true"/);
  assert.match(appSource, /共同/);
});

test('incoming invite cards open a full profile with accept and skip actions', () => {
  const appSource = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(appSource, /data-action="request-profile"/);
  assert.match(appSource, /function showRequestProfile\([\s\S]*?renderPeerDetails\(person\)/);
  assert.match(appSource, /data-action="accept-request"[^>]*>✓ 同意/);
  assert.match(appSource, /data-action="decline-request"[^>]*>略過/);
  for (const label of ['共同課程','社團','共同空堂','興趣','個性','語言','宿舍']) assert.ok(appSource.includes(`"${label}"`), `missing invite detail ${label}`);
  assert.doesNotMatch(appSource.slice(appSource.indexOf('function renderPeerDetails'), appSource.indexOf('const searchFilterLabels')), /renderPeerDetailRow\("外表"/);
});

test('ended and cancelled groups disappear from the inbox instead of remaining read-only', () => {
  const appSource = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  const rulesSource = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
  assert.match(appSource, /const groups = s\.activities\.filter\(\(activity\) => \(activity\.joined \|\| activity\.host === s\.profile\.nickname\) && !activityIsEnded\(activity\)\)/);
  assert.doesNotMatch(appSource, /唯讀|archive-notice|readOnlyGroup/);
  assert.match(rulesSource, /parentGroup\(\)\.data\.endsAt > request\.time/);
  assert.doesNotMatch(appSource, /活動結束 72 小時後封存，30 天後刪除/);
  assert.doesNotMatch(rulesSource, /scheduledDeletion|deleteAfter|archiveAfter/);
});

test('clicks inside a modal do not trigger backdrop dismissal', () => {
  const appSource = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(appSource, /<div class="modal-backdrop"><section class="modal"/);
  assert.match(appSource, /if \(event\.target\.matches\('\.modal-backdrop'\)\) \{ closeModal\(\); return; \}/);
});

test('free join, approval join, capacity, and group membership are enforced', () => {
  verifiedSession();
  service.joinActivity('a2');
  assert.equal(service.state().activities.find((a) => a.id === 'a2').joined, true);
  service.joinActivity('a2');
  assert.equal(service.state().activities.find((a) => a.id === 'a2').joined, false);
  service.joinActivity('a1'); // Leave the demo host activity.
  service.joinActivity('a1'); // Submit an approval request.
  const req = service.state().activities.find((a) => a.id === 'a1').joinRequests.find((r) => r.userId === 'me');
  assert.equal(req.status, 'pending');
  service.respondActivityRequest('a1', req.id, true);
  assert.equal(service.state().activities.find((a) => a.id === 'a1').joined, true);
  assert.equal(req.applicantProfile.nickname, service.state().profile.nickname);
  assert.equal(req.applicantProfile.major, service.state().profile.major);
  assert.ok(Array.isArray(req.applicantProfile.interests));
  service.state().activities.find((a) => a.id === 'a2').members = 16;
  assert.throws(() => service.joinActivity('a2'), /名額已滿/);
  service.sendGroupMessage('a3', '群組測試');
  assert.equal(service.state().activities.find((a) => a.id === 'a3').messages.at(-1).text, '群組測試');
  service.joinActivity('a3');
  assert.throws(() => service.sendGroupMessage('a3', '不可送出'), /只有活動成員/);
});

test('activity capacity has no fixed application ceiling; hosts choose the capacity and review applicant basics', () => {
  verifiedSession();
  const appSource = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  const serviceSource = readFileSync(new URL('../src/services/app-service.js', import.meta.url), 'utf8');
  const categories = ['讀書學習','運動健身','語言交流','興趣交流','美食探索','戶外活動','校園生活','志工服務'];
  assert.ok(categories.every((category) => appSource.includes(`'${category}'`)));
  assert.doesNotMatch(appSource, /name="limit" type="number" min="2" max="50"/);
  assert.match(appSource, /applicantProfile/);
  assert.match(appSource, /applicant\.major/);
  assert.match(appSource, /applicant\.year/);
  assert.doesNotMatch(appSource, /applicant\.intro|自我介紹/);
  assert.match(serviceSource, /Number\.isSafeInteger\(limit\)/);

  service.createActivity({ title: '大型校園交流', category: '校園生活', date: '6/1 14:00', place: '校內廣場', limit: 5000, description: '測試自訂人數', joinMode: '自由加入' });
  const activity = service.state().activities[0];
  assert.equal(activity.limit, 5000);
  activity.joined = false;
  activity.members = 4999;
  service.joinActivity(activity.id);
  assert.equal(activity.members, 5000);
  activity.joined = false;
  assert.throws(() => service.joinActivity(activity.id), /名額已滿/);
});

test('host cancellation immediately removes the activity and group inbox safely falls back to an icon', async () => {
  verifiedSession();
  const appSource = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  service.createActivity({ title: '取消後應消失', category: '讀書', date: '6/1 14:00', place: '圖書館', limit: 8, description: '', joinMode: '自由加入' });
  const activity = service.state().activities[0];
  await service.cancelActivity(activity.id);
  assert.equal(service.state().activities.some((item) => item.id === activity.id), false);
  assert.match(appSource, /esc\(activity\.emoji \|\| '🎓'\)/);
  assert.doesNotMatch(appSource, /<span class="group-avatar">\$\{activity\.emoji\}<\/span>/);
});

test('profile editor uses categorized single-select MBTI and zodiac fields', () => {
  const appSource = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  const profileEditor = appSource.slice(appSource.indexOf('function renderProfileCardEditor'), appSource.indexOf('function editProfileSection'));
  assert.match(profileEditor, /kind: 'mbti-profile', name: 'mbti'/);
  assert.match(profileEditor, /kind: 'zodiac-profile', name: 'zodiac'/);
  assert.doesNotMatch(profileEditor, /<select name="(?:mbti|zodiac)"/);
  assert.match(appSource, /'分析家 NT': \['INTJ', 'INTP', 'ENTJ', 'ENTP'\]/);
  assert.match(appSource, /'外交家 NF': \['INFJ', 'INFP', 'ENFJ', 'ENFP'\]/);
  assert.match(appSource, /'火象星座': \['牡羊', '獅子', '射手'\]/);
  assert.match(appSource, /'水象星座': \['巨蟹', '天蠍', '雙魚'\]/);
  assert.match(appSource, /'mbti-profile': \{ title: '選擇 MBTI', groups: mbtiGroups, multiple: false/);
  assert.match(appSource, /'zodiac-profile': \{ title: '選擇星座', groups: zodiacGroups, multiple: false/);
  assert.match(appSource, /mbti: \['不知道','其他'\]\.includes\(text\('mbti'\)\) \? text\('mbti'\) : text\('mbti'\)\.toUpperCase\(\)/);
  assert.match(appSource, /zodiac: text\('zodiac'\)/);
});

test('report, block, and deletion are local mock actions', () => {
  verifiedSession();
  service.report('f1');
  service.block('f1');
  assert.equal(service.state().lastReport.status, 'mock-received');
  assert.deepEqual(service.state().blocked, ['f1']);
  service.deleteAccount();
  assert.equal(service.state().session, null);
  assert.equal(localStorage.getItem('campus-friends-prototype-v1'), null);
});
