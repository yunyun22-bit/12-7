import { interestGroups, personalityGroups, appearanceGroups } from './profile-tag-groups.js';

export const initialState = {
  session: null,
  activeView: 'explore',
  profile: {
    nickname: '小森狐', major: '資訊工程學系', year: '大二',
    age: '', gender: '', region: '', studentType: '本地生', courses: ['資料結構', '程式設計'], dorm: '', clubs: ['奇幻桌遊社 Fantasy Board Game'], availability: ['週三第5節','週三第6節','週三第7節','週三第8節','週五第A節','週五第B節','週五第C節','週五第D節'], mbti: '', zodiac: '',
    interests: ['資料結構', '羽球', '桌遊', '咖啡'], languages: ['中文', '英文'], personalityTags: ['理性', '好相處'], appearanceTags: ['戴眼鏡', '簡約風'], featuredTags: ['羽球','理性','戴眼鏡'], bloodType: '', religion: '', education: '', workField: '', city: '', hometown: '',
    avatar: '🦊', accessory: '🧣', avatarBg: '#dce8cc', theme: 'forest', paused: false,
    privacy: { major: 'verified', year: 'verified', interests: 'verified', languages: 'verified', personalityTags: 'verified', appearanceTags: 'hidden', age: 'hidden', gender: 'hidden', region: 'hidden', studentType: 'verified', courses: 'verified', dorm: 'hidden', clubs: 'verified', availability: 'hidden', mbti: 'hidden', zodiac: 'hidden', bloodType: 'hidden', religion: 'hidden', education: 'hidden', workField: 'hidden', city: 'hidden', hometown: 'hidden' }
  },
  candidates: [
    { id: 'p1', nickname: '兔小方', avatar: '🐰', major: '英美語文學系', year: '大二', interests: ['學語言','咖啡廳','動漫'], personalityTags: ['慢熟','傾聽者'], appearanceTags: ['戴眼鏡','簡約風'], mbti: 'INFP', zodiac: '雙魚', bloodType: '', religion: '', education: '大學', workField: '', city: '桃園', hometown: '', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified',education:'verified',city:'verified' }, courses: ['英文會話'], clubs: ['國際親善大使 NCU Student Ambassador'], languages: ['中文', '英文'], studentType: '外籍生', dorm: '國際學舍', availability: ['週三第A節','週三第B節','週三第C節','週三第D節'], shared: ['英文交流', '咖啡'], },
    { id: 'p2', nickname: '熊大哥', avatar: '🐻', major: '機械工程學系', year: '大三', interests: ['重訓','羽球','爬山'], personalityTags: ['隨和','人來瘋'], appearanceTags: ['有在健身','運動風'], mbti: 'ESTP', zodiac: '獅子', bloodType: '', religion: '', education: '大學', workField: '', city: '', hometown: '', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified',education:'verified' }, courses: ['工程數學'], clubs: ['登山社 NCU Mountaineering Club'], languages: ['中文'], studentType: '本地生', dorm: '男9A舍', availability: ['週五第A節','週五第B節','週五第C節','週五第D節'], shared: ['羽球', '運動'], },
    { id: 'p3', nickname: '貓小咪', avatar: '🐱', major: '企業管理學系', year: '大二', interests: ['桌遊','看電影','咖啡廳'], personalityTags: ['笑點低','選擇障礙'], appearanceTags: ['長髮','文青風'], mbti: 'ENFP', zodiac: '天秤', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['資料結構'], clubs: ['奇幻桌遊社 Fantasy Board Game'], languages: ['中文', '英文'], studentType: '本地生', dorm: '女3舍', availability: ['週三第5節','週三第6節','週三第7節','週三第8節'], shared: ['桌遊', '咖啡'], },
    { id: 'p4', nickname: '小黃點', avatar: '🐥', major: '生命科學系', year: '大一', interests: ['動漫','攝影','日劇'], personalityTags: ['好相處','夜貓子'], appearanceTags: ['嬌小','日系穿搭'], mbti: 'ISFP', zodiac: '雙子', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['普通生物學'], clubs: ['動畫社 NCUACG'], languages: ['中文', '日文'], studentType: '外籍生', dorm: '外宿', availability: ['週二第5節','週二第6節','週二第7節','週二第8節'], shared: ['動漫'], },
    { id: 'p5', nickname: '米粒', avatar: '🐼', major: '中國文學系', year: '大三', interests: ['看小說','看展覽','甜點控'], personalityTags: ['細節控','慢熟'], appearanceTags: ['戴眼鏡','簡約風'], mbti: 'INFJ', zodiac: '巨蟹', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['中國文學史'], clubs: ['文學研究社'], languages: ['中文','英文'], studentType: '本地生', dorm: '女14舍', availability: ['週二第5節','週二第6節','週四第7節'], shared: ['閱讀','看展'], },
    { id: 'p6', nickname: '阿澈', avatar: '🐸', major: '電機工程學系', year: '大二', interests: ['Steam','英雄聯盟','拉麵控'], personalityTags: ['幽默','有時候很宅'], appearanceTags: ['短髮','休閒'], mbti: 'INTP', zodiac: '水瓶', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['電路學'], clubs: ['電競社'], languages: ['中文'], studentType: '本地生', dorm: '男6舍', availability: ['週一第9節','週四第A節'], shared: ['遊戲','拉麵'], },
    { id: 'p7', nickname: '小葵', avatar: '🐱', major: '藝術學研究所', year: '碩士班', interests: ['攝影','底片相機','咖啡廳'], personalityTags: ['傾聽者','外冷內熱'], appearanceTags: ['長髮','文青風'], mbti: 'ISFP', zodiac: '金牛', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['藝術創作專題'], clubs: ['攝影社'], languages: ['中文','日文'], studentType: '本地生', dorm: '外宿', availability: ['週三第5節','週五第7節'], shared: ['攝影','咖啡'], },
    { id: 'p8', nickname: '柏翰', avatar: '🐻', major: '土木工程學系', year: '大四', interests: ['籃球','看球賽','火鍋'], personalityTags: ['隨和','笑點低'], appearanceTags: ['高挑','運動風'], mbti: 'ESFJ', zodiac: '射手', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['結構學'], clubs: ['系籃'], languages: ['中文','英文'], studentType: '本地生', dorm: '男13舍', availability: ['週二第8節','週五第6節'], shared: ['籃球','運動'], },
    { id: 'p9', nickname: '晴子', avatar: '🐰', major: '法國語文學系', year: '大二', interests: ['法文','音樂祭','看電影'], personalityTags: ['人來瘋','真誠'], appearanceTags: ['雙眼皮','韓系'], mbti: 'ENFP', zodiac: '牡羊', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['法文作文'], clubs: ['熱舞社'], languages: ['中文','法文','英文'], studentType: '本地生', dorm: '女3舍', availability: ['週一第5節','週四第6節'], shared: ['音樂','語言交流'], },
    { id: 'p10', nickname: '小島', avatar: '🐨', major: '地球科學學系', year: '大三', interests: ['爬山','露營','日本旅遊'], personalityTags: ['理性','路癡'], appearanceTags: ['偏瘦','休閒'], mbti: 'ISTJ', zodiac: '摩羯', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['地質學'], clubs: ['登山社'], languages: ['中文','日文'], studentType: '本地生', dorm: '曦望居', availability: ['週三第7節','週六'], shared: ['戶外','旅行'], },
    { id: 'p11', nickname: 'Mina', avatar: '🐼', major: '資訊管理學系', year: '大一', interests: ['Kpop','手搖飲成癮','跳舞'], personalityTags: ['好相處','笑點低'], appearanceTags: ['長髮','街頭潮流'], mbti: 'ESFP', zodiac: '天蠍', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['管理學'], clubs: ['韓國文化研究社'], languages: ['中文','英文','韓文'], studentType: '外籍生', dorm: '國際學舍', availability: ['週二第6節','週日'], shared: ['Kpop','跳舞'], },
    { id: 'p12', nickname: '小宇', avatar: '🦁', major: '物理學系', year: '大四', interests: ['桌遊','密室逃脫','咖啡廳'], personalityTags: ['有主見','傾聽者'], appearanceTags: ['戴眼鏡','喜歡穿襯衫'], mbti: 'ENTP', zodiac: '雙子', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['量子物理'], clubs: ['奇幻桌遊社 Fantasy Board Game'], languages: ['中文','英文'], studentType: '本地生', dorm: '男5舍', availability: ['週三第A節','週五第5節'], shared: ['桌遊','咖啡'], },
    { id: 'p13', nickname: '阿珊', avatar: '🐯', major: '企業管理學系', year: '大三', interests: ['甜點控','烹飪','貓奴'], personalityTags: ['感性','同理心'], appearanceTags: ['酒窩','簡約風'], mbti: 'ISFJ', zodiac: '處女', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['行銷管理'], clubs: ['動物關懷社'], languages: ['中文','英文'], studentType: '本地生', dorm: '女1舍', availability: ['週四第5節','週六'], shared: ['甜點','寵物'], },
    { id: 'p14', nickname: 'Leo', avatar: '🐵', major: '英美語文學系', year: '大四', interests: ['饒舌嘻哈','健身','咖啡廳'], personalityTags: ['外冷內熱','有幽默感'], appearanceTags: ['有在健身','工裝'], mbti: 'ENTJ', zodiac: '獅子', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['英語口語訓練'], clubs: ['嘻哈文化社'], languages: ['中文','英文'], studentType: '外籍生', dorm: '男9B舍', availability: ['週一第7節','週日'], shared: ['音樂','健身'], },
    { id: 'p15', nickname: '小滿', avatar: '🐨', major: '客家語文暨社會科學學系', year: '大二', interests: ['咖啡廳','旅行','看展覽'], personalityTags: ['慢熟','真誠'], appearanceTags: ['嬌小','休閒'], mbti: 'INFP', zodiac: '雙魚', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['客家文化導論'], clubs: ['國際志工社'], languages: ['中文','客語','英文'], studentType: '本地生', dorm: '女4舍', availability: ['週二第7節','週日'], shared: ['旅行','看展'], },
    { id: 'p16', nickname: '承恩', avatar: '🐯', major: '數學系', year: '大一', interests: ['排球','Switch','無糖茶'], personalityTags: ['理性','好相處'], appearanceTags: ['短髮','運動風'], mbti: 'ISTP', zodiac: '天秤', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['微積分'], clubs: ['排球社'], languages: ['中文'], studentType: '本地生', dorm: '男7舍', availability: ['週三第6節','週六'], shared: ['排球','遊戲'], }
  ],
  requests: [
    { id: 'r1', nickname: '兔小方', avatar: '🐰', major: '英美語文學系・大二', shared: ['英文交流', '咖啡'], status: 'pending', age: '3 分鐘前' },
    { id: 'r2', nickname: '熊大哥', avatar: '🐻', major: '機械工程學系・大三', shared: ['羽球', '運動'], status: 'pending', age: '18 分鐘前' },
    { id: 'r3', nickname: '貓小咪', avatar: '🐱', major: '企業管理學系・大二', shared: ['桌遊', '電影'], status: 'pending', age: '42 分鐘前' }
  ],
  outgoingInvites: [],
  friends: [
    { id: 'f1', nickname: '星星', avatar: '🐥', last: '你平常也會去圖書館讀書嗎？', time: '10:20', unread: 2, messages: [
      { id: 'm1', from: 'them', text: '嗨！很開心認識你！你平常也會去圖書館讀書嗎？', time: '10:08', sentAt: Date.now() - 600000 },
      { id: 'm2', from: 'me', text: '會！我通常週三下午會去，你也會嗎？', time: '10:12', sentAt: Date.now() - 360000 },
      { id: 'm3', from: 'them', text: '會！那我們週三一起去讀書，順便討論一下資料結構的作業？', time: '10:20', sentAt: Date.now() - 120000 }
    ] },
    { id: 'f2', nickname: '風間', avatar: '🐸', last: '資料結構那題我也卡很久…', time: '昨天', unread: 0, messages: [] },
    { id: 'f3', nickname: '小鹿', avatar: '🦌', last: '週末要不要一起打羽球？', time: '週一', unread: 0, messages: [] }
  ],
  activities: [
    { id: 'a1', title: '資料結構期中共讀團', category: '讀書學習', emoji: '📚', date: '5/13（二）19:00－21:30', place: '圖書館 2 樓討論室（校內）', members: 6, limit: 12, host: '小森狐', description: '一起複習重點、練習題目，互相討論！歡迎帶著問題來。', joined: true, joinRequests: [{ id: 'jr-demo', userId: 'p2', nickname: '熊大哥', avatar: '🐻', status: 'pending' }], messages: [], status: 'open', joinMode: '審核加入' },
    { id: 'a2', title: '週五羽球・新手友善', category: '運動健身', emoji: '🏸', date: '5/16（五）18:30－20:30', place: '體育館室內球場（校內）', members: 8, limit: 16, host: '熊大哥', description: '歡迎各程度的同學，一起運動交朋友！', joined: false, status: 'open', joinMode: '自由加入' },
    { id: 'a3', title: '跨文化語言交換', category: '語言交流', emoji: '🌏', date: '5/20（二）19:00－20:30', place: '學生活動中心 301 教室（校內）', members: 5, limit: 10, host: '兔小方', description: '用輕鬆聊天練習語言，認識新朋友。', joined: true, status: 'open', joinMode: '自由加入', joinRequests: [], messages: [
      { id: 'g1', from: 'member', nickname: '兔小方', avatar: '🐰', text: '大家好！很期待這次語言交換～', time: '09:40' },
      { id: 'g2', from: 'me', nickname: '小森狐', avatar: '🦊', text: '我也很期待，最近在練習英文會話！', time: '09:46' }
    ] }
  ],
  filters: { major: '', course: '', club: '', interest: '', language: '', studentType: '' },
  dismissed: [],
  theme: 'forest'
};

const sampleTagProfiles = [
  { interests:['跑咖','動漫','英文對話'], personalityTags:['慢熟','好奇心強','訊息秒回'], appearanceTags:['戴眼鏡','日系穿搭'] },
  { interests:['重訓','羽球','火鍋狂熱'], personalityTags:['人來瘋','靠譜','說走就走'], appearanceTags:['高挑','有在健身','運動風'] },
  { interests:['桌遊','甜點控','看電影'], personalityTags:['選擇障礙','笑點低','語音訊息派'], appearanceTags:['長髮','美式復古'] },
  { interests:['動漫','攝影','日劇'], personalityTags:['好相處','夜貓子','貼圖大師'], appearanceTags:['嬌小','日系穿搭'] },
  { interests:['看小說','看展覽','早午餐'], personalityTags:['細節控','慢熟','傾聽者'], appearanceTags:['戴眼鏡','簡約風'] },
  { interests:['Steam','英雄聯盟','拉麵控'], personalityTags:['幽默','有時候很宅','幹話王'], appearanceTags:['短髮','休閒風'] },
  { interests:['底片相機','咖啡續命','逛市集'], personalityTags:['傾聽者','外冷內熱','感性'], appearanceTags:['長髮','文青風'] },
  { interests:['籃球','看球賽','燒肉'], personalityTags:['隨和','笑點低','自來熟'], appearanceTags:['高挑','運動風'] },
  { interests:['法文','音樂祭','看電影'], personalityTags:['人來瘋','真誠','樂觀'], appearanceTags:['雙眼皮','韓系穿搭'] },
  { interests:['爬山','露營','日本旅遊'], personalityTags:['理性','路癡','計劃通'], appearanceTags:['偏瘦','休閒風'] },
  { interests:['Kpop','手搖飲成癮','跳舞'], personalityTags:['好相處','笑點低','訊息秒回'], appearanceTags:['長髮','街頭潮流'] },
  { interests:['桌遊','密室逃脫','咖啡廳'], personalityTags:['有主見','傾聽者','好奇心強'], appearanceTags:['戴眼鏡','正裝襯衫'] },
  { interests:['烘焙','貓奴','火鍋不加芋頭'], personalityTags:['感性','有同理心','容易感動'], appearanceTags:['酒窩','簡約風'] },
  { interests:['饒舌嘻哈','健身','咖啡續命'], personalityTags:['外冷內熱','幽默','獨立'], appearanceTags:['有在健身','工裝'] },
  { interests:['咖啡廳','獨旅','看展覽'], personalityTags:['慢熟','真誠','佛系'], appearanceTags:['嬌小','休閒風'] },
  { interests:['排球','Switch','無糖茶派'], personalityTags:['理性','好相處','早起困難'], appearanceTags:['短髮','運動風'] }
];
initialState.candidates.forEach((person, index) => {
  const tags = sampleTagProfiles[index % sampleTagProfiles.length];
  const genders = ['女性','男性','非二元','女性','男性','自我描述','女性','男性'];
  const religions = ['無宗教','佛教','基督宗教','道教','無宗教','其他'];
  const cities = ['桃園市','新北市','台北市','台中市','新竹市','台南市','高雄市','宜蘭縣'];
  person.gender = person.gender || genders[index % genders.length];
  person.religion = person.religion || religions[index % religions.length];
  person.city = person.city === '桃園' ? '桃園市' : person.city || cities[index % cities.length];
  person.privacy = { ...person.privacy, gender: person.privacy?.gender || 'verified', mbti: person.privacy?.mbti || 'verified', zodiac: person.privacy?.zodiac || 'verified', religion: person.privacy?.religion || 'verified', city: person.privacy?.city || 'verified' };
  const completeGroups = (definitions, initialTags) => {
    const selections = Object.fromEntries(Object.entries(definitions).map(([category, options], categoryIndex) => {
      const matched = initialTags.filter((value) => options.includes(value));
      return [category, matched.length ? matched : [options[(index * 5 + categoryIndex * 3) % options.length]]];
    }));
    return { selections, values: [...new Set([...initialTags, ...Object.values(selections).flat()])] };
  };
  const interests = completeGroups(interestGroups, tags.interests);
  const personality = completeGroups(personalityGroups, tags.personalityTags);
  const appearance = completeGroups(appearanceGroups, tags.appearanceTags);
  Object.assign(person, {
    interests: interests.values,
    personalityTags: personality.values,
    appearanceTags: appearance.values,
    tagSubcategories: { interests: interests.selections, personalityTags: personality.selections, appearanceTags: appearance.selections },
    featuredTags: [...tags.interests, ...tags.personalityTags, ...tags.appearanceTags].slice(0, 3)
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

export const avatarOptions = ['🦊', '🐱', '🐻', '🐰', '🐼', '🐨', '🦁', '🐯', '🐸', '🐵'];
export const accessoryOptions = ['🧢', '🎩', '👒', '👑', '👓', '🥽', '🎧', '🎀', '🧣', '🌸'];
export const avatarBackgrounds = ['#dce8cc', '#e8ddc9', '#d9e7ee', '#eee0ef', '#f5ded8', '#d8e2d8', '#f3e6b8', '#26332e'];
