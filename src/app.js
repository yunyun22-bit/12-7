import { service } from './services/app-service.js?v=group-cleanup-20261216';
import { themes, avatarOptions, avatarBackgrounds } from './data/mock-data.js?v=nicecu-firebase-prototype-20261215';
import { majorGroups, clubGroups } from './data/campus-options.js';
import { courseCatalog, courseCatalogIsLive, courseCatalogUpdatedAt, loadCourseCatalog } from './data/course-catalog.js';
import { interestGroups, personalityGroups } from './data/profile-tag-groups.js?v=profile-tag-taxonomy-20261215';
import { migrateProfileTags } from './data/profile-tag-migration.js?v=profile-tag-taxonomy-20261215';

const dormOptions = [['女14舍','女14舍'],['國際學舍','國際學舍'],['男11舍','男11舍（115學年為女宿）'],['男5舍','男5舍（研究生宿舍）'],['男6舍','男6舍'],['男7舍','男7舍'],['男13舍','男13舍'],['女1舍','女1舍'],['女3舍','女3舍'],['女2舍','女2舍'],['女4舍','女4舍'],['男3舍','男3舍（115學年為女宿）'],['男9A舍','男9A舍'],['男9B舍','男9B舍'],['男12舍','男12舍'],['曦望居','曦望居'],['中大會館','中大會館'],['外宿','外宿']];
const dormGroups = { '中央宿舍': dormOptions.filter(([value]) => value !== '外宿').map(([value]) => value), '其他住宿': ['外宿'] };
const app = document.querySelector('#app');
const toastRoot = document.querySelector('#toast-root');
const APP_VERSION = '1.1.8';
const SEARCH_PAGE_SIZE = 24;
let searchResultsVisible = SEARCH_PAGE_SIZE;
let loadingSearchMore = false;
let selectedFriendId = null;
let requestMode = false;
let requestTab = 'received';
let sentInviteStatus = 'pending';
let choicePickerState = null;
let choiceParentModalHTML = null;
let choiceParentModalScroll = null;
let profileTagPanelState = null;
let profileTagParentModalHTML = null;
let profileTagParentModalScroll = null;
let profileTagPanelTouchY = null;
let searchFilters = { major: '', year: '', course: [], dorm: '', club: '', interest: [], language: [], availability: [], studentType: '', zodiac: '', mbti: '' };
let searchKeyword = '';
let searchQuickFilters = { sameMajor: false, commonAvailability: false, commonCourse: false };
let searchFiltersOpen = false;
let searchSort = null;
let searchSectionsOpen = { department: false, schedule: false, 'zodiac-mbti': false, club: false, interest: false, connection: false };
let activityFilter = '全部';
let activityOnlyOpenSpots = false;
let activityOnlyMyFreeTime = false;
let activityExpiryTimer = null;
const sendingFriendMessages = new Set();
let messageTab = 'friends';
let mobileChatOpen = false;
let selectedGroupId = null;
let icebreakerRotation = 0;
let currentExploreCandidateId = null;
let lastSkippedCandidateId = null;
let restoredExploreCandidateId = null;
let skipUndoTimeout = null;
let inviteFeedback = null;
let inviteFeedbackTimeout = null;
let onboardingStepIndex = 0;
let onboardingDraft = {};
let onboardingCustomOptions = {};
let onboardingIsOptional = false;
let profileReminderTimer = null;
let profileReminderShown = false;
let personalSettingSection = '';
let coursePickerState = null;
let firebaseAuthMode = 'login';
const expandedExploreTagGroups = new Set();
const expandedSearchTagCards = new Set();
let exploreTagFitFrame = 0;
const courseCatalogPromise = loadCourseCatalog();

const profileBackgroundOptions = {
  religion: ['不公開','無宗教','佛教','道教','基督宗教','伊斯蘭教','其他'],
  hometown: ['台北市','新北市','桃園市','台中市','台南市','高雄市','基隆市','新竹市','嘉義市','新竹縣','苗栗縣','彰化縣','南投縣','雲林縣','嘉義縣','屏東縣','宜蘭縣','花蓮縣','台東縣','澎湖縣','金門縣','連江縣','其他']
};
const languageGroups = { '常用語言': ['中文', '英文', '日文', '韓文', '法文', '德文', '西班牙文', '泰文', '越南文', '印尼文', '其他'] };
const weekdayNames = ['週一', '週二', '週三', '週四', '週五'];
const classPeriods = [['第1節','08:00–08:50'],['第2節','09:00–09:50'],['第3節','10:00–10:50'],['第4節','11:00–11:50'],['午休','12:00–12:50'],['第5節','13:00–13:50'],['第6節','14:00–14:50'],['第7節','15:00–15:50'],['第8節','16:00–16:50'],['第9節','17:00–17:50'],['第A節','18:00–18:50'],['第B節','19:00–19:50'],['第C節','20:00–20:50'],['第D節','21:00–21:50']];
const availabilityGroups = { '週六、週日': ['週六', '週日'] };
const mbtiGroups = {
  '分析家 NT': ['INTJ', 'INTP', 'ENTJ', 'ENTP'],
  '外交家 NF': ['INFJ', 'INFP', 'ENFJ', 'ENFP'],
  '守護者 SJ': ['ISTJ', 'ISFJ', 'ESTJ', 'ESFJ'],
  '探險家 SP': ['ISTP', 'ISFP', 'ESTP', 'ESFP'],
  '尚未確定': ['不知道', '其他']
};
const zodiacGroups = {
  '火象星座': ['牡羊', '獅子', '射手'],
  '土象星座': ['金牛', '處女', '摩羯'],
  '風象星座': ['雙子', '天秤', '水瓶'],
  '水象星座': ['巨蟹', '天蠍', '雙魚']
};
const activityCategoryOptions = {
  '吃飯': { emoji: '🍜', style: 'food' },
  '運動': { emoji: '🏸', style: 'sport' },
  '讀書': { emoji: '📚', style: 'study' },
  '桌遊': { emoji: '🎲', style: 'art' },
  '校園活動': { emoji: '🎓', style: 'campus' }
};

function getOnboardingDefinitions() {
  return [
    { id: 'avatar', type: 'avatar' },
    { id: 'basic', type: 'basic' },
    { id: 'languages', type: 'languages' },
    { id: 'interests', type: 'tagMacro', macro: 'interests', major: '興趣', categories: Object.keys(interestGroups) },
    { id: 'personalityTags', type: 'tagMacro', macro: 'personalityTags', major: '個性', categories: Object.keys(personalityGroups) },
    { id: 'campus', type: 'campus' }
  ];
}

function getOnboardingSteps() {
  const definitions = getOnboardingDefinitions();
  const steps = onboardingIsOptional ? definitions : definitions.filter((step) => ['avatar', 'basic'].includes(step.type));
  if (!window.matchMedia?.('(max-width: 600px)').matches) return steps;
  return steps.flatMap((step) => step.type === 'tagMacro'
    ? step.categories.map((category, index) => ({ ...step, categories: [category], mobileCategoryPage: true, lastCategoryPage: index === step.categories.length - 1 }))
    : [step]);
}

const esc = (v = '') => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const initials = (s) => esc(s).slice(0, 1);
const legacyAvatarRoles = { '🐱': 'cat', '🐈': 'cat', '🦊': 'cat', '🐶': 'dog', '🐕': 'dog', '🐹': 'dog', '🐻': 'bear', '🐼': 'bear', '🐨': 'bear', '🦁': 'bear', '🐯': 'bear', '🐰': 'rabbit', '🐇': 'rabbit', '🐧': 'rabbit', '🐥': 'rabbit', '🦉': 'bat', '🦇': 'bat', '🐢': 'bat', '🐙': 'bat', '🐸': 'bat', '🦌': 'bear', '😇': 'angel', '👼': 'angel' };
const avatarAssetUrl = (file) => new URL(`../assets/avatars/characters/${file}`, import.meta.url).href;
let avatarRenderId = 0;
const avatarCharacter = (symbol) => {
  const role = avatarOptions.some(({ id }) => id === symbol) ? symbol : (legacyAvatarRoles[symbol] || 'cat');
  const option = avatarOptions.find(({ id }) => id === role) || avatarOptions[0];
  const filterId = `avatar-gray-background-${role}-${++avatarRenderId}`;
  return `<svg class="avatar-character avatar-${role}" viewBox="0 0 100 100" role="img" aria-label="${esc(option.label)}" focusable="false"><defs><filter id="${filterId}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 .333 .333 .333 0 -.82"/><feComponentTransfer><feFuncA type="linear" slope="5.6" intercept="0"/></feComponentTransfer></filter></defs><image href="${avatarAssetUrl(option.image)}" x="0" y="0" width="100" height="100" preserveAspectRatio="xMidYMid meet" filter="url(#${filterId})"/></svg>`;
};
const avatarBackground = (value) => avatarBackgrounds.find(({ value: color }) => color === value)?.value || avatarBackgrounds[0].value;
const avatar = (symbol, extra = '', background = '') => `<span class="avatar ${extra}" style="--avatar-bg:${avatarBackground(background)}" aria-hidden="true">${avatarCharacter(symbol)}</span>`;
const badge = (text, cls = '') => `<span class="badge ${cls}">${esc(text)}</span>`;
const peerVerificationBadge = (person) => person?.isMock ? badge('模擬人物', 'sand') : badge('✓ 已用學校信箱驗證', 'green');
const normalizeCourseTitle = (value) => String(value || '').split('｜')[0].trim();
const localDateKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
function renderChoiceField({ id, kind, name, label, selected = [], multiple = false, placeholder = '請選擇', fullWidth = false, hint = '', tagGroup = '', required = false }) {
  const values = (Array.isArray(selected) ? selected : selected ? [selected] : []).filter(Boolean);
  const summary = multiple ? (values.length ? `已選 ${values.length} 項` : placeholder) : (values[0] || placeholder);
  return `<div class="field choice-field ${fullWidth ? 'full-field' : ''}" data-choice-field="${id}" data-choice-multiple="${multiple}" data-choice-name="${name}" data-choice-placeholder="${esc(placeholder)}" ${required ? 'data-required="true"' : ''} ${tagGroup ? `data-tag-group="${esc(tagGroup)}"` : ''}><span class="field-label">${esc(label)}</span><div class="choice-field-control"><button type="button" class="choice-trigger" data-action="open-choice-picker" data-choice="${kind}" data-field-id="${id}" aria-haspopup="dialog" ${required ? 'aria-required="true"' : ''}><span data-choice-summary>${esc(summary)}</span><span class="dropdown-chevron" aria-hidden="true"></span></button>${!multiple ? `<button type="button" class="choice-clear" data-action="clear-choice" aria-label="清除${esc(label)}" ${values.length ? '' : 'hidden'}>×</button>` : ''}</div><div class="choice-values" data-choice-values hidden>${values.map((value) => `<input type="hidden" name="${name}" value="${esc(value)}">`).join('')}${!multiple && !values.length ? `<input type="hidden" name="${name}" value="">` : ''}</div><div class="choice-chips" data-choice-chips>${values.map((value) => badge(value, 'sage')).join('')}</div>${hint ? `<span class="field-hint">${esc(hint)}</span>` : ''}</div>`;
}

function renderMajorPicker(selected = '', placeholder = '請選擇科系', scope = 'profile', required = false) {
  const hint = scope === 'search' ? '' : '先選學院，再選系所。';
  return renderChoiceField({ id: `major-${scope}`, kind: 'major', name: 'major', label: `科系${required ? '（必填）' : ''}`, selected, placeholder, hint, required });
}

function renderSearchClubPicker(selected = '') {
  return renderChoiceField({ id: 'club-search', kind: 'club-search', name: 'club', label: '社團', selected, placeholder: '不限社團' });
}

function renderSearchDormPicker(selected = '') {
  return renderChoiceField({ id: 'dorm-search', kind: 'dorm-search', name: 'dorm', label: '宿舍', selected, placeholder: '不限宿舍' });
}

function renderClubPicker(selected = []) {
  return renderChoiceField({ id: 'clubs-profile', kind: 'clubs-profile', name: 'clubs', label: '社團', selected, multiple: true, fullWidth: true, placeholder: '選擇社團', hint: '依中央大學社團類別瀏覽，可複選。' });
}

function renderInterestPicker(selected = [], scope = 'profile') {
  const id = `interests-${scope}`;
  if (scope === 'profile') return renderTagGroups({ prefix: 'interest', name: 'interests', groups: interestGroups, selected, savedGroups: service.state().profile.tagSubcategories?.interests, macro: 'interests' });
  const hint = '';
  return renderChoiceField({ id, kind: id, name: 'interests', label: scope === 'search' ? '興趣' : '興趣標籤（必填，至少一項）', selected, multiple: true, fullWidth: true, placeholder: '選擇興趣', hint });
}

const profileTagCategoryLabels = {
  '飲食信仰':'飲食習慣','劇集':'追劇與動畫','動畫':'追劇與動畫','遊戲平台與類型':'遊戲平台類型',
  '實體互動與閱讀':'實體互動與閱讀',
  '室內與球類':'運動','藝術與生活':'藝文手作','生活療癒與小癖好':'小日常',
  '校園與知識探索':'校園生活','考試進修與職涯目標':'考試與職涯目標',
  '語言學習與文化交流':'學語言','程式、數位技能與設計':'程式設計',
  '社群與網路文化':'上網日常','AI 聊天與工具':'用 AI','AI 使用習慣':'用 AI',
  '社交能量與熟悉速度':'社交模式','聊天節奏與溝通風格':'個性',
  '處事態度與思維模式':'價值觀','日常反差與微自嘲':'生活節奏',
  '相處邊界與重視的小事':'相處在意的事'
};
const profileTagCategoryLabel = (category) => profileTagCategoryLabels[category] || category;
const profileTagSection = (key, label = profileTagCategoryLabel(key), sourceKeys = [key], options = undefined, customKeys = sourceKeys, savedFilter = undefined) => ({ key, label, sourceKeys, customKeys, savedFilter, ...(options ? { options } : {}) });
const interestSearchGroups = () => {
  const groups = {};
  for (const [category, options] of Object.entries(interestGroups)) {
    const label = profileTagCategoryLabel(category);
    groups[label] = [...new Set([...(groups[label] || []), ...options])];
  }
  groups['用 AI'] = [...new Set([...(groups['用 AI'] || []), ...(personalityGroups['AI 使用習慣'] || [])])];
  return groups;
};
const profileInterestMajors = [
  { id: 'food', label: '吃喝', categories: ['飲品偏好','美食類型','飲食信仰'] },
  { id: 'media', label: '影視音樂', categories: [profileTagSection('劇集','追劇與動畫',['劇集','動畫']), '題材偏好','曲風類型','參與形式'] },
  { id: 'games', label: '遊戲', categories: ['遊戲平台與類型','實體互動與閱讀'] },
  { id: 'outdoors', label: '運動戶外', categories: ['室內與球類','戶外與旅行'] },
  { id: 'art', label: '藝術生活', categories: ['藝術與生活','生活療癒與小癖好'] },
  { id: 'pets', label: '毛孩', categories: ['毛孩'] },
  { id: 'learning', label: '學習', categories: ['學習','校園與知識探索','考試進修與職涯目標','語言學習與文化交流','程式、數位技能與設計','跨領域知識與學術興趣'] },
  { id: 'network-ai', label: '網路與 AI', categories: ['社群與網路文化',profileTagSection('AI 聊天與工具','用 AI',['AI 聊天與工具','AI 使用習慣'])] }
];
const profileTagCustomCategory = (majorId) => `自訂標籤（${majorId}）`;
const profileTagGroupsFor = (macro) => macro === 'interests'
  ? profileInterestMajors
  : Object.entries(personalityGroups).map(([category], index) => ({ id: `personality-${index}`, label: profileTagCategoryLabel(category), categories: [category] }));

function profileTagEditorModel(profile) {
  profile = migrateProfileTags(profile);
  const customOptions = structuredClone(profile.customTagOptions || { interests: {}, personalityTags: {}, appearanceTags: {} });
  customOptions.interests ||= {};
  customOptions.personalityTags ||= {};
  const selectedByMacro = { interests: new Set(profile.interests || []), personalityTags: new Set(profile.personalityTags || []) };
  const models = {};
  for (const macro of ['interests','personalityTags']) {
    const majors = profileTagGroupsFor(macro);
    const savedGroups = profile.tagSubcategories?.[macro] || {};
    const baseGroups = macro === 'interests' ? interestGroups : personalityGroups;
    const seen = new Set();
    const assigned = new Set();
    const groupModels = majors.map((major) => {
      const sections = major.categories.map((category) => {
        const spec = typeof category === 'string' ? profileTagSection(category) : category;
        const sourceKeys = spec.sourceKeys || [spec.key];
        const customKeys = spec.customKeys || sourceKeys;
        const base = spec.options || [...new Set(sourceKeys.flatMap((key) => baseGroups[key] || []))];
        const extra = [...new Set(customKeys.flatMap((key) => customOptions[macro][key] || []))];
        const saved = [...new Set(sourceKeys.flatMap((key) => savedGroups[key] || []).filter((value) => !spec.savedFilter || spec.savedFilter(value)))];
        const candidates = [...base, ...extra, ...saved];
        const options = candidates.filter((value) => {
          if (!value || seen.has(value)) return false;
          seen.add(value);
          return true;
        });
        const selected = options.filter((value) => selectedByMacro[macro].has(value));
        selected.forEach((value) => assigned.add(value));
        const fieldKey = spec.key;
        const customValues = selected.filter((value) => !base.includes(value));
        if (customValues.length) customOptions[macro][fieldKey] = [...new Set([...(customOptions[macro][fieldKey] || []), ...customValues])];
        return { key: fieldKey, label: spec.label, options, selected };
      });
      const customKey = profileTagCustomCategory(major.id);
      const customOptionsForMajor = customOptions[macro][customKey] || [];
      const customSelected = customOptionsForMajor.filter((value) => selectedByMacro[macro].has(value));
      customSelected.forEach((value) => assigned.add(value));
      sections.push({ key: customKey, label: '自己加的', options: [...new Set(customOptionsForMajor)], selected: customSelected });
      return { ...major, sections };
    });

    const unassigned = [...selectedByMacro[macro]].filter((value) => !assigned.has(value));
    if (unassigned.length) {
      const catchall = groupModels.find((group) => group.id === (macro === 'interests' ? 'art' : 'personality-1')) || groupModels[0];
      if (catchall) {
        const section = catchall.sections.find((item) => item.key === profileTagCustomCategory(catchall.id));
        section.options = [...new Set([...section.options, ...unassigned])];
        section.selected = [...new Set([...section.selected, ...unassigned])];
        customOptions[macro][section.key] = [...new Set([...(customOptions[macro][section.key] || []), ...unassigned])];
      }
    }
    models[macro] = groupModels;
  }
  return { models, customOptions };
}

function renderProfileTagHiddenField(macro, section, major, index) {
  const fieldId = `profile-tag-${macro}-${major.id}-${index}`;
  const listName = macro;
  return `<div class="choice-field profile-tag-hidden-field" data-choice-field="${fieldId}" data-choice-multiple="true" data-choice-name="${listName}" data-choice-placeholder="" data-tag-group="${macro}::${esc(section.key)}" data-profile-tag-major="${major.id}" data-profile-tag-category="${esc(section.key)}" data-profile-tag-options="${esc(JSON.stringify(section.options))}"><span data-choice-summary></span><div data-choice-values>${section.selected.map((value) => `<input type="hidden" name="${listName}" value="${esc(value)}">`).join('')}</div><div data-choice-chips></div></div>`;
}

function renderProfileTagEditor(macro, profile, model) {
  const groups = model.models[macro];
  const allSelected = [...new Set(groups.flatMap((group) => group.sections.flatMap((section) => section.selected)))];
  const hint = macro === 'interests' ? '<p class="profile-tag-guidance">可複選，也可留白；範例供參考，並可自行新增。</p>' : '';
  const summary = `<div class="profile-tag-total"><strong data-profile-tag-total-count>已選 ${allSelected.length}</strong>${macro === 'interests' ? `<span class="profile-tag-soft-warning" data-profile-tag-total-warning ${allSelected.length > 15 ? '' : 'hidden'}>選太多了，人物卡會看起來很擠，建議 15 個以內。</span>` : ''}</div>`;
  const cards = groups.map((group) => {
    const selected = [...new Set(group.sections.flatMap((section) => section.selected))];
    const warning = macro === 'interests' ? `<small class="profile-tag-soft-warning" ${selected.length > 5 ? '' : 'hidden'}>這類標籤較多，人物卡可能會顯得擁擠。</small>` : '';
    return `<button type="button" class="profile-tag-major-card" data-action="open-profile-tag-panel" data-macro="${macro}" data-major="${group.id}" aria-haspopup="dialog"><span class="profile-tag-major-head"><strong>${esc(group.label)}</strong><span class="profile-tag-count">${selected.length ? `已選 ${selected.length}` : '未選'}</span></span><span class="profile-tag-selected-chips">${selected.map((value) => `<span class="profile-tag-selected-chip">${esc(value)}</span>`).join('') || '<span class="profile-tag-empty">尚未選擇</span>'}</span>${warning}</button>`;
  }).join('');
  const hiddenFields = groups.flatMap((group) => group.sections.map((section, index) => renderProfileTagHiddenField(macro, section, group, index))).join('');
  return `<section class="profile-tag-editor" data-profile-tag-editor="${macro}">${summary}${hint}<div class="profile-tag-card-grid">${cards}</div><div class="profile-tag-hidden-fields">${hiddenFields}</div></section>`;
}

function renderTagGroups({ prefix, name, groups, selected = [], savedGroups = {}, macro = name }) {
  const customGroups = service.state().profile.customTagOptions?.[macro] || {};
  groups = Object.fromEntries(Object.entries(groups).map(([category, options]) => [category, [...new Set([...options, ...(customGroups[category] || [])])]]));
  const allKnown = new Set(Object.values(groups).flat());
  const mapped = new Set(Object.values(savedGroups || {}).flat());
  const fields = Object.entries(groups).map(([category, options], index) => {
    const chosen = Array.isArray(savedGroups?.[category]) ? savedGroups[category] : selected.filter((value) => options.includes(value));
    const displayLabel = profileTagCategoryLabel(category);
    return renderChoiceField({ id: `${prefix}-${index}`, kind: `tag-${prefix}-${index}`, name, label: displayLabel, selected: chosen, multiple: true, fullWidth: true, placeholder: `選擇${displayLabel}`, hint: '可複選，也可留白；範例供參考，並可自行新增。', tagGroup: `${macro}::${category}` });
  }).join('');
  const loose = selected.filter((value) => !allKnown.has(value) && !mapped.has(value));
  if (!loose.length) return fields;
  return `${fields}${renderChoiceField({ id: `${prefix}-custom`, kind: `tag-${prefix}-custom`, name, label: '其他自訂標籤（選填）', selected: loose, multiple: true, fullWidth: true, placeholder: '新增自訂標籤' })}`;
}

function renderTagEditorGroup(title, icon, style, fields) {
  return `<section class="tag-editor-group ${style}"><h3><span aria-hidden="true">${icon}</span>${title}</h3><div>${fields}</div></section>`;
}

function renderLanguagePicker(selected = [], scope = 'profile') {
  const id = `languages-${scope}`;
  const hint = scope === 'profile' ? '選填；是否公開可在「資料公開範圍」設定。' : '';
  return renderChoiceField({ id, kind: id, name: 'languages', label: scope === 'search' ? '語言' : '可交流語言（選填）', selected, multiple: true, fullWidth: scope === 'profile', placeholder: '選擇語言', hint });
}

function renderAvailabilityPicker(selected = [], scope = 'profile') {
  const id = `availability-${scope}`;
  const hint = '';
  return renderChoiceField({ id, kind: id, name: 'availability', label: scope === 'search' ? '共同空堂' : '共同空堂（選填）', selected, multiple: true, fullWidth: scope === 'profile', placeholder: '選擇方便時段', hint });
}

function closePicker(picker, restoreFocus = false) {
  if (!picker) return;
  picker.classList.remove('is-open');
  const panel = picker.querySelector('[data-picker-panel], [data-club-panel]');
  const trigger = picker.querySelector('[data-picker-trigger], [data-club-trigger]');
  const search = picker.querySelector('[data-picker-search], [data-club-search]');
  if (panel) panel.hidden = true;
  trigger?.setAttribute('aria-expanded', 'false');
  search?.setAttribute('aria-expanded', 'false');
  search?.removeAttribute('aria-activedescendant');
  picker.querySelectorAll('.is-active').forEach((option) => option.classList.remove('is-active'));
  if (restoreFocus) trigger?.focus();
}

function closeOtherPickers(current) {
  document.querySelectorAll('[data-searchable-picker].is-open, [data-club-picker].is-open').forEach((picker) => {
    if (picker !== current) closePicker(picker);
  });
}

function visiblePickerOptions(picker) {
  const selector = picker.matches('[data-club-picker]') ? '[data-club-option]' : '[data-picker-option]';
  return [...picker.querySelectorAll(selector)].filter((option) => !option.hidden && !option.closest('[data-picker-group], [data-club-group]')?.hidden);
}

function setActivePickerOption(picker, option) {
  picker.querySelectorAll('.is-active').forEach((item) => item.classList.remove('is-active'));
  if (!option) return;
  option.classList.add('is-active');
  const search = picker.querySelector('[data-picker-search], [data-club-search]');
  if (search) search.setAttribute('aria-activedescendant', option.id);
  option.scrollIntoView({ block: 'nearest' });
}

function openPicker(picker) {
  closeOtherPickers(picker);
  picker.classList.add('is-open');
  const panel = picker.querySelector('[data-picker-panel], [data-club-panel]');
  const trigger = picker.querySelector('[data-picker-trigger], [data-club-trigger]');
  const search = picker.querySelector('[data-picker-search], [data-club-search]');
  panel.style.removeProperty('--picker-max-height');
  panel.style.removeProperty('--picker-list-max-height');
  picker.classList.remove('opens-upward');
  panel.hidden = false;
  const triggerRect = trigger.getBoundingClientRect();
  const preferredHeight = Math.min(360, window.innerHeight * 0.54);
  const spaceBelow = window.innerHeight - triggerRect.bottom - 8;
  const spaceAbove = triggerRect.top - 8;
  const opensUpward = spaceBelow < preferredHeight && spaceAbove > spaceBelow;
  const availableHeight = Math.max(120, Math.min(preferredHeight, opensUpward ? spaceAbove : spaceBelow));
  picker.classList.toggle('opens-upward', opensUpward);
  panel.style.setProperty('--picker-max-height', `${availableHeight}px`);
  panel.style.setProperty('--picker-list-max-height', `${Math.max(42, availableHeight - 82)}px`);
  trigger.setAttribute('aria-expanded', 'true');
  search.setAttribute('aria-expanded', 'true');
  search.value = '';
  if (picker.matches('[data-searchable-picker]')) filterSearchablePicker(picker);
  else filterClubPicker(picker);
  const selected = picker.matches('[data-searchable-picker]')
    ? picker.querySelector('[data-picker-option][aria-selected="true"]')
    : picker.querySelector('[data-club-option] input:checked')?.closest('[data-club-option]');
  setActivePickerOption(picker, selected && !selected.hidden ? selected : visiblePickerOptions(picker)[0]);
  search.focus();
}

function updateSearchablePickerSelection(picker, value) {
  const option = [...picker.querySelectorAll('[data-picker-option]')].find((item) => item.dataset.value === value);
  if (!option) return;
  picker.querySelector('[data-picker-value]').value = value;
  picker.querySelector('[data-picker-label]').textContent = value || picker.dataset.placeholder;
  picker.querySelector('[data-picker-clear]').hidden = !value;
  for (const item of picker.querySelectorAll('[data-picker-option]')) {
    const selected = item === option;
    item.classList.toggle('is-selected', selected);
    item.setAttribute('aria-selected', String(selected));
    item.querySelector('.searchable-option-check').hidden = !selected;
  }
  if (picker.closest('#search-form')) refreshSearchView();
}

function selectSearchableOption(picker, option) {
  updateSearchablePickerSelection(picker, option.dataset.value);
  closePicker(picker, true);
}

function filterSearchablePicker(picker) {
  const query = picker.querySelector('[data-picker-search]').value.trim().toLocaleLowerCase();
  let matches = 0;
  for (const option of picker.querySelectorAll('[data-picker-option]')) {
    const isEmpty = option.dataset.value === '';
    option.hidden = !isEmpty && Boolean(query) && !option.dataset.search.includes(query);
    if (!isEmpty && !option.hidden) matches++;
  }
  for (const group of picker.querySelectorAll('[data-picker-group]')) {
    group.hidden = ![...group.querySelectorAll('[data-picker-option]')].some((option) => !option.hidden);
  }
  picker.querySelector('[data-picker-empty]').hidden = matches > 0;
  const active = picker.querySelector('.is-active');
  const firstMatch = visiblePickerOptions(picker).find((option) => option.dataset.value !== '');
  if (query && (!active || active.hidden || active.dataset.value === '' || active.closest('[data-picker-group]')?.hidden)) setActivePickerOption(picker, firstMatch);
  else if (!query && (!active || active.hidden || active.closest('[data-picker-group]')?.hidden)) setActivePickerOption(picker, visiblePickerOptions(picker)[0]);
}

function filterClubPicker(picker) {
  const query = picker.querySelector('[data-club-search]').value.trim().toLocaleLowerCase();
  let matches = 0;
  for (const option of picker.querySelectorAll('[data-club-option]')) {
    option.hidden = Boolean(query) && !option.dataset.search.includes(query);
    if (!option.hidden) matches++;
  }
  for (const group of picker.querySelectorAll('[data-club-group]')) {
    group.hidden = ![...group.querySelectorAll('[data-club-option]')].some((option) => !option.hidden);
  }
  picker.querySelector('[data-club-empty]').hidden = matches > 0;
  const active = picker.querySelector('.is-active');
  if (!active || active.hidden || active.closest('[data-club-group]')?.hidden) setActivePickerOption(picker, visiblePickerOptions(picker)[0]);
}

function moveActivePickerOption(picker, direction) {
  const options = visiblePickerOptions(picker);
  if (!options.length) return;
  const active = picker.querySelector('.is-active');
  const currentIndex = options.indexOf(active);
  const nextIndex = currentIndex < 0 ? 0 : (currentIndex + direction + options.length) % options.length;
  setActivePickerOption(picker, options[nextIndex]);
}

function handlePickerKeydown(event) {
  if (event.target.closest('.profile-tag-panel-modal') && event.key === 'Escape') { event.preventDefault(); cancelProfileTagPanel(); return; }
  if (event.target.closest('.choice-picker-modal')) {
    if (event.key === 'Escape') { event.preventDefault(); cancelChoicePicker(); return; }
    const actions = ['choose-choice-category','choose-choice-option','choose-choice-empty'];
    const buttons = [...document.querySelectorAll('#modal-root .choice-picker-modal [data-action]')].filter((button) => actions.includes(button.dataset.action) && !button.hidden);
    if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && (event.target.matches('[data-choice-search]') || actions.includes(event.target.dataset.action))) {
      if (!buttons.length) return;
      event.preventDefault();
      const index = buttons.indexOf(event.target);
      buttons[(index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length].focus();
      return;
    }
  }
  if (event.target.matches('[data-choice-other]') && event.key === 'Enter') {
    event.preventDefault();
    document.querySelector('#modal-root [data-action="add-choice-other"]')?.click();
    return;
  }
  if (event.target.matches('[data-choice-search]')) {
    if (event.key === 'Escape') { event.preventDefault(); cancelChoicePicker(); }
    return;
  }
  const search = event.target.closest('[data-picker-search], [data-club-search]');
  if (!search) {
    if (event.key === 'Escape') document.querySelectorAll('[data-searchable-picker].is-open, [data-club-picker].is-open').forEach((picker) => closePicker(picker));
    return;
  }
  const picker = search.closest('[data-searchable-picker], [data-club-picker]');
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    moveActivePickerOption(picker, event.key === 'ArrowDown' ? 1 : -1);
  } else if (event.key === 'Enter') {
    const active = picker.querySelector('.is-active');
    if (!active) return;
    event.preventDefault();
    if (picker.matches('[data-searchable-picker]')) selectSearchableOption(picker, active);
    else active.querySelector('input[name="clubs"]')?.click();
  } else if (event.key === 'Escape') {
    event.preventDefault();
    closePicker(picker, true);
  }
}

function renderCourseField(scope, selected = [], fullWidth = false, extraMarkup = '') {
  const fieldName = scope === 'profile' ? 'courses' : 'course';
  const label = scope === 'profile' ? '修課' : '共同課程';
  const chips = selected.map((course) => `<button type="button" class="course-selected-chip" data-action="remove-course" data-scope="${scope}" data-course="${esc(course)}" aria-label="取消選擇 ${esc(course)}">${esc(course)} <span aria-hidden="true">×</span></button>`).join('');
  const hint = scope === 'profile' ? '選擇你想公開的修課，可複選。' : '';
  return `<div class="field course-field ${fullWidth ? 'full-field' : ''}" data-course-field="${scope}"><span class="field-label">${label}</span>${extraMarkup}<div class="course-field-row"><div class="course-selected" data-selected-courses>${chips || '<span class="muted tiny">尚未選擇課程</span>'}</div><button class="btn outline small" type="button" data-action="open-course-picker" data-scope="${scope}">⌕　搜尋更多課程</button></div><div data-course-values hidden>${selected.map((course) => `<input type="hidden" name="${fieldName}" value="${esc(course)}">`).join('')}</div><span class="field-hint">${hint}</span></div>`;
}

