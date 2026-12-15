import { interestGroups, personalityGroups } from './profile-tag-groups.js?v=profile-tag-taxonomy-20261215';

const removedInterestTags = new Set(['鬼片不敢自己看', '家裡蹲']);
const interestRenames = new Map([
  ['二刷愛片', '經典老片'],
  ['二刷老片', '經典老片']
]);
const legacyAiTags = new Set(['AI依賴症','遇事不決問AI','跟AI比跟人熟','回覆要靠AI潤飾','選擇障礙交給AI','深夜AI聊天']);
const removedAppearanceTags = new Set([
  '高挑','嬌小','最萌身高差','中等身材','偏瘦','骨感','紙片人','肉肉的','微胖','棉花糖','勻稱','有在健身','精壯','薄肌','有腹肌','二頭肌','肩膀寬','太平洋寬肩','長腿','比例好','手控福利','青筋手','鎖骨明顯',
  '單眼皮','雙眼皮','內雙','大眼睛','笑眼','桃花眼','狗狗眼','貓系眼','臥蠶','酒窩','梨渦','虎牙','小兔牙','整齊白牙','厚唇','微笑唇','高鼻樑','雀斑','臉上有痣','淚痣','下顎線明顯',
  '長髮','及腰長髮','中長髮','鎖骨髮','短髮','耳下短髮','極短髮','狼尾頭','寸頭','捲髮','羊毛捲','大波浪','直髮','黑長直','有染髮','特殊髮色','挑染','布丁頭','有瀏海','空氣瀏海','八字瀏海','中分','旁分','油頭','蓄鬍','落腮鬍',
  '皮膚白','冷白皮','小麥色','健康膚色','身材','膚色','頭髮','眼睛'
]);
const retiredAppearanceCategories = new Set(['身形比例與體態','膚色','髮型與髮色','五官與臉部特徵','自訂標籤（appearance-0）','自訂標籤（appearance-skin）','自訂標籤（appearance-3）','自訂標籤（appearance-1）']);

const categoryAliases = {
  '社交能量與熟悉速度': '社交方式',
  '聊天節奏與溝通風格': '社交方式',
  '處事態度與思維模式': '特質',
  '日常反差與微自嘲': '日常習慣',
  '相處邊界與重視的小事': '相處偏好',
  'AI 使用習慣': '特質'
};
const legacyPersonalityGroups = {
  '社交能量與熟悉速度': ['慢熟','極度慢熟','外冷內熱','熟了變瘋子','熟了話很多','隨和','好相處','人來瘋','自來熟','社交恐怖分子','E人能量','I人保護協會','社交能量低','需要獨處時間','安靜陪伴型','怕生','人群恐懼','尷尬癌末期'],
  '聊天節奏與溝通風格': ['幽默','幹話王','冷笑話大師','諧音梗狂熱','笑點超低','捧場王','傾聽者','情緒價值給滿','很會接話','話題終結者','句點王','訊息秒回','輪迴式聊天','留言板式聊天','語音訊息派','愛講電話','不愛講電話','貼圖溝通大師','迷因傳送門','直球對決','有話直說'],
  '處事態度與思維模式': ['真誠','善良','有同理心','心思細膩','觀察力強','理性','邏輯控','感性','浪漫主義','務實','樂觀','正能量','悲觀但努力','有主見','獨立','靠譜','責任感','細節控','完美主義','好奇心強','求知慾強','隨性','佛系','和平主義','不愛計較','情緒穩定'],
  '日常反差與微自嘲': ['吃軟不吃硬','超級選擇障礙','嚴重路癡','方向感為零','愛睡覺','睡神','夜貓子','凌晨才清醒','早起困難戶','賴床冠軍','偶爾懶惰','重度拖延症','死線戰士','有時候很宅','出門要心理建設','放鴿子絕緣體','準時強迫症','計劃通','行程控','說走就走','容易感動','淚腺發達','愛哭包','反差萌','天然呆','健忘','金魚腦','容易緊張','腦洞很大','內心戲很多'],
  '相處邊界與重視的小事': ['討厭已讀不回','重視儀式感','不拘小節','喜歡分享日常','報備狂魔','需要個人空間','吃貨屬性','餓了會生氣','護食','愛恨分明','耳根子軟','刀子嘴豆腐心','口嫌體正直','傲嬌']
};
const unique = (values) => [...new Set((values || []).filter((value) => typeof value === 'string' && value.trim()))];
const valuesByGroup = (group = {}) => Object.entries(group).flatMap(([category, values]) => (values || []).map((value) => [category, value]));

function classifyInterest(value, priorCategory = '') {
  if (interestGroups['AI 聊天與工具'].includes(value)) return 'AI 聊天與工具';
  const match = Object.entries(interestGroups).find(([, options]) => options.includes(value));
  if (match) return match[0];
  if (['劇集、動畫','追劇與動畫'].includes(priorCategory)) return '劇集';
  if (['AI 使用習慣','用 AI'].includes(priorCategory)) return 'AI 聊天與工具';
  return interestGroups[priorCategory] ? priorCategory : '生活療癒與小癖好';
}

