export const initialState = {
  session: null,
  activeView: 'explore',
  profile: {
    nickname: '小森狐', major: '資訊工程學系', year: '大二', intro: '喜歡程式設計、羽球與咖啡，想在校園認識更多有趣的朋友！',
    age: '', gender: '', region: '', studentType: '本地生', courses: ['資料結構', '程式設計'], dorm: '', clubs: ['奇幻桌遊社 Fantasy Board Game'], availability: ['週三第5節','週三第6節','週三第7節','週三第8節','週五第A節','週五第B節','週五第C節','週五第D節'], mbti: '', zodiac: '',
    interests: ['資料結構', '羽球', '桌遊', '咖啡'], languages: ['中文', '英文'], personalityTags: [], appearanceTags: [], bloodType: '', religion: '', education: '', workField: '', city: '', hometown: '',
    avatar: '🦊', accessory: '🧣', avatarBg: '#dce8cc', theme: 'forest', paused: false,
    privacy: { major: 'verified', year: 'verified', intro: 'friends', interests: 'verified', languages: 'verified', personalityTags: 'verified', appearanceTags: 'hidden', age: 'hidden', gender: 'hidden', region: 'hidden', studentType: 'verified', courses: 'verified', dorm: 'hidden', clubs: 'verified', availability: 'hidden', mbti: 'hidden', zodiac: 'hidden', bloodType: 'hidden', religion: 'hidden', education: 'hidden', workField: 'hidden', city: 'hidden', hometown: 'hidden' }
  },
  candidates: [
    { id: 'p1', nickname: '兔小方', avatar: '🐰', major: '英美語文學系', year: '大二', interests: ['學語言','咖啡廳','動漫'], personalityTags: ['慢熟','傾聽者'], appearanceTags: ['戴眼鏡','簡約風'], mbti: 'INFP', zodiac: '雙魚', bloodType: '', religion: '', education: '大學', workField: '', city: '桃園', hometown: '', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified',education:'verified',city:'verified' }, courses: ['英文會話'], clubs: ['國際親善大使 NCU Student Ambassador'], languages: ['中文', '英文'], studentType: '外籍生', dorm: '國際學舍', availability: ['週三第A節','週三第B節','週三第C節','週三第D節'], shared: ['英文交流', '咖啡'], intro: '喜歡學語言，也想認識不同科系的朋友。' },
    { id: 'p2', nickname: '熊大哥', avatar: '🐻', major: '機械工程學系', year: '大三', interests: ['重訓','羽球','爬山'], personalityTags: ['隨和','人來瘋'], appearanceTags: ['有在健身','運動風'], mbti: 'ESTP', zodiac: '獅子', bloodType: '', religion: '', education: '大學', workField: '', city: '', hometown: '', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified',education:'verified' }, courses: ['工程數學'], clubs: ['登山社 NCU Mountaineering Club'], languages: ['中文'], studentType: '本地生', dorm: '男9A舍', availability: ['週五第A節','週五第B節','週五第C節','週五第D節'], shared: ['羽球', '運動'], intro: '球場新手，歡迎一起練習！' },
    { id: 'p3', nickname: '貓小咪', avatar: '🐱', major: '企業管理學系', year: '大二', interests: ['桌遊','看電影','咖啡廳'], personalityTags: ['笑點低','選擇障礙'], appearanceTags: ['長髮','文青風'], mbti: 'ENFP', zodiac: '天秤', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['資料結構'], clubs: ['奇幻桌遊社 Fantasy Board Game'], languages: ['中文', '英文'], studentType: '本地生', dorm: '女3舍', availability: ['週三第5節','週三第6節','週三第7節','週三第8節'], shared: ['桌遊', '咖啡'], intro: '週末常在桌遊店出沒。' },
    { id: 'p4', nickname: '小黃點', avatar: '🐥', major: '生命科學系', year: '大一', interests: ['動漫','攝影','日劇'], personalityTags: ['好相處','夜貓子'], appearanceTags: ['嬌小','日系穿搭'], mbti: 'ISFP', zodiac: '雙子', privacy: { interests:'verified',personalityTags:'verified',appearanceTags:'verified',mbti:'verified',zodiac:'verified' }, courses: ['普通生物學'], clubs: ['動畫社 NCUACG'], languages: ['中文', '日文'], studentType: '外籍生', dorm: '外宿', availability: ['週二第5節','週二第6節','週二第7節','週二第8節'], shared: ['動漫'], intro: '喜歡探索校園裡的小角落。' }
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