function updateCourseFieldSelection(field, selected) {
  if (!field) return;
  const scope = field.dataset.courseField;
  const fieldName = scope === 'profile' ? 'courses' : 'course';
  const values = [...new Set(selected.filter(Boolean))];
  field.querySelector('[data-selected-courses]').innerHTML = values.map((course) => `<button type="button" class="course-selected-chip" data-action="remove-course" data-scope="${scope}" data-course="${esc(course)}" aria-label="取消選擇 ${esc(course)}">${esc(course)} <span aria-hidden="true">×</span></button>`).join('') || '<span class="muted tiny">尚未選擇課程</span>';
  field.querySelector('[data-course-values]').innerHTML = values.map((course) => `<input type="hidden" name="${fieldName}" value="${esc(course)}">`).join('');
  for (const option of field.querySelectorAll('input[name="wizardCourse"]')) option.checked = values.includes(option.value);
  if (field.closest('#search-form')) refreshSearchView();
}

function updateCoursePickerResults() {
  const root = document.querySelector('#modal-root');
  if (!root || !coursePickerState) return;
  const query = root.querySelector('[data-course-filter="query"]')?.value.trim().toLocaleLowerCase() || '';
  const group = root?.querySelector('[data-course-filter="group"]')?.value || '';
  const college = root?.querySelector('[data-course-filter="college"]')?.value || '';
  const department = root?.querySelector('[data-course-filter="department"]')?.value || '';
  const kind = root?.querySelector('[data-course-filter="kind"]')?.value || '';
  const filtersActive = Boolean(group || college || department || kind);
  const searching = Boolean(query || filtersActive);
  const selected = new Set(coursePickerState.selected);
  const matches = searching ? courseCatalog.filter((course) => {
    const search = `${course.title} ${course.code} ${course.college} ${course.department} ${course.teachers.join(' ')} ${course.classTimes.join(' ')}`.toLocaleLowerCase();
    const courseKind = course.courseType === 'REQUIRED' ? '必修' : course.courseType === 'ELECTIVE' ? '選修' : '其他';
    const value = course.value || course.title;
    const isSelected = selected.has(value) || selected.has(course.title);
    return !isSelected && (!query || search.includes(query)) && (!group || course.group === group)
      && (!college || String(course.college || '').split('、').includes(college))
      && (!department || String(course.department || '').split('、').includes(department)) && (!kind || courseKind === kind);
  }) : [];
  const resultList = root.querySelector('.course-result-list');
  const shown = matches.slice(0, 60);
  if (resultList) {
    resultList.innerHTML = shown.length ? shown.map((course) => {
      const search = `${course.title} ${course.code} ${course.college} ${course.department} ${course.teachers.join(' ')} ${course.classTimes.join(' ')}`.toLocaleLowerCase();
      const courseKind = course.courseType === 'REQUIRED' ? '必修' : course.courseType === 'ELECTIVE' ? '選修' : '其他';
      const details = [course.group, course.department, `${course.credit ?? '—'} 學分`, courseKind, course.teachers.length ? `教師：${course.teachers.join('、')}` : '', course.classTimes.length ? `時段：${course.classTimes.join('、')}` : '未排時段'].filter(Boolean).join('・');
      const value = course.value || course.title;
      return `<label class="course-result" data-course-row data-search="${esc(search)}" data-group="${esc(course.group)}" data-colleges="${esc(course.college)}" data-departments="${esc(course.department)}" data-kind="${courseKind}"><input type="checkbox" name="course-option" value="${esc(value)}"><span class="course-result-main"><span class="course-result-title"><strong>${esc(course.title)}</strong><small>${esc(course.code)}</small></span><span class="course-result-meta">${esc(details)}</span></span></label>`;
    }).join('') : `<p class="course-picker-empty muted small">${searching ? '沒有符合的課程，試試其他關鍵字或篩選條件。' : '輸入課名、課號、教師，或選擇篩選條件以顯示課程。'}</p>`;
  }
  const resultCount = root?.querySelector('[data-course-result-count]');
  if (resultCount) resultCount.textContent = searching ? `找到 ${matches.length} 門課程${matches.length > shown.length ? `，目前顯示前 ${shown.length} 門` : ''}` : '輸入關鍵字以搜尋課程';
}

function updateCoursePickerSelectionCount() {
  const root = document.querySelector('#modal-root');
  const count = coursePickerState?.selected.length || 0;
  const label = root?.querySelector('[data-course-selected-count]');
  if (label) label.textContent = `已選 ${count} 門`;
}

function renderCoursePickerSelectedMarkup() {
  if (!coursePickerState) return '<span class="muted small">尚未選擇課程</span>';
  return coursePickerState.selected.map((value) => {
    const course = courseCatalog.find((item) => item.value === value || item.title === value);
    const label = course ? `${course.title}・${course.code}` : value;
    return `<span class="course-picker-selected-chip">${esc(label)}<button type="button" data-action="remove-course-picker-selection" data-value="${esc(value)}" aria-label="移除 ${esc(label)}">×</button></span>`;
  }).join('') || '<span class="muted small">尚未選擇課程</span>';
}

function refreshCoursePickerSelection() {
  const chips = document.querySelector('#modal-root [data-course-picker-selected-chips]');
  if (chips) chips.innerHTML = renderCoursePickerSelectedMarkup();
  updateCoursePickerSelectionCount();
  updateCoursePickerResults();
}

function openCoursePicker(scope, selected = []) {
  coursePickerState = { scope, selected: [...new Set(selected)] };
  const groups = [...new Set(courseCatalog.map((course) => course.group).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'zh-Hant'));
  const colleges = [...new Set(courseCatalog.flatMap((course) => String(course.college || '').split('、').filter(Boolean)))].sort((a, b) => a.localeCompare(b, 'zh-Hant'));
  const departments = [...new Set(courseCatalog.flatMap((course) => course.department.split('、')).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'zh-Hant'));
  const selectedMarkup = `<div class="course-picker-selected"><strong>已選課程</strong><div data-course-picker-selected-chips>${renderCoursePickerSelectedMarkup()}</div></div>`;
  const source = courseCatalogIsLive ? `中央大學課程資料${courseCatalogUpdatedAt ? `・更新於 ${new Date(courseCatalogUpdatedAt).toLocaleDateString('zh-TW')}` : ''}` : '目前顯示離線示範課程，網路恢復後會自動同步完整清單。';
  modal('選擇課程', `<div class="course-picker-note">${esc(source)}。開啟後先搜尋課名、課號、教師或時段。</div>${selectedMarkup}<label class="field course-picker-search"><span>搜尋課程</span><input type="search" data-course-filter="query" placeholder="輸入關鍵字開始搜尋" autocomplete="off"></label><details class="course-picker-filters"><summary>依分類縮小範圍</summary><div class="course-filter-grid"><label class="field"><span>課程分類</span><select data-course-filter="group"><option value="">所有分類</option>${groups.map((group) => `<option value="${esc(group)}">${esc(group)}</option>`).join('')}</select></label><label class="field"><span>學院</span><select data-course-filter="college"><option value="">所有學院</option>${colleges.map((college) => `<option value="${esc(college)}">${esc(college)}</option>`).join('')}</select></label><label class="field"><span>系所</span><select data-course-filter="department"><option value="">所有系所</option>${departments.map((department) => `<option value="${esc(department)}">${esc(department)}</option>`).join('')}</select></label><label class="field"><span>課程性質</span><select data-course-filter="kind"><option value="">必修與選修</option><option value="必修">必修</option><option value="選修">選修</option></select></label></div></details><div class="course-picker-results-head"><strong data-course-result-count>輸入關鍵字以搜尋課程</strong><span data-course-selected-count>已選 ${coursePickerState.selected.length} 門</span></div><div class="course-result-list"><p class="course-picker-empty muted small">輸入課名、課號、教師，或選擇篩選條件以顯示課程。</p></div>`, `<button class="btn outline" data-action="close-modal">取消</button><button class="btn primary" data-action="confirm-course-picker" data-scope="${scope}">完成選擇</button>`);
  document.querySelector('#modal-root .modal')?.classList.add('course-picker-modal');
}

function confirmCoursePicker(scope) {
  const field = document.querySelector(`[data-course-field="${scope}"]`);
  if (!field) return;
  const selected = [...new Set(coursePickerState?.selected || [])];
  updateCourseFieldSelection(field, selected);
  coursePickerState = null;
  closeModal();
}
const icon = (glyph) => `<span class="icon" aria-hidden="true">${glyph}</span>`;
const theme = () => themes[service.state().theme] || themes.forest;

function applyTheme() {
  const t = theme();
  document.documentElement.style.setProperty('--brand', t.main);
  document.documentElement.style.setProperty('--brand-soft', t.soft);
  document.documentElement.style.setProperty('--page', t.bg);
  document.documentElement.dataset.theme = service.state().theme || 'forest';
}

function toast(message, kind = 'success') {
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.textContent = message;
  toastRoot.replaceChildren(el);
  document.body.classList.add('toast-visible');
  setTimeout(() => {
    if (el.isConnected) el.remove();
    if (!toastRoot.childElementCount) document.body.classList.remove('toast-visible');
  }, 2000);
}

const brandElement = () => '<span class="brand-wordmark" role="img" aria-label="NiceCU"><span aria-hidden="true">NiceCU</span></span>';
const navigationIcons = {
  explore: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 13.8 10l6.7 2-6.7 2-1.8 6.5L10.2 14l-6.7-2 6.7-2L12 3.5Z"/><path d="m18.2 3 .6 2.2L21 6l-2.2.7-.6 2.1-.7-2.1-2.1-.7 2.1-.8.7-2.2Z"/></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.4"/><path d="m16 16 4.2 4.2"/></svg>',
  activities: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>',
  messages: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16v11H9l-5 3v-14Z"/><path d="M8 10h8m-8 3h5"/></svg>',
  personal: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.5-3.6 3.1-5.5 7-5.5s6.5 1.9 7 5.5"/></svg>',
  invite: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4.5 7 7.5 6 7.5-6"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5-7 7 7 7M8 12h12"/></svg>'
};
const brandLink = (className = '') => `<a class="app-brand-link ${className}" href="#" data-nav="explore" aria-label="NiceCU 首頁">${brandElement()}</a>`;
const navIcon = (name) => `<span class="nav-icon-wrap">${navigationIcons[name] || ''}</span>`;

function navItem(id, label, glyph, active, count = 0) {
  return `<button class="nav-item ${active === id ? 'active' : ''}" data-nav="${id}" aria-current="${active === id ? 'page' : 'false'}">${navIcon(glyph || id)}${count ? `<i class="nav-count">${count}</i>` : ''}<span class="nav-label">${label}</span></button>`;
}

function authView() {
  const status = service.state();
  if (service.isFirebaseMode()) {
    if (status.firebaseStatus === 'connecting' || status.firebaseStatus === 'loading') return `<main class="auth-wrap"><section class="auth-card login-card"><div class="auth-brand">${brandElement()}</div><h1>連線中</h1><p class="muted">正在安全地載入你的校園資料…</p></section></main>`;
    const registration = firebaseAuthMode === 'register';
    return `<main class="auth-wrap"><section class="auth-card login-card"><div class="auth-brand">${brandElement()}</div><p class="eyebrow">中央大學校園交友</p><h1>${registration ? '建立帳號' : '登入 NiceCU'}</h1><p class="muted">使用 @g.ncu.edu.tw 學校信箱。信箱驗證後即可進入校園功能。</p><form id="firebase-auth-form" class="stack-form"><label for="firebase-email">中央大學學生信箱</label><div class="input-icon">${icon('✉')}<input id="firebase-email" name="email" type="email" required autocomplete="email" placeholder="name@g.ncu.edu.tw"></div><label for="firebase-password">密碼</label><input id="firebase-password" name="password" type="password" minlength="8" ${registration ? 'required autocomplete="new-password"' : 'required autocomplete="current-password"'} placeholder="至少 8 個字元">${registration ? '<label class="terms-consent"><input type="checkbox" name="termsConsent" required><span>我已閱讀並同意<a href="./privacy-policy.html" target="_blank" rel="noopener">隱私政策</a>與<a href="./terms-of-service.html" target="_blank" rel="noopener">使用條款</a></span></label>' : '<button type="button" class="text-button forgot-password-button" data-action="send-password-reset">忘記密碼？寄送重設信</button>'}<button class="btn primary full" type="submit">${registration ? '註冊並寄送驗證信' : '登入'}</button></form><p class="auth-mode-switch">${registration ? '已經有帳號？' : '還沒有帳號？'} <button type="button" class="text-button" data-action="auth-mode" data-value="${registration ? 'login' : 'register'}">${registration ? '返回登入' : '建立帳號'}</button></p><p class="auth-legal-links"><a href="./privacy-policy.html" target="_blank" rel="noopener">隱私政策</a><span>·</span><a href="./terms-of-service.html" target="_blank" rel="noopener">使用條款</a></p><p class="auth-foot">已用學校信箱驗證後才可使用探索、搜尋與互動功能。</p></section></main>`;
  }
  return `<main class="auth-wrap"><section class="auth-card login-card"><div class="auth-brand">${brandElement()}</div><p class="eyebrow">校園交友原型試用</p><h1>在共同生活圈，<br>認識新朋友。</h1><p class="muted">輸入中央大學學生信箱開始體驗。這是本機模擬登入，不會連接帳號服務或寄送郵件。</p>${service.firebaseNotice() ? `<div class="privacy-callout" role="status">${esc(service.firebaseNotice())}</div>` : ''}<form id="school-email-login-form" class="stack-form"><label for="school-email">中央大學學生信箱</label><div class="input-icon">${icon('✉')}<input id="school-email" name="schoolEmail" type="email" required autocomplete="email" placeholder="name@g.ncu.edu.tw"></div><p class="field-note">僅接受 @g.ncu.edu.tw 格式；信箱資格不會在原型中實際驗證。</p><button class="btn primary full" type="submit">開始模擬體驗</button></form><div class="login-notice">個人資料與互動內容皆為虛構原型資料</div></section><p class="auth-foot">友誼為主｜匿名頭貼｜由你決定分享哪些資料</p></main>`;
}

function verificationView() {
  const email = esc(service.state().session?.email || '你的學校信箱');
  return `<main class="auth-wrap"><section class="auth-card login-card verification-card"><div class="auth-brand">${brandElement()}</div><p class="eyebrow">完成信箱驗證</p><h1>請先驗證學校信箱</h1><p class="muted">請查看 <strong>${email}</strong> 的收件匣，點開驗證連結後回來重新檢查。若沒有看到郵件，可使用下方按鈕重寄。</p><div class="privacy-callout" role="note">也請檢查垃圾郵件、促銷郵件與學校信箱過濾規則。學校信箱可能會攔截 Firebase 預設寄件網域的郵件。</div><div class="verification-actions"><button class="btn primary full" type="button" data-action="refresh-email-verification">我已完成驗證，重新檢查</button><button class="btn outline full" type="button" data-action="resend-verification-email">重新寄送驗證信</button><button class="text-button" type="button" data-action="signout">登出</button></div><p class="auth-foot">我們只會顯示「已用學校信箱驗證」，不會公開你的信箱。</p></section></main>`;
}

function firebaseFailureView() {
  const state = service.state();
  const message = esc(state.firebaseError || '資料服務暫時無法使用。');
  const code = esc(state.firebaseErrorCode || 'unknown');
  const path = esc(state.firebaseErrorPath || 'Firebase 初始化');
  const emailVerified = state.firebaseEmailVerified === true ? 'true' : 'false';
  const emailVerifiedClaim = state.firebaseEmailVerifiedClaim === null ? '尚未取得' : String(state.firebaseEmailVerifiedClaim);
  return `<main class="auth-wrap"><section class="auth-card login-card"><div class="auth-brand">${brandElement()}</div><h1>暫時無法載入資料</h1><p class="muted">${message}</p><div class="privacy-callout firebase-diagnostic" role="status"><strong>錯誤代碼：</strong><code>${code}</code><br><strong>失敗路徑：</strong><code>${path}</code><br><strong>Auth emailVerified：</strong><code>${emailVerified}</code><br><strong>ID token email_verified：</strong><code>${emailVerifiedClaim}</code></div><div class="verification-actions"><button class="btn primary full" type="button" data-action="retry-firebase">重試連線</button><button class="btn outline full" type="button" data-action="signout">登出</button></div></section></main>`;
}

function onboardingView() {
  const p = service.state().profile;
  const steps = getOnboardingSteps();
  onboardingStepIndex = Math.max(0, Math.min(onboardingStepIndex, steps.length - 1));
  const step = steps[onboardingStepIndex];
  const progressLabel = `第 ${onboardingStepIndex + 1}／${steps.length} 步`;
  const stepContent = step.type === 'avatar' ? `<section class="onboarding-avatar"><strong>設定虛擬頭貼</strong>${avatarEditor(true)}</section>` : step.type === 'basic' ? renderOnboardingBasicPage(p) : step.type === 'tagMacro' ? renderOnboardingTagMacroPage(step, p) : step.type === 'campus' ? renderOnboardingCampusPage(p) : renderOnboardingOptionPage('語言', '可交流語言', Object.values(languageGroups).flat(), onboardingDraft.languages || p.languages || [], 'languages');
  const title = step.type === 'tagMacro' ? step.major : step.type === 'avatar' ? '頭貼' : step.type === 'basic' ? '個人資料' : step.type === 'campus' ? '校園生活' : '語言';
  const subtitle = step.type === 'tagMacro' ? step.mobileCategoryPage ? '本頁是一個小分類，可選擇多項，也可以先略過。' : '按小分類瀏覽完整選項；不確定的細項可以先略過。' : step.type === 'avatar' ? '挑選角色與背景色，之後也能修改。' : step.type === 'basic' ? '填完暱稱、科系與年級即可；其他欄位選填。' : step.type === 'campus' ? '語言與修課都是選填，想補充再選即可。' : '可複選，也能新增自訂選項。';
  const selectionHint = step.type === 'avatar' ? '選擇一個你喜歡的角色。' : step.type === 'basic' ? '只需填寫暱稱、科系與年級；其他資料都可略過。' : step.type === 'tagMacro' ? step.mobileCategoryPage ? '每個小分類都可略過；興趣、個性與風格標籤可跨類別複選。' : '小分類可留白；本頁至少選一項，可跨分類複選。' : step.type === 'campus' ? '可交流語言與修課都選填，也可以直接完成設定。' : step.type === 'languages' ? '可交流語言選填，也可新增自訂選項。' : '可複選一項以上，也可自行新增選項。';
  const isAvatarStep = step.type === 'avatar';
  const hints = isAvatarStep ? '' : `<div class="wizard-page-hints"><p class="wizard-selection-hint">${selectionHint}</p><p class="wizard-privacy-hint">資料後續可自行修改公開範圍。</p></div>`;
  return `<main class="auth-wrap ${isAvatarStep ? 'onboarding-avatar-view' : ''}"><section class="auth-card onboarding-card onboarding-wizard"><div class="auth-brand">${brandElement()}</div><p class="eyebrow">模擬登入完成 · ${onboardingIsOptional ? '個人資料補充' : '初次設定'}</p><h1>${title}</h1><h2 class="wizard-subtitle">${subtitle}</h2>${hints}<form id="onboarding-form" class="stack-form"><section class="wizard-page">${stepContent}</section><div class="wizard-progress"><div><span>設定進度</span><strong class="wizard-step-caption">${progressLabel}</strong></div><progress max="${steps.length}" value="${onboardingStepIndex + 1}"></progress></div><footer class="wizard-navigation">${onboardingStepIndex ? '<button class="btn outline" type="button" data-action="onboarding-previous">上一步</button>' : '<span></span>'}${onboardingStepIndex < steps.length - 1 ? '<button class="btn primary" type="button" data-action="onboarding-next">下一步</button>' : '<button class="btn primary" type="submit">完成設定</button>'}</footer></form></section><div id="modal-root"></div><p class="auth-foot">匿名頭貼與內容可隨時修改</p></main>`;
}

function renderWizardOptions(label, options, selected = [], name = 'wizardOption', multiple = true, required = !multiple) {
  const chosen = new Set(selected || []);
  return `<fieldset class="wizard-field" ${required ? 'aria-required="true"' : ''}><legend>${esc(label)}${required ? '<b class="required-mark" aria-hidden="true">*</b>' : ''}</legend><div class="wizard-option-grid">${options.map((option) => `<label class="wizard-option ${chosen.has(option) ? 'selected' : ''}"><input type="${multiple ? 'checkbox' : 'radio'}" name="${name}" value="${esc(option)}" ${chosen.has(option) ? 'checked' : ''}><span>${esc(option)}</span></label>`).join('')}</div></fieldset>`;
}

function renderOnboardingBasicPage(profile) {
  const p = { ...profile, ...(onboardingDraft.basic || {}) };
  const zodiac = ['牡羊','金牛','雙子','巨蟹','獅子','處女','天秤','天蠍','射手','摩羯','水瓶','雙魚'];
  const mbti = Object.values(mbtiGroups).flat();
  const majorOptions = Object.entries(majorGroups).map(([faculty, options]) => `<optgroup label="${esc(faculty)}">${options.map((major) => `<option value="${esc(major)}" ${p.major === major ? 'selected' : ''}>${esc(major)}</option>`).join('')}</optgroup>`).join('');
  const hometowns = profileBackgroundOptions.hometown;
  return `<div class="wizard-basic-grid"><label class="field"><span>匿名暱稱<b class="required-mark" aria-hidden="true">*</b></span><input name="nickname" value="${esc(p.nickname)}" maxlength="20" required></label><label class="field wizard-major-picker"><span>科系<b class="required-mark" aria-hidden="true">*</b></span><select name="major" required><option value="" ${p.major ? '' : 'selected'} disabled>請選擇科系</option>${majorOptions}</select></label>${renderWizardOptions('年級', ['大一','大二','大三','大四','碩士班','博士班'], p.year ? [p.year] : [], 'year', false, true)}<details class="wizard-optional-fields"><summary>其他選填資料（可略過）</summary><div class="wizard-optional-grid">${renderWizardOptions('性別（選填）', ['女性','男性','非二元','自我描述'], p.gender ? [p.gender] : [], 'gender', false, false)}${renderWizardOptions('星座（選填）', zodiac, p.zodiac ? [p.zodiac] : [], 'zodiac', false, false)}${renderWizardOptions('MBTI（選填）', mbti, p.mbti ? [p.mbti] : [], 'mbti', false, false)}${renderWizardOptions('宗教信仰（選填）', profileBackgroundOptions.religion, p.religion ? [p.religion] : [], 'religion', false, false)}${renderWizardOptions('家鄉（選填）', hometowns, p.hometown ? [p.hometown] : [], 'hometown', false, false)}</div></details></div>`;
}

function renderOnboardingOptionPage(major, category, options, selected, name) {
  const extras = name === 'languages' ? (service.state().profile.customLanguageOptions || []).concat(onboardingCustomOptions.languages || []) : [];
  return `${renderWizardOptions(category, [...new Set([...options, ...extras])], selected, name, true, name !== 'languages')}<div class="wizard-add-option"><label for="wizard-custom-option">新增自訂選項</label><div><input id="wizard-custom-option" data-wizard-custom-option placeholder="輸入一個選項"><button class="btn outline" type="button" data-action="onboarding-add-option">新增並選取</button></div></div>`;
}

function renderOnboardingTagMacroPage(step, profile) {
  const groups = step.macro === 'interests' ? interestGroups : personalityGroups;
  const sections = step.categories.map((category, index) => {
    const saved = onboardingDraft[step.id]?.[category] || profile.tagSubcategories?.[step.macro]?.[category] || (profile[step.macro] || []).filter((value) => groups[category]?.includes(value));
    const extra = [...(profile.customTagOptions?.[step.macro]?.[category] || []), ...(onboardingCustomOptions[step.macro]?.[category] || [])];
    const options = [...new Set([...(groups[category] || []), ...extra])];
    return `<section class="wizard-tag-category" id="wizard-tag-category-${index}"><h3>${esc(category)}</h3>${renderWizardOptions(category, options, saved, `wizardTag${index}`, true)}<details class="wizard-add-option wizard-add-tag"><summary>＋ 新增這類標籤</summary><div><input data-wizard-custom-tag="${index}" placeholder="輸入${esc(category)}標籤"><button class="btn outline" type="button" data-action="onboarding-add-tag" data-category="${esc(category)}">新增並選取</button></div></details></section>`;
  }).join('');
  const index = step.categories.map((category, i) => `<a href="#wizard-tag-category-${i}">${esc(category)}</a>`).join('');
  return `${step.mobileCategoryPage ? '' : `<nav class="wizard-tag-index" aria-label="${step.major}小分類">${index}</nav>`}<div class="wizard-tag-sections">${sections}</div>`;
}

function renderOnboardingCampusPage(profile) {
  return `<section class="wizard-campus-section"><h3>可交流語言</h3>${renderOnboardingOptionPage('校園生活', '語言', Object.values(languageGroups).flat(), onboardingDraft.languages || profile.languages || [], 'languages')}</section><section class="wizard-campus-section"><h3>目前修課</h3>${renderOnboardingCoursePage(onboardingDraft.courses || profile.courses || [])}</section>`;
}

function renderOnboardingCoursePage(selected = []) {
  const options = courseCatalog.slice(0, 18);
  const chosen = new Set(selected || []);
  const quickOptions = options.map((course) => {
    const value = course.value || course.title;
    const isSelected = chosen.has(value) || chosen.has(course.title);
    return `<label class="wizard-option wizard-course-option ${isSelected ? 'selected' : ''}"><input type="checkbox" name="wizardCourse" value="${esc(value)}" ${isSelected ? 'checked' : ''}><span><strong>${esc(course.title)}</strong><small>${esc(course.code)}</small></span></label>`;
  }).join('');
  const quickMarkup = `<fieldset class="wizard-field wizard-course-quick-picks"><legend>課程推薦</legend><p class="muted small">可先選推薦課程，或搜尋完整課程清單。</p><div class="wizard-course-grid">${quickOptions || '<p class="muted small">課程清單載入中，請稍後再試。</p>'}</div></fieldset>`;
  return renderCourseField('profile', selected, true, quickMarkup);
}

function captureOnboardingStep() {
  const form = document.querySelector('#onboarding-form');
  if (!form) return;
  const step = getOnboardingSteps()[onboardingStepIndex];
  const data = new FormData(form);
  if (step.type === 'basic') onboardingDraft.basic = Object.fromEntries(['nickname','major','year','gender','zodiac','mbti','religion','hometown'].map((key) => {
    const selectedRadio = form.querySelector(`input[type="radio"][name="${key}"]:checked`)?.value;
    return [key, String(selectedRadio ?? data.get(key) ?? '').trim()];
  }));
  if (step.type === 'languages' || step.type === 'campus') onboardingDraft.languages = [...new Set(data.getAll('languages').map(String))];
  if (step.type === 'tagMacro') onboardingDraft[step.id] = { ...(onboardingDraft[step.id] || {}), ...Object.fromEntries(step.categories.map((category, index) => [category, [...new Set(data.getAll(`wizardTag${index}`).map(String))]])) };
  if (step.type === 'courses' || step.type === 'campus') onboardingDraft.courses = [...new Set([...data.getAll('courses'), ...data.getAll('wizardCourse')].map(String))];
}

function validateOnboardingStep() {
  captureOnboardingStep();
  const step = getOnboardingSteps()[onboardingStepIndex];
  if (step.type === 'avatar') {
    const profile = service.state().profile;
    const renderedRole = document.querySelector('#onboarding-form .avatar-option[aria-checked="true"]')?.dataset.value;
    const selectedRole = avatarOptions.some(({ id }) => id === renderedRole)
      ? renderedRole
      : avatarOptions.some(({ id }) => id === profile.avatar) ? profile.avatar : avatarOptions[0]?.id;
    if (!selectedRole) { toast('請選擇一個頭貼角色。', 'error'); return false; }
    if (profile.avatar !== selectedRole) service.updateProfile({ avatar: selectedRole });
    return true;
  }
  if (step.type === 'basic') {
    const fields = onboardingDraft.basic || {};
    const selectedMbti = document.querySelector('#onboarding-form input[type="radio"][name="mbti"]:checked')?.value;
    if (selectedMbti) fields.mbti = selectedMbti.toUpperCase();
    const missing = ['nickname','major','year'].filter((key) => !fields[key]);
    if (missing.length) { toast('請填寫暱稱、科系與年級。', 'error'); return false; }
  }
  return true;
}

function saveOnboardingProfile() {
  const profile = service.state().profile;
  const steps = getOnboardingDefinitions();
  const tags = { interests: [], personalityTags: [], appearanceTags: [] };
  const tagSubcategories = { interests: {}, personalityTags: {}, appearanceTags: {} };
  for (const step of steps.filter((item) => item.type === 'tagMacro')) {
    for (const category of step.categories) {
      const draft = onboardingDraft[step.id] || {};
      const selected = Object.prototype.hasOwnProperty.call(draft, category)
        ? draft[category]
        : profile.tagSubcategories?.[step.macro]?.[category] || (profile[step.macro] || []).filter((value) => (step.macro === 'interests' ? interestGroups : personalityGroups)[category]?.includes(value));
      tags[step.macro].push(...selected);
      tagSubcategories[step.macro][category] = [...selected];
    }
  }
  const customTagOptions = structuredClone(profile.customTagOptions || { interests: {}, personalityTags: {}, appearanceTags: {} });
  for (const [macro, groups] of Object.entries(onboardingCustomOptions)) {
    if (macro === 'languages') continue;
    customTagOptions[macro] ||= {};
    for (const [category, values] of Object.entries(groups)) customTagOptions[macro][category] = [...new Set([...(customTagOptions[macro][category] || []), ...values])];
  }
  const basic = { ...(onboardingDraft.basic || {}) };
  const validMbti = new Set(Object.values(mbtiGroups).flat());
  if (basic.mbti) {
    const normalizedMbti = basic.mbti.toUpperCase();
    basic.mbti = validMbti.has(normalizedMbti) ? normalizedMbti : basic.mbti;
  }
  service.updateProfile({ ...basic, education: '', city: '', interests: [...new Set(tags.interests)], personalityTags: [...new Set(tags.personalityTags)], appearanceTags: [...new Set(tags.appearanceTags)], languages: onboardingDraft.languages || profile.languages || [], courses: onboardingDraft.courses || profile.courses || [], tagSubcategories, customTagOptions, customLanguageOptions: [...new Set([...(profile.customLanguageOptions || []), ...(onboardingCustomOptions.languages || [])])], onboardingComplete: true, onboardingVersion: 2 });
  onboardingStepIndex = 0;
  onboardingDraft = {};
  onboardingCustomOptions = {};
  const wasOptional = onboardingIsOptional;
  onboardingIsOptional = false;
  toast(wasOptional ? '個人資料已更新' : '初次設定已完成');
  render();
  scrollActivePageToTop();
  if (!wasOptional) scheduleProfileReminder();
}

function scheduleProfileReminder() {
  clearTimeout(profileReminderTimer);
  profileReminderShown = false;
  profileReminderTimer = setTimeout(() => {
    if (profileReminderShown || !service.state().profile.onboardingComplete || !service.state().session?.verified) return;
    profileReminderShown = true;
    modal('補充個人資料', '<p>先探索校園生活！有空時可以再補上興趣、個性、風格、語言與修課，讓同學更容易找到共同話題。</p>', '<button class="btn outline" type="button" data-action="close-modal">稍後再說</button><button class="btn primary" type="button" data-action="begin-profile-setup">開始編輯</button>');
  }, 5 * 60 * 1000);
}

