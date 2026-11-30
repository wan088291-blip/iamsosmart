const archive = "https://digitalarchive.npm.gov.tw";
const exhibition = "https://theme.npm.edu.tw/exh110/treasures/ch/page-2.html";

export const landscapeWorks = {
  fan: {
    artist: "范宽", title: "《谿山行旅图》", date: "北宋早期 · 年份未详", size: "206.3 × 103.3 厘米", image: "art-fan-kuan.webp", accession: "故画000826", id: 1195,
    credit: "公有领域", source: "https://commons.wikimedia.org/wiki/File:Xsxlt_fankuan.jpg",
    intro: "先在画面右下找到驮队，再抬眼看上方几乎占满视野的主峰。人物的大小让你有了衡量山体的尺度。",
    dateNote: "画幅右下的树丛中有「范宽」名款。现有画款与馆藏编目没有给出可确定的创作年份。",
    details: [
      {name:"远景 · 主峰", x:52, y:26, text:"看主峰的上缘怎样横向展开，再沿偏右的细白瀑布向下。瀑布给高耸的山体添了一条连续的纵向参照。"},
      {name:"中景 · 谷间浅地", x:29, y:68, text:"注意巨峰下缘和前景之间的浅色间隔。前后形体在这里断开，让远山退到较深的位置。"},
      {name:"近景 · 行旅与驮队", x:79, y:91, text:"看标记右侧的浅色路面，找成排的小黑点，那是人和驮畜。辨认出它们以后再看全幅，比较主峰看起来比人物大了多少。"}
    ]
  },
  guo: {
    artist: "郭熙", title: "《早春图》", date: "1072 年", size: "158.3 × 108.1 厘米", image: "art-guo-xi.webp", accession: "故画000053", id: 47,
    credit: "CC0", source: "https://commons.wikimedia.org/wiki/File:宋郭熙早春圖_軸.jpg",
    intro: "从下方粗重的树石出发，经过山腰的浅雾，再接到上方主峰。曲折而断续的边缘让目光有停顿和转向。",
    dateNote: "画上有「壬子年郭熙画」的款识。国立故宫博物院将它系于宋神宗熙宁五年，即 1072 年。",
    details: [
      {name:"远景 · 主峰", x:54, y:26, text:"沿山形弯曲的轮廓往上读，留意哪些笔线连到峰头，哪些消融在更浅的过渡里。"},
      {name:"中景 · 雾带", x:36, y:54, text:"看山形边缘在哪里变淡、断开。再找能沿岸或溪道追踪的浅色位置，比较它们和雾带周围的线索。"},
      {name:"近景 · 松树与山石", x:44, y:75, text:"先找几组伸入画面的树枝，再看树干背后的石块。重叠关系和墨色的变化一起交代前后。"},
      {name:"岸边 · 浅水", x:21, y:84, text:"和山腰的雾带对看。这里的浅色受到岸边石块和横向线条的约束，视线更容易顺着水边移动。"},
      {name:"峰旁 · 留白", x:81, y:32, text:"看大山右侧的开阔处怎样衬出主峰的外缘。把视线从这里往右下带，试着找接住它的下一组山石。"}
    ]
  },
  li: {
    artist: "李唐", title: "《万壑松风图》", date: "1124 年", size: "188.7 × 139.8 厘米", image: "art-li-tang.webp", accession: "故画000896", id: 33,
    credit: "公有领域", source: "https://commons.wikimedia.org/wiki/File:Li_Tang_-_Wind_in_Pines_Among_a_Myriad_Valleys.jpg",
    intro: "先看近处松林占了哪里，再沿松后泉水进入山谷。山峰依然高耸，前方密集的树和溪流把谷地拉近。",
    dateNote: "画上款识写有宣和甲辰年春。国立故宫博物院据此编为 1124 年，其光学研究也支持款识与原画的关系。",
    details: [
      {name:"远景 · 峰峦和石面", x:54, y:30, text:"沿峭壁找方向鲜明的短擦笔。和郭熙主峰的弧线对看，比较石面的折转是怎样显出来的。"},
      {name:"中景 · 泉水入谷", x:64, y:56, text:"找穿过深色山石之间的浅色水道，顺着它向下看。树冠和坡石的遮挡让水道时隐时现。"},
      {name:"近景 · 松林", x:59, y:76, text:"看松冠与背后岩石、浅色水道相叠的边缘。试着在心里移走一排树，看看山谷的深浅还剩下哪些线索。"}
    ]
  }
};

export const landscapeComparisons = {
  1: [["guo",2],["guo",1],["guo",0]],
  2: [["fan",0],["guo",0],["fan",2]],
  3: [["fan"],["guo"],["li"]],
  4: [["fan",0],["fan",1],["fan",2]],
  5: [["guo",3],["guo",1],["guo",4]]
};

export function landscapeLinks(work) {
  return [
    ["到国立故宫博物院看高清原图", `${archive}/Integrate/IIIFViewer?dep=P&id=${work.id}&imageName=`],
    ["查馆藏编目与题款", `${archive}/Collection/Detail/${work.id}?dep=P`],
    ["看馆方三件作品的并读导览", exhibition],
    ["图像来源与许可", work.source]
  ];
}
