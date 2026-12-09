// NCU Course Finder publishes the current semester course catalog as JSON.
// Keep a small local catalog as a fallback for offline use.
const courseFinderDataUrl = 'https://ncucf-data.s3.amazonaws.com/data/dynamic/all.json';

const sampleCourseCatalog = [
  { code: 'DEMO-CSIE-101', title: '資料結構', college: '資訊電機學院', department: '資訊工程學系', group: '資訊電機學院', courseType: 'ELECTIVE', credit: 3, teachers: [], classTimes: [], value: '資料結構' },
  { code: 'DEMO-CSIE-102', title: '程式設計', college: '資訊電機學院', department: '資訊工程學系', group: '資訊電機學院', courseType: 'REQUIRED', credit: 3, teachers: [], classTimes: [], value: '程式設計' },
  { code: 'DEMO-CSIE-203', title: '資料庫系統', college: '資訊電機學院', department: '資訊工程學系', group: '資訊電機學院', courseType: 'ELECTIVE', credit: 3, teachers: [], classTimes: [], value: '資料庫系統' },
  { code: 'DEMO-CSIE-204', title: '計算機概論', college: '資訊電機學院', department: '資訊工程學系', group: '資訊電機學院', courseType: 'REQUIRED', credit: 3, teachers: [], classTimes: [], value: '計算機概論' },
  { code: 'DEMO-ME-201', title: '工程數學', college: '工學院', department: '機械工程學系', group: '工學院', courseType: 'REQUIRED', credit: 3, teachers: [], classTimes: [], value: '工程數學' },
  { code: 'DEMO-ENG-101', title: '英文會話', college: '文學院', department: '英美語文學系', group: '文學院', courseType: 'ELECTIVE', credit: 3, teachers: [], classTimes: [], value: '英文會話' },
  { code: 'DEMO-LS-101', title: '普通生物學', college: '生醫理工學院', department: '生命科學系', group: '生醫理工學院', courseType: 'REQUIRED', credit: 3, teachers: [], classTimes: [], value: '普通生物學' },
  { code: 'DEMO-MATH-101', title: '微積分', college: '理學院', department: '數學系', group: '理學院', courseType: 'REQUIRED', credit: 3, teachers: [], classTimes: [], value: '微積分' },
  { code: 'DEMO-MATH-202', title: '線性代數', college: '理學院', department: '數學系', group: '理學院', courseType: 'ELECTIVE', credit: 3, teachers: [], classTimes: [], value: '線性代數' },
  { code: 'DEMO-PHY-101', title: '普通物理', college: '理學院', department: '物理學系', group: '理學院', courseType: 'REQUIRED', credit: 3, teachers: [], classTimes: [], value: '普通物理' },
  { code: 'DEMO-CHEM-101', title: '普通化學', college: '理學院', department: '化學學系', group: '理學院', courseType: 'REQUIRED', credit: 3, teachers: [], classTimes: [], value: '普通化學' },
  { code: 'DEMO-STAT-201', title: '統計學', college: '管理學院', department: '資訊管理學系', group: '管理學院', courseType: 'REQUIRED', credit: 3, teachers: [], classTimes: [], value: '統計學' },
  { code: 'DEMO-ECON-101', title: '經濟學原理', college: '管理學院', department: '經濟學系', group: '管理學院', courseType: 'REQUIRED', credit: 3, teachers: [], classTimes: [], value: '經濟學原理' },
  { code: 'DEMO-BA-101', title: '管理學', college: '管理學院', department: '企業管理學系', group: '管理學院', courseType: 'REQUIRED', credit: 3, teachers: [], classTimes: [], value: '管理學' },
  { code: 'DEMO-CH-101', title: '大一國文', college: '文學院', department: '中國文學系', group: '文學院', courseType: 'REQUIRED', credit: 3, teachers: [], classTimes: [], value: '大一國文' },
  { code: 'DEMO-EARTH-101', title: '地球科學概論', college: '地球科學學院', department: '地球科學學系', group: '地球科學學院', courseType: 'REQUIRED', credit: 3, teachers: [], classTimes: [], value: '地球科學概論' },
  { code: 'DEMO-ASTRO-101', title: '天文學導論', college: '理學院', department: '物理學系', group: '理學院', courseType: 'ELECTIVE', credit: 3, teachers: [], classTimes: [], value: '天文學導論' },
  { code: 'DEMO-LANG-101', title: '日文（一）', college: '文學院', department: '英美語文學系', group: '文學院', courseType: 'ELECTIVE', credit: 3, teachers: [], classTimes: [], value: '日文（一）' }
];

export let courseCatalog = [...sampleCourseCatalog];
export let courseCatalogUpdatedAt = '';
export let courseCatalogIsLive = false;

function mapCourseFinderData(data) {
  const colleges = new Map((data.colleges || []).map((college) => [college.collegeId, college.collegeName]));
  const departments = new Map((data.departments || []).map((department) => [department.departmentId, department.departmentName]));
  return (data.courses || []).map((course) => {
    const collegeNames = [...new Set((course.collegeIds || []).map((id) => colleges.get(id)).filter(Boolean))];
    const departmentNames = [...new Set((course.departmentIds || []).map((id) => departments.get(id)).filter(Boolean))];
    const specialText = [...collegeNames, ...departmentNames].join(' ');
    const group = /通識/.test(specialText) ? '通識課' : /體育/.test(specialText) ? '體育課' : (collegeNames.find((name) => !/中心|處室/.test(name)) || departmentNames[0] || collegeNames[0] || '其他課程');
    const code = course.classNo || String(course.serialNo || '');
    const title = course.title || '未命名課程';
    return {
      code,
      title,
      value: `${title}｜${code}`,
      college: collegeNames.join('、') || '跨院／校級課程',
      department: departmentNames.join('、') || '未註明系所',
      group,
      courseType: course.courseType || '',
      credit: Number.isFinite(Number(course.credit)) ? Number(course.credit) : null,
      teachers: course.teachers || [],
      classTimes: course.classTimes || []
    };
  });
}

export async function loadCourseCatalog() {
  try {
    const response = await fetch(courseFinderDataUrl, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`課程資料回應 ${response.status}`);
    const data = await response.json();
    const mapped = mapCourseFinderData(data);
    if (!mapped.length) throw new Error('課程清單為空');
    courseCatalog = mapped;
    courseCatalogUpdatedAt = data.LAST_UPDATE_TIME || '';
    courseCatalogIsLive = true;
    window.dispatchEvent(new CustomEvent('coursecatalogchange'));
    return courseCatalog;
  } catch (error) {
    console.warn('無法載入中央大學即時課程清單，改用示範課程。', error);
    return courseCatalog;
  }
}