function shell(content, active) {
  const state = service.state();
  const unread = state.friends.reduce((n, f) => n + (f.unread || 0), 0);
  const blockedIds = new Set(state.blocked || []);
  const unreadInvites = state.requests.filter((r) => r.status === 'pending' && !r.read && !blockedIds.has(r.personId)).length;
  const inviteButton = `<button class="topbar-invites" data-action="open-requests" aria-label="想認識我" title="想認識我">${navigationIcons.invite}${unreadInvites ? `<i class="invite-count">${unreadInvites}</i>` : ''}</button>`;
  const personalTitle = personalSettingSection ? ({ card: '我的名片', campus: '學校資料', avatar: '虛擬頭貼', privacy: '資料公開範圍', theme: '介面配色' }[personalSettingSection] || '個人設定') : '';
  const topbarStart = requestMode
    ? `<div class="topbar-subpage"><button class="topbar-back" type="button" data-action="back-explore" aria-label="返回探索">${navigationIcons.back}</button><strong>想認識我</strong></div>`
    : active === 'personal' && personalSettingSection
      ? `<div class="topbar-subpage"><button class="topbar-back" type="button" data-action="back-personal-setting" aria-label="返回個人設定">${navigationIcons.back}</button><strong>${personalTitle}</strong></div>`
      : brandLink('topbar-brand');
  const dataWarning = (state.firebaseWarnings || []).length ? `<div class="privacy-callout firebase-optional-warning" role="status"><strong>部分資料暫時無法讀取</strong><p>${(state.firebaseWarnings || []).map((warning) => `${esc(warning.path)}（${esc(warning.code)}）`).join('<br>')}</p><small>登入仍可使用，對應清單可能暫時顯示為空白。</small></div>` : '';
  return `<div class="app-shell ${active === 'personal' ? 'personal-view' : ''}"><aside class="sidebar">${brandLink('sidebar-brand')}<nav class="side-nav">${navItem('explore', '探索', 'explore', active, unreadInvites)}${navItem('search', '搜尋', 'search', active)}${navItem('activities', '揪團', 'activities', active)}${navItem('messages', '訊息', 'messages', active, unread)}${navItem('personal', '個人', 'personal', active)}</nav></aside><main class="main-area"><header class="topbar">${topbarStart}<div class="top-actions">${inviteButton}</div></header>${dataWarning}<section class="page-content">${content}</section><footer class="app-footer"><span>所有人物與內容均為虛構資料</span><nav aria-label="政策文件"><a href="./privacy-policy.html">隱私政策</a><a href="./terms-of-service.html">使用條款</a></nav><span class="app-version">v${APP_VERSION}</span></footer></main><nav class="mobile-nav">${navItem('explore', '探索', 'explore', active, unreadInvites)}${navItem('search', '搜尋', 'search', active)}${navItem('activities', '揪團', 'activities', active)}${navItem('messages', '訊息', 'messages', active, unread)}${navItem('personal', '個人', 'personal', active)}</nav><div id="modal-root"></div></div>`;
}

function isPeerFieldPublic(person, key) { return person.privacy?.[key] !== 'hidden'; }
function isExploreFieldPublic(person, key) { return !['hidden', 'friends'].includes(person.privacy?.[key]); }

function getCommonProfileValues(person, profile = service.state().profile, key) {
  if (!isPeerFieldPublic(person, key)) return [];
  const theirs = person[key] || [];
  const mine = profile[key] || [];
  if (!Array.isArray(theirs) || !Array.isArray(mine)) return [];
  if (key === 'courses') {
    const mineTitles = new Set(mine.map(normalizeCourseTitle).filter(Boolean));
    return [...new Set(theirs.map(normalizeCourseTitle).filter((course) => mineTitles.has(course)))];
  }
  const mineValues = new Set(mine);
  return [...new Set(theirs.filter((value) => mineValues.has(value)))];
}

function profileHasCampusMatchingData(profile = service.state().profile) {
  return ['courses', 'availability', 'clubs'].some((key) => Array.isArray(profile[key]) && profile[key].length > 0);
}

function campusMatchingGuidance(className = '') {
  return `<button type="button" class="campus-matching-guidance ${className}" data-action="go-school-profile">補上修課與空堂，更容易找到共同點 <span aria-hidden="true">›</span></button>`;
}

function renderExploreCommonPoints(person, profile) {
  const groups = [
    ['courses', '共同課程'],
    ['availability', '共同空堂'],
    ['clubs', '共同社團'],
    ['interests', '共同興趣標籤']
  ].map(([key, label]) => [label, getCommonProfileValues(person, profile, key)]).filter(([, values]) => values.length);
  if (!groups.length) return `<section class="explore-common-points is-empty"><h3>你們的共同點</h3>${profileHasCampusMatchingData(profile) ? '<p>還沒有共同點，看看他的興趣</p>' : campusMatchingGuidance()}</section>`;
  return `<section class="explore-common-points" aria-label="你們的共同點"><h3>你們的共同點</h3><div>${groups.map(([label, values]) => `<div class="explore-common-row"><strong>${label}</strong><span>${values.map((value) => badge(value, 'green')).join('')}</span></div>`).join('')}</div></section>`;
}

function renderExplore() {
  const s = service.state();
  const undoNotice = lastSkippedCandidateId ? `<div class="skip-undo-banner" role="status"><span>已略過</span><button type="button" data-action="undo-skip">復原</button></div>` : '';
  const inviteNotice = inviteFeedback ? `<div class="invite-feedback-banner" role="status"><span>已送出邀請，對方同意後才能聊天</span><button type="button" data-action="withdraw-invite-feedback" data-id="${esc(inviteFeedback.id)}">撤回</button></div>` : '';
  const notices = undoNotice || inviteNotice ? `<div class="explore-notifications">${inviteNotice}${undoNotice}</div>` : '';
  const sentInviteIds = new Set((s.outgoingInvites || []).filter((invite) => ['pending', 'accepted'].includes(invite.status)).map((invite) => invite.personId));
  const friendIds = new Set((s.friends || []).map((friend) => friend.personId).filter(Boolean));
  const todayNotInterested = new Set((s.notInterested || []).filter((entry) => entry.date === localDateKey()).map((entry) => entry.id));
  const todaySkipped = new Set((s.skippedToday || []).filter((entry) => entry.date === localDateKey()).map((entry) => entry.id));
  const blockedIds = new Set(s.blocked || []);
  const availableCandidates = s.candidates.filter((person) => !s.dismissed.includes(person.id) && !sentInviteIds.has(person.id) && !friendIds.has(person.id) && !blockedIds.has(person.id) && !todayNotInterested.has(person.id) && !todaySkipped.has(person.id));
  let candidate = availableCandidates.find((person) => person.id === currentExploreCandidateId);
  if (!candidate && restoredExploreCandidateId && currentExploreCandidateId === restoredExploreCandidateId) {
    const restored = s.candidates.find((person) => person.id === restoredExploreCandidateId);
    if (restored && !s.dismissed.includes(restored.id) && !sentInviteIds.has(restored.id) && !friendIds.has(restored.id) && !blockedIds.has(restored.id) && !todayNotInterested.has(restored.id)) candidate = restored;
  }
  if (!candidate) {
    candidate = availableCandidates[Math.floor(Math.random() * availableCandidates.length)];
    currentExploreCandidateId = candidate?.id || null;
    restoredExploreCandidateId = null;
  }
  const header = '<div class="page-head explore-page-heading"><div><h1>探索</h1><p class="muted">從共同的校園生活開始認識新朋友</p></div></div>';
  if (!candidate) return `${header}${notices}<section class="explore-empty-state"><h2>今天先看到這裡</h2><p>可以重新瀏覽今天略過的人；已送出邀請或封鎖的人不會再出現。</p><div class="explore-empty-actions"><button class="btn soft" data-action="reset-explore-queue">重新看</button><button class="btn primary" data-nav="search">去搜尋找人</button><button class="btn outline" data-nav="activities">去揪團看活動</button></div></section>`;
  const displayName = personDisplayName(candidate);
  return `${header}${s.profile.paused ? `<div class="notice-banner">⏸ 你已暫停出現在推薦與搜尋中。<button class="text-button" data-action="resume-discovery">恢復曝光</button></div>` : ''}${notices}<div class="explore-grid"><article class="profile-card featured-card"><div class="featured-art" style="--avatar-bg:${avatarBackground(candidate.avatarBg)}"><span class="featured-avatar">${avatarCharacter(candidate.avatar)}</span><div class="featured-heading-copy"><div class="explore-name-title"><h2 title="${esc(displayName)}">${esc(displayName)}</h2>${candidate.isMock ? peerVerificationBadge(candidate) : '<button type="button" class="badge light explore-verified-badge" data-action="verified-explainer">✓ 認證</button>'}</div></div><button type="button" class="candidate-menu-button" data-action="candidate-safety-menu" data-id="${esc(candidate.id)}" aria-label="人物卡選單" title="人物卡選單">⋯</button></div><div class="featured-body">${renderExploreCardMetadata(candidate)}${renderExploreCommonPoints(candidate, s.profile)}${renderExploreTags(candidate, s.profile)}<div class="card-actions"><button class="btn outline" data-action="skip" data-id="${candidate.id}">略過</button><button class="btn primary" data-action="like" data-id="${candidate.id}">♡　想認識</button></div></div></article></div>`;
}

function renderExploreGender(person) {
  return renderExploreCardGender(person);
}

function renderExploreCardGender(person) {
  return isExploreFieldPublic(person, 'gender') && person.gender ? `<span class="explore-gender" aria-label="性別：${esc(person.gender)}">・${esc(person.gender)}</span>` : '';
}

function renderExploreBackground(person) {
  const fields = [['zodiac','星座'],['mbti','MBTI'],['religion','宗教信仰']];
  const values = fields.filter(([key]) => person.privacy?.[key] !== 'hidden' && person[key]).map(([key, label]) => `<span aria-label="${label}：${esc(person[key])}">${esc(person[key])}</span>`);
  return values.length ? `<div class="explore-backgrounds" aria-label="公開的基本背景">${values.join('')}</div>` : '';
}

function renderExploreCardMetadata(person) {
  const academic = [['major','科系',person.major],['year','年級',person.year],['gender','性別',person.gender]]
    .filter(([key, , value]) => isExploreFieldPublic(person, key) && value && !(key === 'gender' && value === '自我描述'));
  const details = [['zodiac','星座'],['religion','宗教'],['hometown','家鄉'],['mbti','MBTI'],['languages','語言']]
    .filter(([key]) => isExploreFieldPublic(person, key) && (Array.isArray(person[key]) ? person[key].length : person[key]) && !(key === 'religion' && person.religion === '不公開'))
    .map(([key, label]) => {
      const raw = Array.isArray(person[key]) ? person[key] : [person[key]];
      const value = key === 'religion' && raw.includes('其他') ? '其他宗教' : key === 'languages' ? raw.slice(0, 2).join('、') + (raw.length > 2 ? ` +${raw.length - 2}` : '') : raw.join('、');
      const fullValue = value;
      return { label, value, fullValue };
    });
  const lineOne = academic.map(([, label, value]) => `<span aria-label="${label}：${esc(value)}">${esc(value)}</span>`).join('<i aria-hidden="true">·</i>');
  const lineTwo = details.map(({ label, value, fullValue }) => `<span aria-label="${label}：${esc(fullValue)}" title="${label}：${esc(fullValue)}">${esc(value)}</span>`).join('<i aria-hidden="true">·</i>');
  return lineOne || lineTwo ? `<div class="explore-metadata" aria-label="公開的基本資料">${lineOne ? `<div class="explore-metadata-line explore-metadata-primary">${lineOne}</div>` : ''}${lineTwo ? `<div class="explore-metadata-line explore-metadata-secondary">${lineTwo}</div>` : ''}</div>` : '';
}

const exploreTagGroups = [
  ['interests', '興趣與生活', 'interest-tag', '🥤'],
  ['personalityTags', '個性與風格', 'personality-tag', '💬']
];

const interestColorGroups = {
  '飲品偏好':'food','美食類型':'food','飲食信仰':'food',
  '劇集':'screen','動畫':'screen','題材偏好':'screen',
  '曲風類型':'music','參與形式':'music',
  '遊戲平台與類型':'play','實體互動與閱讀':'play',
  '室內與球類':'outdoor','戶外與旅行':'outdoor',
  '藝術與生活':'culture','毛孩':'culture','學習':'learning'
};

function getVisibleTagRecords(person) {
  const privacy = person.privacy || {};
  const interestCategories = person.tagSubcategories?.interests || {};
  const categoryByTag = new Map(Object.entries(interestCategories).flatMap(([category, values]) => (values || []).map((value) => [value, category])));
  return exploreTagGroups.flatMap(([key, label, style]) => privacy[key] === 'hidden' ? [] : [...new Set(person[key] || [])].map((value) => ({ key, label, style, value, colorGroup: key === 'interests' ? (interestColorGroups[categoryByTag.get(value)] || 'default') : '' })));
}

function renderExploreTags(person, profile = service.state().profile) {
  const allTags = getVisibleTagRecords(person);
  const groups = exploreTagGroups.map(([key, label]) => {
    const values = allTags.filter((tag) => tag.key === key);
    if (!values.length) return '';
    const common = new Set(getCommonProfileValues(person, profile, key));
    const ordered = [...values].sort((a, b) => Number(common.has(b.value)) - Number(common.has(a.value)));
    const expandedKey = `${person.id}:${key}`;
    const expanded = expandedExploreTagGroups.has(expandedKey);
    const chips = ordered.map(({ style: tagStyle, value, colorGroup }) => {
      const isCommon = common.has(value);
      return `<span class="explore-tag ${tagStyle} ${tagStyle === 'interest-tag' ? `interest-color-${colorGroup}` : ''} ${isCommon ? 'is-common' : ''}" data-explore-chip ${isCommon ? 'title="你們共同的標籤"' : ''}>${isCommon ? '<b>共同</b> ' : ''}#${esc(value)}</span>`;
    }).join('');
    const more = `<button class="explore-tag-more" type="button" data-tag-overflow data-action="toggle-explore-tag-group" data-id="${esc(person.id)}" data-group="${key}" aria-expanded="${expanded}" ${expanded ? '' : 'hidden'}>${expanded ? '收合' : ''}</button>`;
    return `<section class="explore-tag-group ${expanded ? 'is-expanded' : ''}" data-tag-group="${key}"><h3>${label}</h3><div>${chips}${more}</div></section>`;
  }).join('');
  return groups ? `<section class="explore-tags" aria-label="公開標籤">${groups}</section>` : '';
}

function exploreTagRowsForViewport(key) {
  if (!window.matchMedia('(max-width: 780px)').matches) return key === 'interests' ? 3 : Number.POSITIVE_INFINITY;
  if (key === 'interests') return window.innerHeight < 720 ? 3 : 4;
  return 2;
}

function getExploreChipRows(elements) {
  const tops = [];
  return elements.map((element) => {
    const top = element.getBoundingClientRect().top;
    let row = tops.findIndex((value) => Math.abs(value - top) <= 3);
    if (row < 0) { row = tops.length; tops.push(top); }
    return row;
  });
}

function fitExploreTagGroups() {
  exploreTagFitFrame = 0;
  document.querySelectorAll('.explore-tag-group[data-tag-group]').forEach((group) => {
    const chips = [...group.querySelectorAll('[data-explore-chip]')];
    const more = group.querySelector('[data-tag-overflow]');
    if (!chips.length || !more) return;
    chips.forEach((chip) => { chip.hidden = false; });
    more.hidden = true;
    if (group.classList.contains('is-expanded')) {
      more.textContent = '收合';
      more.setAttribute('aria-expanded', 'true');
      more.hidden = false;
      return;
    }

    const rowBudget = exploreTagRowsForViewport(group.dataset.tagGroup);
    const rows = getExploreChipRows(chips);
    let visibleCount = Number.isFinite(rowBudget) ? rows.filter((row) => row < rowBudget).length : chips.length;
    let remaining = chips.length - visibleCount;
    if (remaining === 1) visibleCount = chips.length;
    chips.forEach((chip, index) => { chip.hidden = index >= visibleCount; });
    remaining = chips.length - visibleCount;
    if (remaining < 2) return;

    while (remaining >= 2) {
      more.textContent = `+${remaining}`;
      more.setAttribute('aria-expanded', 'false');
      more.hidden = false;
      const visibleItems = chips.filter((chip) => !chip.hidden);
      const finalRows = getExploreChipRows([...visibleItems, more]);
      if (finalRows.every((row) => row < rowBudget)) return;
      const lastVisible = visibleItems.at(-1);
      if (!lastVisible) return;
      lastVisible.hidden = true;
      visibleCount -= 1;
      remaining = chips.length - visibleCount;
      if (remaining === 1) {
        chips.forEach((chip) => { chip.hidden = false; });
        more.hidden = true;
        return;
      }
    }
    more.hidden = true;
  });
}

function scheduleExploreTagFit() {
  if (exploreTagFitFrame) cancelAnimationFrame(exploreTagFitFrame);
  exploreTagFitFrame = requestAnimationFrame(fitExploreTagGroups);
}


function renderRequests() {
  const state = service.state();
  const blockedIds = new Set(state.blocked || []);
  const reqs = state.requests.filter((request) => !['declined','unfriended'].includes(request.status) && !blockedIds.has(request.personId)).map((request) => {
    const alreadyFriend = state.friends.some((friend) => friend.personId === request.personId || (!friend.personId && friend.nickname === request.nickname));
    return request.status === 'pending' && alreadyFriend ? { ...request, status: 'accepted', read: true } : request;
  });
  const pending = reqs.filter((r) => r.status === 'pending');
  const acceptedReceived = reqs.filter((r) => r.status === 'accepted');
  const sent = (state.outgoingInvites || []).filter((invite) => !blockedIds.has(invite.personId));
  const sentStatusOf = (invite) => invite.status === 'cancelled' ? 'cancelled' : invite.status === 'accepted' || state.friends.some((friend) => friend.personId === invite.personId || (!friend.personId && friend.nickname === invite.nickname)) ? 'accepted' : 'pending';
  const sentCounts = { pending: 0, accepted: 0, cancelled: 0 };
  sent.forEach((invite) => { sentCounts[sentStatusOf(invite)] += 1; });
  const list = requestTab === 'received' ? reqs : sent.filter((invite) => sentStatusOf(invite) === sentInviteStatus);
  const renderCards = (cards, source) => cards.map((r) => {
    const linkedFriend = state.friends.find((friend) => friend.personId === r.personId || friend.peerUid === r.personId || (!r.personId && friend.nickname === r.nickname));
    const accepted = source === 'received' ? r.status === 'accepted' : sentStatusOf(r) === 'accepted';
    const itemStatus = source === 'received' ? r.status : sentStatusOf(r);
    const status = itemStatus === 'pending' ? '待回覆' : accepted ? '已成為好友' : '已撤回';
    const actions = source === 'received' && r.status === 'pending' ? `<button class="btn primary small" data-action="accept-request" data-id="${esc(r.id)}">✓ 同意</button><button class="btn outline small" data-action="decline-request" data-id="${esc(r.id)}">略過</button>` : accepted && linkedFriend ? `<button class="btn soft small" data-action="open-friend-chat" data-id="${esc(linkedFriend.id)}">傳訊息</button>` : source === 'received' && accepted ? `<button class="btn soft small" data-action="request-open-chat" data-id="${esc(r.id)}">前往聊天</button>` : source === 'sent' && itemStatus === 'pending' ? `<button class="btn outline small" data-action="cancel-invite" data-id="${esc(r.id)}">撤回邀請</button>` : `<span class="muted small">${status}</span>`;
    const person = state.candidates.find((candidate) => candidate.id === r.personId) || state.candidates.find((candidate) => !r.personId && candidate.nickname === r.nickname);
    const shared = person ? [...new Set(['interests','courses','clubs','languages'].flatMap((key) => getCommonProfileValues(person, state.profile, key)))].slice(0, 3) : (r.shared || []);
    const profileId = person?.id || '';
    const displayName = person ? personDisplayName(person) : r.nickname;
    const major = person ? `${isPeerFieldPublic(person, 'major') ? person.major : '科系未公開'}・${isPeerFieldPublic(person, 'year') ? person.year : '年級未公開'}` : r.major;
    return `<article class="request-card"><button class="request-card-open" type="button" data-action="request-profile" data-id="${esc(r.id)}" data-peer-id="${esc(profileId)}" data-source="${source}" aria-label="查看${esc(displayName)}的名片">${avatar(person?.avatar || r.avatar, 'request-avatar', person?.avatarBg || '')}<span class="request-main"><span class="name-line"><strong class="request-name">${esc(displayName)}</strong>${badge(status, accepted ? 'green' : itemStatus === 'cancelled' ? 'sand' : 'light')}</span><span class="request-major">${esc(major)}</span><span class="chips">${shared.map((x) => badge(`共同：${x}`, 'sage')).join('')}</span><small class="request-card-hint">查看完整名片</small></span></button><div class="request-actions">${actions}</div></article>`;
  }).join('');
  const sentTabs = requestTab === 'sent' ? `<div class="segmented sent-invite-tabs" aria-label="送出邀請狀態">${[['pending','待回覆'],['accepted','已同意'],['cancelled','已撤回']].map(([value,label]) => `<button class="${sentInviteStatus === value ? 'selected' : ''}" data-action="sent-invite-status" data-value="${value}">${label} <b>${sentCounts[value]}</b></button>`).join('')}</div>` : '';
  const pendingEmpty = '<div class="empty-state request-section-empty"><span class="empty-state-icon" aria-hidden="true">♡</span><strong>目前沒有待回覆邀請</strong><p>仍可查看下方已同意的邀請，或去探索認識更多同學。</p><button class="btn primary small" data-nav="explore">前往探索</button></div>';
  const acceptedEmpty = '<p class="request-section-empty-note muted small">目前沒有已同意的邀請。</p>';
  const receivedBody = `<section class="request-section"><header><h3>待回覆 <b>${pending.length}</b></h3></header>${renderCards(pending, 'received') || pendingEmpty}</section><section class="request-section"><header><h3>已同意 <b>${acceptedReceived.length}</b></h3></header>${renderCards(acceptedReceived, 'received') || acceptedEmpty}</section>`;
  const sentEmpty = `<div class="empty-state"><span class="empty-state-icon" aria-hidden="true">✉</span><strong>${sentInviteStatus === 'pending' ? '還沒有待回覆的邀請' : sentInviteStatus === 'accepted' ? '還沒有已同意的邀請' : '還沒有撤回的邀請'}</strong><p>${sentInviteStatus === 'pending' ? '去探索看看，送出一份認識邀請。' : '你可以回到探索繼續認識新同學。'}</p><button class="btn primary small" data-nav="explore">前往探索</button></div>`;
  const body = requestTab === 'received' ? receivedBody : renderCards(list, 'sent') || sentEmpty;
  return `<p class="request-intro muted">同意後即可開始一對一聊天。</p><div class="request-toolbar"><div class="segmented"><button class="${requestTab === 'received' ? 'selected' : ''}" data-action="request-tab" data-value="received">收到的邀請 <b>${reqs.length}</b></button><button class="${requestTab === 'sent' ? 'selected' : ''}" data-action="request-tab" data-value="sent">我送出的邀請 <b>${sent.length}</b></button></div></div>${sentTabs}<div class="request-grid">${body}</div><div class="privacy-callout">💡 同意後會成為好友並開啟私訊；略過不會建立好友關係，也不會開啟聊天。</div>`;
}



function renderPeerDetailRow(label, values, emptyText = "尚未分享", commonValues = []) {
  const items = [...new Set((Array.isArray(values) ? values : [values]).filter(Boolean))];
  const common = new Set(commonValues);
  const valueMarkup = items.length ? items.map((value) => badge(common.has(value) ? `共同・${value}` : value, common.has(value) ? "green" : "sage")).join("") : `<span class="muted small">${esc(emptyText)}</span>`;
  return `<div class="peer-detail-row"><strong>${esc(label)}</strong><div>${valueMarkup}</div></div>`;
}

function renderPeerDetails(person, commonCourses = null) {
  const profile = service.state().profile;
  const sharedCourses = commonCourses || getCommonProfileValues(person, profile, 'courses');
  const interests = isPeerFieldPublic(person, 'interests') ? (person.interests || []) : [];
  const commonInterests = getCommonProfileValues(person, profile, 'interests');
  const commonClubs = getCommonProfileValues(person, profile, 'clubs');
  const commonAvailability = getCommonProfileValues(person, profile, 'availability');
  const commonPersonality = getCommonProfileValues(person, profile, 'personalityTags');
  const commonLanguages = getCommonProfileValues(person, profile, 'languages');
  const rows = [
    isPeerFieldPublic(person, 'courses') ? renderPeerDetailRow("共同課程", sharedCourses, "目前沒有共同課程", sharedCourses) : renderPeerDetailRow("共同課程", [], "修課資料未公開"),
    isPeerFieldPublic(person, 'clubs') ? renderPeerDetailRow("社團", person.clubs, "尚未分享", commonClubs) : renderPeerDetailRow("社團", [], "社團資料未公開"),
    isPeerFieldPublic(person, 'availability') ? renderPeerDetailRow("共同空堂", commonAvailability, "目前沒有共同空堂", commonAvailability) : renderPeerDetailRow("共同空堂", [], "空堂資料未公開"),
    renderPeerDetailRow("興趣", interests, "尚未分享", commonInterests),
    isPeerFieldPublic(person, 'personalityTags') ? renderPeerDetailRow("個性", person.personalityTags, "尚未分享", commonPersonality) : renderPeerDetailRow("個性", [], "個性資料未公開"),
    isPeerFieldPublic(person, 'languages') ? renderPeerDetailRow("語言", person.languages, "尚未分享", commonLanguages) : renderPeerDetailRow("語言", [], "語言資料未公開"),
    isPeerFieldPublic(person, 'dorm') && person.dorm ? renderPeerDetailRow("宿舍", [person.dorm]) : ""
  ].join("");
  return `<div class="peer-detail-list">${rows}</div>`;
}

const searchFilterLabels = { major: '科系', year: '年級', course: '共同課程', availability: '共同空堂', club: '社團', interest: '興趣', language: '語言', dorm: '宿舍', studentType: '學生類型', zodiac: '星座', mbti: 'MBTI' };
const searchQuickFilterLabels = { sameMajor: '同系', commonAvailability: '共同空堂', commonCourse: '共同課程' };
const searchFilterArrayKeys = new Set(['course', 'availability', 'interest', 'language']);

function normalizeSearchValue(value) { return String(value || '').toLocaleLowerCase().trim(); }
function normalizeZodiacValue(value) { return normalizeSearchValue(value).replace(/座$/u, ''); }
function searchFieldValueMatches(key, value, term) {
  const normalize = key === 'zodiac' ? normalizeZodiacValue : normalizeSearchValue;
  return normalize(value).includes(normalize(key === 'course' ? normalizeCourseTitle(term) : term));
}
function isNegativePreferenceTag(value) { return /^(?:不(?:喝|吃|喜歡|愛|碰|玩|看|參加|使用)|沒(?:喝|吃|有在)|無咖啡(?:因)?)/u.test(String(value || '').trim()); }

function resolveFriendPerson(friend, state = service.state()) {
  return state.candidates.find((person) => person.id === friend.personId)
    || state.candidates.find((person) => person.nickname === friend.nickname)
    || friend;
}

function personDisplayName(person, peers = service.state().candidates) {
  const nickname = String(person?.nickname || '校園同學');
  const namesakes = peers.filter((item) => item.nickname === nickname);
  if (namesakes.length < 2) return nickname;
  const visibleMajor = person?.major && person.privacy?.major !== 'hidden' ? person.major : '';
  const visibleYear = person?.year && person.privacy?.year !== 'hidden' ? person.year : '';
  let suffix = [visibleMajor, visibleYear].filter(Boolean).join('・');
  const majorIsPublic = person?.privacy?.major !== 'hidden';
  const yearIsPublic = person?.privacy?.year !== 'hidden';
  const exactNamesakes = namesakes.filter((item) => item.major === person?.major && item.year === person?.year
    && (item.privacy?.major !== 'hidden') === majorIsPublic && (item.privacy?.year !== 'hidden') === yearIsPublic);
  if (!suffix || exactNamesakes.length > 1) suffix = `${suffix ? `${suffix}・` : ''}#${person?.id || '同名'}`;
  return `${nickname}・${suffix}`;
}

function searchCandidateFields(person) {
  return {
    major: isPeerFieldPublic(person, 'major') ? [person.major || ''] : [],
    year: isPeerFieldPublic(person, 'year') ? [person.year || ''] : [],
    course: isPeerFieldPublic(person, 'courses') ? (person.courses || []).map(normalizeCourseTitle) : [],
    dorm: isPeerFieldPublic(person, 'dorm') ? [person.dorm || ''] : [],
    club: isPeerFieldPublic(person, 'clubs') ? person.clubs || [] : [],
    interest: isPeerFieldPublic(person, 'interests') ? (person.interests || []).filter((value) => !isNegativePreferenceTag(value)) : [],
    language: isPeerFieldPublic(person, 'languages') ? person.languages || [] : [],
    availability: isPeerFieldPublic(person, 'availability') ? person.availability || [] : [],
    studentType: isPeerFieldPublic(person, 'studentType') ? [person.studentType || ''] : [],
    zodiac: isPeerFieldPublic(person, 'zodiac') ? [person.zodiac || ''] : [],
    mbti: isPeerFieldPublic(person, 'mbti') ? [person.mbti || ''] : []
  };
}

function searchCandidateKeywordValues(person) {
  const fields = ['interests', 'personalityTags'];
  const zodiac = isPeerFieldPublic(person, 'zodiac') ? String(person.zodiac || '') : '';
  const major = isPeerFieldPublic(person, 'major') ? String(person.major || '') : '';
  const mbti = isPeerFieldPublic(person, 'mbti') ? String(person.mbti || '') : '';
  return [person.nickname || '', major, mbti, zodiac, zodiac && !/座$/u.test(zodiac) ? `${zodiac}座` : ''].concat(
    fields.filter((key) => isPeerFieldPublic(person, key)).flatMap((key) => (person[key] || []).filter((value) => !isNegativePreferenceTag(value)))
  );
}

function candidateMatches(person, filters = searchFilters, keyword = searchKeyword, quickFilters = searchQuickFilters) {
  const fields = searchCandidateFields(person);
  const filtersMatch = Object.entries(filters).every(([key, value]) => {
    const terms = Array.isArray(value) ? value : value ? [value] : [];
    return !terms.length || terms.some((term) => (fields[key] || []).some((entry) => searchFieldValueMatches(key, entry, term)));
  });
  if (!filtersMatch) return false;
  if (keyword && !searchCandidateKeywordValues(person).some((value) => normalizeSearchValue(value).includes(normalizeSearchValue(keyword)))) return false;
  const profile = service.state().profile;
  if (quickFilters.sameMajor && (!profile.major || !isPeerFieldPublic(person, 'major') || normalizeSearchValue(person.major) !== normalizeSearchValue(profile.major))) return false;
  if (quickFilters.commonAvailability && !getCommonProfileValues(person, profile, 'availability').length) return false;
  if (quickFilters.commonCourse && !getCommonProfileValues(person, profile, 'courses').length) return false;
  return true;
}

function searchCommonSummary(person, profile = service.state().profile) {
  const courses = getCommonProfileValues(person, profile, 'courses');
  const availability = getCommonProfileValues(person, profile, 'availability');
  const clubs = getCommonProfileValues(person, profile, 'clubs');
  const interests = getCommonProfileValues(person, profile, 'interests');
  return { courses, availability, clubs, interests, score: courses.length * 3 + availability.length * 2 + clubs.length * 2 + interests.length };
}

function searchActivityTime(person) {
  const timestamp = Date.parse(person.lastActiveAt || '');
  if (Number.isFinite(timestamp)) return timestamp;
  const friend = service.state().friends.find((item) => item.personId === person.id)
    || service.state().friends.find((item) => !item.personId && item.nickname === person.nickname);
  return Math.max(0, ...(friend?.messages || []).map((message) => Number(message.sentAt) || 0));
}

function defaultSearchSort(profile = service.state().profile) {
  return profileHasCampusMatchingData(profile) ? 'common' : 'recent';
}

function activeSearchSort(profile = service.state().profile) {
  return searchSort || defaultSearchSort(profile);
}

function searchGradeDistance(person) {
  const grades = ['大一', '大二', '大三', '大四', '碩士班', '博士班'];
  const mine = grades.indexOf(service.state().profile.year);
  const theirs = isPeerFieldPublic(person, 'year') ? grades.indexOf(person.year) : -1;
  return mine >= 0 && theirs >= 0 ? Math.abs(mine - theirs) : theirs >= 0 ? theirs : grades.length;
}

function sortSearchCandidates(candidates) {
  const sorted = [...candidates];
  const sort = activeSearchSort();
  sorted.sort((a, b) => {
    if (sort === 'recent') return searchActivityTime(b) - searchActivityTime(a) || searchCommonSummary(b).score - searchCommonSummary(a).score;
    if (sort === 'grade') return searchGradeDistance(a) - searchGradeDistance(b) || searchCommonSummary(b).score - searchCommonSummary(a).score;
    return searchCommonSummary(b).score - searchCommonSummary(a).score || searchActivityTime(b) - searchActivityTime(a);
  });
  return sorted;
}

function activeSearchConditions() {
  const conditions = [];
  if (searchKeyword.trim()) conditions.push({ key: 'keyword', value: '', label: `關鍵字：${searchKeyword.trim()}` });
  for (const [key, value] of Object.entries(searchFilters)) {
    const terms = Array.isArray(value) ? value : value ? [value] : [];
    for (const term of terms) conditions.push({ key, value: term, label: `${searchFilterLabels[key] || key}：${term}` });
  }
  for (const [key, enabled] of Object.entries(searchQuickFilters)) if (enabled) conditions.push({ key: `quick-${key}`, value: '', label: searchQuickFilterLabels[key] });
  return conditions;
}

function renderSearchConditionChips() {
  const conditions = activeSearchConditions();
  return `<div class="search-selected-conditions"><span class="search-condition-label">已選條件</span><div class="search-condition-chips">${conditions.map((condition) => `<button type="button" class="search-condition-chip" data-action="remove-search-filter" data-key="${esc(condition.key)}" data-value="${esc(condition.value)}"><span>${esc(condition.label)}</span><b aria-hidden="true">×</b></button>`).join('') || '<span class="muted small">尚未選擇條件</span>'}</div>${conditions.length ? '<button type="button" class="text-button search-clear-all" data-action="clear-all-search-filters">清除全部</button>' : ''}</div>`;
}

function searchFilterCount() { return activeSearchConditions().length; }