function classifyPersonality(value, priorCategory = '') {
  const match = Object.entries(personalityGroups).find(([, options]) => options.includes(value));
  if (match) return match[0];
  const legacyMatch = Object.entries(legacyPersonalityGroups).find(([, options]) => options.includes(value));
  if (legacyMatch) return categoryAliases[legacyMatch[0]];
  return categoryAliases[priorCategory] || (priorCategory === '風格' ? '風格' : '特質');
}

/** Migrate stored selections in place-compatible shape while preserving unrelated profile fields. */
export function migrateProfileTags(profile = {}) {
  const sourceSubcategories = profile.tagSubcategories || {};
  const migratedSubcategories = { ...sourceSubcategories, interests: {}, personalityTags: {}, appearanceTags: {} };
  const allInterestEntries = [
    ...(profile.interests || []).map((value) => ['', value]),
    ...valuesByGroup(sourceSubcategories.interests),
    ...(profile.personalityTags || []).filter((value) => legacyAiTags.has(value)).map((value) => ['AI 使用習慣', value]),
    ...valuesByGroup(sourceSubcategories.personalityTags).filter(([category]) => category === 'AI 使用習慣')
  ];
  for (const [priorCategory, rawValue] of allInterestEntries) {
    const value = interestRenames.get(rawValue) || rawValue;
    if (!value || removedInterestTags.has(value)) continue;
    const category = classifyInterest(value, priorCategory);
    (migratedSubcategories.interests[category] ||= []).push(value);
  }

  const nestedAppearanceEntries = valuesByGroup(sourceSubcategories.appearanceTags)
    .filter(([category]) => !retiredAppearanceCategories.has(category));
  const retiredSelectedAppearanceTags = new Set(valuesByGroup(sourceSubcategories.appearanceTags)
    .filter(([category]) => retiredAppearanceCategories.has(category)).map(([, value]) => value));
  const appearanceEntries = [
    ...(profile.appearanceTags || []).filter((value) => !retiredSelectedAppearanceTags.has(value)).map((value) => ['', value]),
    ...nestedAppearanceEntries
  ].filter(([, value]) => !removedAppearanceTags.has(value));
  const personalityEntries = [
    ...(profile.personalityTags || []).filter((value) => !legacyAiTags.has(value)).map((value) => ['', value]),
    ...valuesByGroup(sourceSubcategories.personalityTags).filter(([category]) => category !== 'AI 使用習慣'),
    ...appearanceEntries
  ];
  for (const [priorCategory, value] of personalityEntries) {
    if (!value) continue;
    const category = appearanceEntries.some(([, appearanceValue]) => appearanceValue === value)
      ? '風格'
      : classifyPersonality(value, priorCategory);
    (migratedSubcategories.personalityTags[category] ||= []).push(value);
  }

  const customTagOptions = structuredClone(profile.customTagOptions || { interests: {}, personalityTags: {}, appearanceTags: {} });
  customTagOptions.interests ||= {};
  customTagOptions.personalityTags ||= {};
  customTagOptions.appearanceTags ||= {};
  const nextInterestOptions = {};
  for (const [category, values] of Object.entries(customTagOptions.interests)) {
    for (const rawValue of values || []) {
      const value = interestRenames.get(rawValue) || rawValue;
      if (!value || removedInterestTags.has(value)) continue;
      const target = classifyInterest(value, category);
      (nextInterestOptions[target] ||= []).push(value);
    }
  }
  const nextPersonalityOptions = {};
  for (const [category, values] of Object.entries(customTagOptions.personalityTags)) {
    if (category === 'AI 使用習慣') {
      for (const value of values || []) (nextInterestOptions['AI 聊天與工具'] ||= []).push(value);
      continue;
    }
    const target = categoryAliases[category] || (personalityGroups[category] ? category : '特質');
    for (const value of values || []) (nextPersonalityOptions[target] ||= []).push(value);
  }
  for (const [category, values] of Object.entries(customTagOptions.appearanceTags)) {
    if (retiredAppearanceCategories.has(category)) continue;
    for (const value of values || []) {
      if (removedAppearanceTags.has(value)) continue;
      (nextPersonalityOptions['風格'] ||= []).push(value);
    }
  }

  const interests = unique(Object.values(migratedSubcategories.interests).flat());
  const personalityTags = unique(Object.values(migratedSubcategories.personalityTags).flat());
  migratedSubcategories.interests = Object.fromEntries(Object.entries(migratedSubcategories.interests).map(([category, values]) => [category, unique(values)]));
  migratedSubcategories.personalityTags = Object.fromEntries(Object.entries(migratedSubcategories.personalityTags).map(([category, values]) => [category, unique(values)]));
  const normalizedCustomOptions = {
    ...customTagOptions,
    interests: Object.fromEntries(Object.entries(nextInterestOptions).map(([category, values]) => [category, unique(values)])),
    personalityTags: Object.fromEntries(Object.entries(nextPersonalityOptions).map(([category, values]) => [category, unique(values)])),
    appearanceTags: {}
  };

  return {
    ...profile,
    interests,
    personalityTags,
    appearanceTags: [],
    tagSubcategories: migratedSubcategories,
    customTagOptions: normalizedCustomOptions
  };
}
