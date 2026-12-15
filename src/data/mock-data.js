import { interestGroups, personalityGroups, appearanceGroups } from './profile-tag-groups.js?v=profile-edit-partial-save-no-pagecount-20261210';

export const initialState = {
  session: null,
  activeView: 'explore',
  profile: {
    nickname: '', major: '', year: '',
    age: '', gender: '', region: '', studentType: '', courses: [], dorm: '', clubs: [], availability: [], mbti: '', zodiac: '',
    interests: [], languages: [], personalityTags: [], appearanceTags: [], bloodType: '', religion: '', workField: '', city: '', hometown: '',
    avatar: 'cat', avatarBg: '#CBE4F6', onboardingComplete: false, theme: 'forest', paused: false,
    privacy: { major: 'verified', year: 'verified', interests: 'verified', languages: 'verified', personalityTags: 'verified', appearanceTags: 'verified', age: 'verified', gender: 'verified', region: 'verified', studentType: 'verified', courses: 'verified', dorm: 'verified', clubs: 'verified', availability: 'verified', mbti: 'verified', zodiac: 'verified', bloodType: 'verified', religion: 'verified', workField: 'verified', city: 'verified', hometown: 'verified' }, privacyDefaultsVersion: 1
  },
  candidates: [
    { id: 'p1', nickname: '兔小方', avatar: 'rabbit', major: '英美語文學系', year: '大二', interests: ['學語言','咖啡廳','動漫'], personalityTags: ['慢熟','傾聽者'], appearanceTags: ['黑框眼鏡','極簡黑白灰'], mbti: 'INFP', zodiac: '雙魚', bloodType: '', religion: '', workField: '', city: '桃園', hometown: '', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified',city:'verified' }, courses: ['英文會話'], clubs: ['國際親善大使 NCU Student Ambassador'], languages: ['中文', '英文'], studentType: '外籍生', dorm: '國際學舍', availability: ['週三第A節','週三第B節','週三第C節','週三第D節'], shared: ['英文交流', '咖啡'], },
    { id: 'p2', nickname: '熊大哥', avatar: 'bear', major: '機械工程學系', year: '大三', interests: ['重訓','羽球','爬山'], personalityTags: ['隨和','人來瘋'], appearanceTags: ['有在健身','運動風'], mbti: 'ESTP', zodiac: '獅子', bloodType: '', religion: '', workField: '', city: '', hometown: '', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['工程數學'], clubs: ['登山社 NCU Mountaineering Club'], languages: ['中文'], studentType: '本地生', dorm: '男9A舍', availability: ['週五第A節','週五第B節','週五第C節','週五第D節'], shared: ['羽球', '運動'], },
    { id: 'p3', nickname: '貓小咪', avatar: 'cat', major: '企業管理學系', year: '大二', interests: ['桌遊','看電影','咖啡廳'], personalityTags: ['笑點低','選擇障礙'], appearanceTags: ['長髮','文青風'], mbti: 'ENFP', zodiac: '天秤', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['資料結構'], clubs: ['奇幻桌遊社 Fantasy Board Game'], languages: ['中文', '英文'], studentType: '本地生', dorm: '女3舍', availability: ['週三第5節','週三第6節','週三第7節','週三第8節'], shared: ['桌遊', '咖啡'], },
    { id: 'p4', nickname: '小黃點', avatar: 'rabbit', major: '生命科學系', year: '大一', interests: ['動漫','攝影','日劇'], personalityTags: ['好相處','夜貓子'], appearanceTags: ['嬌小','日系穿搭'], mbti: 'ISFP', zodiac: '雙子', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['普通生物學'], clubs: ['動畫社 NCUACG'], languages: ['中文', '日文'], studentType: '外籍生', dorm: '外宿', availability: ['週二第5節','週二第6節','週二第7節','週二第8節'], shared: ['動漫'], },
    { id: 'p5', nickname: '米粒', avatar: 'bear', major: '中國文學系', year: '大三', interests: ['看小說','看展覽','甜點控'], personalityTags: ['細節控','慢熟'], appearanceTags: ['黑框眼鏡','極簡黑白灰'], mbti: 'INFJ', zodiac: '巨蟹', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['中國文學史'], clubs: ['文學研究社'], languages: ['中文','英文'], studentType: '本地生', dorm: '女14舍', availability: ['週二第5節','週二第6節','週四第7節'], shared: ['閱讀','看展'], },
    { id: 'p6', nickname: '阿澈', avatar: 'bat', major: '電機工程學系', year: '大二', interests: ['Steam','英雄聯盟','拉麵控'], personalityTags: ['幽默','有時候很宅'], appearanceTags: ['短髮','休閒'], mbti: 'INTP', zodiac: '水瓶', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['電路學'], clubs: ['電競社'], languages: ['中文'], studentType: '本地生', dorm: '男6舍', availability: ['週一第9節','週四第A節'], shared: ['遊戲','拉麵'], },
    { id: 'p7', nickname: '小葵', avatar: 'cat', major: '藝術學研究所', year: '碩士班', interests: ['攝影','底片相機','咖啡廳'], personalityTags: ['傾聽者','外冷內熱'], appearanceTags: ['長髮','文青風'], mbti: 'ISFP', zodiac: '金牛', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['藝術創作專題'], clubs: ['攝影社'], languages: ['中文','日文'], studentType: '本地生', dorm: '外宿', availability: ['週三第5節','週五第7節'], shared: ['攝影','咖啡'], },
    { id: 'p8', nickname: '柏翰', avatar: 'bear', major: '土木工程學系', year: '大四', interests: ['籃球','看球賽','火鍋'], personalityTags: ['隨和','笑點低'], appearanceTags: ['高挑','運動風'], mbti: 'ESFJ', zodiac: '射手', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['結構學'], clubs: ['系籃'], languages: ['中文','英文'], studentType: '本地生', dorm: '男13舍', availability: ['週二第8節','週五第6節'], shared: ['籃球','運動'], },
    { id: 'p9', nickname: '晴子', avatar: 'rabbit', major: '法國語文學系', year: '大二', interests: ['法文','音樂祭','看電影'], personalityTags: ['人來瘋','真誠'], appearanceTags: ['雙眼皮','韓系'], mbti: 'ENFP', zodiac: '牡羊', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['法文作文'], clubs: ['熱舞社'], languages: ['中文','法文','英文'], studentType: '本地生', dorm: '女3舍', availability: ['週一第5節','週四第6節'], shared: ['音樂','語言交流'], },
    { id: 'p10', nickname: '小島', avatar: 'bear', major: '地球科學學系', year: '大三', interests: ['爬山','露營','日本旅遊'], personalityTags: ['理性','路癡'], appearanceTags: ['偏瘦','休閒'], mbti: 'ISTJ', zodiac: '摩羯', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['地質學'], clubs: ['登山社'], languages: ['中文','日文'], studentType: '本地生', dorm: '曦望居', availability: ['週三第7節','週六'], shared: ['戶外','旅行'], },
    { id: 'p11', nickname: 'Mina', avatar: 'bear', major: '資訊管理學系', year: '大一', interests: ['Kpop','手搖飲成癮','跳舞'], personalityTags: ['好相處','笑點低'], appearanceTags: ['長髮','街頭潮流'], mbti: 'ESFP', zodiac: '天蠍', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['管理學'], clubs: ['韓國文化研究社'], languages: ['中文','英文','韓文'], studentType: '外籍生', dorm: '國際學舍', availability: ['週二第6節','週日'], shared: ['Kpop','跳舞'], },
    { id: 'p12', nickname: '小宇', avatar: 'bear', major: '物理學系', year: '大四', interests: ['桌遊','密室逃脫','咖啡廳'], personalityTags: ['有主見','傾聽者'], appearanceTags: ['黑框眼鏡','喜歡穿襯衫'], mbti: 'ENTP', zodiac: '雙子', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['量子物理'], clubs: ['奇幻桌遊社 Fantasy Board Game'], languages: ['中文','英文'], studentType: '本地生', dorm: '男5舍', availability: ['週三第A節','週五第5節'], shared: ['桌遊','咖啡'], },
    { id: 'p13', nickname: '阿珊', avatar: 'bear', major: '企業管理學系', year: '大三', interests: ['甜點控','烹飪','貓奴'], personalityTags: ['感性','同理心'], appearanceTags: ['酒窩','極簡黑白灰'], mbti: 'ISFJ', zodiac: '處女', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['行銷管理'], clubs: ['動物關懷社'], languages: ['中文','英文'], studentType: '本地生', dorm: '女1舍', availability: ['週四第5節','週六'], shared: ['甜點','寵物'], },
    { id: 'p14', nickname: '星星', avatar: '🐵', major: '英美語文學系', year: '大四', interests: ['饒舌嘻哈','健身','咖啡廳'], personalityTags: ['外冷內熱','有幽默感'], appearanceTags: ['有在健身','工裝'], mbti: 'ENTJ', zodiac: '獅子', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['英語口語訓練'], clubs: ['嘻哈文化社'], languages: ['中文','英文'], studentType: '外籍生', dorm: '男9B舍', availability: ['週一第7節','週日'], shared: ['音樂','健身'], },
    { id: 'p15', nickname: '風間', avatar: 'bear', major: '客家語文暨社會科學學系', year: '大二', interests: ['咖啡廳','旅行','看展覽'], personalityTags: ['慢熟','真誠'], appearanceTags: ['嬌小','休閒'], mbti: 'INFP', zodiac: '雙魚', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['客家文化導論'], clubs: ['國際志工社'], languages: ['中文','客語','英文'], studentType: '本地生', dorm: '女4舍', availability: ['週二第7節','週日'], shared: ['旅行','看展'], },
    { id: 'p16', nickname: '小鹿', avatar: 'bear', major: '數學系', year: '大一', interests: ['排球','Switch','無糖茶'], personalityTags: ['理性','好相處'], appearanceTags: ['短髮','運動風'], mbti: 'ISTP', zodiac: '天秤', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['微積分'], clubs: ['排球社'], languages: ['中文'], studentType: '本地生', dorm: '男7舍', availability: ['週三第6節','週六'], shared: ['排球','遊戲'], }
  ],
  requests: [
    { id: 'r1', personId: 'p1', nickname: '兔小方', avatar: 'rabbit', major: '英美語文學系・大二', shared: ['英文交流', '咖啡'], status: 'pending', age: '3 分鐘前' },
    { id: 'r2', personId: 'p2', nickname: '熊大哥', avatar: 'bear', major: '機械工程學系・大三', shared: ['羽球', '運動'], status: 'pending', age: '18 分鐘前' },
    { id: 'r3', personId: 'p3', nickname: '貓小咪', avatar: 'cat', major: '企業管理學系・大二', shared: ['桌遊', '電影'], status: 'pending', age: '42 分鐘前' }
  ],
  outgoingInvites: [],
  friends: [
    { id: 'f1', nickname: '星星', avatar: 'rabbit', last: '你平常也會去圖書館讀書嗎？', time: '10:20', unread: 2, messages: [
      { id: 'm1', from: 'them', text: '嗨！很開心認識你！你平常也會去圖書館讀書嗎？', time: '10:08', sentAt: Date.now() - 600000 },
      { id: 'm2', from: 'me', text: '會！我通常週三下午會去，你也會嗎？', time: '10:12', sentAt: Date.now() - 360000 },
      { id: 'm3', from: 'them', text: '會！那我們週三一起去讀書，順便討論一下資料結構的作業？', time: '10:20', sentAt: Date.now() - 120000 }
    ] },
    { id: 'f2', nickname: '風間', avatar: 'bat', last: '資料結構那題我也卡很久…', time: '昨天', unread: 0, messages: [] },
    { id: 'f3', nickname: '小鹿', avatar: 'bear', last: '週末要不要一起打羽球？', time: '週一', unread: 0, messages: [] }
  ],
  activities: [
    { id: 'a1', title: '資料結構期中共讀團', category: '讀書學習', emoji: '📚', date: '5/13（二）19:00－21:30', place: '圖書館 2 樓討論室（校內）', members: 6, limit: 12, host: '小森狐', description: '一起複習重點、練習題目，互相討論！歡迎帶著問題來。', joined: true, joinRequests: [{ id: 'jr-demo', userId: 'p2', nickname: '熊大哥', avatar: 'bear', status: 'pending' }], messages: [], status: 'open', joinMode: '審核加入' },
    { id: 'a2', title: '週五羽球・新手友善', category: '運動健身', emoji: '🏸', date: '5/16（五）18:30－20:30', place: '體育館室內球場（校內）', members: 8, limit: 16, host: '熊大哥', description: '歡迎各程度的同學，一起運動交朋友！', joined: false, status: 'open', joinMode: '自由加入' },
    { id: 'a3', title: '跨文化語言交換', category: '語言交流', emoji: '🌏', date: '5/20（二）19:00－20:30', place: '學生活動中心 301 教室（校內）', members: 5, limit: 10, host: '兔小方', description: '用輕鬆聊天練習語言，認識新朋友。', joined: true, status: 'open', joinMode: '自由加入', joinRequests: [], messages: [
      { id: 'g1', from: 'member', nickname: '兔小方', avatar: 'rabbit', text: '大家好！很期待這次語言交換～', time: '09:40' },
      { id: 'g2', from: 'me', nickname: '小森狐', avatar: 'cat', text: '我也很期待，最近在練習英文會話！', time: '09:46' }
    ] }
  ],
  filters: { major: '', course: '', club: '', interest: '', language: '', studentType: '' },
  dismissed: [],
  skippedToday: [],
  blocked: [],
  notInterested: [],
  theme: 'forest'
};

const seededOwnedActivity = initialState.activities.find((activity) => activity.id === 'a1');
if (seededOwnedActivity) seededOwnedActivity.hostUserId = 'me';

const demoNames = ['晨光🌤️','海鹽拿鐵','小松鼠','慢慢來','阿橘','薄荷糖','星河旅人','微糖紅茶','週三不加班','書頁間','青檸','小島日記','雨天聽團','宇宙系同學','三分球','晚風','毛球研究員','晨跑新手','可可','北極星','山系女孩','桌遊新手','藍莓鬆餅','橘子汽水','留白','小小工程師','旅途收藏家','森林散步','在地嚮導','月亮便當','雲朵','喜歡拍照','熱愛發問','咖哩飯'];
const demoMajors = ['資訊工程學系','英美語文學系','機械工程學系','生命科學系','企業管理學系','數學系','中國文學系','化學學系','物理學系','經濟學系','資訊管理學系','地球科學學系','電機工程學系','法國語文學系','財務金融學系','藝術學研究所'];
const demoCourses = ['資料結構','程式設計','資料庫系統','計算機概論','工程數學','英文會話','普通生物學','微積分','線性代數','普通物理','普通化學','統計學','經濟學原理','管理學','大一國文','地球科學概論','天文學導論','日文（一）'];
const demoInterests = ['羽球','桌遊','咖啡','動漫','攝影','登山','音樂','烘焙','慢跑','電影','語言交換','植物','閱讀','籃球','旅行','手作','志工服務','瑜伽','Kpop','貓咪'];
const demoAvailability = [...['週一','週二','週三','週四','週五'].flatMap((day) => ['第1節','第2節','第3節','第4節','第5節','第6節','第7節','第8節','第9節','第A節','第B節','第C節','第D節'].map((period) => `${day}${period}`)), '週六', '週日'];
const demoLanguages = [['中文','英文'],['中文','日文'],['中文','韓文'],['英文','西班牙文'],['中文','越南文'],['中文','法文'],['英文','日文'],['中文','印尼文']];
const demoAdditionalNames = ['予安','沐晴','芷妍','俊宇','宥廷','思妤','品妤','子謙','宇辰','昀蓁','詠晴','哲宇','宥安','庭瑄','皓翔','宜庭','語彤','立軒','采薇','柏叡','佳穎','冠廷','思涵','怡君','子晴','承翰','明哲','若琳','亭妤','妍希','冠宇','子瑜','小安','阿哲','蓁蓁','栗子','魚丸','阿澄','芋圓','小麥','Nina','Milo','Yuki','Alex','Emma','Ethan','Luna','Mia','Kevin','Iris','樂樂','暖暖','大福','小夏','予希','欣怡','家豪','宥蓁','依庭','以柔','欣妍','柏勳','承佑','昕妤','彥廷','佳恩','羽柔','晨宇','以諾','向陽'];
const usedDemoNicknames = new Set(initialState.candidates.map((person) => person.nickname));
const addedDemoNames = [];
for (const nickname of demoNames) {
  if (usedDemoNicknames.has(nickname)) continue;
  usedDemoNicknames.add(nickname);
  addedDemoNames.push(nickname);
}
for (const nickname of demoAdditionalNames) {
  if (addedDemoNames.length >= 100 - initialState.candidates.length) break;
  if (usedDemoNicknames.has(nickname)) continue;
  usedDemoNicknames.add(nickname);
  addedDemoNames.push(nickname);
}
const demoClubs = ['奇幻桌遊社 Fantasy Board Game','登山社 NCU Mountaineering Club','國際親善大使 NCU Student Ambassador','攝影社','羽球社','動畫社 NCUACG','熱舞社','志工服務社','韓國文化研究社','動物關懷社','系學會','吉他社','排球社','電影研究社'];
const demoPersonality = ['慢熟','好相處','幽默','傾聽者','理性','好奇心強','熱情','真誠','安靜','細節控','樂觀','有同理心','隨和','有主見','慢條斯理','行動派','容易共感','喜歡規劃'];
const demoAppearance = ['休閒風','黑框眼鏡','運動風','短髮','文青風','長髮','極簡黑白灰','高挑','日系穿搭','嬌小','自然捲','襯衫控','笑眼','古著風','雀斑','馬尾'];
const demoDorms = ['女14舍','國際學舍','男11舍','男5舍','男6舍','男7舍','男13舍','女1舍','女3舍','女2舍','女4舍','男3舍','男9A舍','男9B舍','男12舍','曦望居','中大會館','外宿'];
const demoHometowns = ['台北市','新北市','桃園市','台中市','台南市','高雄市','基隆市','新竹市','嘉義市','新竹縣','苗栗縣','彰化縣','南投縣','屏東縣','宜蘭縣','花蓮縣','台東縣','澎湖縣','金門縣'];
const demoAvatarRoles = ['cat','dog','bear','rabbit','bat','angel','person','person-alt'];
const demoAvatarBackgrounds = ['#CBE4F6','#F7C6DF','#F7EEAC','#B8DC9E','#C4C4C4','#383838'];
const appearanceExclusiveGroups = [
  ['嬌小','高挑'],
  ['偏瘦','骨感','紙片人','肉肉的','微胖','棉花糖'],
  ['單眼皮','雙眼皮','內雙'],
  ['長髮','及腰長髮','中長髮','鎖骨髮','短髮','耳下短髮','極短髮','寸頭']
];
function resolveExclusiveAppearanceTags(values, index) {
  const result = [...new Set(values)];
  for (const group of appearanceExclusiveGroups) {
    const selected = group.filter((tag) => result.includes(tag));
    if (selected.length < 2) continue;
    const keep = selected[index % selected.length];
    for (const tag of selected) if (tag !== keep) result.splice(result.indexOf(tag), 1);
  }
  return result;
}
function makeBalancedDemoValues(values, count, seed) {
  let state = seed >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
  const result = [];
  while (result.length < count) {
    const batch = [...values];
    for (let index = batch.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(random() * (index + 1));
      [batch[index], batch[swap]] = [batch[swap], batch[index]];
    }
    result.push(...batch);
  }
  return result.slice(0, count);
}
const pickValues = (values, start, count, stride = 1) => [...new Set(Array.from({ length: count }, (_, index) => values[(start + index * stride) % values.length]))];
const addedCandidates = addedDemoNames.map((nickname, i) => {
  const interests = pickValues(demoInterests, i * 3, 2 + i % 5, 7);
  const courses = pickValues(demoCourses, i * 5, 1 + i % 5, 7);
  const clubs = pickValues(demoClubs, i * 3, 1 + i % 4, 5);
  const languages = pickValues(demoLanguages[i % demoLanguages.length], 0, 1 + i % demoLanguages[i % demoLanguages.length].length);
  const availability = pickValues(demoAvailability, i * 2, 1 + i % 5, 5);
  const personalityTags = pickValues(demoPersonality, i * 2, 1 + i % 4, 5);
  const appearanceTags = pickValues(demoAppearance, i * 3, 1 + i % 4, 7);
  const privacy = { major: i % 7 === 0 ? 'hidden' : 'verified', year: i % 9 === 0 ? 'hidden' : 'verified', courses: i % 4 === 0 ? 'hidden' : 'verified', interests: i % 8 === 0 ? 'hidden' : 'verified', languages: i % 6 === 0 ? 'hidden' : 'verified', clubs: i % 3 === 0 ? 'hidden' : 'verified', dorm: i % 5 === 0 ? 'hidden' : 'verified', availability: i % 2 === 0 ? 'hidden' : 'verified', studentType: 'verified', personalityTags: i % 7 === 2 ? 'hidden' : 'verified', appearanceTags: i % 5 === 0 ? 'hidden' : 'verified', mbti: i % 4 === 1 ? 'hidden' : 'verified', zodiac: i % 6 === 2 ? 'hidden' : 'verified', religion: i % 4 === 0 ? 'hidden' : 'verified', hometown: i % 4 === 3 ? 'hidden' : 'verified' };
  return { id: `p${i + initialState.candidates.length + 1}`, nickname, avatar: demoAvatarRoles[(i * 5 + Math.floor(i / 8)) % demoAvatarRoles.length], avatarBg: demoAvatarBackgrounds[(i * 5 + Math.floor(i / 3)) % demoAvatarBackgrounds.length], major: demoMajors[i % demoMajors.length], year: ['大一','大二','大三','大四','碩士班','博士班'][i % 6], interests, personalityTags, appearanceTags, courses, clubs, languages, studentType: i % 6 === 0 ? '外籍生' : '本地生', dorm: demoDorms[i % demoDorms.length], availability, shared: interests.filter((tag) => tag.length > 0), gender: ['女性','男性','非二元','自我描述'][i % 4], mbti: ['INFP','ESTJ','ENFP','ISTP','INTJ','ISFJ','ENTP','ESFP'][i % 8], zodiac: ['雙魚','獅子','天秤','水瓶','金牛','巨蟹','牡羊','射手','處女','天蠍','摩羯','雙子'][i % 12], city: demoHometowns[i % demoHometowns.length], hometown: demoHometowns[(i * 5 + 3) % demoHometowns.length], religion: ['無宗教','佛教','道教','基督宗教','伊斯蘭教','其他'][i % 6], privacy };
});
initialState.candidates.push(...addedCandidates);
const variedAvatarRoles = makeBalancedDemoValues(demoAvatarRoles, initialState.candidates.length, 124781);
const variedAvatarBackgrounds = makeBalancedDemoValues(demoAvatarBackgrounds, initialState.candidates.length, 903177);
initialState.candidates.forEach((person, index) => {
  person.avatar = variedAvatarRoles[index];
  person.avatarBg = variedAvatarBackgrounds[index];
  const matched = resolveExclusiveAppearanceTags(person.appearanceTags || [], index);
  person.appearanceTags = matched;
  for (const [category, values] of Object.entries(person.tagSubcategories?.appearanceTags || {})) {
    person.tagSubcategories.appearanceTags[category] = resolveExclusiveAppearanceTags(values, index);
  }
});
const candidateById = new Map(initialState.candidates.map((person) => [person.id, person]));
for (const request of initialState.requests) {
  const person = candidateById.get(request.personId);
  if (!person) continue;
  request.nickname = person.nickname;
  request.avatar = person.avatar;
  request.major = `${person.major}・${person.year}`;
}
for (const activity of initialState.activities) {
  for (const request of activity.joinRequests || []) {
    const person = candidateById.get(request.userId);
    if (person) { request.nickname = person.nickname; request.avatar = person.avatar; }
  }
  for (const message of activity.messages || []) {
    const person = initialState.candidates.find((candidate) => candidate.nickname === message.nickname);
    if (person) message.avatar = person.avatar;
  }
}
initialState.requests.push(...addedCandidates.slice(0, 12).map((person, i) => ({ id: `r${i + 4}`, personId: person.id, nickname: person.nickname, avatar: person.avatar, major: `${person.privacy.major === 'hidden' ? '科系未公開' : person.major}・${person.privacy.year === 'hidden' ? '年級未公開' : person.year}`, shared: person.privacy.interests === 'hidden' ? [] : person.shared, status: i < 7 ? 'pending' : i < 10 ? 'accepted' : 'declined', age: `${i + 2} 小時前` })));
initialState.friends.push(...addedCandidates.slice(7, 17).map((person, i) => {
  const turns = [['你也有修這學期的課嗎？','有，我正在整理課堂筆記，改天可以交流。','好呀，找時間在圖書館一起讀！'],['週末要不要參加社團活動？','聽起來不錯，可以跟我說活動內容嗎？','是輕鬆的桌遊聚會，歡迎一起來。'],['推薦你一間校園附近的咖啡店。','謝謝！最近想找適合讀書的地方。','那家窗邊位子很舒服，下次可以一起去。']][i % 3];
  const messages = turns.map((text, j) => ({ id: `dm-demo-${i}-${j}`, from: j % 2 === 0 ? 'them' : 'me', text, time: `${10 + j}:${String(12 + i + j * 3).padStart(2, '0')}`, sentAt: Date.now() - (turns.length - j) * 600000 }));
  return { id: `f${i + 4}`, personId: person.id, nickname: person.nickname, avatar: person.avatar, avatarBg: person.avatarBg, last: turns[turns.length - 1], time: i < 3 ? '今天' : '昨天', unread: i % 4 === 0 ? 1 : 0, messages };
}));
for (const friend of initialState.friends) {
  const person = candidateById.get(friend.personId) || initialState.candidates.find((candidate) => candidate.nickname === friend.nickname);
  if (!person) continue;
  friend.personId = person.id;
  friend.nickname = person.nickname;
  friend.avatar = person.avatar;
  friend.avatarBg = person.avatarBg;
}
for (const friend of initialState.friends) {
  const person = candidateById.get(friend.personId);
  if (!person) continue;
  const matchingRequests = initialState.requests.filter((request) => request.personId === person.id);
  if (matchingRequests.length) {
    matchingRequests.forEach((request) => { request.status = 'accepted'; request.read = true; });
    continue;
  }
  initialState.requests.push({
    id: `seed-accepted-${person.id}`, personId: person.id, nickname: person.nickname, avatar: person.avatar,
    major: `${person.privacy?.major === 'hidden' ? '科系未公開' : person.major}・${person.privacy?.year === 'hidden' ? '年級未公開' : person.year}`,
    shared: person.privacy?.interests === 'hidden' ? [] : person.shared || [], status: 'accepted', read: true, age: '已同意'
  });
}
const addedActivities = [
  ['期中微積分共讀','讀書學習','📚','5/22（四）18:30－20:30','總圖 2 樓討論區','整理觀念與例題，歡迎帶問題來。'],['日文會話練習小聚','語言交流','🌏','5/23（五）19:00－20:00','語言中心交誼區','初學者也歡迎，輕鬆練日常會話。'],['新手羽球友善場','運動健身','🏸','5/24（六）14:00－16:00','校內體育館','沒有球拍也可以輪流借用。'],['校園夜景散步團','戶外活動','🏕️','5/24（六）18:30－19:30','中大湖入口集合','慢慢走公共步道，順便拍照。'],['週末桌遊交換桌','興趣交流','🎨','5/25（日）14:00－17:00','學生活動中心公共交誼區','帶一款桌遊來分享，也歡迎直接加入。'],['咖啡與書單交換','美食探索','🍜','5/26（一）16:00－17:00','校園咖啡店公共座位','交換最近讀到的書與咖啡推薦。'],['期末專題互助時段','校園生活','🎓','5/27（二）19:00－21:00','總圖小組討論室','一起腦力激盪，互相給專題建議。'],['志工經驗分享','志工服務','🤝','5/28（三）17:30－18:30','校內社團辦公室公共區','分享服務經驗與近期志工機會。'],['日落攝影散策','戶外活動','🏕️','5/29（四）17:00－18:30','中大湖周邊步道','手機攝影也可以，一起練構圖。'],['輕鬆瑜伽伸展','運動健身','🏸','5/30（五）18:00－19:00','校內草坪公共區','初學友善，請自備瑜伽墊或大毛巾。'],['動漫配樂分享會','興趣交流','🎨','5/31（六）15:00－16:30','學生活動中心討論室','聊喜歡的作品與配樂，避免劇透。']
];
initialState.activities.push(...addedActivities.map(([title, category, emoji, date, place, description], i) => {
  const host = addedCandidates[(i * 3) % addedCandidates.length];
  const messages = i % 4 === 0 ? [
    { id: `group-demo-${i}-1`, from: 'member', nickname: host.nickname, avatar: host.avatar, text: `大家好，${title}的資訊整理在這裡，期待一起參加！`, time: '16:20' },
    { id: `group-demo-${i}-2`, from: 'me', nickname: '小森狐', avatar: 'cat', text: '收到，謝謝發起！我會準時到。', time: '16:34' }
  ] : [];
  return { id: `a${i + 4}`, title, category, emoji, date, place, description, members: 3 + i % 7, limit: 8 + i % 5, joined: i % 4 === 0, host: host.nickname, joinMode: i % 2 ? '自由加入' : '審核加入', status: 'open', joinRequests: [], messages };
}));

const activityCategoryAliases = {
  '讀書學習': '讀書', '運動健身': '運動', '語言交流': '校園活動', '興趣交流': '校園活動',
  '美食探索': '吃飯', '戶外活動': '運動', '校園生活': '校園活動', '志工服務': '校園活動'
};
const activityStartTimes = ['14:00', '18:30', '19:00', '15:00', '16:00', '17:30', '13:30', '18:00', '14:30', '17:00', '15:30', '19:30', '16:30', '18:30'];
const activityDurationMinutes = [120, 120, 90, 90, 180, 60, 120, 60, 90, 60, 90, 120, 90, 90];
const activityWeekdays = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];
function localDateTimeValue(date) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
function formatSeedActivityDate(date) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getMonth() + 1}/${date.getDate()}（${activityWeekdays[date.getDay()].replace('週', '')}）${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
initialState.activities.forEach((activity, index) => {
  const originalCategory = activity.category;
  activity.category = originalCategory === '興趣交流' && /桌遊/.test(activity.title) ? '桌遊' : activityCategoryAliases[originalCategory] || originalCategory;
  if (activity.category === '桌遊') activity.emoji = '🎲';
  else if (originalCategory === '興趣交流') activity.emoji = '🎓';
  const start = new Date();
  start.setDate(start.getDate() + 2 + index * 2);
  const [hour, minute] = activityStartTimes[index % activityStartTimes.length].split(':').map(Number);
  start.setHours(hour, minute, 0, 0);
  const end = new Date(start.getTime() + activityDurationMinutes[index % activityDurationMinutes.length] * 60000);
  activity.startsAt = localDateTimeValue(start);
  activity.endsAt = localDateTimeValue(end);
  activity.date = formatSeedActivityDate(start);
  activity.waitlist ||= [];
  activity.participants ||= [];
  const desiredMembers = Math.min(Math.max(0, Number(activity.members) || 0), Number(activity.limit) || 99);
  const joinedCount = activity.joined ? 1 : 0;
  if (activity.joined) activity.participants.push({ userId: 'me', nickname: initialState.profile.nickname || '我', avatar: initialState.profile.avatar || 'cat', avatarBg: initialState.profile.avatarBg });
  const excludedIds = new Set((activity.joinRequests || []).filter((request) => request.status === 'pending').map((request) => request.userId));
  const others = initialState.candidates.filter((person) => person.nickname !== activity.host && !excludedIds.has(person.id));
  for (let memberIndex = 0; memberIndex < desiredMembers - joinedCount; memberIndex += 1) {
    const person = others[(index * 7 + memberIndex) % others.length];
    activity.participants.push({ userId: person.id, nickname: person.nickname, avatar: person.avatar, avatarBg: person.avatarBg });
  }
  if (index === 3) activity.limit = Math.max(2, activity.members);
});

// Demo profiles and activities stay local and are never uploaded to Firestore.
initialState.candidates.forEach((person) => { person.isMock = true; });
initialState.activities.forEach((activity) => { activity.isMock = true; });

const sampleTagProfiles = [
  { interests:['跑咖','動漫','英文對話'], personalityTags:['慢熟','好奇心強','訊息秒回'], appearanceTags:['黑框眼鏡','日系穿搭'] },
  { interests:['重訓','羽球','火鍋狂熱'], personalityTags:['人來瘋','靠譜','說走就走'], appearanceTags:['高挑','有在健身','運動風'] },
  { interests:['桌遊','甜點控','看電影'], personalityTags:['選擇障礙','笑點低','語音訊息派'], appearanceTags:['長髮','美式復古'] },
  { interests:['動漫','攝影','日劇'], personalityTags:['好相處','夜貓子','貼圖大師'], appearanceTags:['嬌小','日系穿搭'] },
  { interests:['看小說','看展覽','早午餐'], personalityTags:['細節控','慢熟','傾聽者'], appearanceTags:['黑框眼鏡','極簡黑白灰'] },
  { interests:['Steam','英雄聯盟','拉麵控'], personalityTags:['幽默','有時候很宅','幹話王'], appearanceTags:['短髮','休閒風'] },
  { interests:['底片相機','咖啡續命','逛市集'], personalityTags:['傾聽者','外冷內熱','感性'], appearanceTags:['長髮','文青風'] },
  { interests:['籃球','看球賽','燒肉'], personalityTags:['隨和','笑點低','自來熟'], appearanceTags:['高挑','運動風'] },
  { interests:['法文','音樂祭','看電影'], personalityTags:['人來瘋','真誠','樂觀'], appearanceTags:['雙眼皮','韓系穿搭'] },
  { interests:['爬山','露營','日本旅遊'], personalityTags:['理性','路癡','計劃通'], appearanceTags:['偏瘦','休閒風'] },
  { interests:['Kpop','手搖飲成癮','跳舞'], personalityTags:['好相處','笑點低','訊息秒回'], appearanceTags:['長髮','街頭潮流'] },
  { interests:['桌遊','密室逃脫','咖啡廳'], personalityTags:['有主見','傾聽者','好奇心強'], appearanceTags:['黑框眼鏡','正裝襯衫'] },
  { interests:['烘焙','貓奴','火鍋不加芋頭'], personalityTags:['感性','有同理心','容易感動'], appearanceTags:['酒窩','極簡黑白灰'] },
  { interests:['饒舌嘻哈','健身','咖啡續命'], personalityTags:['外冷內熱','幽默','獨立'], appearanceTags:['有在健身','工裝'] },
  { interests:['咖啡廳','獨旅','看展覽'], personalityTags:['慢熟','真誠','佛系'], appearanceTags:['嬌小','休閒風'] },
  { interests:['排球','Switch','無糖茶派'], personalityTags:['理性','好相處','早起困難'], appearanceTags:['短髮','運動風'] }
];
initialState.candidates.forEach((person, index) => {
  person.lastActiveAt ||= new Date(Date.now() - (((index * 37) % 14) * 24 + (index * 13) % 24) * 60 * 60 * 1000).toISOString();
  const tags = index >= 16 ? person : sampleTagProfiles[index % sampleTagProfiles.length];
  const genders = ['女性','男性','非二元','女性','男性','自我描述','女性','男性'];
  const religions = ['無宗教','佛教','基督宗教','道教','無宗教','其他'];
  const cities = ['桃園市','新北市','台北市','台中市','新竹市','台南市','高雄市','宜蘭縣'];
  person.gender = person.gender || genders[index % genders.length];
  person.religion = person.religion || religions[index % religions.length];
  person.city = person.city === '桃園' ? '桃園市' : person.city || cities[index % cities.length];
  person.hometown = person.hometown || demoHometowns[(index * 3 + 7) % demoHometowns.length];
  person.dorm = person.dorm || demoDorms[(index * 5 + 2) % demoDorms.length];
  const femaleDorms = ['女14舍','女1舍','女2舍','女3舍','女4舍'];
  const maleDorms = ['男5舍','男6舍','男7舍','男13舍','男3舍','男9A舍','男9B舍','男12舍'];
  const genderNeutralDorms = ['國際學舍','外宿','中大會館'];
  if (person.gender === '女性' && person.dorm.startsWith('男')) person.dorm = femaleDorms[index % femaleDorms.length];
  else if (person.gender === '男性' && (person.dorm.startsWith('女') || person.dorm === '男11舍')) person.dorm = maleDorms[index % maleDorms.length];
  else if (!['女性','男性'].includes(person.gender) && (person.dorm.startsWith('男') || person.dorm.startsWith('女'))) person.dorm = genderNeutralDorms[index % genderNeutralDorms.length];
  person.privacy = { ...person.privacy, gender: person.privacy?.gender || 'verified', mbti: person.privacy?.mbti || 'verified', zodiac: person.privacy?.zodiac || 'verified', religion: person.privacy?.religion || 'verified', city: person.privacy?.city || 'verified' };
  const completeGroups = (definitions, initialTags) => {
    const selections = Object.fromEntries(Object.entries(definitions).map(([category, options], categoryIndex) => {
      const matched = initialTags.filter((value) => options.includes(value));
      const selected = index >= 16 ? matched : matched.length ? matched : [options[(index * 5 + categoryIndex * 3) % options.length]];
      return [category, selected];
    }).filter(([, values]) => values.length));
    return { selections, values: index >= 16 ? [...new Set(initialTags)] : [...new Set([...initialTags, ...Object.values(selections).flat()])] };
  };
  const interests = completeGroups(interestGroups, tags.interests);
  const personality = completeGroups(personalityGroups, tags.personalityTags);
  const appearance = completeGroups(appearanceGroups, tags.appearanceTags);
  Object.assign(person, {
    interests: interests.values,
    personalityTags: personality.values,
    appearanceTags: appearance.values,
    tagSubcategories: { interests: interests.selections, personalityTags: personality.selections, appearanceTags: appearance.selections },
  });
});

export const themes = {
  milk: { label: '奶茶', main: '#a86e45', soft: '#f1e3d6', bg: '#faf6f1' },
  forest: { label: '森林', main: '#1d5b45', soft: '#e5efe7', bg: '#f5f7f1' },
  violet: { label: '紫', main: '#7255a6', soft: '#eee8f7', bg: '#f8f6fb' },
  blue: { label: '藍', main: '#3474a8', soft: '#e5eff7', bg: '#f4f8fb' },
  pink: { label: '粉', main: '#b85271', soft: '#f8e9ee', bg: '#fcf6f8' },
  dark: { label: '深色', main: '#8bbba3', soft: '#293d35', bg: '#18231f' }
};

export const avatarOptions = [
  { id: 'cat', label: '貓', image: 'cat.jpeg' },
  { id: 'dog', label: '狗', image: 'dog.jpeg' },
  { id: 'bear', label: '熊', image: 'bear.jpeg' },
  { id: 'rabbit', label: '兔子', image: 'rabbit.jpeg' },
  { id: 'bat', label: '蝙蝠', image: 'bat.png' },
  { id: 'angel', label: '天使', image: 'angel.png' },
  { id: 'person', label: '人像', image: 'person-default.jpeg' },
  { id: 'person-alt', label: '人像剪影', image: 'person-alt.png' }
];
export const avatarBackgrounds = [
  { label: '藍', value: '#CBE4F6' },
  { label: '粉', value: '#F7C6DF' },
  { label: '黃', value: '#F7EEAC' },
  { label: '綠', value: '#B8DC9E' },
  { label: '灰', value: '#C4C4C4' },
  { label: '深灰', value: '#383838' }
];