function renderSearchQuickFilters() {
  const profile = service.state().profile;
  return `<div class="search-quick-filters" aria-label="快速篩選">${Object.entries(searchQuickFilterLabels).map(([key, label]) => {
    const disabled = key === 'sameMajor' && !profile.major;
    const quickKey = `quick-${key}`;
    return `<button type="button" class="search-quick-chip ${searchQuickFilters[key] ? 'is-active' : ''}" data-action="toggle-search-quick" data-value="${key}" aria-pressed="${searchQuickFilters[key]}" ${disabled ? 'disabled title="請先設定科系"' : ''}>${label}</button>`;
  }).join('')}</div>`;
}

function renderSearchResultTags(person, common) {
  const keys = ['interests', 'personalityTags'];
  const labels = { interests: '興趣', personalityTags: '個性與風格' };
  const profile = service.state().profile;
  const fields = searchCandidateFields(person);
  const interestTerms = searchFilters.interest || [];
  const records = keys.filter((key) => isPeerFieldPublic(person, key)).flatMap((key) => [...new Set(person[key] || [])].map((value) => ({
    key, value, common: getCommonProfileValues(person, profile, key).includes(value),
    filterMatch: Boolean((searchKeyword && searchFieldValueMatches(key, value, searchKeyword))
      || (key === 'interests' && interestTerms.some((term) => searchFieldValueMatches(key, value, term))))
  })));
  const sharedFacts = [
    ...common.courses.map((value) => ({ key: 'course', label: '共同課程', value, common: true })),
    ...common.availability.map((value) => ({ key: 'availability', label: '共同空堂', value, common: true })),
    ...common.clubs.map((value) => ({ key: 'club', label: '共同社團', value, common: true }))
  ];
  const fieldLabels = {
    major: '科系', year: '年級', course: '共同課程', availability: '共同空堂', club: '社團',
    language: '語言', dorm: '宿舍', studentType: '學生類型', zodiac: '星座', mbti: 'MBTI'
  };
  const searchableFields = Object.keys(fieldLabels);
  const fieldFilterRecords = searchableFields.flatMap((key) => {
    const values = fields[key] || [];
    const terms = [searchKeyword, ...(Array.isArray(searchFilters[key]) ? searchFilters[key] : [searchFilters[key]])].filter(Boolean);
    return values.filter((value) => terms.some((term) => searchFieldValueMatches(key, value, term))).map((value) => {
      const displayValue = key === 'zodiac' && value && !/座$/u.test(value) ? `${value}座` : value;
      const commonKey = ({ course: 'courses', club: 'clubs', interest: 'interests', language: 'languages', availability: 'availability' })[key];
      return { key, value: displayValue, label: fieldLabels[key], common: commonKey ? getCommonProfileValues(person, profile, commonKey).includes(value) : false, filterMatch: true };
    });
  });
  const unique = new Map();
  for (const record of [...records, ...fieldFilterRecords, ...sharedFacts]) {
    const key = `${record.key}:${record.label || ''}:${record.value}`;
    const previous = unique.get(key);
    unique.set(key, previous ? { ...previous, ...record, common: previous.common || record.common, filterMatch: previous.filterMatch || record.filterMatch } : record);
  }
  const ordered = [...unique.values()].sort((a, b) => {
    return Number(b.filterMatch) - Number(a.filterMatch) || Number(b.common) - Number(a.common) || keys.indexOf(a.key) - keys.indexOf(b.key);
  });
  const expanded = expandedSearchTagCards.has(person.id);
  const tagRecords = ordered.filter((record) => keys.includes(record.key));
  const representativeRecords = [...tagRecords.filter((record) => record.filterMatch), ...tagRecords.filter((record) => !record.filterMatch && record.common), ...tagRecords.filter((record) => !record.filterMatch && !record.common)].filter((record, index, all) => all.findIndex((item) => item.key === record.key && item.value === record.value) === index).slice(0, 6);
  const shown = expanded ? ordered : ordered.filter((record) => !keys.includes(record.key)).concat(representativeRecords).sort((a, b) => Number(b.filterMatch) - Number(a.filterMatch) || Number(b.common) - Number(a.common) || keys.indexOf(a.key) - keys.indexOf(b.key)).slice(0, 3);
  const tagChips = shown.map(({ key, value, label, common: isCommon, filterMatch }) => {
    const tagLabel = label || labels[key] || '資料';
    const lead = filterMatch ? `符合${tagLabel}・` : isCommon ? `${label || `共同${tagLabel}`}・` : `${tagLabel}・`;
    return `<span class="search-result-tag ${isCommon ? 'is-common' : ''} ${filterMatch ? 'is-match' : ''}">${esc(lead)}${highlightSearchText(value, [searchKeyword, ...(filterMatch ? [value] : [])])}</span>`;
  });
  const shownKeys = new Set(shown.map((record) => `${record.key}:${record.label || ''}:${record.value}`));
  const remaining = ordered.filter((record) => !shownKeys.has(`${record.key}:${record.label || ''}:${record.value}`)).length;
  const more = remaining ? `<button type="button" class="search-result-more" data-action="toggle-search-result-tags" data-id="${esc(person.id)}" aria-expanded="false">+${remaining}</button>` : expanded ? `<button type="button" class="search-result-more" data-action="toggle-search-result-tags" data-id="${esc(person.id)}" aria-expanded="true">收合</button>` : '';
  return `${tagChips.join('') || '<span class="muted tiny">尚未分享標籤</span>'}${more}`;
}

function formatActiveTimeAgo(timestamp) {
  if (!timestamp) return '活躍時間未提供';
  const elapsed = Math.max(0, Date.now() - timestamp);
  if (elapsed < 60_000) return '剛剛活躍';
  if (elapsed < 60 * 60_000) return `${Math.floor(elapsed / 60_000)} 分鐘前活躍`;
  if (elapsed < 24 * 60 * 60_000) return `${Math.floor(elapsed / (60 * 60_000))} 小時前活躍`;
  return `${Math.floor(elapsed / (24 * 60 * 60_000))} 天前活躍`;
}

function renderSearchResultCard(person) {
  const profile = service.state().profile;
  const common = searchCommonSummary(person, profile);
  const major = isPeerFieldPublic(person, 'major') ? person.major : '科系未公開';
  const year = isPeerFieldPublic(person, 'year') ? person.year : '年級未公開';
  const state = service.state();
  const friend = state.friends.find((item) => item.personId === person.id || item.peerUid === person.id || (!item.personId && item.nickname === person.nickname));
  const outgoing = (state.outgoingInvites || []).find((invite) => invite.personId === person.id && invite.status === 'pending');
  const accepted = (state.outgoingInvites || []).some((invite) => invite.personId === person.id && invite.status === 'accepted')
    || (state.requests || []).some((invite) => invite.personId === person.id && invite.status === 'accepted');
  const incoming = (state.requests || []).some((invite) => invite.personId === person.id && invite.status === 'pending');
  const alreadyFriend = Boolean(friend || accepted);
  const buttonAction = friend ? `data-action="open-friend-chat" data-id="${esc(friend.id)}"` : `data-action="search-like" data-id="${esc(person.id)}"`;
  const buttonLabel = friend ? '傳訊息' : accepted ? '已成為好友' : outgoing ? '已送出' : incoming ? '對方已邀請你' : '♡　想認識';
  const matchingName = highlightSearchText(personDisplayName(person), [searchKeyword]);
  const majorMarkup = highlightSearchText(major, [searchFilters.major]);
  const yearMarkup = highlightSearchText(year, [searchFilters.year]);
  const activeTime = formatActiveTimeAgo(searchActivityTime(person));
  const commonCounts = [['共同課程', common.courses.length], ['共同空堂', common.availability.length], ['共同社團', common.clubs.length], ['共同興趣', common.interests.length]];
  const commonSummary = commonCounts.filter(([, count]) => count > 0).map(([label, count]) => `<span>${label} ${count}</span>`).join('');
  return `<article class="result-card" data-peer-card data-peer-id="${esc(person.id)}"><button type="button" class="search-result-open" data-action="search-profile" data-id="${esc(person.id)}">${avatar(person.avatar, 'result-avatar', person.avatarBg)}<span class="result-info"><strong class="result-name">${matchingName} ${peerVerificationBadge(person)}</strong><span class="result-major">${majorMarkup}・${yearMarkup}${renderExploreCardGender(person)}</span><span class="search-active-time">${esc(activeTime)}</span>${commonSummary ? `<span class="search-common-summary">${commonSummary}</span>` : ''}<span class="search-open-hint">查看完整名片　›</span></span></button><div class="search-result-tags">${renderSearchResultTags(person, common)}</div><div class="result-card-actions"><button class="btn primary small" ${buttonAction} ${outgoing || (alreadyFriend && !friend) || incoming ? 'disabled' : ''}>${buttonLabel}</button></div></article>`;
}

function highlightSearchText(value, terms = []) {
  const text = String(value ?? '');
  const matches = [...new Set(terms.map((term) => String(term || '').trim()).filter(Boolean))].sort((a, b) => b.length - a.length);
  if (!matches.length) return esc(text);
  const lower = text.toLocaleLowerCase();
  const pieces = [];
  let cursor = 0;
  while (cursor < text.length) {
    let nextIndex = -1;
    let nextTerm = '';
    for (const term of matches) {
      const index = lower.indexOf(term.toLocaleLowerCase(), cursor);
      if (index >= 0 && (nextIndex < 0 || index < nextIndex || (index === nextIndex && term.length > nextTerm.length))) {
        nextIndex = index;
        nextTerm = term;
      }
    }
    if (nextIndex < 0) { pieces.push(esc(text.slice(cursor))); break; }
    if (nextIndex > cursor) pieces.push(esc(text.slice(cursor, nextIndex)));
    pieces.push(`<mark class="search-match-highlight">${esc(text.slice(nextIndex, nextIndex + nextTerm.length))}</mark>`);
    cursor = nextIndex + nextTerm.length;
  }
  return pieces.join('');
}

function countSearchMatches(filters = searchFilters, keyword = searchKeyword, quick = searchQuickFilters) {
  const state = service.state();
  const blocked = new Set(state.blocked || []);
  return state.candidates.filter((person) => !blocked.has(person.id) && candidateMatches(person, filters, keyword, quick)).length;
}

function searchRelaxationSuggestion(currentCount) {
  if (currentCount) return null;
  const relaxations = [];
  for (const condition of activeSearchConditions()) {
    if (relaxations.some((entry) => entry.key === condition.key)) continue;
    if (condition.key === 'keyword') relaxations.push({ key: 'keyword', label: '關鍵字', count: countSearchMatches(searchFilters, '', searchQuickFilters) });
    else if (condition.key.startsWith('quick-')) {
      const quick = { ...searchQuickFilters, [condition.key.slice(6)]: false };
      relaxations.push({ key: condition.key, label: condition.label, count: countSearchMatches(searchFilters, searchKeyword, quick) });
    } else {
      const filters = { ...searchFilters, [condition.key]: searchFilterArrayKeys.has(condition.key) ? [] : '' };
      relaxations.push({ key: condition.key, label: searchFilterLabels[condition.key] || condition.key, count: countSearchMatches(filters, searchKeyword, searchQuickFilters) });
    }
  }
  return relaxations.sort((a, b) => b.count - a.count)[0] || null;
}

function renderSearchResultsRegion() {
  const state = service.state();
  const blocked = new Set(state.blocked || []);
  const results = sortSearchCandidates(state.candidates.filter((person) => !blocked.has(person.id) && candidateMatches(person)));
  const visibleResults = results.slice(0, searchResultsVisible);
  const hasMoreResults = visibleResults.length < results.length || service.hasMoreCandidates();
  const suggestion = searchRelaxationSuggestion(results.length);
  const sortOptions = [['common', '共同點多到少'], ['recent', '最近活躍'], ['grade', '年級相近']];
  const outgoing = inviteFeedback ? `<div class="invite-feedback-banner search-invite-feedback" role="status"><span>已送出邀請，對方同意後才能聊天</span><button type="button" data-action="withdraw-invite-feedback" data-id="${esc(inviteFeedback.id)}">撤回</button></div>` : '';
  const emptyState = `<div class="search-empty-state"><span class="search-empty-icon">⌕</span><h3>${service.hasMoreCandidates() ? '目前載入的同學沒有符合的人' : '沒有符合的人'}</h3><p>${service.hasMoreCandidates() ? '再載入一頁同學，可能會找到符合的人。' : suggestion ? `目前影響最大的是「${esc(suggestion.label)}」，放寬這項條件可以查看更多同學。` : '試著調整關鍵字或篩選條件，再看看其他同學。'}</p><div class="search-empty-actions">${suggestion ? `<button type="button" class="btn soft small" data-action="clear-search-field" data-key="${esc(suggestion.key)}">放寬「${esc(suggestion.label)}」</button>` : ''}<button type="button" class="btn outline small" data-action="clear-all-search-filters">清除全部條件</button></div></div>`;
  const selectedSort = activeSearchSort(state.profile);
  const guidance = profileHasCampusMatchingData(state.profile) ? '' : campusMatchingGuidance('search-campus-guidance');
  const resultCountNote = service.hasMoreCandidates() ? '（尚有更多同學可載入）' : '';
  const moreButton = hasMoreResults ? `<div class="search-load-more-wrap"><p class="muted small">目前顯示 ${visibleResults.length} / ${results.length} 位${resultCountNote}</p><button type="button" class="btn outline search-load-more" data-action="search-load-more" ${loadingSearchMore ? 'disabled' : ''}>${loadingSearchMore ? '載入中…' : '載入更多'}</button></div>` : '';
  return `<div class="results-head"><div><h2>找到 ${results.length} 位同學</h2><p class="muted small">依公開資料與你已選條件即時比對${resultCountNote}</p>${guidance}</div><label class="search-sort-control"><span>排序</span><select id="search-sort" aria-label="搜尋結果排序">${sortOptions.map(([value, label]) => `<option value="${value}" ${selectedSort === value ? 'selected' : ''}>${label}</option>`).join('')}</select></label></div>${outgoing}<div class="search-results" id="search-results">${visibleResults.map(renderSearchResultCard).join('') || emptyState}</div>${moreButton}`;
}

function renderSearchFilterPanel(fieldMarkup) {
  const sections = [
    ['department', '科系年級', ['major', 'year', 'studentType']],
    ['schedule', '課程空堂', ['course', 'availability']],
    ['zodiac-mbti', '星座與 MBTI', ['zodiac', 'mbti']],
    ['club', '社團', ['club']],
    ['interest', '興趣', ['interest']],
    ['connection', '語言宿舍', ['language', 'dorm']]
  ];
  return `<div class="search-filter-panel ${searchFiltersOpen ? 'is-open' : ''}" ${searchFiltersOpen ? '' : 'hidden'}>${sections.map(([key, title, fields]) => `<details class="search-filter-section" data-search-section="${key}" ${searchSectionsOpen[key] ? 'open' : ''}><summary><span>${title}</span><b aria-hidden="true">⌄</b></summary><div class="search-filter-fields">${fields.map((field) => fieldMarkup[field]).join('')}</div></details>`).join('')}</div>`;
}

function renderSearch() {
  const fields = [
    ['major', '科系'], ['year', '年級'], ['studentType', '學生類型'], ['interest', '興趣'], ['course', '課程'], ['club', '社團'], ['dorm', '宿舍'], ['language', '語言'], ['availability', '共同空堂'], ['zodiac', '星座'], ['mbti', 'MBTI']
  ];
  const fieldMarkup = Object.fromEntries(fields.map(([key, label]) => {
    let markup;
    if (key === 'major') markup = renderMajorPicker(searchFilters.major, '不限科系', 'search');
    else if (key === 'year') markup = `<label class="field"><span>${label}</span><select name="year"><option value="">不限年級</option>${['大一','大二','大三','大四','碩士班','博士班'].map((value) => `<option value="${value}" ${searchFilters.year === value ? 'selected' : ''}>${value}</option>`).join('')}</select></label>`;
    else if (key === 'course') markup = renderCourseField('search', searchFilters.course);
    else if (key === 'club') markup = renderSearchClubPicker(searchFilters.club);
    else if (key === 'interest') markup = renderInterestPicker(searchFilters.interest, 'search');
    else if (key === 'language') markup = renderLanguagePicker(searchFilters.language, 'search');
    else if (key === 'availability') markup = renderAvailabilityPicker(searchFilters.availability, 'search');
    else if (key === 'studentType') markup = `<label class="field"><span>${label}</span><select name="studentType"><option value="">都可以</option>${['本地生','外籍生'].map((value) => `<option value="${value}" ${searchFilters.studentType === value ? 'selected' : ''}>${value}</option>`).join('')}</select></label>`;
    else if (key === 'dorm') markup = renderSearchDormPicker(searchFilters.dorm);
    else if (key === 'zodiac') markup = renderChoiceField({ id: 'zodiac-search', kind: 'zodiac-search', name: 'zodiac', label, selected: searchFilters.zodiac, placeholder: '不限星座' });
    else if (key === 'mbti') markup = renderChoiceField({ id: 'mbti-search', kind: 'mbti-search', name: 'mbti', label, selected: searchFilters.mbti, placeholder: '不限 MBTI' });
    else markup = `<label class="field"><span>${label}</span><input name="${key}" value="${esc(searchFilters[key])}" placeholder="例如：松苑"></label>`;
    return [key, `<div class="search-filter-item search-filter-item-${key}">${markup}</div>`];
  }));
  const count = searchFilterCount();
  return `<div class="page-head"><div><h1>搜尋</h1><p class="muted">依暱稱、標籤與共同校園生活找到同學</p></div></div><section class="search-page-view"><form id="search-form" class="search-controls"><div class="search-toolbar"><div class="search-keyword-field"><span aria-hidden="true">⌕</span><input type="search" name="keyword" data-search-keyword value="${esc(searchKeyword)}" placeholder="暱稱、標籤、星座、MBTI" autocomplete="off" aria-label="搜尋暱稱、標籤、星座、MBTI"><button type="submit" class="search-submit-icon" aria-label="搜尋">⌕</button></div><button type="button" class="btn outline search-filter-toggle" data-action="toggle-search-filters" aria-expanded="${searchFiltersOpen}">篩選${count ? `<b>${count}</b>` : ''}</button></div>${renderSearchQuickFilters()}${renderSearchConditionChips()}${renderSearchFilterPanel(fieldMarkup)}</form><section class="search-results-view" id="search-results-region" aria-live="polite">${renderSearchResultsRegion()}</section></section>`;
}

function syncSearchFiltersFromForm() {
  const form = document.querySelector('#search-form');
  if (!form) return;
  const data = new FormData(form);
  searchKeyword = String(data.get('keyword') || searchKeyword || '').trim();
  searchFilters = {
    major: String(data.get('major') || '').trim(), year: String(data.get('year') || '').trim(),
    dorm: String(data.get('dorm') || '').trim(), club: String(data.get('club') || '').trim(),
    interest: [...new Set(data.getAll('interests').map((value) => String(value).trim()).filter(Boolean))],
    language: [...new Set(data.getAll('languages').map((value) => String(value).trim()).filter(Boolean))],
    availability: [...new Set(data.getAll('availability').map((value) => String(value).trim()).filter(Boolean))],
    course: [...new Set(data.getAll('course').map((value) => String(value).trim()).filter(Boolean))],
    studentType: String(data.get('studentType') || '').trim(),
    zodiac: String(data.get('zodiac') || '').trim(),
    mbti: String(data.get('mbti') || '').trim()
  };
}

function refreshSearchView(resetVisible = true) {
  if (!document.querySelector('#search-form')) return;
  syncSearchFiltersFromForm();
  if (resetVisible) searchResultsVisible = SEARCH_PAGE_SIZE;
  const conditions = document.querySelector('.search-selected-conditions');
  if (conditions) conditions.outerHTML = renderSearchConditionChips();
  const region = document.querySelector('#search-results-region');
  if (region) region.innerHTML = renderSearchResultsRegion();
  const toggle = document.querySelector('[data-action="toggle-search-filters"]');
  if (toggle) {
    const count = searchFilterCount();
    toggle.innerHTML = `篩選${count ? `<b>${count}</b>` : ''}`;
  }
}

const activityLegacyCategories = { '讀書學習': '讀書', '運動健身': '運動', '語言交流': '校園活動', '興趣交流': '校園活動', '美食探索': '吃飯', '戶外活動': '運動', '校園生活': '校園活動', '志工服務': '校園活動' };
const activityWeekdayShort = ['日', '一', '二', '三', '四', '五', '六'];

function normalizedActivityCategory(activity) {
  if (activity.category === '興趣交流' && /桌遊/.test(activity.title || '')) return '桌遊';
  return activityLegacyCategories[activity.category] || activity.category;
}

function activityDateValue(activity, key = 'startsAt') {
  const value = activity[key];
  if (value) {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date;
  }
  return null;
}

function formatActivityDate(activity) {
  const date = activityDateValue(activity);
  if (!date) return activity.date || '時間未設定';
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getMonth() + 1}/${date.getDate()}（${activityWeekdayShort[date.getDay()]}）${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function activityIsEnded(activity, now = Date.now()) {
  const end = activityDateValue(activity, 'endsAt');
  return activity.status !== 'open' || Boolean(end && end.getTime() < now);
}

function activityAvailabilitySlots(activity) {
  if (Array.isArray(activity.availability) && activity.availability.length) return activity.availability;
  const start = activityDateValue(activity);
  if (!start) return [];
  const weekday = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'][start.getDay()];
  if (start.getDay() === 0 || start.getDay() === 6) return [weekday, `${weekday}${start.getHours() < 12 ? '上午' : start.getHours() < 18 ? '下午' : '晚上'}`];
  const startMinutes = start.getHours() * 60 + start.getMinutes();
  const period = classPeriods.map(([name, range]) => ({ name, minutes: Number(range.slice(0, 2)) * 60 + Number(range.slice(3, 5)) }))
    .sort((a, b) => Math.abs(a.minutes - startMinutes) - Math.abs(b.minutes - startMinutes))[0];
  return period && Math.abs(period.minutes - startMinutes) <= 40 ? [`${weekday}${period.name}`] : [];
}

function activityParticipationState(activity) {
  const pending = (activity.joinRequests || []).find((request) => request.userId === 'me' && request.status === 'pending');
  const waitlistIndex = (activity.waitlist || []).findIndex((person) => person.userId === 'me');
  if (activity.joined) return { type: 'joined' };
  if (pending) return { type: 'pending' };
  if (waitlistIndex >= 0) return { type: 'waitlisted', position: waitlistIndex + 1 };
  if (activity.members >= activity.limit) return { type: 'full' };
  return { type: activity.joinMode === '自由加入' ? 'open' : 'approval' };
}

function activityActionMarkup(activity, compact = false) {
  const id = esc(activity.id);
  const state = activityParticipationState(activity);
  const size = compact ? ' small' : '';
  if (state.type === 'joined') return `<button class="btn soft${size}" data-action="join-activity" data-id="${id}">退出活動</button>`;
  if (state.type === 'pending') return `<span class="activity-status pending">審核中</span><button class="btn outline${size}" data-action="join-activity" data-id="${id}">取消申請</button>`;
  if (state.type === 'waitlisted') return `<span class="activity-status waitlisted">候補第 ${state.position} 位</span><button class="btn outline${size}" data-action="waitlist-activity" data-id="${id}">取消候補</button>`;
  if (state.type === 'full') {
    const notified = (activity.availabilityNotifications || []).includes('me');
    return `<button class="btn outline${size}" disabled>已額滿</button><button class="btn primary${size}" data-action="waitlist-activity" data-id="${id}">候補</button><button class="btn soft${size}" data-action="notify-activity-availability" data-id="${id}">${notified ? '取消空位通知' : '有空位通知我'}</button>`;
  }
  return `<button class="btn primary${size}" data-action="join-activity" data-id="${id}">${state.type === 'open' ? '直接加入' : '申請加入'}</button>`;
}

function isActivityHost(activity, state = service.state()) {
  return activity.hostUserId === 'me' || activity.host === state.profile.nickname;
}

function renderActivityCard(activity, state, ended = false) {
  const category = normalizedActivityCategory(activity);
  const participants = activity.participants || [];
  const memberAvatars = participants.slice(0, 5).map((person) => avatar(person.avatar || 'cat', 'tiny-avatar', person.avatarBg)).join('');
  const joinMode = activity.joinMode === '自由加入' ? '自由加入' : '需審核';
  const hostAvatar = state.candidates.find((person) => person.nickname === activity.host)?.avatar || '🐰';
  const isHost = isActivityHost(activity, state);
  const hostAvatarValue = isHost ? state.profile.avatar : hostAvatar;
  const isFull = Number(activity.members) >= Number(activity.limit);
  const activityStatus = `${ended ? '<span class="activity-status ended">已結束</span>' : ''}${isFull ? '<span class="activity-status full">已額滿</span>' : ''}`;
  const vacancyNotice = activity.availabilityNotice === 'me' ? '<span class="activity-status notified">有空位通知已送達</span>' : '';
  const ownAction = isHost ? `<button class="btn danger-btn small" data-action="cancel-activity" data-id="${esc(activity.id)}">取消活動</button>` : activityActionMarkup(activity, true);
  return `<article class="activity-card ${ended ? 'activity-card-ended' : ''}"><div class="activity-body"><div class="activity-card-topline"><span class="activity-category-label">${esc(category)}</span><span class="activity-kicker">${esc(joinMode)}</span>${activityStatus}<button class="bookmark activity-bookmark" data-action="save-activity" data-id="${esc(activity.id)}" aria-label="收藏活動">♡</button></div><h2>${esc(activity.title)}</h2><p>${esc(activity.description)}</p>${vacancyNotice}<div class="activity-meta"><span>▦ ${esc(formatActivityDate(activity))}</span><span>⌖ ${esc(activity.place)}</span><span>♧ 參加人數 ${Number(activity.members) || 0} / ${Number(activity.limit) || 0}</span></div><div class="activity-participants"><span class="activity-participant-avatars">${memberAvatars}</span><span>${participants.length ? `參加者 ${participants.length} 位` : '尚無參加者'}</span></div><div class="activity-footer"><span class="host-avatar">${avatar(hostAvatarValue, 'tiny-avatar', isHost ? state.profile.avatarBg : undefined)}<span class="host-caption">發起人 ${esc(activity.host)}</span></span><div class="activity-actions"><button class="btn outline small" data-action="activity-detail" data-id="${esc(activity.id)}">查看詳情</button>${!ended && activity.joined ? `<button class="btn soft small" data-action="group-chat" data-id="${esc(activity.id)}">群聊</button>` : ''}${ended ? '' : ownAction}</div></div></div></article>`;
}

function renderActivities() {
  const state = service.state();
  const now = Date.now();
  if (activityExpiryTimer) clearTimeout(activityExpiryTimer);
  const nextExpiry = state.activities.map((activity) => activityDateValue(activity, 'endsAt')?.getTime()).filter((time) => time && time > now).sort((a, b) => a - b)[0];
  if (nextExpiry) activityExpiryTimer = setTimeout(() => { if (service.state().activeView === 'activities') render(); }, Math.max(0, nextExpiry - now + 50));
  const cats = ['全部', ...Object.keys(activityCategoryOptions)];
  const allCurrent = state.activities.filter((activity) => activity.status === 'open' && !activityIsEnded(activity, now));
  const ended = state.activities.filter((activity) => activity.status === 'open' && activityIsEnded(activity, now));
  let activities = allCurrent.filter((activity) => activityFilter === '全部' || normalizedActivityCategory(activity) === activityFilter);
  if (activityOnlyOpenSpots) activities = activities.filter((activity) => activity.members < activity.limit);
  if (activityOnlyMyFreeTime) {
    const myAvailability = new Set(state.profile.availability || []);
    activities = activities.filter((activity) => activityAvailabilitySlots(activity).some((slot) => myAvailability.has(slot)));
  }
  const hasFilters = activityFilter !== '全部' || activityOnlyOpenSpots || activityOnlyMyFreeTime;
  activities.sort((a, b) => (activityDateValue(a)?.getTime() || 0) - (activityDateValue(b)?.getTime() || 0));
  const activeCriteria = [activityFilter !== '全部' ? `分類「${activityFilter}」` : '', activityOnlyOpenSpots ? '只看有空位' : '', activityOnlyMyFreeTime ? '只看我有空堂的時間' : ''].filter(Boolean);
  const relaxTip = activityOnlyMyFreeTime && !(state.profile.availability || []).length ? '先在個人資料設定空堂，才能比對活動時間。' : activeCriteria.length ? `目前條件：${activeCriteria.join('、')}。可以先放寬其中一項。` : '目前沒有進行中的活動，稍後再來看看。';
  const list = activities.length ? activities.map((activity) => renderActivityCard(activity, state)).join('') : `<div class="activity-empty-state"><strong>沒有符合的活動</strong><p>${esc(relaxTip)}</p>${hasFilters ? '<button class="btn outline small" data-action="clear-activity-filters">清除篩選</button>' : ''}</div>`;
  const endedList = ended.length ? `<details class="activity-ended-list"><summary>已結束活動（${ended.length}）</summary><div class="activity-grid">${ended.map((activity) => renderActivityCard(activity, state, true)).join('')}</div></details>` : '';
  return `<div class="page-head"><div><h1>揪團活動</h1><p class="muted">找同學一起參加校園活動</p></div></div><div class="activity-toolbar"><div class="activity-category-pills">${cats.map((category) => `<button class="pill ${activityFilter === category ? 'selected' : ''}" data-action="activity-filter" data-value="${category}">${category}</button>`).join('')}</div><div class="activity-top-actions"><span class="muted small">📍 校園公共場所</span><button class="btn primary activity-create-fab" data-action="create-activity">＋ 發起活動</button></div></div><div class="activity-filter-toggles"><button class="activity-filter-toggle ${activityOnlyOpenSpots ? 'selected' : ''}" data-action="toggle-activity-open" aria-pressed="${activityOnlyOpenSpots}">◯ 只看有空位</button><button class="activity-filter-toggle ${activityOnlyMyFreeTime ? 'selected' : ''}" data-action="toggle-activity-availability" aria-pressed="${activityOnlyMyFreeTime}">◷ 只看我有空堂的時間</button><span class="activity-result-count">${activities.length} 個活動</span></div><div class="activity-grid">${list}</div>${endedList}`;
}

const chatEmojiOptions = ['😀','😄','🥰','😂','😊','😉','😍','😎','🥺','😭','🤔','🙌','👏','✨','🎉','❤️','💚','👍','🙏','☕'];

function icebreakerPrompts(person, profile = service.state().profile) {
  const interests = person ? getCommonProfileValues(person, profile, 'interests') : [];
  if (interests.length) return interests.flatMap((interest) => [
    `你們都喜歡「${interest}」，最近有什麼推薦？`,
    `你們都喜歡「${interest}」，當初怎麼開始接觸的？`
  ]);
  return ['最近有哪門課讓你印象深刻？', '這學期有沒有想參加的校園活動？', '最近通常去哪裡讀書或休息？'];
}

function renderIcebreaker(person, profile = service.state().profile) {
  const prompts = icebreakerPrompts(person, profile);
  const prompt = prompts[icebreakerRotation % prompts.length];
  return `<div class="icebreaker">✦ 破冰話題推薦 <button class="text-button" data-action="new-icebreaker">換一題</button><p data-icebreaker-prompt>${esc(prompt)}</p></div>`;
}

function renderEmojiPicker() {
  return `<div class="emoji-picker" data-emoji-picker hidden role="group" aria-label="選擇表情符號">${chatEmojiOptions.map((emoji) => `<button type="button" data-action="insert-emoji" data-value="${emoji}" aria-label="插入 ${emoji}">${emoji}</button>`).join('')}</div>`;
}

function renderMessages() {
  const s = service.state();
  if (!selectedFriendId && messageTab === 'friends') selectedFriendId = s.friends[0]?.id || null;
  const selected = s.friends.find((friend) => friend.id === selectedFriendId);
  if (selected && selected.unread && (!window.matchMedia('(max-width: 780px)').matches || mobileChatOpen)) service.markRead(selected.id);
  const unreadCount = s.friends.reduce((total, friend) => total + (friend.unread || 0), 0);
  const inboxHeader = `<div class="inbox-head"><div class="segmented inbox-tabs"><button class="${messageTab === 'friends' ? 'selected' : ''}" data-action="message-tab" data-value="friends">好友訊息 ${unreadCount ? `<b>${unreadCount}</b>` : ''}</button><button class="${messageTab === 'groups' ? 'selected' : ''}" data-action="message-tab" data-value="groups">群組</button></div><button class="inbox-profile-link" type="button" data-nav="personal" aria-label="前往個人資料">${avatar(s.profile.avatar, 'mini-avatar', s.profile.avatarBg)}</button></div>`;

  if (messageTab === 'groups') {
    const groups = s.activities.filter((activity) => (activity.joined || activity.host === s.profile.nickname) && !activityIsEnded(activity));
    if (!selectedGroupId || !groups.some((activity) => activity.id === selectedGroupId)) selectedGroupId = groups[0]?.id || null;
    const group = groups.find((activity) => activity.id === selectedGroupId);
    if (activityExpiryTimer) clearTimeout(activityExpiryTimer);
    const selectedGroupEnd = group && activityDateValue(group, 'endsAt')?.getTime();
    if (selectedGroupEnd && selectedGroupEnd > Date.now()) {
      activityExpiryTimer = setTimeout(() => {
        if (service.state().activeView === 'messages' && messageTab === 'groups') render();
      }, Math.max(0, selectedGroupEnd - Date.now() + 50));
    }
    const groupItems = groups.length ? groups.map((activity) => `<button class="group-item ${selectedGroupId === activity.id ? 'chosen' : ''}" data-action="group-chat" data-id="${activity.id}"><span class="group-avatar">${esc(activity.emoji || '🎓')}</span><span><strong>${esc(activity.title)}</strong><small>活動群組・成員 ${activity.members} 人</small></span></button>`).join('') : '<div class="empty-state"><span class="empty-state-icon" aria-hidden="true">♧</span><strong>目前沒有活動群聊</strong><p>加入揪團活動後，就能在這裡交流。</p><button class="btn primary small" data-nav="activities">去揪團看看</button></div>';
    const messages = (group?.messages || []).map((message) => `<div class="message-row ${message.from === 'me' ? 'mine' : ''}">${message.from !== 'me' ? avatar(message.avatar || '🐰', 'tiny-avatar') : ''}<div class="message-content"><small class="group-sender">${esc(message.nickname || '同學')}</small><div class="bubble">${esc(message.text)}</div><div class="message-meta">${esc(message.time)}</div></div></div>`).join('') || '<div class="chat-empty"><span class="empty-state-icon" aria-hidden="true">✉</span><p>還沒有群組訊息，去揪團看看其他活動。</p><button type="button" class="btn primary small" data-nav="activities">前往揪團</button></div>';
    const groupChat = group ? `<section class="chat-panel"><div class="chat-head"><button class="mobile-chat-back" data-action="back-messages-list" aria-label="返回訊息列表">‹</button><span><strong>${esc(group.title)}</strong><small>活動群組・成員 ${group.members} 人</small></span><button class="icon-button" data-action="report-group" data-id="${group.id}" aria-label="檢舉">⚑</button></div><div class="chat-messages">${messages}</div>${renderEmojiPicker()}<form id="group-message-form" class="composer" data-group="${group.id}"><input name="message" autocomplete="off" placeholder="傳送群組訊息…" maxlength="1000" aria-label="傳送群組訊息"><button type="button" class="composer-emoji" data-action="emoji-menu" aria-label="選擇表情" aria-expanded="false">☺</button><button class="send-button" type="submit" aria-label="傳送訊息">➤</button></form><p class="chat-footnote">活動結束或取消後，群組會從訊息列表移除。</p></section>` : '<section class="chat-panel"><div class="empty-state"><span class="empty-state-icon" aria-hidden="true">♧</span><strong>還沒有活動群聊</strong><p>去揪團看看，加入活動後就能開始交流。</p><button class="btn primary small" data-nav="activities">前往揪團</button></div></section>';
    return `<div class="messages-layout ${mobileChatOpen ? 'mobile-conversation-open' : 'mobile-inbox-only'}"><aside class="inbox-panel">${inboxHeader}<div class="group-inbox">${groupItems}</div></aside>${groupChat}</div>`;
  }

  const friendItems = s.friends.length ? s.friends.map((friend) => {
    const person = resolveFriendPerson(friend, s);
    const displayName = personDisplayName(person);
    return `<div class="inbox-item-wrap"><button class="inbox-item ${selectedFriendId === friend.id ? 'chosen' : ''}" data-action="select-friend" data-id="${friend.id}">${avatar(person.avatar || friend.avatar, '', person.avatarBg || friend.avatarBg)}<span class="inbox-copy"><strong>${esc(displayName)}</strong><small>${esc(friend.last || '你們已成為好友，打聲招呼吧！')}</small></span><span class="inbox-time">${esc(friend.time)}${friend.unread ? `<i>${friend.unread}</i>` : ''}</span></button><button class="friend-row-options" data-action="friend-options" data-id="${friend.id}" aria-label="管理 ${esc(displayName)}" title="好友管理">···</button></div>`;
  }).join('') : '<div class="empty-state"><span class="empty-state-icon" aria-hidden="true">✉</span><strong>目前沒有訊息</strong><p>去探索看看，認識新朋友後就能開始聊天。</p><button class="btn primary small" data-nav="explore">去探索看看</button></div>';
  const chatMessages = selected?.messages.map((message) => `<div class="message-row ${message.from === 'me' ? 'mine' : ''}">${message.from !== 'me' ? avatar(selected.avatar, 'tiny-avatar') : ''}<div class="message-content"><div class="bubble ${message.recalled ? 'recalled' : ''}">${esc(message.text)}</div><div class="message-meta">${message.status === 'sending' ? '傳送中…' : ''} ${message.status === 'failed' ? '<span class="message-send-error">傳送失敗</span> <button type="button" data-action="retry-message" data-friend="' + selected.id + '" data-id="' + message.id + '">重送</button>' : ''} ${esc(message.time)} ${message.recalled ? '' : message.from === 'me' && Date.now() - (message.sentAt || 0) <= 5 * 60 * 1000 ? '<button data-action="recall-message" data-friend="' + selected.id + '" data-id="' + message.id + '" title="送出五分鐘內可收回">收回</button>' : ''}</div></div></div>`).join('') || '';
  const selectedPerson = selected ? resolveFriendPerson(selected, s) : null;
  const friendsChat = selected ? `<section class="chat-panel"><div class="chat-head"><button class="mobile-chat-back" data-action="back-messages-list" aria-label="返回訊息列表">‹</button><span><strong>${esc(personDisplayName(selectedPerson))}</strong><small>好友・匿名名片</small></span><button class="icon-button" data-action="chat-options" data-id="${selected.id}">···</button></div>${renderIcebreaker(selectedPerson)}<div class="chat-messages">${chatMessages || '<div class="chat-empty">打聲招呼，開始認識新朋友吧！<div class="suggested-greeting"><button class="pill" data-action="quick-message" data-value="嗨！很開心認識你！">嗨，很開心認識你</button><button class="pill" data-action="quick-message" data-value="你最近在忙什麼課程呢？">聊聊最近的課程</button></div></div>'}</div>${renderEmojiPicker()}<form id="message-form" class="composer"><input name="message" autocomplete="off" placeholder="輸入訊息…" maxlength="1000" aria-label="輸入訊息" ${sendingFriendMessages.has(selected.id) ? 'disabled' : ''}><button type="button" class="composer-emoji" data-action="emoji-menu" aria-label="選擇表情" aria-expanded="false" ${sendingFriendMessages.has(selected.id) ? 'disabled' : ''}>☺</button><button class="send-button" type="submit" aria-label="傳送訊息" ${sendingFriendMessages.has(selected.id) ? 'disabled' : ''}>➤</button></form><p class="chat-footnote">訊息僅限好友間文字與 Emoji；送出後 5 分鐘內可收回。</p></section>` : '<section class="chat-panel"><div class="empty-state"><span class="empty-state-icon" aria-hidden="true">♡</span><strong>還沒有訊息</strong><p>前往探索送出邀請，成為好友後就能聊天。</p><button class="btn primary small" data-nav="explore">前往探索</button></div></section>';
  return `<div class="messages-layout ${mobileChatOpen ? 'mobile-conversation-open' : 'mobile-inbox-only'}"><aside class="inbox-panel">${inboxHeader}<div class="inbox-list">${friendItems}</div></aside>${friendsChat}</div>`;
}
function avatarEditor(compact = false) {
  const p = service.state().profile;
  const selectedRole = p.avatar ? (avatarOptions.find(({ id }) => id === p.avatar)?.id || legacyAvatarRoles[p.avatar] || 'cat') : 'cat';
  const selectedBackground = avatarBackground(p.avatarBg);
  return `<div class="avatar-editor ${compact ? 'onboarding-editor' : ''}"><div class="avatar-preview" style="--avatar-bg:${selectedBackground}">${avatarCharacter(selectedRole)}${compact ? '' : '<small>頭貼預覽</small>'}</div><div class="editor-controls"><p class="avatar-choice-hint">選擇一種角色作為你的頭貼</p><div class="avatar-choice-grid" role="radiogroup" aria-label="選擇頭貼角色">${avatarOptions.map(({ id, label }) => `<button type="button" role="radio" class="avatar-option ${selectedRole === id ? 'chosen' : ''}" data-action="avatar-option" data-value="${id}" aria-checked="${selectedRole === id}" tabindex="${selectedRole === id ? '0' : '-1'}" aria-label="選擇${label}"><span class="avatar-option-art" style="--avatar-bg:${selectedBackground}">${avatarCharacter(id)}</span></button>`).join('')}</div><div class="avatar-background-picker"><strong>背景顏色</strong><div class="avatar-background-grid" role="group" aria-label="選擇頭貼背景顏色">${avatarBackgrounds.map(({ label, value }) => `<button type="button" class="avatar-background-option ${selectedBackground === value ? 'chosen' : ''}" style="--avatar-swatch:${value}" data-action="avatar-bg" data-value="${value}" aria-pressed="${selectedBackground === value}" aria-label="${label} ${value}"><span>${label}</span></button>`).join('')}</div></div></div></div>`;
}

function renderCampusProfile(p) {
  return `<form id="campus-profile-form" class="profile-section-body"><div class="section-title"><div><h2>學校資料</h2><p class="muted small">科系、年級、修課與空堂用來找共同點；寢室號碼與完整課表請勿填寫。</p></div><button class="btn primary small" type="submit">儲存偏好</button></div><div class="form-grid"><label class="field"><span>年齡（選填）</span><input name="age" type="number" min="16" max="99" value="${esc(p.age)}" placeholder="不填亦可"></label><label class="field"><span>性別（選填）</span><select name="gender"><option value="">不填</option>${['女性','男性','非二元','自我描述'].map((x) => `<option ${p.gender === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label><label class="field"><span>國家／地區（選填）</span><input name="region" value="${esc(p.region)}" placeholder="例：台灣"></label><label class="field"><span>學生類型</span><select name="studentType"><option value="" selected>請選擇</option>${['本地生','外籍生'].map((x) => `<option ${p.studentType === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>${renderCourseField('profile', p.courses, true)}<label class="field"><span>宿舍（選填）</span><select name="dorm"><option value="">不填</option>${dormOptions.map(([value, text]) => `<option value="${value}" ${p.dorm === value ? 'selected' : ''}>${text}</option>`).join('')}</select></label>${renderClubPicker(p.clubs)}${renderAvailabilityPicker(p.availability)}</div></form>`;
}

function profilePreviewRow(label, value) {
  const content = Array.isArray(value) ? value.filter(Boolean).join('、') : String(value || '').trim();
  return content ? `<div class="ig-profile-row"><span>${esc(label)}</span><strong>${esc(content)}</strong></div>` : '';
}

function renderPrivacyScopeSection(p) {
  const fields = [['studentType','學生類型'],['courses','修課'],['dorm','宿舍'],['clubs','社團'],['availability','共同空堂'],['interests','興趣'],['languages','語言'],['personalityTags','個性與風格'],['mbti','MBTI'],['zodiac','星座'],['religion','宗教信仰'],['hometown','家鄉']];
  const rows = fields.map(([key,label]) => profilePreviewRow(label, ({hidden:'僅自己', verified:'所有原型使用者', friends:'好友'})[p.privacy[key]] || '所有原型使用者')).join('');
  return `<section class="settings-card ig-profile-section"><header><h2>資料公開範圍</h2><button class="text-button ig-edit-button" type="button" data-action="edit-profile-section" data-section="privacy" aria-label="編輯資料公開範圍">編輯</button></header><div class="ig-profile-rows">${rows}</div></section>`;
}

function renderProfileCard(p) {
  const rows = [profilePreviewRow('暱稱',p.nickname),profilePreviewRow('科系與年級',`${p.major}・${p.year}`),profilePreviewRow('性別',p.gender),profilePreviewRow('星座',p.zodiac),profilePreviewRow('MBTI',p.mbti),profilePreviewRow('宗教信仰',p.religion),profilePreviewRow('家鄉',p.hometown),profilePreviewRow('興趣',p.interests),profilePreviewRow('語言',p.languages),profilePreviewRow('個性與風格',p.personalityTags)].join('');
  return `<section class="settings-card ig-profile-section"><header><h2>我的名片</h2><button class="text-button ig-edit-button" type="button" data-action="edit-profile-section" data-section="card" aria-label="編輯我的名片">編輯</button></header><div class="ig-profile-rows">${rows}</div></section>`;
}

function renderCampusPreview(p) {
  const rows = [profilePreviewRow('學生類型',p.studentType),profilePreviewRow('宿舍',p.dorm),profilePreviewRow('修課',p.courses),profilePreviewRow('社團',p.clubs),profilePreviewRow('共同空堂',p.availability)].join('');
  return `<section class="settings-card ig-profile-section"><header><h2>學校資料</h2><button class="text-button ig-edit-button" type="button" data-action="edit-profile-section" data-section="campus" aria-label="編輯學校資料">編輯</button></header><div class="ig-profile-rows">${rows || '<p class="muted small">尚未填寫偏好</p>'}</div></section>`;
}

function renderPrivacyPreviewTags(person) {
  const limits = { interests: 8, personalityTags: 5 };
  const records = getVisibleTagRecords(person);
  return exploreTagGroups.map(([key, label]) => {
    const values = records.filter((record) => record.key === key);
    if (!values.length) return '';
    const chips = values.slice(0, limits[key]).map(({ style, value, colorGroup }) => `<span class="explore-tag ${style} ${style === 'interest-tag' ? `interest-color-${colorGroup}` : ''}">#${esc(value)}</span>`).join('');
    const more = values.length > limits[key] ? `<span class="explore-tag-more">+${values.length - limits[key]}</span>` : '';
    return `<section class="explore-tag-group"><h3>${label}</h3><div>${chips}${more}</div></section>`;
  }).join('');
}

function previewOwnExploreCard(profile) {
  const privacy = { ...(profile.privacy || {}) };
  Object.keys(privacy).forEach((key) => { if (['hidden','friends'].includes(privacy[key])) privacy[key] = 'hidden'; });
  const person = { ...profile, id: 'privacy-preview', privacy };
  const major = isPeerFieldPublic(person, 'major') ? person.major : '科系未公開';
  const year = isPeerFieldPublic(person, 'year') ? person.year : '年級未公開';
  const gender = renderExploreCardGender(person);
  const tags = renderPrivacyPreviewTags(person);
  const metadata = renderExploreCardMetadata(person);
  const card = `<article class="profile-card featured-card profile-privacy-preview"><div class="featured-art" style="--avatar-bg:${avatarBackground(person.avatarBg)}"><span class="featured-avatar">${avatarCharacter(person.avatar)}</span><div class="featured-heading-copy"><div class="explore-name-title"><h2>${esc(person.nickname || '匿名同學')}</h2>${badge('✓ 認證','light')}</div><p class="explore-major-line">${esc(major)}・${esc(year)}${gender}</p></div></div><div class="featured-body"><section class="explore-common-points is-empty"><h3>你們的共同點</h3><p>共同課程、空堂與興趣會依對方資料比對。</p></section>${tags ? `<section class="explore-tags" aria-label="公開標籤">${tags}</section>` : ''}${metadata}</div></article>`;
  modal('預覽別人看到的我', card, '<button class="btn primary" data-action="close-modal">關閉</button>');
  document.querySelector('#modal-root .modal')?.classList.add('profile-privacy-preview-modal');
}

function renderPrivacyEditor(p) {
  const fields = [['studentType','學生類型'],['courses','修課'],['dorm','宿舍'],['clubs','社團'],['availability','共同空堂'],['interests','興趣'],['languages','語言'],['personalityTags','個性與風格'],['gender','性別'],['zodiac','星座'],['mbti','MBTI'],['religion','宗教信仰'],['hometown','家鄉']];
  const presets = [['verified','全部公開'],['friends','僅配對後'],['hidden','全部隱藏']].map(([value,label]) => `<button type="button" class="btn outline small" data-action="apply-privacy-preset" data-value="${value}">${label}</button>`).join('');
  return `<div class="profile-section-body"><p class="muted small">可先套用批次設定，再逐欄微調；「僅配對後」的資料只會在互相同意後公開。</p><section class="privacy-bulk-setting"><strong>快速設定</strong><div>${presets}</div></section><button type="button" class="btn soft small privacy-preview-button" data-action="preview-own-profile">預覽別人看到的我</button><div class="privacy-scope-list">${fields.map(([key,label]) => `<label class="privacy-scope-row"><strong>${label}</strong><select data-privacy="${key}" aria-label="${label}公開範圍"><option value="hidden" ${p.privacy[key] === 'hidden' ? 'selected' : ''}>僅自己（隱藏）</option><option value="verified" ${p.privacy[key] === 'verified' ? 'selected' : ''}>公開（所有原型使用者）</option><option value="friends" ${p.privacy[key] === 'friends' ? 'selected' : ''}>配對後（好友）</option></select></label>`).join('')}</div></div>`;
}

function renderProfileCardEditor(p) {
  const tagModel = profileTagEditorModel(p);
  return `<form id="profile-form" class="profile-section-body profile-card-editor" novalidate>
    <p class="muted small profile-optional-note">必填資料請完整填寫，儲存後可隨時修改；公開範圍請到「資料公開範圍」設定。</p>
    <nav class="profile-card-tabs" role="tablist" aria-label="名片欄位分類">
      <button type="button" class="profile-card-tab is-selected" role="tab" aria-selected="true" data-action="profile-card-category" data-category="personal">個人資料</button>
      <button type="button" class="profile-card-tab" role="tab" aria-selected="false" data-action="profile-card-category" data-category="other">興趣與特質</button>
    </nav>
    <section class="profile-card-pane form-grid" role="tabpanel" data-profile-pane="personal">
      <label class="field"><span>匿名暱稱（必填）</span><input name="nickname" value="${esc(p.nickname)}" maxlength="20" required></label>
      ${renderMajorPicker(p.major, '請選擇科系', 'profile', true)}
      <label class="field"><span>年級（必填）</span><select name="year" required><option value="" ${p.year ? '' : 'selected'} disabled>請選擇</option>${['大一','大二','大三','大四','碩士班','博士班'].map((x) => `<option value="${x}" ${p.year === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <div class="profile-subsection-title full-field"><strong>個人背景（必填）</strong><span>可在資料公開範圍設定可見對象</span></div>
      <label class="field"><span>性別（必填）</span><select name="gender" required><option value="" ${p.gender ? '' : 'selected'} disabled>請選擇</option>${['女性','男性','非二元','自我描述'].map((x) => `<option value="${x}" ${p.gender === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      ${renderChoiceField({ id: 'zodiac-profile', kind: 'zodiac-profile', name: 'zodiac', label: '星座（必填）', selected: p.zodiac, placeholder: '選擇星座', hint: '必填' })}
      ${renderChoiceField({ id: 'mbti-profile', kind: 'mbti-profile', name: 'mbti', label: 'MBTI（必填）', selected: p.mbti, placeholder: '選擇 MBTI', hint: '必填' })}
      ${renderChoiceField({ id: 'religion-profile', kind: 'religion-profile', name: 'religion', label: '宗教信仰（必填）', selected: p.religion, placeholder: '選擇宗教信仰', hint: '必填' })}
      ${renderChoiceField({ id: 'hometown-profile', kind: 'hometown-profile', name: 'hometown', label: '家鄉（必填）', selected: p.hometown, placeholder: '選擇家鄉', hint: '必填' })}
      ${renderLanguagePicker(p.languages)}
    </section>
    <section class="profile-card-pane" role="tabpanel" data-profile-pane="other" hidden>
      <nav class="profile-card-subtabs" role="tablist" aria-label="名片其他分類">
        <button type="button" class="profile-card-subtab is-selected" role="tab" aria-selected="true" data-action="profile-card-subcategory" data-category="interests">興趣</button>
        <button type="button" class="profile-card-subtab" role="tab" aria-selected="false" data-action="profile-card-subcategory" data-category="personality">個性與風格</button>
      </nav>
      <div class="profile-card-other-pane" data-profile-other-pane="interests">${renderTagEditorGroup('興趣', '🥤', 'interest-tag', renderProfileTagEditor('interests', p, tagModel))}</div>
      <div class="profile-card-other-pane" data-profile-other-pane="personality" hidden>${renderTagEditorGroup('個性與風格', '💬', 'personality-tag', renderProfileTagEditor('personalityTags', p, tagModel))}</div>
    </section>
    <input type="hidden" data-profile-tag-custom-options value="${esc(JSON.stringify(tagModel.customOptions))}">
    <div class="profile-edit-actions"><button class="btn primary" type="submit">儲存我的名片</button></div>
  </form>`;
}

function editProfileSection(section) {
  const p = service.state().profile;
  const title = section === 'card' ? '編輯我的名片' : section === 'campus' ? '編輯學校資料' : '編輯資料公開範圍';
  let body = '';
  let actions = '<button type="button" class="btn outline" data-action="close-modal">取消</button>';
  if (section === 'card') {
    body = renderProfileCardEditor(p);
    actions += '<button type="submit" form="profile-form" class="btn primary">儲存資料</button>';
  } else if (section === 'campus') {
    body = renderCampusProfile(p);
    actions += '<button type="submit" form="campus-profile-form" class="btn primary">儲存偏好</button>';
  } else {
    body = renderPrivacyEditor(p);
    actions += '<button type="button" class="btn primary" data-action="close-modal">完成</button>';
  }
  modal(title, body, actions);
  document.querySelector('#modal-root .modal')?.classList.add('profile-edit-modal');
}

function focusProfileCompletionField(field, section) {
  if (field === 'avatar') {
    personalSettingSection = 'avatar';
    render();
    requestAnimationFrame(() => document.querySelector('.personal-setting-detail .avatar-editor')?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
    return;
  }
  personalSettingSection = '';
  editProfileSection(section);
  const modalRoot = document.querySelector('#modal-root');
  if (!modalRoot) return;
  if (['interests', 'personalityTags'].includes(field)) {
    modalRoot.querySelector('[data-action="profile-card-category"][data-category="other"]')?.click();
    const category = field === 'interests' ? 'interests' : 'personality';
    modalRoot.querySelector(`[data-action="profile-card-subcategory"][data-category="${category}"]`)?.click();
  }
  const selectors = {
    nickname: '[name="nickname"]', major: '[data-choice-field="major-profile"]', year: '[name="year"]',
    courses: '[data-course-field="profile"]', availability: '[data-choice-field="availability-profile"]',
    clubs: '[data-club-picker]', interests: '[data-profile-tag-editor="interests"]',
    personalityTags: '[data-profile-tag-editor="personalityTags"]',
    languages: '[data-choice-field="languages-profile"]', gender: '[name="gender"]',
    zodiac: '[data-choice-field="zodiac-profile"]', mbti: '[data-choice-field="mbti-profile"]',
    religion: '[data-choice-field="religion-profile"]', hometown: '[data-choice-field="hometown-profile"]'
  };
  requestAnimationFrame(() => {
    const target = modalRoot.querySelector(selectors[field] || '#profile-form');
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    target?.classList.add('profile-completion-focus');
    setTimeout(() => target?.classList.remove('profile-completion-focus'), 1800);
  });
}

const profileCompletionFields = [
  { key: 'avatar', label: '虛擬頭貼', section: 'avatar', suggestion: '選擇頭貼，讓同學更容易認出你的個人卡' },
  { key: 'nickname', label: '匿名暱稱', section: 'card', suggestion: '補上暱稱，讓同學知道怎麼稱呼你' },
  { key: 'major', label: '科系', section: 'card', suggestion: '補上科系，找到校園生活相近的同學' },
  { key: 'year', label: '年級', section: 'card', suggestion: '補上年級，讓同學知道你的修課階段' },
  { key: 'courses', label: '修課', section: 'campus', suggestion: '補上修課，更容易找到共同課程' },
  { key: 'availability', label: '共同空堂', section: 'campus', suggestion: '補上空堂，更容易找到時間相近的同伴' },
  { key: 'clubs', label: '社團', section: 'campus', suggestion: '補上社團，找到有相同校園活動的同學' },
  { key: 'interests', label: '興趣', section: 'card', suggestion: '補上興趣，讓大家更快找到聊天話題' },
  { key: 'personalityTags', label: '個性標籤', section: 'card', suggestion: '補上個性標籤，分享你的相處方式' },
  { key: 'languages', label: '可交流語言', section: 'card', suggestion: '補上語言，找到適合一起交流的同學' },
  { key: 'gender', label: '性別', section: 'card', suggestion: '補上性別，讓個人資料更完整' },
  { key: 'zodiac', label: '星座', section: 'card', suggestion: '補上星座，提供更多認識你的線索' },
  { key: 'mbti', label: 'MBTI', section: 'card', suggestion: '補上 MBTI，分享你的性格偏好' },
  { key: 'religion', label: '宗教信仰', section: 'card', suggestion: '補上宗教信仰，讓資料更完整' },
  { key: 'hometown', label: '家鄉', section: 'card', suggestion: '補上家鄉，分享你的生活背景' }
];

function profileFieldHasValue(profile, key) {
  const value = profile[key];
  return Array.isArray(value) ? value.some((entry) => String(entry || '').trim()) : Boolean(String(value || '').trim());
}

function renderProfileCompletion(profile) {
  const completed = profileCompletionFields.filter(({ key }) => profileFieldHasValue(profile, key)).length;
  const percent = Math.round(completed / profileCompletionFields.length * 100);
  const suggestions = profileCompletionFields.filter(({ key }) => !profileFieldHasValue(profile, key)).slice(0, 3);
  const items = suggestions.length
    ? `<div class="profile-completion-suggestions"><strong>可以補充</strong>${suggestions.map((item) => `<button type="button" data-action="profile-completion-suggestion" data-field="${item.key}" data-section="${item.section}">${esc(item.suggestion)}<span aria-hidden="true">›</span></button>`).join('')}</div>`
    : '<p class="profile-completion-done">我的名片已完整，之後也能隨時調整。</p>';
  return `<section class="settings-card profile-completion-card"><div class="profile-completion-head"><div><h2>名片完整度</h2><p class="muted small">依目前已填寫的資料計算</p></div><strong>${percent}%</strong></div><div class="profile-completion-progress"><progress max="100" value="${percent}" aria-label="名片完成度 ${percent}%"></progress></div>${items}</section>`;
}

function renderPersonal() {
  const p = service.state().profile;
  const previewBg = avatarBackground(p.avatarBg);
  const currentTheme = themes[service.state().theme] || themes.forest;
  if (personalSettingSection) return renderPersonalSettingDetail(p, currentTheme);
  const entries = [
    ['card','我的名片','別人看到的你：暱稱、興趣、個性、風格'],
    ['campus','學校資料','科系、年級、修課、空堂，用來找共同點'],
    ['avatar','虛擬頭貼','八種圖像角色與背景顏色'],
    ['privacy','資料公開範圍','管理其他人可查看的資料'],
    ['theme','介面配色',`目前：${currentTheme.label}`]
  ];
  const blockedCount = (service.state().blocked || []).length;
  const notifications = { invitations: true, messages: true, ...(p.notifications || {}) };
  const accountLabel = service.isFirebaseMode() ? '刪除帳號' : '刪除模擬帳號資料';
  return `<div class="page-head"><div><h1>個人設定</h1><p class="muted">選擇項目以編輯細節</p></div></div><div class="personal-layout"><section class="personal-main">${renderProfileCompletion(p)}<div class="settings-card personal-setting-list">${entries.map(([id,label,description]) => `<button class="personal-setting-link" type="button" data-action="open-personal-setting" data-section="${id}"><span><strong>${label}</strong><small>${esc(description)}</small></span><b aria-hidden="true">›</b></button>`).join('')}</div></section><aside class="personal-side"><div class="profile-summary"><div class="summary-avatar" style="--avatar-bg:${esc(previewBg)};">${avatarCharacter(p.avatar)}</div><h2>${esc(p.nickname)}</h2><p>${esc(p.major)}・${esc(p.year)}</p>${badge(service.isFirebaseMode() ? '✓ 已用學校信箱驗證' : '✓ 模擬學生帳號', 'green')}<div class="summary-note">其他人只能看到你選擇公開的資料與虛擬頭貼。</div></div><div class="settings-card safety-settings"><h3>隱私與帳號</h3><button class="setting-link" data-action="toggle-pause"><span>⏸</span><span>${p.paused ? '恢復推薦與搜尋曝光' : '暫停推薦與搜尋曝光'}</span><b>›</b></button><button class="setting-link" data-action="manage-blocks"><span>⊘</span><span>封鎖名單（${blockedCount}）</span><b>›</b></button><div class="notification-settings"><strong>提醒設定</strong><button class="setting-link" type="button" data-action="toggle-notification-setting" data-key="invitations" aria-pressed="${notifications.invitations}"><span>邀請提醒</span><b>${notifications.invitations ? '開啟' : '關閉'}</b></button><button class="setting-link" type="button" data-action="toggle-notification-setting" data-key="messages" aria-pressed="${notifications.messages}"><span>訊息提醒</span><b>${notifications.messages ? '開啟' : '關閉'}</b></button></div><div class="personal-policy-links"><a href="./privacy-policy.html">隱私政策</a><a href="./terms-of-service.html">使用條款</a></div><button class="setting-link" data-action="report-self"><span>⚑</span><span>安全與檢舉說明</span><b>›</b></button><button class="setting-link" data-action="signout"><span>↪</span><span>登出學校信箱帳號</span><b>›</b></button><button class="setting-link danger" data-action="delete-account"><span>⌫</span><span>${accountLabel}</span><b>›</b></button></div></aside></div>`;
}

function renderPersonalSettingDetail(p, currentTheme) {
  const configs = { card: ['我的名片', renderProfileCardEditor(p)], campus: ['學校資料', renderCampusProfile(p)], privacy: ['資料公開範圍', renderPrivacyEditor(p)], avatar: ['虛擬頭貼', `<section class="settings-card"><p class="muted small">從八種白色圖像角色中選擇匿名頭貼，不使用真人照片。</p>${avatarEditor()}</section>`], theme: ['介面配色', `<section class="settings-card"><p class="muted small">只改變你看到的頁面主題。</p><div class="theme-grid">${Object.entries(themes).map(([key, item]) => `<button type="button" class="theme-card ${service.state().theme === key ? 'chosen' : ''}" data-action="set-theme" data-value="${key}"><span class="theme-preview" style="--preview:${item.bg};--preview-brand:${item.main}"><i></i><i></i><i></i></span><strong>${item.label}</strong>${service.state().theme === key ? '<b>✓</b>' : ''}</button>`).join('')}</div><p class="muted small">目前套用：${currentTheme.label}</p></section>`] };
  const [title, body] = configs[personalSettingSection] || configs.card;
  const done = personalSettingSection === 'privacy' ? '<button class="btn primary" type="button" data-action="back-personal-setting">完成</button>' : personalSettingSection === 'avatar' ? '<button class="btn primary" type="button" data-action="save-avatar">儲存虛擬頭貼</button>' : '';
  return `<div class="personal-setting-detail">${body}${done ? `<div class="profile-edit-actions">${done}</div>` : ''}</div>`;
}

function page() {
  const s = service.state();
  if (!s.session?.verified) return service.isFirebaseMode() && s.session?.email ? verificationView() : authView();
  if (service.isFirebaseMode() && s.firebaseStatus === 'loading') return authView();
  if (service.isFirebaseMode() && s.firebaseStatus === 'error') return firebaseFailureView();
  if (!s.profile.onboardingComplete || (s.profile.onboardingVersion || 0) < 2) return onboardingView();
  applyTheme();
  const active = requestMode ? 'requests' : s.activeView;
  const content = active === 'requests' ? renderRequests() : active === 'search' ? renderSearch() : active === 'activities' ? renderActivities() : active === 'messages' ? renderMessages() : active === 'personal' ? renderPersonal() : renderExplore();
  return shell(content, active);
}

function renderInlineThemeOptions() {
  const section = app.querySelector('.theme-settings');
  const trigger = section?.querySelector('[data-choice="theme"]');
  const preview = section?.querySelector('.theme-current-preview');
  if (!section || !preview) return;
  trigger?.remove();
  preview.outerHTML = `<div class="theme-grid">${Object.entries(themes).map(([key, item]) => `<button type="button" class="theme-card ${service.state().theme === key ? 'chosen' : ''}" data-action="set-theme" data-value="${key}" aria-pressed="${service.state().theme === key}"><span class="theme-preview" style="--preview:${item.bg};--preview-brand:${item.main}"><i></i><i></i><i></i></span><strong>${item.label}</strong>${service.state().theme === key ? '<b>✓</b>' : ''}</button>`).join('')}</div>`;
}

function markRequiredLabels(root = app) {
  const mark = (label) => {
    if (!label || label.querySelector('.required-mark')) return;
    const holder = label.matches('.field-label') ? label : label.querySelector('.field-label') || label.querySelector(':scope > span') || [...label.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
    if (!holder) return;
    if (holder.nodeType === Node.TEXT_NODE) {
      const span = document.createElement('span');
      span.className = 'field-label';
      span.textContent = holder.textContent.trim().replace(/\s*（必填[^）]*）\s*/g, ' ');
      holder.replaceWith(span);
      span.insertAdjacentHTML('beforeend', '<b class="required-mark" aria-hidden="true">*</b>');
    } else {
      holder.textContent = holder.textContent.replace(/\s*（必填[^）]*）\s*/g, ' ').trim();
      holder.insertAdjacentHTML('beforeend', '<b class="required-mark" aria-hidden="true">*</b>');
    }
  };
  root.querySelectorAll('label:has(input[required]),label:has(select[required]),label:has(textarea[required])').forEach(mark);
  root.querySelectorAll('input[required],select[required],textarea[required]').forEach((control) => {
    if (!control.id) return;
    [...root.querySelectorAll('label[for]')].filter((label) => label.htmlFor === control.id).forEach(mark);
  });
  root.querySelectorAll('.choice-field[data-required="true"] .field-label').forEach(mark);
  root.querySelectorAll('.choice-field .field-label').forEach((label) => {
    if (/必填/.test(label.textContent)) mark(label);
  });
}

function clearSatisfiedProfileRequirement(targetOrField) {
  const field = targetOrField?.closest?.('.profile-required-missing') || targetOrField;
  if (!field?.classList?.contains('profile-required-missing')) return;
  const choiceValues = field.querySelector?.('[data-choice-values]');
  const hasValue = choiceValues
    ? [...choiceValues.querySelectorAll('input')].some((input) => input.value.trim())
    : [...(field.matches?.('input,select,textarea') ? [field] : field.querySelectorAll?.('input,select,textarea') || [])].some((control) => String(control.value || '').trim());
  if (!hasValue) return;
  field.classList.remove('profile-required-missing');
  field.removeAttribute('aria-invalid');
}

function scrollActivePageToTop() {
  window.scrollTo(0, 0);
  document.querySelector('.onboarding-card, .page-content')?.scrollTo(0, 0);
}

function render() {
  applyTheme();
  app.innerHTML = page();
  scheduleExploreTagFit();
  service.watchView(service.state().activeView, selectedFriendId, selectedGroupId);
  markRequiredLabels();
  renderInlineThemeOptions();
  if (service.state().activeView === 'messages' && (selectedFriendId || selectedGroupId)) {
    setTimeout(() => document.querySelectorAll('.chat-messages').forEach((box) => { box.scrollTop = box.scrollHeight; }), 0);
  }
}

function modal(title, body, actions = '') {
  const root = document.querySelector('#modal-root');
  if (!root) return;
  root.innerHTML = `<div class="modal-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}"><header><h2>${title}</h2><button class="icon-button" data-action="close-modal" aria-label="關閉">×</button></header><div class="modal-body">${body}</div>${actions ? `<footer>${actions}</footer>` : ''}</section></div>`;
  markRequiredLabels(root);
}

function closeModal() { document.querySelector('#modal-root')?.replaceChildren(); choiceParentModalHTML = null; choiceParentModalScroll = null; profileTagParentModalHTML = null; profileTagParentModalScroll = null; profileTagPanelState = null; coursePickerState = null; }

function captureModalHTML(root) {
  const clone = root.cloneNode(true);
  const liveFields = root.querySelectorAll('input, textarea, select');
  const cloneFields = clone.querySelectorAll('input, textarea, select');
  liveFields.forEach((field, index) => {
    const copy = cloneFields[index];
    if (field instanceof HTMLInputElement) {
      if (field.type === 'checkbox' || field.type === 'radio') copy.toggleAttribute('checked', field.checked);
      else copy.setAttribute('value', field.value);
    } else if (field instanceof HTMLTextAreaElement) copy.textContent = field.value;
    else if (field instanceof HTMLSelectElement) [...copy.options].forEach((option, optionIndex) => option.toggleAttribute('selected', field.options[optionIndex].selected));
  });
  return clone.innerHTML;
}

function captureModalScroll(root) {
  const modalElement = root?.querySelector('.modal');
  return modalElement ? {
    modal: modalElement.scrollTop,
    body: modalElement.querySelector(':scope > .modal-body')?.scrollTop || 0
  } : null;
}

function restoreModalScroll(root, saved) {
  if (!root || !saved) return;
  const restore = () => {
    const modalElement = root.querySelector('.modal');
    if (!modalElement) return;
    modalElement.scrollTop = saved.modal;
    const body = modalElement.querySelector(':scope > .modal-body');
    if (body) body.scrollTop = saved.body;
  };
  restore();
  requestAnimationFrame(restore);
}

function cancelChoicePicker() {
  const root = document.querySelector('#modal-root');
  if (choiceParentModalHTML && root) root.innerHTML = choiceParentModalHTML;
  else closeModal();
  restoreModalScroll(root, choiceParentModalScroll);
  choiceParentModalHTML = null;
  choiceParentModalScroll = null;
  choicePickerState = null;
}

function profileTagPanelMarkup() {
  const state = profileTagPanelState;
  if (!state) return;
  const selectedValues = [...new Set(state.sections.flatMap((section) => section.selected))];
  const count = selectedValues.length;
  const interestTotal = state.macro === 'interests'
    ? new Set([...(state.interestSelectionsOutsideMajor || []), ...selectedValues]).size
    : state.interestCount;
  const warnings = `${count > 5 ? '<p class="profile-tag-panel-warning">這類超過 5 個，建議精簡；人物卡會較擁擠。</p>' : ''}${state.macro === 'interests' && interestTotal > 15 ? '<p class="profile-tag-panel-warning">興趣超過 15 個，建議精簡；人物卡會較擁擠。</p>' : ''}`;
  const sections = state.sections.map((section) => `<section class="profile-tag-panel-section" data-profile-tag-section="${esc(section.key)}"><h3>${esc(section.label)}</h3><div class="profile-tag-chip-cloud">${section.options.map((value) => {
    const selected = section.selected.includes(value);
    const searchValue = `${section.label} ${value}`.toLocaleLowerCase();
    return `<button type="button" class="profile-tag-option-chip ${selected ? 'is-selected' : ''}" data-action="toggle-profile-tag-option" data-section-key="${esc(section.key)}" data-value="${esc(value)}" data-profile-tag-search-value="${esc(searchValue)}" aria-pressed="${selected}">${esc(value)}</button>`;
  }).join('') || '<span class="profile-tag-no-options">尚無標籤，可在下方新增。</span>'}</div></section>`).join('');
  const search = `<label class="profile-tag-panel-search"><span aria-hidden="true">⌕</span><input type="search" data-profile-tag-search value="${esc(state.query)}" placeholder="搜尋此大類標籤" autocomplete="off"><button type="button" data-action="clear-profile-tag-search" aria-label="清除搜尋" ${state.query ? '' : 'hidden'}>×</button></label>`;
  const custom = `<div class="profile-tag-panel-custom"><button type="button" class="profile-tag-custom-toggle" data-action="toggle-profile-tag-custom" aria-expanded="${Boolean(state.customExpanded)}">＋ 自己加</button><div class="profile-tag-custom-form" ${state.customExpanded ? '' : 'hidden'}><label for="profile-tag-custom-input">自己加的標籤</label><div><input id="profile-tag-custom-input" data-profile-tag-custom-input maxlength="40" placeholder="輸入標籤後新增"><button type="button" class="btn soft" data-action="add-profile-tag-custom">新增</button></div></div></div>`;
  const actions = `<div class="profile-tag-panel-footer-actions"><button type="button" class="btn outline" data-action="cancel-profile-tag-panel">取消</button><button type="button" class="btn primary" data-action="apply-profile-tag-panel">完成（已選 ${count}）</button></div>`;
  modal(`選擇${state.macro === 'interests' ? '興趣' : state.macro === 'appearanceTags' ? '外貌' : '個性'}・${state.majorLabel}`, `<div class="profile-tag-sheet-handle" aria-hidden="true"><span></span></div>${search}<div class="profile-tag-panel-warnings" aria-live="polite">${warnings}</div><div class="profile-tag-panel-sections">${sections}</div>`, `${custom}${actions}`);
  const panel = document.querySelector('#modal-root .modal');
  panel?.classList.add('profile-tag-panel-modal');
  const close = panel?.querySelector(':scope > header .icon-button');
  if (close) close.dataset.action = 'cancel-profile-tag-panel';
}

function profileTagPanelCounts() {
  const state = profileTagPanelState;
  if (!state) return { count: 0, interestTotal: 0 };
  const selectedValues = [...new Set(state.sections.flatMap((section) => section.selected))];
  return {
    count: selectedValues.length,
    interestTotal: state.macro === 'interests'
      ? new Set([...(state.interestSelectionsOutsideMajor || []), ...selectedValues]).size
      : state.interestCount
  };
}

function updateProfileTagPanelSummary() {
  const state = profileTagPanelState;
  if (!state) return;
  const { count, interestTotal } = profileTagPanelCounts();
  document.querySelectorAll('#modal-root [data-action="toggle-profile-tag-option"]').forEach((button) => {
    const section = state.sections.find((item) => item.key === button.dataset.sectionKey);
    const selected = Boolean(section?.selected.includes(button.dataset.value));
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  const selectedCount = document.querySelector('#modal-root .profile-tag-panel-footer-actions [data-action="apply-profile-tag-panel"]');
  if (selectedCount) selectedCount.textContent = `完成（已選 ${count}）`;
  const warnings = document.querySelector('#modal-root .profile-tag-panel-warnings');
  if (warnings) warnings.innerHTML = `${count > 5 ? '<p class="profile-tag-panel-warning">這類超過 5 個，建議精簡；人物卡會較擁擠。</p>' : ''}${state.macro === 'interests' && interestTotal > 15 ? '<p class="profile-tag-panel-warning">興趣超過 15 個，建議精簡；人物卡會較擁擠。</p>' : ''}`;
}

function renderProfileTagOptionChip(section, value) {
  const selected = section.selected.includes(value);
  const searchValue = `${section.label} ${value}`.toLocaleLowerCase();
  return `<button type="button" class="profile-tag-option-chip ${selected ? 'is-selected' : ''}" data-action="toggle-profile-tag-option" data-section-key="${esc(section.key)}" data-value="${esc(value)}" data-profile-tag-search-value="${esc(searchValue)}" aria-pressed="${selected}">${esc(value)}</button>`;
}

function addProfileTagOptionToPanel(section, value) {
  const root = document.querySelector('#modal-root');
  const sectionElement = [...(root?.querySelectorAll('[data-profile-tag-section]') || [])]
    .find((element) => element.dataset.profileTagSection === section.key);
  const cloud = sectionElement?.querySelector('.profile-tag-chip-cloud');
  if (!cloud) return;
  cloud.querySelector('.profile-tag-no-options')?.remove();
  cloud.insertAdjacentHTML('beforeend', renderProfileTagOptionChip(section, value));
}

function openProfileTagPanel(target) {
  const form = target.closest('#profile-form');
  const editor = target.closest('[data-profile-tag-editor]');
  const macro = target.dataset.macro;
  const majorId = target.dataset.major;
  const major = profileTagGroupsFor(macro).find((item) => item.id === majorId);
  const customOptionsField = form?.querySelector('[data-profile-tag-custom-options]');
  if (!form || !editor || !major || !customOptionsField) return;
  const root = document.querySelector('#modal-root');
  profileTagParentModalHTML = root?.querySelector('.modal') ? captureModalHTML(root) : null;
  profileTagParentModalScroll = captureModalScroll(root);
  const fields = [...editor.querySelectorAll(`[data-profile-tag-major="${majorId}"]`)];
  const sections = fields.map((field) => ({
    key: field.dataset.profileTagCategory,
    label: field.dataset.profileTagCategory.startsWith('自訂標籤（') ? '自己加的' : profileTagCategoryLabel(field.dataset.profileTagCategory),
    fieldId: field.dataset.choiceField,
    options: JSON.parse(field.dataset.profileTagOptions || '[]'),
    selected: [...field.querySelectorAll('[data-choice-values] input')].map((input) => input.value)
  }));
  const interestEditor = form.querySelector('[data-profile-tag-editor="interests"]');
  const interestFields = [...(interestEditor?.querySelectorAll('[data-profile-tag-major]') || [])];
  const valuesInFields = (items) => [...new Set(items.flatMap((field) => [...field.querySelectorAll('[data-choice-values] input')].map((input) => input.value).filter(Boolean)))];
  const interestSelectionsOutsideMajor = macro === 'interests'
    ? valuesInFields(interestFields.filter((field) => field.dataset.profileTagMajor !== majorId))
    : [];
  profileTagPanelState = {
    macro,
    majorId,
    majorLabel: major.label,
    sections,
    query: '',
    customOptions: JSON.parse(customOptionsField.value || '{}'),
    customExpanded: false,
    interestSelectionsOutsideMajor,
    interestCount: valuesInFields(interestFields).length
  };
  profileTagPanelMarkup();
  document.querySelector('#modal-root [data-profile-tag-search]')?.focus();
}

function cancelProfileTagPanel() {
  const root = document.querySelector('#modal-root');
  if (profileTagParentModalHTML !== null && root) root.innerHTML = profileTagParentModalHTML;
  else root?.replaceChildren();
  restoreModalScroll(root, profileTagParentModalScroll);
  profileTagParentModalHTML = null;
  profileTagParentModalScroll = null;
  profileTagPanelState = null;
}

function applyProfileTagPanel() {
  const state = profileTagPanelState;
  const root = document.querySelector('#modal-root');
  if (!state || !root) return;
  if (profileTagParentModalHTML !== null) root.innerHTML = profileTagParentModalHTML;
  else root.replaceChildren();
  restoreModalScroll(root, profileTagParentModalScroll);
  const form = document.querySelector('#profile-form');
  if (!form) { profileTagParentModalHTML = null; profileTagParentModalScroll = null; profileTagPanelState = null; return; }
  for (const section of state.sections) updateChoiceField(section.fieldId, section.selected);
  const optionsField = form.querySelector('[data-profile-tag-custom-options]');
  if (optionsField) optionsField.value = JSON.stringify(state.customOptions);
  const editor = form.querySelector(`[data-profile-tag-editor="${state.macro}"]`);
  if (editor) refreshProfileTagEditor(editor);
  profileTagParentModalHTML = null;
  profileTagParentModalScroll = null;
  profileTagPanelState = null;
}

function refreshProfileTagEditor(editor) {
  const macro = editor.dataset.profileTagEditor;
  const groups = profileTagGroupsFor(macro);
  let total = 0;
  for (const group of groups) {
    const fields = [...editor.querySelectorAll(`[data-profile-tag-major="${group.id}"]`)];
    const selected = [...new Set(fields.flatMap((field) => [...field.querySelectorAll('[data-choice-values] input')].map((input) => input.value)))];
    total += selected.length;
    const card = editor.querySelector(`[data-action="open-profile-tag-panel"][data-major="${group.id}"]`);
    if (!card) continue;
    const count = card.querySelector('.profile-tag-count');
    if (count) count.textContent = selected.length ? `已選 ${selected.length}` : '未選';
    const chips = card.querySelector('.profile-tag-selected-chips');
    if (chips) chips.innerHTML = selected.map((value) => `<span class="profile-tag-selected-chip">${esc(value)}</span>`).join('') || '<span class="profile-tag-empty">尚未選擇</span>';
    const warning = card.querySelector('.profile-tag-soft-warning');
    if (warning) warning.hidden = selected.length <= 5;
  }
  const totalCount = editor.querySelector('[data-profile-tag-total-count]');
  if (totalCount) totalCount.textContent = `已選 ${total}`;
  const totalWarning = editor.querySelector('[data-profile-tag-total-warning]');
  if (totalWarning) totalWarning.hidden = total <= 15;
}

function updateProfileTagPanelSearch(input) {
  if (!profileTagPanelState) return;
  profileTagPanelState.query = input.value.trim().toLocaleLowerCase();
  const query = profileTagPanelState.query;
  document.querySelectorAll('#modal-root [data-profile-tag-search-value]').forEach((chip) => {
    chip.hidden = !!query && !chip.dataset.profileTagSearchValue.includes(query);
  });
  document.querySelectorAll('#modal-root [data-profile-tag-section]').forEach((section) => {
    section.hidden = !!query && !section.querySelector('[data-profile-tag-search-value]:not([hidden])');
  });
  const clear = document.querySelector('#modal-root [data-action="clear-profile-tag-search"]');
  if (clear) clear.hidden = !query;
}

function profileTagPanelAddCustom() {
  const state = profileTagPanelState;
  const input = document.querySelector('#modal-root [data-profile-tag-custom-input]');
  const value = input?.value.trim();
  if (!state || !value) return;
  let section = state.sections.find((item) => item.key === profileTagCustomCategory(state.majorId));
  if (!section) return;
  const duplicate = state.sections.find((item) => item.options.includes(value));
  section = duplicate || section;
  const addOption = !section.options.includes(value);
  if (addOption) section.options.push(value);
  if (!section.selected.includes(value)) section.selected.push(value);
  state.customOptions[state.macro] ||= {};
  state.customOptions[state.macro][section.key] = [...new Set([...(state.customOptions[state.macro][section.key] || []), value])];
  if (addOption) addProfileTagOptionToPanel(section, value);
  const search = document.querySelector('#modal-root [data-profile-tag-search]');
  if (search && search.value) {
    search.value = '';
    updateProfileTagPanelSearch(search);
  }
  if (input) input.value = '';
  updateProfileTagPanelSummary();
  document.querySelector('#modal-root [data-profile-tag-custom-input]')?.focus({ preventScroll: true });
}

function choicePickerConfig(kind, fieldId) {
  const tagPickerMatch = kind.match(/^tag-(interest|personality)-(\d+)$/);
  if (tagPickerMatch) {
    const [, type, index] = tagPickerMatch;
    const macro = type === 'interest' ? 'interests' : 'personalityTags';
    const baseGroups = type === 'interest' ? interestGroups : personalityGroups;
    const customGroups = service.state().profile.customTagOptions?.[macro] || {};
    const groupMap = Object.fromEntries(Object.entries(baseGroups).map(([category, options]) => [category, [...new Set([...options, ...(customGroups[category] || [])])]]));
    const entry = Object.entries(groupMap)[Number(index)];
    if (!entry) return null;
    const [category, options] = entry;
    const field = fieldId ? document.querySelector(`[data-choice-field="${fieldId}"]`) : null;
    const selected = field ? [...field.querySelectorAll('[data-choice-values] input')].map((input) => input.value).filter(Boolean) : [];
    return { title: `選擇${category}`, groups: { [category]: options }, multiple: true, allowOther: true, searchPlaceholder: `搜尋${category}...`, kind, fieldId, selected, category: null, query: '' };
  }
  if (kind === 'tag-interest-custom' || kind === 'tag-personality-custom' || kind === 'tag-appearance-custom') {
    const field = fieldId ? document.querySelector(`[data-choice-field="${fieldId}"]`) : null;
    const selected = field ? [...field.querySelectorAll('[data-choice-values] input')].map((input) => input.value).filter(Boolean) : [];
    return { title: '其他自訂標籤', groups: { '自訂標籤': [] }, multiple: true, allowOther: true, fieldId, selected, category: null, query: '' };
  }
  const configs = {
    major: { title: '選擇科系', groups: majorGroups, multiple: false, emptyLabel: fieldId === 'major-search' ? '不限科系' : '', searchPlaceholder: '輸入科系或學院搜尋...' },
    'dorm-search': { title: '選擇宿舍', groups: dormGroups, multiple: false, emptyLabel: '不限宿舍', searchPlaceholder: '輸入宿舍名稱搜尋...' },
    'club-search': { title: '選擇社團', groups: clubGroups, multiple: false, emptyLabel: '不限社團', searchPlaceholder: '輸入社團名稱或類別搜尋...' },
    'clubs-profile': { title: '選擇社團', groups: clubGroups, multiple: true, searchPlaceholder: '搜尋社團或類別...' },
    'interests-search': { title: '選擇興趣', groups: interestSearchGroups(), multiple: true, allowOther: true, searchPlaceholder: '搜尋興趣...' },
    'religion-profile': { title: '選擇宗教信仰', groups: { '宗教信仰': profileBackgroundOptions.religion }, multiple: false },
    'hometown-profile': { title: '選擇家鄉', groups: { '家鄉': profileBackgroundOptions.hometown }, multiple: false },
    'languages-profile': { title: '選擇可交流語言', groups: service.state().profile.customLanguageOptions?.length ? { ...languageGroups, '自訂語言': service.state().profile.customLanguageOptions } : languageGroups, multiple: true, allowOther: true, searchPlaceholder: '搜尋語言...' },
    'languages-search': { title: '選擇語言', groups: languageGroups, multiple: true, allowOther: true, searchPlaceholder: '搜尋語言...' },
    'availability-profile': { title: '選擇方便時段', groups: availabilityGroups, multiple: true, schedule: true },
    'availability-search': { title: '選擇共同空堂', groups: availabilityGroups, multiple: true, schedule: true },
    'mbti-profile': { title: '選擇 MBTI', groups: mbtiGroups, multiple: false, searchPlaceholder: '搜尋 MBTI...' },
    'mbti-search': { title: '選擇 MBTI', groups: mbtiGroups, multiple: false, searchPlaceholder: '搜尋 MBTI...' },
    'zodiac-profile': { title: '選擇星座', groups: zodiacGroups, multiple: false, searchPlaceholder: '搜尋星座...' },
    'zodiac-search': { title: '選擇星座', groups: Object.fromEntries(Object.entries(zodiacGroups).map(([group, values]) => [group, values.map((value) => /座$/u.test(value) ? value : `${value}座`)])), multiple: false, searchPlaceholder: '搜尋星座...' }
  };
  const config = configs[kind];
  if (!config) return null;
  const field = fieldId ? document.querySelector(`[data-choice-field="${fieldId}"]`) : null;
  const selected = field ? [...field.querySelectorAll('[data-choice-values] input')].map((input) => input.value).filter(Boolean) : [];
  return { ...config, kind, fieldId, selected, category: null, query: '' };
}

function choiceLabel(_kind, value) { return value; }

function renderChoiceOption(state, value, category = '', searchText = `${category} ${value}`) {
  const chosen = state.selected.includes(value);
  const searchValue = searchText.normalize('NFKC').toLocaleLowerCase();
  return `<button type="button" class="choice-option ${chosen ? 'is-selected' : ''}" data-action="choose-choice-option" data-value="${esc(value)}" data-choice-search-value="${esc(searchValue)}" aria-pressed="${chosen}"><span>${esc(choiceLabel(state.kind, value))}${category ? `<small class="choice-option-category">${esc(category)}</small>` : ''}</span><span class="choice-check" aria-hidden="true">${chosen ? '✓' : ''}</span></button>`;
}

function normalizeChoiceSearchQuery(value) {
  return String(value || '').normalize('NFKC').toLocaleLowerCase().trim().replace(/座$/u, '');
}

function renderAvailabilitySchedule(state) {
  const cell = (value, label = '') => `<button type="button" class="schedule-cell ${state.selected.includes(value) ? 'is-selected' : ''}" data-action="choose-choice-option" data-value="${esc(value)}" aria-pressed="${state.selected.includes(value)}" aria-label="${esc(value)}">${label || (state.selected.includes(value) ? '✓' : '')}</button>`;
  const rows = classPeriods.map(([period, time]) => `<div class="schedule-row ${period === '午休' ? 'is-lunch' : ''}"><span class="schedule-time"><strong>${period}</strong><small>${time}</small></span>${weekdayNames.map((day) => period === '午休' ? '<span class="schedule-lunch" aria-label="午休"></span>' : cell(`${day}${period}`)).join('')}</div>`).join('');
  const weekends = ['週六','週日'].map((day) => `<button type="button" class="schedule-weekend ${state.selected.includes(day) ? 'is-selected' : ''}" data-action="choose-choice-option" data-value="${day}" aria-pressed="${state.selected.includes(day)}"><span>${day}</span><b>${state.selected.includes(day) ? '✓ 已選' : '選擇整天'}</b></button>`).join('');
  return `<section class="schedule-picker"><div class="schedule-guide"><strong>平日課表</strong><span>點選有空的節次，可複選</span><a href="https://pdc.adm.ncu.edu.tw/Course/course/COUR_U.pdf" target="_blank" rel="noreferrer">時段依中央大學課表節次</a></div><div class="schedule-grid"><div class="schedule-head"><span>節次</span>${weekdayNames.map((d) => `<strong>${d.slice(1)}</strong>`).join('')}</div>${rows}</div><div class="schedule-weekends"><div class="schedule-guide"><strong>假日</strong><span>選擇整天</span></div>${weekends}</div></section>`;
}

function renderChoicePicker() {
  const state = choicePickerState;
  if (!state) return;
  const noResults = state.kind === 'major' ? '找不到相關科系' : state.kind.includes('club') ? '找不到相關社團' : '找不到相關選項';
  const selectedMarkup = state.selected.length ? `<div class="choice-selected-summary"><span>已選 ${state.selected.length} 項</span><div class="choice-selected-chips">${state.selected.map((value) => `<span class="choice-selected-chip">${esc(choiceLabel(state.kind, value))}<button type="button" data-action="remove-choice-value" data-value="${esc(value)}" aria-label="移除${esc(value)}">×</button></span>`).join('')}</div></div>` : '';
  const search = `<label class="choice-search"><span aria-hidden="true">⌕</span><input type="search" data-choice-search placeholder="${esc(state.searchPlaceholder || '搜尋選項...')}" value="${esc(state.query)}" autocomplete="off" autofocus><button type="button" class="choice-search-clear" data-action="clear-choice-search" aria-label="清除搜尋" ${state.query ? '' : 'hidden'}>×</button></label>`;
  let body;
  let footer = '';
  if (state.schedule) {
    body = `${renderAvailabilitySchedule(state)}${selectedMarkup}`;
  } else if (state.query) {
    const query = normalizeChoiceSearchQuery(state.query);
    const matches = query ? Object.entries(state.groups).flatMap(([category, values]) => values
      .filter((value) => `${category} ${value}`.normalize('NFKC').toLocaleLowerCase().includes(query))
      .map((value) => renderChoiceOption(state, value, category))) : [];
    body = `${search}${state.emptyLabel ? `<button type="button" class="choice-all-option" data-action="choose-choice-empty">${esc(state.emptyLabel)}<span>✓</span></button>` : ''}<div class="choice-option-list choice-search-results" role="listbox" aria-label="搜尋所有分類的選項" ${state.multiple ? 'aria-multiselectable="true"' : ''}>${matches.join('') || `<p class="choice-empty-category">${query ? noResults : '請輸入選項關鍵字搜尋。'}</p>`}</div>${selectedMarkup}`;
  } else if (state.category === null) {
    const cats = Object.entries(state.groups).map(([category, values]) => {
      const haystack = `${category} ${values.join(' ')}`.toLocaleLowerCase();
      return `<button type="button" class="choice-category" data-action="choose-choice-category" data-category="${esc(category)}" data-choice-search-value="${esc(haystack)}"><span><strong>${esc(category)}</strong><small>${values.length ? `${values.length} 個選項` : '新增自訂項目'}</small></span><b>›</b></button>`;
    }).join('');
    body = `${search}${state.emptyLabel ? `<button type="button" class="choice-all-option" data-action="choose-choice-empty">${esc(state.emptyLabel)}<span>✓</span></button>` : ''}<div class="choice-category-list">${cats}<p class="choice-no-results" data-choice-no-results hidden>${noResults}</p></div>${selectedMarkup}`;
  } else {
    const values = state.groups[state.category] || [];
    const knownValues = new Set(Object.values(state.groups).flat());
    const customValues = state.allowOther ? state.selected.filter((value) => !knownValues.has(value)) : [];
    const options = [...values, ...customValues].map((value) => {
      return renderChoiceOption(state, value, '', `${state.category} ${value}`);
    }).join('');
    const customLabel = state.kind.startsWith('tag-interest') || state.kind.startsWith('interests') ? '興趣' : state.kind.startsWith('tag-personality') ? '個性標籤' : state.kind.startsWith('tag-appearance') ? '外表標籤' : '語言';
    const otherForm = state.allowOther ? `<div class="choice-other-entry"><label for="choice-other-input">在「${esc(state.category)}」新增自訂項目</label><div><input id="choice-other-input" data-choice-other maxlength="40" placeholder="輸入自訂${customLabel}..." autocomplete="off"><button type="button" class="btn soft small" data-action="add-choice-other">＋ 新增</button></div></div>` : '';
    body = `<div class="choice-detail-heading"><button type="button" class="text-button" data-action="choice-back">← 返回分類</button><strong>${esc(state.category)}</strong></div>${search}${otherForm}<div class="choice-option-list" role="listbox" aria-label="${esc(state.category)}選項" ${state.multiple ? 'aria-multiselectable="true"' : ''}>${options || '<p class="choice-empty-category">此分類目前沒有選項。</p>'}<p class="choice-no-results" data-choice-no-results hidden>${noResults}</p></div>${selectedMarkup}`;
  }
  if (state.multiple) footer = `<button class="btn outline" data-action="cancel-choice-picker">取消</button><button class="btn primary" data-action="confirm-choice-picker">完成選擇${state.selected.length ? `（${state.selected.length}）` : ''}</button>`;
  modal(state.title, body, footer);
  document.querySelector('#modal-root .modal')?.classList.add('choice-picker-modal');
  document.querySelector('#modal-root [data-choice-search]')?.focus();
}

function openChoicePicker(kind, fieldId = '') {
  const root = document.querySelector('#modal-root');
  if (root?.querySelector('.profile-edit-modal')) {
    choiceParentModalHTML = captureModalHTML(root);
    choiceParentModalScroll = captureModalScroll(root);
  }
  choicePickerState = choicePickerConfig(kind, fieldId);
  renderChoicePicker();
}

function syncChoicePickerSelection() {
  const state = choicePickerState;
  const root = document.querySelector('#modal-root');
  if (!state || !root) return;
  root.querySelectorAll('[data-action="choose-choice-option"]').forEach((button) => {
    const selected = state.selected.includes(button.dataset.value);
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-pressed', String(selected));
    const check = button.querySelector('.choice-check');
    if (check) check.textContent = selected ? '✓' : '';
  });
  root.querySelectorAll('.schedule-cell, .schedule-weekend').forEach((button) => {
    const selected = state.selected.includes(button.dataset.value);
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-pressed', String(selected));
    const check = button.matches('.schedule-cell') ? button : button.querySelector('b');
    if (check) check.textContent = button.matches('.schedule-cell') ? (selected ? '✓' : '') : (selected ? '✓ 已選' : '選擇整天');
  });
  let summary = root.querySelector('.choice-selected-summary');
  if (!state.selected.length) {
    summary?.remove();
  } else {
    const chips = state.selected.map((value) => `<span class="choice-selected-chip">${esc(choiceLabel(state.kind, value))}<button type="button" data-action="remove-choice-value" data-value="${esc(value)}" aria-label="移除${esc(value)}">×</button></span>`).join('');
    if (!summary) {
      summary = document.createElement('div');
      summary.className = 'choice-selected-summary';
      root.querySelector('.modal-body')?.append(summary);
    }
    summary.innerHTML = `<span>已選 ${state.selected.length} 項</span><div class="choice-selected-chips">${chips}</div>`;
  }
  const confirm = root.querySelector('[data-action="confirm-choice-picker"]');
  if (confirm) confirm.textContent = `完成選擇${state.selected.length ? `（${state.selected.length}）` : ''}`;
}

function ensureChoiceSearchResults() {
  const state = choicePickerState;
  const body = document.querySelector('#modal-root .choice-picker-modal .modal-body');
  if (!state || !body || state.schedule) return null;
  let results = body.querySelector('.choice-search-results');
  if (results) return results;
  const noResults = state.kind === 'major' ? '找不到相關科系' : state.kind.includes('club') ? '找不到相關社團' : '找不到相關選項';
  results = document.createElement('div');
  results.className = 'choice-option-list choice-search-results';
  results.setAttribute('role', 'listbox');
  results.setAttribute('aria-label', '搜尋所有分類的選項');
  if (state.multiple) results.setAttribute('aria-multiselectable', 'true');
  const options = Object.entries(state.groups).flatMap(([category, values]) => values.map((value) => renderChoiceOption(state, value, category))).join('');
  results.innerHTML = `${options}<p class="choice-empty-category" data-choice-search-empty hidden>${noResults}</p>`;
  const summary = body.querySelector('.choice-selected-summary');
  body.insertBefore(results, summary || null);
  return results;
}

function updateChoiceField(fieldId, values) {
  const field = document.querySelector(`[data-choice-field="${fieldId}"]`);
  if (!field) return;
  const selected = [...new Set(values.filter(Boolean))];
  const multiple = field.dataset.choiceMultiple === 'true';
  const name = field.dataset.choiceName;
  const summary = multiple ? (selected.length ? `已選 ${selected.length} 項` : field.dataset.choicePlaceholder) : (selected[0] || field.dataset.choicePlaceholder);
  field.querySelector('[data-choice-summary]').textContent = summary;
  field.querySelector('[data-choice-values]').innerHTML = `${selected.map((value) => `<input type="hidden" name="${esc(name)}" value="${esc(value)}">`).join('')}${!multiple && !selected.length ? `<input type="hidden" name="${esc(name)}" value="">` : ''}`;
  field.querySelector('[data-choice-chips]').innerHTML = selected.map((value) => badge(value, 'sage')).join('');
  const clear = field.querySelector('[data-action="clear-choice"]');
  if (clear) clear.hidden = !selected.length;
  clearSatisfiedProfileRequirement(field);
  if (field.closest('#search-form')) refreshSearchView();
}

function applyChoicePicker(values = choicePickerState?.selected || []) {
  const state = choicePickerState;
  if (!state) return;
  const selected = state.multiple ? values : values.slice(0, 1);
  if (choiceParentModalHTML) {
    const root = document.querySelector('#modal-root');
    if (root) root.innerHTML = choiceParentModalHTML;
    restoreModalScroll(root, choiceParentModalScroll);
    choiceParentModalHTML = null;
    choiceParentModalScroll = null;
    updateChoiceField(state.fieldId, selected);
  } else {
    updateChoiceField(state.fieldId, selected);
    closeModal();
  }
  choicePickerState = null;
}

function updateChoiceSearch(input) {
  if (!choicePickerState) return;
  choicePickerState.query = input.value.trim();
  const query = normalizeChoiceSearchQuery(choicePickerState.query);
  const root = document.querySelector('#modal-root');
  const clear = root?.querySelector('[data-action="clear-choice-search"]');
  if (clear) clear.hidden = !query;
  const results = ensureChoiceSearchResults();
  if (!results) return;
  results.hidden = !query;
  root.querySelectorAll('.choice-category-list, .choice-detail-heading, .choice-other-entry, .choice-option-list:not(.choice-search-results), .choice-all-option').forEach((element) => {
    element.hidden = Boolean(query);
  });
  let matches = 0;
  results.querySelectorAll('[data-action="choose-choice-option"]').forEach((option) => {
    option.hidden = Boolean(query) && !option.dataset.choiceSearchValue.includes(query);
    if (!option.hidden) matches++;
  });
  const empty = results.querySelector('[data-choice-search-empty]');
  if (empty) empty.hidden = !query || matches > 0;
}


function showProfile(id) {
  const p = service.state().candidates.find((x) => x.id === id);
  if (!p) return;
  const shared = isPeerFieldPublic(p, 'interests') ? (p.shared || []) : [];
  const courses = isPeerFieldPublic(p, 'courses') ? `<p>公開修課：${esc((p.courses || []).join('、') || '尚未填寫')}</p>` : '<p class="field-note">修課資料未公開。</p>';
  modal('匿名名片', `<div class="profile-modal"><div class="modal-avatar" style="--avatar-bg:${avatarBackground(p.avatarBg)}">${avatarCharacter(p.avatar)}</div><div><h2>${esc(personDisplayName(p))}</h2><p>${isPeerFieldPublic(p, 'major') ? esc(p.major) : '科系未公開'}・${isPeerFieldPublic(p, 'year') ? esc(p.year) : '年級未公開'}</p>${peerVerificationBadge(p)}</div></div><h3>允許公開的共同點</h3><div class="chips">${shared.map((x) => badge(x, 'sage')).join('')}</div>${courses}<p class="field-note">真實姓名與照片預設不公開。</p>`, `<button class="btn outline" data-action="close-modal">關閉</button><button class="btn primary" data-action="modal-like" data-id="${id}">♡ 想認識</button>`);
}

function showSearchProfile(id) {
  const state = service.state();
  const person = state.candidates.find((candidate) => candidate.id === id);
  if (!person) return;
  const profile = service.state().profile;
  const row = (key, label, empty = '尚未分享') => isPeerFieldPublic(person, key)
    ? renderPeerDetailRow(label, person[key] || [], empty, getCommonProfileValues(person, profile, key))
    : '';
  const basics = [
    row('major', '科系', '尚未填寫'), row('year', '年級', '尚未填寫'), row('studentType', '學生類型', '尚未填寫'),
    row('gender', '性別'), row('zodiac', '星座'), row('mbti', 'MBTI'), row('religion', '宗教'), row('hometown', '家鄉')
  ].join('');
  const details = [
    row('courses', '課程'), row('availability', '空堂'), row('clubs', '社團'), row('interests', '興趣'),
    row('personalityTags', '個性與風格'), row('languages', '語言'), row('dorm', '宿舍')
  ].join('');
  const major = isPeerFieldPublic(person, 'major') ? person.major : '科系未公開';
  const year = isPeerFieldPublic(person, 'year') ? person.year : '年級未公開';
  const friend = state.friends.find((item) => item.personId === id || item.peerUid === id);
  const accepted = (state.outgoingInvites || []).some((invite) => invite.personId === id && invite.status === 'accepted')
    || (state.requests || []).some((invite) => invite.personId === id && invite.status === 'accepted');
  const pending = (state.outgoingInvites || []).some((invite) => invite.personId === id && invite.status === 'pending')
    || (state.requests || []).some((invite) => invite.personId === id && invite.status === 'pending');
  const footerAction = friend
    ? `<button type="button" class="btn primary" data-action="open-friend-chat" data-id="${esc(friend.id)}">傳訊息</button>`
    : accepted ? '<button type="button" class="btn primary" disabled>已成為好友</button>'
      : pending ? '<button type="button" class="btn primary" disabled>邀請處理中</button>'
        : `<button type="button" class="btn primary" data-action="search-like" data-id="${esc(id)}">♡ 想認識</button>`;
  modal('完整名片', `<div class="profile-modal"><div class="modal-avatar" style="--avatar-bg:${avatarBackground(person.avatarBg)}">${avatarCharacter(person.avatar)}</div><div><h2>${esc(personDisplayName(person))}</h2><p>${esc(major)}・${esc(year)}</p>${peerVerificationBadge(person)}</div></div><section class="search-profile-details"><h3>基本資料</h3><div class="peer-detail-list">${basics}</div><h3>興趣與生活</h3><div class="peer-detail-list">${details}</div></section>`, `<button type="button" class="btn outline" data-action="close-modal">關閉</button>${footerAction}`);
}

function showRequestProfile(requestId, source = requestTab) {
  const state = service.state();
  const record = source === 'sent'
    ? (state.outgoingInvites || []).find((invite) => invite.id === requestId)
    : state.requests.find((invite) => invite.id === requestId);
  if (!record) return;
  const person = state.candidates.find((candidate) => candidate.id === (record.personId || '')) || state.candidates.find((candidate) => !record.personId && candidate.nickname === record.nickname);
  const sentAccepted = source === 'sent' && (record.status === 'accepted' || state.friends.some((friend) => friend.personId === record.personId || (!friend.personId && friend.nickname === record.nickname)));
  const title = person ? personDisplayName(person) : record.nickname || '校園同學';
  const major = person
    ? `${isPeerFieldPublic(person, 'major') ? person.major : '科系未公開'}・${isPeerFieldPublic(person, 'year') ? person.year : '年級未公開'}`
    : record.major || '科系資料未公開';
  const profileBody = person
    ? `<div class="profile-modal request-profile-heading">${avatar(person.avatar, 'modal-avatar', person.avatarBg)}<div><h2>${esc(personDisplayName(person))}</h2><p>${esc(major)}</p>${peerVerificationBadge(person)}</div></div><div class="request-profile-details">${renderPeerDetails(person)}</div>`
    : `<div class="profile-modal">${avatar(record.avatar, 'modal-avatar')}<div><h2>${esc(title)}</h2><p>${esc(major)}</p></div></div><p class="muted">這筆舊邀請沒有對應到完整模擬名片。</p>`;
  let actions = '<button class="btn outline" data-action="close-modal">返回邀請列表</button>';
  if (source === 'received' && record.status === 'pending') actions += `<button class="btn outline" data-action="decline-request" data-id="${esc(record.id)}">略過</button><button class="btn primary" data-action="accept-request" data-id="${esc(record.id)}">✓ 同意</button>`;
  else if (source === 'sent' && record.status === 'pending' && !sentAccepted) actions += `<button class="btn outline" data-action="cancel-invite" data-id="${esc(record.id)}">撤回邀請</button>`;
  else if (source === 'received' && record.status === 'accepted') actions += `<button class="btn primary" data-action="request-open-chat" data-id="${esc(record.id)}">前往聊天</button>`;
  modal('邀請詳情', profileBody, actions);
}

function showActivity(id) {
  const state = service.state();
  const a = state.activities.find((x) => x.id === id);
  if (!a) return;
  const isHost = isActivityHost(a, state);
  const requests = isHost ? (a.joinRequests || []).filter((r) => r.status === 'pending') : [];
  const status = `${a.status === 'cancelled' ? '<p class="cancelled-note">活動已取消</p>' : ''}${a.status === 'open' && activityIsEnded(a) ? '<p class="activity-status ended">活動已結束</p>' : ''}${Number(a.members) >= Number(a.limit) ? '<p class="activity-status full">已額滿</p>' : ''}`;
  const manage = requests.length ? `<section class="applicant-review"><h3>待審核申請</h3><p class="muted small">以下資料僅提供活動發起人審核申請。</p>${requests.map((r) => {
    const candidate = r.userId === 'me' ? state.profile : state.candidates.find((person) => person.id === r.userId);
    const applicant = { ...(candidate || {}), ...(r.applicantProfile || {}) };
    const nickname = applicant.nickname || r.nickname || '校園同學';
    const profileAvatar = applicant.avatar || r.avatar || '🐰';
    const interests = applicant.interests || [];
    const languages = applicant.languages || [];
    return `<article class="applicant-review-card"><div class="applicant-review-head">${avatar(profileAvatar)}<div><strong>${esc(nickname)}</strong><p>${esc(applicant.major || '尚未填寫科系')}・${esc(applicant.year || '年級未填')}</p></div></div>${interests.length || languages.length ? `<div class="chips">${interests.map((item) => badge(`興趣・${item}`, 'sage')).join('')}${languages.map((item) => badge(`語言・${item}`, 'light')).join('')}</div>` : ''}<div class="applicant-review-actions"><button class="btn primary small" data-action="approve-join" data-activity="${id}" data-id="${r.id}">同意申請</button><button class="btn outline small" data-action="decline-join" data-activity="${id}" data-id="${r.id}">略過</button></div></article>`;
  }).join('')}</section>` : '';
  const end = activityDateValue(a, 'endsAt');
  const participants = (a.participants || []).map((person) => `<span class="activity-member-chip">${avatar(person.avatar || 'cat', 'tiny-avatar', person.avatarBg)} ${esc(person.nickname || '同學')}</span>`).join('');
  const actions = a.status !== 'open' || activityIsEnded(a) ? '<button class="btn primary" data-action="close-modal">完成</button>' : isHost ? `<button class="btn outline" data-action="close-modal">關閉</button><button class="btn danger-btn" data-action="cancel-activity" data-id="${id}">取消活動</button>` : `<button class="btn outline" data-action="close-modal">關閉</button>${activityActionMarkup(a)}`;
  modal('活動詳情', `${status}<div class="activity-modal-art">${esc(normalizedActivityCategory(a) === '桌遊' ? '🎲' : a.emoji || activityCategoryOptions[normalizedActivityCategory(a)]?.emoji || '🎓')}</div><h2>${esc(a.title)}</h2><p>${esc(a.description)}</p><div class="modal-facts"><p>▦ ${esc(formatActivityDate(a))}${end ? `－${String(end.getHours()).padStart(2, '0')}:${String(end.getMinutes()).padStart(2, '0')}` : ''}</p><p>⌖ ${esc(a.place)}</p><p>♧ 參加人數 ${Number(a.members) || 0} 人／上限 ${Number(a.limit) || 0} 人・${esc(a.joinMode === '自由加入' ? '自由加入' : '需審核')}${Number(a.members) >= Number(a.limit) ? '・已額滿' : ''}</p><p>由 ${esc(a.host)} 發起</p></div>${participants ? `<section class="activity-member-list"><h3>參加者</h3><div>${participants}</div></section>` : ''}${a.waitlist?.length ? `<p class="muted small">候補 ${a.waitlist.length} 人，依加入順序遞補。</p>` : ''}${manage}<div class="privacy-callout">活動以校園公共場所為主；請勿分享私人住址或即時位置。</div>`, actions);
}

function createActivityModal() {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  let startDefault = new Date(now.getTime() + 60 * 60 * 1000);
  startDefault.setMinutes(0, 0, 0);
  if (startDefault <= now) startDefault.setHours(startDefault.getHours() + 1);
  let endDefault = new Date(startDefault.getTime() + 2 * 60 * 60 * 1000);
  if (endDefault.getDate() !== startDefault.getDate()) { startDefault.setDate(startDefault.getDate() + 1); startDefault.setHours(14, 0, 0, 0); endDefault = new Date(startDefault.getTime() + 2 * 60 * 60 * 1000); }
  const dateValue = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const timeValue = (date) => `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  const defaultDate = dateValue(startDefault);
  modal('發起校園活動', `<form id="activity-form" class="stack-form"><label>活動名稱<input name="title" required maxlength="40" placeholder="例：期中讀書團"></label><label>活動類別<select name="category">${Object.keys(activityCategoryOptions).map((category) => `<option>${esc(category)}</option>`).join('')}</select></label><fieldset class="activity-time-fields"><legend>活動時間</legend><label>日期<input name="startDate" type="date" min="${today}" value="${defaultDate}" required></label><div><label>開始時間<input name="startTime" type="time" value="${timeValue(startDefault)}" required></label><label>結束時間<input name="endTime" type="time" value="${timeValue(endDefault)}" required></label></div></fieldset><label>校園公共地點<input name="place" required placeholder="請勿填寫私人住址"></label><label>活動說明<textarea name="description" rows="3" maxlength="180" placeholder="一起做什麼？"></textarea></label><label>參加人數上限（自行設定）<input name="limit" type="number" min="2" step="1" value="8" required><small class="field-hint">請依活動安排填寫上限。</small></label><label>加入方式<select name="joinMode"><option value="自由加入">自由加入</option><option value="審核加入">需審核</option></select></label></form><p class="field-note">活動資料僅存在本機原型。</p>`, '<button class="btn outline" data-action="close-modal">取消</button><button class="btn primary" data-action="submit-activity">建立活動</button>');
}

function confirmModal(title, message, action, value = '') {
  modal(title, `<p>${message}</p>`, `<button class="btn outline" data-action="close-modal">取消</button><button class="btn danger-btn" data-action="${action}" data-id="${value}">確認</button>`);
}

function accountDeletionErrorMessage(error) {
  const code = String(error?.code || 'unknown');
  const path = String(error?.firebasePath || 'Firebase Authentication / Firestore');
  const stage = String(error?.firebaseStage || '刪除流程');
  let message = '刪除沒有完成，請檢查連線後再試。';
  if (code === 'auth/requires-recent-login') message = 'Firebase 要求最近登入驗證。請重新輸入目前的學校信箱密碼後重試。';
  else if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') message = '密碼不正確，請重新輸入目前的學校信箱密碼。';
  else if (code === 'permission-denied' || code === 'firestore/permission-denied') message = 'Firestore 權限不足，清理流程已停止；修正權限後可重新嘗試。';
  else if (code === 'unavailable' || code === 'auth/network-request-failed') message = '網路連線中斷，請確認網路後重試。';
  else if (code === 'account/password-required') message = '請輸入目前的學校信箱密碼以重新驗證。';
  const partial = path.startsWith('Firebase Authentication')
    ? '帳號尚未刪除。'
    : '帳號尚未刪除；Firestore 可能已有部分資料清除，重試會繼續處理。';
  return `${message}\n${partial}\n錯誤碼：${code}\n步驟：${stage}\n失敗路徑：${path}`;
}

function showDeleteAccountReauthModal() {
  modal(
    '重新驗證後刪除帳號',
    `<form id="delete-account-reauth-form" class="stack-form"><p>為確認是本人操作，請輸入目前的學校信箱密碼。驗證成功後，系統會先清理可刪除的 Firestore 資料，再刪除 Firebase 登入帳號。</p><label for="delete-account-password">目前密碼<input id="delete-account-password" name="password" type="password" autocomplete="current-password" required></label><p id="delete-account-error" class="delete-account-error" role="alert" hidden></p></form>`,
    '<button class="btn outline" data-action="close-modal">取消</button><button class="btn danger-btn" type="submit" form="delete-account-reauth-form">重新驗證並刪除</button>'
  );
  document.querySelector('#delete-account-password')?.focus();
}

async function submitDeleteAccountForm(form) {
  const button = document.querySelector('#modal-root button[form="delete-account-reauth-form"]');
  const password = form.elements.namedItem('password');
  const errorBox = form.querySelector('#delete-account-error');
  if (!password?.value) { password?.focus(); return; }
  if (button) { button.disabled = true; button.textContent = '驗證並清理中…'; }
  if (errorBox) { errorBox.hidden = true; errorBox.textContent = ''; }
  try {
    await service.deleteAccount(password.value);
    selectedFriendId = null;
    requestMode = false;
    closeModal();
    render();
    toast('帳號及可清理資料已刪除');
  } catch (error) {
    if (errorBox) {
      errorBox.textContent = accountDeletionErrorMessage(error);
      errorBox.hidden = false;
    }
    password.value = '';
    password.focus();
  } finally {
    if (button?.isConnected) { button.disabled = false; button.textContent = '重新驗證並刪除'; }
  }
}

function clearSkipUndo() {
  if (skipUndoTimeout) clearTimeout(skipUndoTimeout);
  skipUndoTimeout = null;
  lastSkippedCandidateId = null;
  restoredExploreCandidateId = null;
}

function skipCandidateWithUndo(id) {
  service.skipCandidate(id);
  restoredExploreCandidateId = null;
  lastSkippedCandidateId = id;
  if (skipUndoTimeout) clearTimeout(skipUndoTimeout);
  skipUndoTimeout = setTimeout(() => {
    lastSkippedCandidateId = null;
    skipUndoTimeout = null;
    if (service.state().activeView === 'explore') render();
  }, 5000);
  currentExploreCandidateId = null;
  render();
}

function undoLastSkip() {
  if (!lastSkippedCandidateId) return;
  const id = lastSkippedCandidateId;
  clearSkipUndo();
  service.undoSkipCandidate(id);
  restoredExploreCandidateId = id;
  currentExploreCandidateId = id;
  render();
}

function startInviteFeedback(invite) {
  if (inviteFeedbackTimeout) clearTimeout(inviteFeedbackTimeout);
  inviteFeedback = { id: invite.id };
  inviteFeedbackTimeout = setTimeout(() => {
    inviteFeedback = null;
    inviteFeedbackTimeout = null;
    if ((service.state().activeView === 'explore' && !requestMode) || service.state().activeView === 'search') render();
  }, 5000);
}

function clearInviteFeedback() {
  if (inviteFeedbackTimeout) clearTimeout(inviteFeedbackTimeout);
  inviteFeedbackTimeout = null;
  inviteFeedback = null;
}

function showMatchSuccess(person) {
  modal('配對成功', `<div class="match-success-content">${avatar(person.avatar, 'match-success-avatar', person.avatarBg)}<h3>${esc(personDisplayName(person))}</h3><p>你們互相想認識，可以開始聊天了。</p></div>`, `<button type="button" class="btn outline" data-action="match-continue-exploring">繼續探索</button><button type="button" class="btn primary" data-action="match-start-chat" data-id="${esc(person.id)}">開始聊天</button>`);
}

function movePastCandidate(id, { blocked = false, notInterested = false } = {}) {
  if (blocked) service.block(id);
  else if (notInterested) service.markNotInterested(id);
  else service.skipCandidate(id);
  currentExploreCandidateId = null;
  render();
}

async function handleAction(action, target) {
  const id = target.dataset.id;
  try {
    switch (action) {
      case 'onboarding-next': {
        if (!validateOnboardingStep()) break;
        onboardingStepIndex++;
        render();
        scrollActivePageToTop();
        break;
      }
      case 'begin-profile-setup': {
        closeModal();
        const profile = service.state().profile;
        onboardingIsOptional = true;
        onboardingStepIndex = 2;
        onboardingDraft = { basic: Object.fromEntries(['nickname','major','year','gender','zodiac','mbti','religion','hometown'].map((key) => [key, profile[key] || ''])) };
        onboardingCustomOptions = {};
        service.updateProfile({ onboardingComplete: false });
        render();
        break;
      }
      case 'onboarding-previous': captureOnboardingStep(); onboardingStepIndex = Math.max(0, onboardingStepIndex - 1); render(); scrollActivePageToTop(); break;
      case 'onboarding-add-option': {
        const input = document.querySelector('[data-wizard-custom-option]');
        const value = input?.value.trim();
        if (!value) break;
        captureOnboardingStep();
        onboardingCustomOptions.languages = [...new Set([...(onboardingCustomOptions.languages || []), value])];
        onboardingDraft.languages = [...new Set([...(onboardingDraft.languages || []), value])];
        render();
        break;
      }
      case 'onboarding-add-tag': {
        const step = getOnboardingSteps()[onboardingStepIndex];
        const category = target.dataset.category;
        const categoryIndex = step.categories?.indexOf(category) ?? -1;
        const input = document.querySelector(`[data-wizard-custom-tag="${categoryIndex}"]`);
        const value = input?.value.trim();
        if (!value || step.type !== 'tagMacro' || categoryIndex < 0) break;
        captureOnboardingStep();
        onboardingCustomOptions[step.macro] ||= {};
        onboardingCustomOptions[step.macro][category] ||= [];
        onboardingCustomOptions[step.macro][category] = [...new Set([...onboardingCustomOptions[step.macro][category], value])];
        onboardingDraft[step.id][category] = [...new Set([...(onboardingDraft[step.id]?.[category] || []), value])];
        render();
        break;
      }
      case 'auth-mode': firebaseAuthMode = target.dataset.value === 'register' ? 'register' : 'login'; render(); break;
      case 'send-password-reset': {
        const email = document.querySelector('#firebase-email')?.value || '';
        await service.sendPasswordReset(email);
        toast('如果此信箱已註冊，重設密碼郵件已寄出。');
        break;
      }
      case 'resend-verification-email':
        try {
          await service.resendVerificationEmail();
          toast('驗證信已寄出，請查收收件匣與垃圾郵件，也請留意學校信箱過濾。');
        } catch (error) {
          const code = error.code && !String(error.message || '').includes(`錯誤碼：${error.code}`) ? `（錯誤碼：${error.code}）` : '';
          toast(`${error.message || '驗證信寄送失敗。'}${code}`, 'error');
        }
        break;
      case 'refresh-email-verification': {
        const verified = await service.refreshEmailVerification();
        if (verified) { render(); toast('已用學校信箱驗證'); }
        else toast('尚未偵測到驗證，請先點開學校信箱中的連結。', 'error');
        break;
      }
      case 'retry-firebase': await service.retryFirebase(); break;
      case 'unblock-user': await service.unblock(target.dataset.id); closeModal(); toast('已解除封鎖'); render(); break;
      case 'manage-blocks': {
        const blocked = service.state().blocked || [];
        const entries = blocked.map((id) => {
          const person = service.state().candidates.find((item) => item.id === id) || service.state().friends.find((item) => item.id === id || item.peerUid === id);
          const name = person?.nickname || `使用者 ${String(id).slice(0, 8)}`;
          return `<div class="blocked-user-row"><span>${esc(name)}</span><button type="button" class="btn outline small" data-action="unblock-user" data-id="${esc(id)}">解除封鎖</button></div>`;
        }).join('');
        modal('封鎖名單', entries || '<div class="empty-state"><strong>目前沒有封鎖對象</strong><p>你封鎖的使用者會列在這裡。</p></div>', '<button type="button" class="btn primary" data-action="close-modal">完成</button>');
        break;
      }
      case 'toggle-notification-setting': {
        const key = target.dataset.key;
        const current = service.state().profile.notifications?.[key] !== false;
        service.updateNotificationSetting(key, !current);
        toast(!current ? '提醒已開啟' : '提醒已關閉');
        render();
        break;
      }
      case 'signout':
        await service.signOut();
        render(); toast(service.isFirebaseMode() ? '已安全登出' : '已登出模擬帳號');
        break;
      case 'open-requests': requestMode = true; requestTab = 'received'; render(); service.markRequestsRead(); render(); break;
      case 'request-tab': requestTab = target.dataset.value; render(); break;
      case 'sent-invite-status': sentInviteStatus = target.dataset.value; render(); break;
      case 'open-choice-picker': openChoicePicker(target.dataset.choice, target.dataset.fieldId || ''); break;
      case 'choose-choice-category': if (choicePickerState) { choicePickerState.category = target.dataset.category; choicePickerState.query = ''; renderChoicePicker(); } break;
      case 'choice-back': if (choicePickerState) { choicePickerState.category = null; choicePickerState.query = ''; renderChoicePicker(); } break;
      case 'choose-choice-empty': applyChoicePicker([]); break;
      case 'choose-choice-option': {
        if (!choicePickerState) break;
        const value = target.dataset.value;
        if (choicePickerState.visual || !choicePickerState.multiple) applyChoicePicker([value]);
        else if (choicePickerState.selected.includes(value)) { choicePickerState.selected = choicePickerState.selected.filter((x) => x !== value); syncChoicePickerSelection(); }
        else if (choicePickerState.maxSelected && choicePickerState.selected.length >= choicePickerState.maxSelected) toast(`最多選擇 ${choicePickerState.maxSelected} 個主打標籤`, 'error');
        else { choicePickerState.selected = [...choicePickerState.selected, value]; syncChoicePickerSelection(); }
        break;
      }
      case 'confirm-choice-picker': applyChoicePicker(); break;
      case 'cancel-choice-picker': cancelChoicePicker(); break;
      case 'remove-choice-value': if (choicePickerState) { choicePickerState.selected = choicePickerState.selected.filter((value) => value !== target.dataset.value); syncChoicePickerSelection(); } break;
      case 'add-choice-other': {
        const input = document.querySelector('#modal-root [data-choice-other]');
        const value = input?.value.trim();
        if (!value || !choicePickerState) break;
        const state = choicePickerState;
        if (!state.selected.includes(value)) state.selected.push(value);
        if (state.category && !Object.values(state.groups).some((values) => values.includes(value))) {
          state.groups = { ...state.groups, [state.category]: [...(state.groups[state.category] || []), value] };
          const list = document.querySelector('#modal-root .choice-option-list:not(.choice-search-results)');
          const empty = list?.querySelector('.choice-empty-category');
          empty?.remove();
          list?.insertAdjacentHTML('beforeend', renderChoiceOption(state, value));
        }
        if (input) input.value = '';
        syncChoicePickerSelection();
        document.querySelector('#modal-root [data-choice-other]')?.focus({ preventScroll: true });
        break;
      }
      case 'clear-choice': {
        const field = target.closest('[data-choice-field]');
        if (field) updateChoiceField(field.dataset.choiceField, []);
        break;
      }
      case 'clear-choice-search': {
        const input = document.querySelector('#modal-root [data-choice-search]');
        if (input) { input.value = ''; input.focus(); updateChoiceSearch(input); }
        break;
      }
      case 'cancel-invite': closeModal(); service.cancelInvite(id); toast('已撤回邀請'); render(); break;
      case 'back-explore': requestMode = false; render(); break;
      case 'reset-explore-queue': service.resetExploreQueue(); currentExploreCandidateId = null; render(); break;
      case 'skip': skipCandidateWithUndo(id); break;
      case 'undo-skip': undoLastSkip(); break;
      case 'withdraw-invite-feedback': {
        const invite = service.state().outgoingInvites.find((item) => item.id === id);
        if (!invite || invite.status !== 'pending') break;
        service.withdrawInvite(id);
        clearInviteFeedback();
        if (service.state().activeView === 'explore') currentExploreCandidateId = invite.personId;
        render();
        break;
      }
      case 'verified-explainer': modal('認證說明', '<p>已用學校信箱驗證，是中央大學學生。</p>'); break;
      case 'match-continue-exploring': closeModal(); currentExploreCandidateId = null; render(); break;
      case 'match-start-chat': {
        const person = service.state().candidates.find((candidate) => candidate.id === id);
        const friend = service.state().friends.find((item) => item.nickname === person?.nickname);
        closeModal();
        requestMode = false;
        messageTab = 'friends';
        mobileChatOpen = true;
        service.state().activeView = 'messages';
        selectedFriendId = friend?.id || service.state().friends[0]?.id || null;
        render();
        break;
      }
      case 'candidate-safety-menu': modal('人物卡選項', `<div class="candidate-safety-options"><button type="button" class="setting-link" data-action="open-candidate-report" data-id="${esc(id)}"><span>⚑</span><span>檢舉</span><b>›</b></button><button type="button" class="setting-link danger" data-action="confirm-candidate-block" data-id="${esc(id)}"><span>⊘</span><span>封鎖</span><b>›</b></button><button type="button" class="setting-link" data-action="not-interested" data-id="${esc(id)}"><span>−</span><span>不感興趣</span><b>›</b></button></div>`, '<button class="btn outline" data-action="close-modal">取消</button>'); break;
      case 'open-candidate-report': modal('檢舉使用者', '<p>請選擇檢舉原因。</p><div class="candidate-report-reasons">' + ['騷擾','假帳號','不當內容','其他'].map((reason) => `<button type="button" class="setting-link" data-action="submit-candidate-report" data-id="${esc(id)}" data-reason="${esc(reason)}"><span>${esc(reason)}</span><b>›</b></button>`).join('') + '</div>', '<button class="btn outline" data-action="close-modal">取消</button>'); break;
      case 'submit-candidate-report': service.report(id, target.dataset.reason || '其他'); movePastCandidate(id, { blocked: true }); closeModal(); toast('已收到你的檢舉；對方不會再出現在探索與搜尋'); break;
      case 'confirm-candidate-block': confirmModal('封鎖使用者', '封鎖後對方不會再出現在探索與搜尋。', 'block-candidate', id); break;
      case 'block-candidate': movePastCandidate(id, { blocked: true }); closeModal(); toast('已封鎖，對方不會再出現在探索與搜尋'); break;
      case 'not-interested': movePastCandidate(id, { notInterested: true }); closeModal(); toast('今天不會再看到這位同學'); break;
      case 'like': case 'modal-like': {
        const exploreCardAction = action === 'like' && !!target.closest('.featured-card');
        if (exploreCardAction) {
          const state = service.state();
          const person = state.candidates.find((candidate) => candidate.id === id);
          const reciprocal = state.requests.find((request) => request.personId === id && request.status === 'pending');
          closeModal();
          if (reciprocal && person) {
            clearInviteFeedback();
            service.respondToRequest(reciprocal.id, true);
            service.markMatchedCandidate(id);
            currentExploreCandidateId = null;
            render();
            showMatchSuccess(person);
          } else {
            const invite = service.sendInvite(id);
            startInviteFeedback(invite);
            render();
          }
        } else {
          service.sendInvite(id);
          closeModal();
          toast('已送出想認識邀請');
          render();
        }
        break;
      }
      case 'search-like': {
        const state = service.state();
        const person = state.candidates.find((candidate) => candidate.id === id);
        const reciprocal = state.requests.find((request) => request.personId === id && request.status === 'pending');
        if (reciprocal && person) {
          closeModal();
          service.respondToRequest(reciprocal.id, true);
          service.markMatchedCandidate(id);
          render();
          showMatchSuccess(person);
        } else {
          const invite = service.sendInvite(id);
          startInviteFeedback(invite);
          render();
        }
        break;
      }
      case 'accept-request': closeModal(); service.respondToRequest(id, true); toast('已同意邀請，現在可以開始聊天'); render(); break;
      case 'decline-request': closeModal(); service.respondToRequest(id, false); toast('已略過邀請'); render(); break;
      case 'request-profile': showRequestProfile(id, target.dataset.source || requestTab); break;
      case 'request-open-chat': {
        const request = service.state().requests.find((item) => item.id === id);
        const friend = service.state().friends.find((item) => item.personId === request?.personId || item.peerUid === request?.personId || item.nickname === request?.nickname);
        closeModal(); requestMode = false; messageTab = 'friends'; service.state().activeView = 'messages'; selectedFriendId = friend?.id || service.state().friends[0]?.id || null; mobileChatOpen = Boolean(selectedFriendId); render(); break;
      }
      case 'toggle-explore-tag-group': {
        const key = `${id}:${target.dataset.group}`;
        if (expandedExploreTagGroups.has(key)) expandedExploreTagGroups.delete(key); else expandedExploreTagGroups.add(key);
        render();
        break;
      }
      case 'toggle-search-result-tags': {
        if (expandedSearchTagCards.has(id)) expandedSearchTagCards.delete(id); else expandedSearchTagCards.add(id);
        refreshSearchView(false);
        break;
      }
      case 'toggle-search-filters': searchFiltersOpen = !searchFiltersOpen; render(); break;
      case 'search-load-more': {
        if (loadingSearchMore) break;
        loadingSearchMore = true;
        refreshSearchView(false);
        try {
          await service.loadMoreCandidates();
          searchResultsVisible += SEARCH_PAGE_SIZE;
        } finally {
          loadingSearchMore = false;
          refreshSearchView(false);
        }
        break;
      }
      case 'toggle-search-quick': {
        const key = target.dataset.value;
        if (Object.prototype.hasOwnProperty.call(searchQuickFilters, key)) searchQuickFilters[key] = !searchQuickFilters[key];
        searchResultsVisible = SEARCH_PAGE_SIZE;
        render();
        break;
      }
      case 'remove-search-filter': {
        const key = target.dataset.key;
        const value = target.dataset.value;
        if (key === 'keyword') searchKeyword = '';
        else if (key.startsWith('quick-')) searchQuickFilters[key.slice(6)] = false;
        else if (searchFilterArrayKeys.has(key)) searchFilters[key] = searchFilters[key].filter((entry) => entry !== value);
        else if (Object.prototype.hasOwnProperty.call(searchFilters, key)) searchFilters[key] = '';
        searchResultsVisible = SEARCH_PAGE_SIZE;
        render();
        break;
      }
      case 'clear-search-field': {
        const key = target.dataset.key;
        if (key === 'keyword') searchKeyword = '';
        else if (key.startsWith('quick-')) searchQuickFilters[key.slice(6)] = false;
        else if (Object.prototype.hasOwnProperty.call(searchFilters, key)) searchFilters[key] = searchFilterArrayKeys.has(key) ? [] : '';
        searchResultsVisible = SEARCH_PAGE_SIZE;
        render();
        break;
      }
      case 'clear-filters': case 'clear-all-search-filters':
        searchFilters = { major: '', year: '', course: [], dorm: '', club: '', interest: [], language: [], availability: [], studentType: '', zodiac: '', mbti: '' };
        searchKeyword = '';
        searchQuickFilters = { sameMajor: false, commonAvailability: false, commonCourse: false };
        searchSort = null;
        searchResultsVisible = SEARCH_PAGE_SIZE;
        render();
        break;
      case 'new-search': render(); break;
      case 'search-profile': showSearchProfile(id); break;
      case 'open-course-picker': {
        const scope = target.dataset.scope;
        const field = document.querySelector(`[data-course-field="${scope}"]`);
        const values = [...(field?.querySelectorAll('input[type="hidden"]') || [])].map((input) => input.value);
        courseCatalogPromise.then(() => openCoursePicker(scope, values));
        break;
      }
      case 'confirm-course-picker': confirmCoursePicker(target.dataset.scope); break;
      case 'remove-course-picker-selection': {
        if (!coursePickerState) break;
        coursePickerState.selected = coursePickerState.selected.filter((value) => value !== target.dataset.value);
        refreshCoursePickerSelection();
        break;
      }
      case 'remove-course': {
        const field = document.querySelector(`[data-course-field="${target.dataset.scope}"]`);
        const selected = [...(field?.querySelectorAll('[data-course-values] input') || [])].map((input) => input.value).filter((value) => value !== target.dataset.course);
        updateCourseFieldSelection(field, selected);
        break;
      }
      case 'edit-profile-section': editProfileSection(target.dataset.section); break;
      case 'open-personal-setting': personalSettingSection = target.dataset.section; service.state().activeView = 'personal'; render(); break;
      case 'go-school-profile': personalSettingSection = 'campus'; service.state().activeView = 'personal'; render(); break;
      case 'back-personal-setting': personalSettingSection = ''; render(); break;
      case 'apply-privacy-preset': {
        const value = target.dataset.value;
        if (!['verified', 'friends', 'hidden'].includes(value)) break;
        document.querySelectorAll('[data-privacy]').forEach((select) => {
          select.value = value;
          service.updatePrivacy(select.dataset.privacy, value);
        });
        toast(value === 'verified' ? '已套用全部公開' : value === 'friends' ? '已套用僅配對後' : '已套用全部隱藏');
        break;
      }
      case 'preview-own-profile': previewOwnExploreCard(service.state().profile); break;
      case 'profile-completion-suggestion': focusProfileCompletionField(target.dataset.field, target.dataset.section); break;
      case 'toggle-profile-sections': {
        const sections = [...document.querySelectorAll('[data-profile-section]')];
        const shouldOpen = sections.some((section) => !section.open);
        for (const section of sections) {
          section.open = shouldOpen;
          const label = section.querySelector('.profile-section-toggle-label');
          if (label) label.textContent = shouldOpen ? '收合編輯' : '展開編輯';
        }
        target.setAttribute('aria-expanded', String(shouldOpen));
        target.textContent = shouldOpen ? '全部收合' : '全部展開';
        break;
      }
      case 'profile-card-category': {
        const form = target.closest('#profile-form');
        const category = target.dataset.category;
        form?.querySelectorAll('[data-action="profile-card-category"]').forEach((button) => {
          const selected = button.dataset.category === category;
          button.classList.toggle('is-selected', selected);
          button.setAttribute('aria-selected', String(selected));
        });
        form?.querySelectorAll('[data-profile-pane]').forEach((pane) => { pane.hidden = pane.dataset.profilePane !== category; });
        break;
      }
      case 'profile-card-subcategory': {
        const form = target.closest('#profile-form');
        const category = target.dataset.category;
        form?.querySelectorAll('[data-action="profile-card-subcategory"]').forEach((button) => {
          const selected = button.dataset.category === category;
          button.classList.toggle('is-selected', selected);
          button.setAttribute('aria-selected', String(selected));
        });
        form?.querySelectorAll('[data-profile-other-pane]').forEach((pane) => { pane.hidden = pane.dataset.profileOtherPane !== category; });
        break;
      }
      case 'open-profile-tag-panel': openProfileTagPanel(target); break;
      case 'toggle-profile-tag-option': {
        const section = profileTagPanelState?.sections.find((item) => item.key === target.dataset.sectionKey);
        if (!section) break;
        const value = target.dataset.value;
        section.selected = section.selected.includes(value) ? section.selected.filter((item) => item !== value) : [...section.selected, value];
        updateProfileTagPanelSummary();
        break;
      }
      case 'toggle-profile-tag-custom': {
        if (!profileTagPanelState) break;
        profileTagPanelState.customExpanded = !profileTagPanelState.customExpanded;
        target.setAttribute('aria-expanded', String(profileTagPanelState.customExpanded));
        const customForm = document.querySelector('#modal-root .profile-tag-custom-form');
        if (customForm) customForm.hidden = !profileTagPanelState.customExpanded;
        if (profileTagPanelState.customExpanded) document.querySelector('#modal-root [data-profile-tag-custom-input]')?.focus({ preventScroll: true });
        break;
      }
      case 'add-profile-tag-custom': profileTagPanelAddCustom(); break;
      case 'clear-profile-tag-search': {
        const input = document.querySelector('#modal-root [data-profile-tag-search]');
        if (input) { input.value = ''; updateProfileTagPanelSearch(input); input.focus(); }
        break;
      }
      case 'cancel-profile-tag-panel': cancelProfileTagPanel(); break;
      case 'apply-profile-tag-panel': applyProfileTagPanel(); break;
      case 'view-profile': showProfile(id); break;
      case 'activity-filter': activityFilter = target.dataset.value; render(); break;
      case 'toggle-activity-open': activityOnlyOpenSpots = !activityOnlyOpenSpots; render(); break;
      case 'toggle-activity-availability': activityOnlyMyFreeTime = !activityOnlyMyFreeTime; render(); break;
      case 'clear-activity-filters': activityFilter = '全部'; activityOnlyOpenSpots = false; activityOnlyMyFreeTime = false; render(); break;
      case 'create-activity': createActivityModal(); break;
      case 'submit-activity': document.querySelector('#activity-form')?.requestSubmit(); break;
      case 'activity-detail': showActivity(id); break;
      case 'join-activity': {
        try {
          const result = service.joinActivity(id);
          Promise.resolve(result).then((value) => {
            const messages = { joined: '已直接加入活動', 'application-pending': '已送出申請，等待發起人審核', 'application-cancelled': '已取消加入申請', 'waitlist-cancelled': '已取消候補', left: '已退出活動，群聊已移除', promoted: '退出完成；你已依候補順序遞補加入', notified: '已退出活動；有空位時會通知你' };
            closeModal(); toast(messages[value] || '活動狀態已更新'); render();
          }).catch((error) => toast(`${error.firebasePath || `groups/${id}`}（${error.code || 'unknown'}）${error.message || '活動狀態更新失敗'}`, 'error'));
        } catch (error) { toast(error.message || '活動狀態更新失敗', 'error'); }
        break;
      }
      case 'waitlist-activity': {
        try {
          const result = service.joinActivityWaitlist(id);
          closeModal(); toast(result === 'waitlisted' ? '已加入候補名單，空位將依序遞補' : result === 'waitlist-cancelled' ? '已取消候補' : '活動狀態已更新'); render();
        } catch (error) { toast(error.message || '候補狀態更新失敗', 'error'); }
        break;
      }
      case 'notify-activity-availability': {
        try {
          const result = service.toggleActivityAvailabilityNotification(id);
          closeModal(); toast(result === 'notification-enabled' ? '有空位時會通知你' : '已取消空位通知'); render();
        } catch (error) { toast(error.message || '空位通知設定失敗', 'error'); }
        break;
      }
      case 'approve-join': {
        target.disabled = true;
        service.respondActivityRequest(target.dataset.activity, id, true)
          .then(() => { toast('已核准加入申請'); showActivity(target.dataset.activity); })
          .catch((error) => toast(`${error.firebasePath || `groups/${target.dataset.activity}`}（${error.code || 'unknown'}）${error.message || '無法核准加入申請。'}`, 'error'))
          .finally(() => { if (target.isConnected) target.disabled = false; });
        break;
      }
      case 'decline-join': {
        target.disabled = true;
        service.respondActivityRequest(target.dataset.activity, id, false)
          .then(() => { toast('已略過加入申請'); showActivity(target.dataset.activity); })
          .catch((error) => toast(`${error.firebasePath || `groups/${target.dataset.activity}`}（${error.code || 'unknown'}）${error.message || '無法拒絕加入申請。'}`, 'error'))
          .finally(() => { if (target.isConnected) target.disabled = false; });
        break;
      }
      case 'cancel-activity': {
        target.disabled = true;
        try {
          Promise.resolve(service.cancelActivity(id)).then(() => {
            if (selectedGroupId === id) selectedGroupId = null;
            closeModal();
            render();
            toast('活動與群聊已刪除');
          }).catch((error) => toast(`${error.firebasePath || `groups/${id}`}（${error.code || 'unknown'}）${error.message || '取消活動失敗'}`, 'error')).finally(() => { if (target.isConnected) target.disabled = false; });
        } catch (error) { target.disabled = false; toast(`${error.firebasePath || `groups/${id}`}（${error.code || 'unknown'}）${error.message || '取消活動失敗'}`, 'error'); }
        break;
      }
      case 'save-activity': toast('已收藏活動（本機模擬）'); break;
      case 'select-friend': selectedFriendId = id; icebreakerRotation = 0; mobileChatOpen = true; service.markRead(id); render(); break;
      case 'open-friend-chat': selectedFriendId = id; icebreakerRotation = 0; mobileChatOpen = true; messageTab = 'friends'; requestMode = false; service.state().activeView = 'messages'; service.markRead(id); render(); break;
      case 'message-tab': messageTab = target.dataset.value; mobileChatOpen = false; if (messageTab === 'groups') selectedFriendId = null; render(); break;
      case 'group-chat': selectedGroupId = id; messageTab = 'groups'; mobileChatOpen = true; service.state().activeView = 'messages'; render(); break;
      case 'back-messages-list': mobileChatOpen = false; render(); break;
      case 'quick-message': document.querySelector('#message-form input[name="message"]').value = target.dataset.value; document.querySelector('#message-form').requestSubmit(); break;
      case 'retry-message': {
        const friendId = target.dataset.friend;
        target.disabled = true;
        service.retryMessage(friendId, id).then(() => toast('訊息已送出')).catch((error) => toast(error.message || '訊息重送失敗。', 'error')).finally(() => { if (target.isConnected) target.disabled = false; });
        break;
      }
      case 'recall-message':
        target.disabled = true;
        service.recallMessage(target.dataset.friend, id).then(() => { toast('訊息已收回'); render(); }).catch((error) => toast(error.message || '訊息收回失敗，請稍後重試。', 'error')).finally(() => { if (target.isConnected) target.disabled = false; });
        break;
      case 'emoji-menu': {
        const panel = target.closest('.chat-panel')?.querySelector('[data-emoji-picker]');
        if (panel) {
          panel.hidden = !panel.hidden;
          target.setAttribute('aria-expanded', String(!panel.hidden));
        }
        break;
      }
      case 'insert-emoji': {
        const panel = target.closest('.chat-panel');
        const input = panel?.querySelector('.composer input[name="message"]');
        if (!input) break;
        const start = input.selectionStart ?? input.value.length;
        const end = input.selectionEnd ?? start;
        input.setRangeText(target.dataset.value || '', start, end, 'end');
        input.focus();
        break;
      }
      case 'new-icebreaker': {
        const state = service.state();
        const friend = state.friends.find((item) => item.id === selectedFriendId);
        const person = friend ? resolveFriendPerson(friend, state) : null;
        const prompts = icebreakerPrompts(person, state.profile);
        icebreakerRotation = (icebreakerRotation + 1) % prompts.length;
        const prompt = document.querySelector('[data-icebreaker-prompt]');
        if (prompt) prompt.textContent = prompts[icebreakerRotation];
        break;
      }
      case 'chat-options': modal('好友互動', `<p>你可以管理這段好友關係與安全選項。</p><button class="setting-link" data-action="report-friend" data-id="${id}">⚑　檢舉此使用者</button><button class="setting-link danger" data-action="block-friend" data-id="${id}">⊘　封鎖此使用者</button><button class="setting-link danger" data-action="remove-friend" data-id="${id}">－　解除好友</button>`); break;
      case 'friend-options': modal('管理好友', `<p>選擇你要對這位好友採取的操作。</p><button class="setting-link" data-action="report-friend" data-id="${id}">⚑　檢舉使用者</button><button class="setting-link danger" data-action="block-friend" data-id="${id}">⊘　封鎖使用者</button><button class="setting-link danger" data-action="remove-friend" data-id="${id}">－　解除好友</button>`); break;
      case 'report-friend': case 'report-group': confirmModal('送出檢舉', '請確認這則模擬檢舉將交由管理流程處理。', 'confirm-report', id); break;
      case 'confirm-report': service.report(id); closeModal(); toast('檢舉已送出（模擬管理流程）'); break;
      case 'block-friend': case 'remove-friend': confirmModal(action === 'block-friend' ? '封鎖使用者' : '解除好友', action === 'block-friend' ? '封鎖後將立即停止雙方互動。' : '解除好友後，將不能再傳送新訊息。', action === 'block-friend' ? 'confirm-block' : 'confirm-remove', id); break;
      case 'confirm-block': service.block(id); repositoryFriendRemove(id); closeModal(); toast('已封鎖並停止互動'); render(); break;
      case 'confirm-remove': repositoryFriendRemove(id); closeModal(); toast('已解除好友'); render(); break;
      case 'avatar-option': {
        const role = avatarOptions.find(({ id }) => id === target.dataset.value)?.id;
        if (role) { service.updateProfile({ avatar: role }); render(); }
        break;
      }
      case 'avatar-bg': service.updateProfile({ avatarBg: target.dataset.value }); render(); break;
      case 'save-avatar':
        toast('虛擬頭貼已儲存');
        break;
      case 'set-theme': service.setTheme(target.dataset.value); toast(`已套用${themes[target.dataset.value].label}主題`); render(); break;
      case 'toggle-pause': service.pauseDiscovery(!service.state().profile.paused); toast(service.state().profile.paused ? '已暫停曝光' : '已恢復曝光'); render(); break;
      case 'resume-discovery': service.pauseDiscovery(false); toast('已恢復推薦與搜尋曝光'); render(); break;
      case 'share-identity': modal('好友後分享個人資料', '<p>成為好友後，你可以自願公開真實姓名或照片。兩者與虛擬頭貼分開設定，預設不公開，且可撤回未來存取。</p><div class="privacy-callout">本階段使用虛構資料，分享開關以流程示意呈現。</div>', '<button class="btn primary" data-action="close-modal">了解</button>'); break;
      case 'report-self': modal('安全與檢舉', '<p>若遇到騷擾、詐騙或不受歡迎的追求，可使用檢舉與封鎖。此原型會模擬送出檢舉，不連接 AI 或外部服務。</p>', '<button class="btn primary" data-action="close-modal">了解</button>'); break;
      case 'delete-account': confirmModal('刪除帳號', service.isFirebaseMode() ? '此操作會先要求重新輸入學校信箱密碼，再依序清理私人資料、公開與好友資料、邀請、封鎖清單、本人訊息、聊天索引與揪團資料，最後才刪除 Firebase 登入帳號。其他成員送出的私訊或共享群聊訊息可能因權限限制留在 Firestore，需由專案管理者清理。接下來會再次確認。' : '這會清除本機原型資料並登出。下一步會再次要求確認。', 'confirm-delete-step-two'); break;
      case 'confirm-delete-step-two': confirmModal('最後確認刪除', '刪除後無法復原。安全檢舉紀錄可能保留；其他成員送出的私訊或共享群聊訊息可能殘留在 Firestore，需由專案管理者清理。確定繼續？', 'confirm-delete'); break;
      case 'confirm-delete':
        if (service.isFirebaseMode()) showDeleteAccountReauthModal();
        else { service.deleteAccount(); selectedFriendId = null; requestMode = false; closeModal(); render(); toast('模擬資料已清除'); }
        break;
      case 'close-modal': { const refreshProfile = !!document.querySelector('#modal-root .profile-edit-modal'); closeModal(); if (refreshProfile) render(); break; }
      case 'sent-requests': requestTab = 'sent'; render(); break;
      case 'toggle-menu': document.querySelector('.sidebar')?.classList.toggle('mobile-open'); break;
    }
  } catch (e) { toast(e.message || '操作失敗，請再試一次。', 'error'); }
}

function repositoryFriendRemove(id) {
  const s = service.state();
  const friend = s.friends.find((item) => item.id === id);
  if (friend) {
    const matchesFriend = (record) => friend.personId ? record.personId === friend.personId : record.nickname === friend.nickname;
    for (const request of s.requests) if (matchesFriend(request) && request.status === 'accepted') request.status = 'unfriended';
    for (const invite of s.outgoingInvites || []) if (matchesFriend(invite) && invite.status === 'accepted') invite.status = 'cancelled';
  }
  s.friends = s.friends.filter((f) => f.id !== id);
  window.dispatchEvent(new CustomEvent('appstatechange'));
}

document.addEventListener('toggle', (event) => {
  const section = event.target;
  if (section.matches?.('details[data-search-section]')) {
    searchSectionsOpen[section.dataset.searchSection] = section.open;
    return;
  }
  if (!section.matches?.('details[data-profile-section]')) return;
  const sections = [...document.querySelectorAll('[data-profile-section]')];
  const button = document.querySelector('[data-action=\"toggle-profile-sections\"]');
  if (!button) return;
  section.querySelector('.profile-section-toggle-label').textContent = section.open ? '收合編輯' : '展開編輯';
  const allOpen = sections.length > 0 && sections.every((item) => item.open);
  button.setAttribute('aria-expanded', String(allOpen));
  button.textContent = allOpen ? '全部收合' : '全部展開';
}, true);

document.addEventListener('click', (event) => {
  if (event.target.matches('.modal-backdrop')) {
    if (event.target.querySelector('.profile-tag-panel-modal')) { cancelProfileTagPanel(); return; }
    if (event.target.matches('.modal-backdrop')) { closeModal(); return; }
  }
  if (!event.target.closest('[data-emoji-picker], [data-action="emoji-menu"]')) {
    document.querySelectorAll('[data-emoji-picker]:not([hidden])').forEach((picker) => {
      picker.hidden = true;
      picker.closest('.chat-panel')?.querySelector('[data-action="emoji-menu"]')?.setAttribute('aria-expanded', 'false');
    });
  }
  const pickerTrigger = event.target.closest('[data-picker-trigger], [data-club-trigger]');
  if (pickerTrigger) {
    const picker = pickerTrigger.closest('[data-searchable-picker], [data-club-picker]');
    if (picker.classList.contains('is-open')) closePicker(picker);
    else openPicker(picker);
    return;
  }
  const clearPicker = event.target.closest('[data-picker-clear]');
  if (clearPicker) {
    const picker = clearPicker.closest('[data-searchable-picker]');
    updateSearchablePickerSelection(picker, '');
    closePicker(picker);
    return;
  }
  const pickerOption = event.target.closest('[data-picker-option]');
  if (pickerOption) { selectSearchableOption(pickerOption.closest('[data-searchable-picker]'), pickerOption); return; }
  if (event.target.closest('[data-club-option]')) return;
  if (!event.target.closest('[data-searchable-picker], [data-club-picker]')) {
    document.querySelectorAll('[data-searchable-picker].is-open, [data-club-picker].is-open').forEach((picker) => closePicker(picker));
  }
  const nav = event.target.closest('[data-nav]');
  if (nav) { event.preventDefault(); requestMode = false; service.state().activeView = nav.dataset.nav; if (nav.dataset.nav === 'personal') personalSettingSection = ''; selectedFriendId = null; messageTab = 'friends'; mobileChatOpen = false; service.state().activeView === 'messages' && (selectedFriendId = service.state().friends[0]?.id || null); render(); return; }
  const target = event.target.closest('[data-action]');
  if (target) handleAction(target.dataset.action, target);
});

document.addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  if (form.id === 'delete-account-reauth-form') {
    await submitDeleteAccountForm(form);
    return;
  }
  if (form.id === 'firebase-auth-form') {
    const data = new FormData(form);
    const email = String(data.get('email') || '').trim();
    const password = String(data.get('password') || '');
    try {
      if (firebaseAuthMode === 'register') {
        await service.registerSchoolEmail(email, password, data.get('termsConsent') === 'on');
        toast('帳號已建立，請查看學校信箱完成驗證。');
      } else {
        await service.loginSchoolEmail(email, password);
      }
    } catch (error) {
      const code = error.code && !String(error.message || '').includes(`錯誤碼：${error.code}`) ? `（錯誤碼：${error.code}）` : '';
      toast(`${error.message || '登入或註冊失敗，請確認信箱與設定。'}${code}`, 'error');
    }
    return;
  }
  if (form.id === 'school-email-login-form') {
    const email = String(new FormData(form).get('schoolEmail') || '').trim();
    try {
      service.signInSchoolEmail(email);
      onboardingStepIndex = 0;
      onboardingDraft = {};
      onboardingCustomOptions = {};
      onboardingIsOptional = false;
      toast('模擬登入完成');
      render();
    } catch (e) {
      toast(e.message || '無法開始模擬登入。', 'error');
    }
    return;
  }
  if (form.id === 'onboarding-form') {
    if (validateOnboardingStep()) saveOnboardingProfile();
  }
  if (form.id === 'search-form') {
    syncSearchFiltersFromForm();
    render();
  }
  if (form.id === 'message-form') {
    event.preventDefault();
    const text = String(new FormData(form).get('message') || '').trim();
    if (!text || !selectedFriendId) return;
    const friendId = selectedFriendId;
    if (sendingFriendMessages.has(friendId)) return;
    sendingFriendMessages.add(friendId);
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    form.querySelector('input[name="message"]').disabled = true;
    try {
      await service.sendMessage(friendId, text);
      if (document.querySelector('#message-form') === form) form.reset();
      setTimeout(() => { const box = document.querySelector('.chat-messages'); if (box) box.scrollTop = box.scrollHeight; }, 0);
    } catch (error) {
      toast(error.message || '訊息傳送失敗，請稍後重試。', 'error');
    } finally {
      sendingFriendMessages.delete(friendId);
      if (service.state().activeView === 'messages' && selectedFriendId === friendId) render();
    }
  }
  if (form.id === 'group-message-form') {
    const text = String(new FormData(form).get('message') || '').trim();
    if (!text) return;
    service.sendGroupMessage(form.dataset.group, text); render();
  }
  if (form.id === 'profile-form') {
    const data = new FormData(form);
    const list = (key) => [...new Set(data.getAll(key).map((value) => String(value).trim()).filter(Boolean))];
    const text = (key) => String(data.get(key) || '').trim();
    const tagGroupFields = [...form.querySelectorAll('[data-tag-group]')];
    const tagSubcategories = { interests: {}, personalityTags: {}, appearanceTags: {} };
    tagGroupFields.forEach((field) => {
      const [macro, category] = field.dataset.tagGroup.split('::');
      tagSubcategories[macro][category] = [...field.querySelectorAll('[data-choice-values] input')].map((input) => input.value).filter(Boolean);
    });
    const changes = { nickname: text('nickname'), major: text('major'), year: text('year'), gender: text('gender'), interests: list('interests'), languages: list('languages'), personalityTags: list('personalityTags'), appearanceTags: list('appearanceTags'), tagSubcategories, mbti: ['不知道','其他'].includes(text('mbti')) ? text('mbti') : text('mbti').toUpperCase(), zodiac: text('zodiac'), religion: text('religion'), education: '', city: '', hometown: text('hometown') };
    try { changes.customTagOptions = JSON.parse(form.querySelector('[data-profile-tag-custom-options]')?.value || '{}'); }
    catch { changes.customTagOptions = service.state().profile.customTagOptions || {}; }
    const requiredProfileFields = [
      ['nickname','暱稱','input[name="nickname"]'], ['major','科系','[data-choice-field="major-profile"]'],
      ['year','年級','select[name="year"]'], ['gender','性別','select[name="gender"]'],
      ['zodiac','星座','[data-choice-field="zodiac-profile"]'], ['mbti','MBTI','[data-choice-field="mbti-profile"]'],
      ['religion','宗教信仰','[data-choice-field="religion-profile"]'], ['hometown','家鄉','[data-choice-field="hometown-profile"]']
    ];
    const missing = requiredProfileFields.filter(([key]) => !String(changes[key] || '').trim());
    if (missing.length) {
      form.querySelector('[data-action="profile-card-category"][data-category="personal"]')?.click();
      form.querySelectorAll('.profile-required-missing').forEach((field) => field.classList.remove('profile-required-missing'));
      const firstTargets = [];
      for (const [key, , selector] of missing) {
        const control = form.querySelector(selector);
        const field = control?.closest('.field, .choice-field') || control;
        if (!field) continue;
        field.classList.add('profile-required-missing');
        field.setAttribute('aria-invalid', 'true');
        firstTargets.push({ field, control: field.matches('input, select, button') ? field : field.querySelector('input, select, .choice-trigger') });
      }
      toast(`尚未填寫必填資料：${missing.map(([, label]) => label).join('、')}。請到「個人資料」分頁補齊。`, 'error');
      requestAnimationFrame(() => {
        firstTargets[0]?.field.scrollIntoView({ behavior: 'smooth', block: 'center' });
        firstTargets[0]?.control?.focus({ preventScroll: true });
      });
      return;
    }
    service.updateProfile(changes);
    toast('個人資料已儲存'); if (form.closest('#modal-root')) closeModal(); render(); scrollActivePageToTop();
  }
  if (form.id === 'campus-profile-form') {
    const data = new FormData(form);
    const split = (key) => String(data.get(key) || '').split(/[、,，]/).map((x) => x.trim()).filter(Boolean);
    service.updateProfile({ age: String(data.get('age') || ''), gender: String(data.get('gender') || ''), region: String(data.get('region') || '').trim(), studentType: String(data.get('studentType')), courses: [...new Set(data.getAll('courses').map((x) => String(x).trim()).filter(Boolean))], dorm: String(data.get('dorm') || '').trim(), clubs: [...new Set(data.getAll('clubs').map((x) => String(x).trim()).filter(Boolean))], availability: [...new Set(data.getAll('availability').map((x) => String(x).trim()).filter(Boolean))] });
    toast('學校資料已儲存'); if (form.closest('#modal-root')) closeModal(); render();
  }
  if (form.id === 'activity-form') {
    const d = new FormData(form);
    const cat = String(d.get('category'));
    const startsAt = `${String(d.get('startDate'))}T${String(d.get('startTime'))}`;
    const endsAt = `${String(d.get('startDate'))}T${String(d.get('endTime'))}`;
    if (new Date(startsAt) <= new Date()) { toast('活動開始時間需晚於現在；今天尚未過去的時段仍可建立。', 'error'); return; }
    if (new Date(endsAt) <= new Date(startsAt)) { toast('結束時間需晚於開始時間。', 'error'); return; }
    const activityStart = new Date(startsAt);
    const formattedDate = `${activityStart.getMonth() + 1}/${activityStart.getDate()}（${activityWeekdayShort[activityStart.getDay()]}）${String(activityStart.getHours()).padStart(2, '0')}:${String(activityStart.getMinutes()).padStart(2, '0')}`;
    service.createActivity({ title: String(d.get('title')).trim(), category: cat, emoji: activityCategoryOptions[cat]?.emoji || '🎓', date: formattedDate, startsAt, endsAt, availability: activityAvailabilitySlots({ startsAt }), place: String(d.get('place')).trim(), limit: Number(d.get('limit')), description: String(d.get('description')).trim() || '一起在校園參與活動，認識新朋友。', joinMode: String(d.get('joinMode')) });
    closeModal(); activityFilter = '全部'; service.state().activeView = 'activities'; render(); toast('活動已建立（本機模擬）');
  }
});

document.addEventListener('change', (event) => {
  clearSatisfiedProfileRequirement(event.target);
  if (event.target.matches('#search-sort')) { searchSort = event.target.value; refreshSearchView(); return; }
  if (event.target.matches('#modal-root [data-course-filter="group"], #modal-root [data-course-filter="college"], #modal-root [data-course-filter="department"], #modal-root [data-course-filter="kind"]')) { updateCoursePickerResults(); return; }
  if (event.target.matches('#modal-root input[name="course-option"]')) {
    if (!coursePickerState) return;
    const list = event.target.closest('.course-result-list');
    const scrollTop = list?.scrollTop || 0;
    const value = event.target.value;
    if (event.target.checked) coursePickerState.selected = [...new Set([...coursePickerState.selected, value])];
    else coursePickerState.selected = coursePickerState.selected.filter((item) => item !== value);
    refreshCoursePickerSelection();
    const nextList = document.querySelector('#modal-root .course-result-list');
    if (nextList) nextList.scrollTop = scrollTop;
    return;
  }
  if (event.target.matches('#onboarding-form input[name="wizardCourse"]')) {
    const field = event.target.closest('[data-course-field]');
    const available = new Set([...field.querySelectorAll('input[name="wizardCourse"]')].map((input) => input.value));
    const existing = [...field.querySelectorAll('[data-course-values] input')].map((input) => input.value).filter((value) => !available.has(value));
    const quick = [...field.querySelectorAll('input[name="wizardCourse"]:checked')].map((input) => input.value);
    updateCourseFieldSelection(field, [...existing, ...quick]);
    return;
  }
  if (event.target.matches('[data-club-picker] input[name="clubs"]')) {
    const picker = event.target.closest('[data-club-picker]');
    const option = event.target.closest('[data-club-option]');
    option.classList.toggle('is-selected', event.target.checked);
    option.setAttribute('aria-selected', String(event.target.checked));
    option.querySelector('.club-option-check').textContent = event.target.checked ? '✓' : '';
    const selected = [...picker.querySelectorAll('input[name="clubs"]:checked')].map((input) => input.value);
    picker.querySelector('[data-club-count]').textContent = selected.length ? `已選 ${selected.length} 個社團` : '選擇社團';
    picker.querySelector('[data-selected-clubs]').innerHTML = selected.length ? selected.map((club) => `<span class="badge sage">${esc(club)}</span>`).join('') : '<span class="muted tiny">尚未選擇社團</span>';
    if (picker.closest('#search-form')) refreshSearchView();
    return;
  }
  if (event.target.closest('#search-form')) { refreshSearchView(); return; }
  const key = event.target.dataset.privacy;
  if (key) { service.updatePrivacy(key, event.target.value); toast('隱私設定已更新'); }
});

document.addEventListener('input', (event) => {
  clearSatisfiedProfileRequirement(event.target);
  if (event.target.matches('[data-search-keyword]')) { searchKeyword = event.target.value; refreshSearchView(); return; }
  if (event.target.matches('#modal-root [data-choice-search]')) { updateChoiceSearch(event.target); return; }
  if (event.target.matches('#modal-root [data-profile-tag-search]')) { updateProfileTagPanelSearch(event.target); return; }
  if (event.target.matches('#modal-root [data-course-filter="query"]')) { updateCoursePickerResults(); return; }
  const singlePickerSearch = event.target.closest('[data-picker-search]');
  if (singlePickerSearch) { filterSearchablePicker(singlePickerSearch.closest('[data-searchable-picker]')); return; }
  const clubSearch = event.target.closest('[data-club-search]');
  if (clubSearch) filterClubPicker(clubSearch.closest('[data-club-picker]'));
});

document.addEventListener('keydown', (event) => {
  if (event.target.matches('#modal-root [data-profile-tag-custom-input]') && event.key === 'Enter') {
    event.preventDefault();
    profileTagPanelAddCustom();
  }
});

document.addEventListener('pointerdown', (event) => {
  if (event.target.closest('.profile-tag-sheet-handle')) profileTagPanelTouchY = event.clientY;
}, { passive: true });
document.addEventListener('pointerup', (event) => {
  if (profileTagPanelTouchY !== null && event.clientY - profileTagPanelTouchY > 70) cancelProfileTagPanel();
  profileTagPanelTouchY = null;
}, { passive: true });

document.addEventListener('keydown', handlePickerKeydown);

window.addEventListener('appstatechange', () => {
  applyTheme();
  if (service.isFirebaseMode() && service.state().firebaseStatus === 'error') render();
});
window.addEventListener('resize', scheduleExploreTagFit);
window.addEventListener('firebaseauthchange', () => render());
window.addEventListener('firebaseerror', (event) => toast(event.detail?.message || '資料同步失敗，請稍後重試。', 'error'));
render();
