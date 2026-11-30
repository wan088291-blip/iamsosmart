const chauvet = ["法国文化部 · 肖维岩洞马群板","https://archeologie.culture.gouv.fr/chauvet/en/panel-horses","打开马嘴细节与全壁，比较一条轮廓离开岩壁后会丢掉什么。"];
const blombos = ["卑尔根大学 · 布隆博斯考古遗址","https://www.uib.no/en/research/research-centres/centre-for-early-sapiens-behaviour-sapience/the-sites","找到赭石刻线和绘画线迹的资料，对照两种痕迹怎样形成。"];
const narmer = ["埃及旅游与文物部 · 纳尔迈调色板","https://egymonuments.gov.eg/collections/narmer-palette-1/","从国王和随从的相对高度入手，再读馆方对合一叙事的解释。"];
const cave = ["敦煌研究院 · 莫高窟第 285 窟","https://www.e-dunhuang.com/cave/10.0001/0001.0001.0285","进入全景后转向南壁与窟顶，逐个找叙事层和观看高度。"];
const sinai = ["盖蒂博物馆 · 西奈圣像的展示与礼仪","https://www.getty.edu/news/hallowed-ground-getty-center-religion-icons-sinai/","比较有铰链的三联画与教堂里的圣像，想一想两者的观看距离。"];
const ding = ["史密森尼 · 兽面纹方彝","https://3d.si.edu/object/3d/ritual-wine-container-fangyi-maskstaotie-serpents-and-birds:d8c62f94-4ebc-11ea-b77f-2e728ce88125","旋转看同类礼器的盖、脊和转角，并查馆藏尺寸与铭文。"];
const palace = ["故宫博物院 · 数字多宝阁","https://www.dpm.org.cn/shuziduobaoge.html","进入铜器分类，找牺尊，比较盖、开口与沿器身延展的纹样。"];
const spring = ["国立故宫博物院 · 《早春图》","https://digitalarchive.npm.gov.tw/opendata/Pub/Detail/47?dep=P&mode=full","用馆藏图定位浅地、近树和主峰，再查看作品尺寸及题跋。"];
const fan = ["国立故宫博物院 · 《谿山行旅图》","https://digitalarchive.npm.gov.tw/Collection/Detail?dep=P&id=1195","打开 IIIF 或切换局部图，比一比范宽与郭熙如何用旅人、近石和主峰交代尺度。"];
const holbein = ["英国国家美术馆 · 《使节》","https://www.nationalgallery.org.uk/paintings/hans-holbein-the-younger-the-ambassadors","在大图对照两层架子、手边物和脚下变形的骷髅。"];
const tuke = ["美国国家美术馆 · 小汉斯·霍尔拜因《布赖恩·图克爵士》","https://www.nga.gov/artworks/72-sir-brian-tuke","用馆方大图比较毛皮、金属、手套和纸张边缘的画法。"];
const night = ["荷兰国立博物馆 · 《夜巡》超高清研究","https://www.rijksmuseum.nl/en/stories/operation-night-watch/story/ultra-high-resolution-photo","从整画放大至明亮衣袖旁的边界，尝试把颜料表面与构图分开描述。"];
const wave = ["大都会艺术博物馆 · 北斋版画","https://www.metmuseum.org/art/collection/search/56353","看原作尺寸、系列和高清细部；比较船、富士和巨浪的尺度。"];
const wavePrint = ["大都会艺术博物馆 · 《神奈川冲浪里》如何印制","https://www.metmuseum.org/ja/essays/hokusai-great-wave","查看研究人员怎样用不同印本和局部检测解释蓝色层。"];
const olympia = ["奥赛博物馆 · 马奈《奥林匹亚》","https://www.musee-orsay.fr/en/artworks/olympia-712","同时找两位人物的视线、花束和暗处边界，再看馆方释读。"];
const monet = ["大都会艺术博物馆 · 莫奈《蛙塘》","https://www.metmuseum.org/art/collection/search/437135","从岸边到近水看笔划的方向、粗细与间隔。"];
const bridge = ["美国国家美术馆 · 莫奈《日本桥》","https://www.nga.gov/artworks/74796-japanese-footbridge","把后期水池里的倒影与《蛙塘》的水纹相比较，找笔划方向如何变化。"];
const kandinsky = ["古根海姆博物馆 · 康定斯基《构成第八号》","https://www.guggenheim.org/teaching-materials/selections-from-the-permanent-collection/vasily-kandinsky-1866-1944-composition-8-komposition-8","先找最大圆和斜线，遮住一个角再看平衡是否改变。"];
const wu = ["香港艺术馆 · 吴冠中绘画与个人档案","https://hk.art.museum/sc/web/ma/collections/wu-guanzhongs-paintings-and-personal-archives.html","找《双燕》，区分白墙、黑瓦几何关系与写生和创作的背景。"];
const duchamp = ["费城艺术博物馆 · 杜尚《泉》","https://www.philamuseum.org/objects/92488","看馆藏条目的制作年代和版本说明，再回头区别原件与后来的版本。"];
const paik = ["史密森尼美国艺术博物馆 · 白南准《电子高速公路》","https://americanart.si.edu/artwork/electronic-superhighway-continental-us-alaska-hawaii-71478","对照展厅图与作品说明，留意霓虹州界和持续变化的影像是两种线索。"];
const unsupervised = ["纽约现代艺术博物馆 · 《无监督》","https://www.moma.org/calendar/exhibitions/5535","查看现场安装照和创作者说明，区别运行过程、当时的展示与截图。"];
const qi = ["大都会艺术博物馆 · 齐白石《虾柳图》","https://www.metmuseum.org/art/collection/search/49648","放大对比两只虾的触须方向、躯干墨阶和留空差异。"];
const xu = ["大都会艺术博物馆 · 徐悲鸿《食草马》","https://www.metmuseum.org/art/collection/search/49637","沿头颈、肩背和支撑腿追踪低头后的重心。"];
const lin = ["大都会艺术博物馆 · 林风眠《两位修女》","https://www.metmuseum.org/art/collection/search/49736","从脸部轮廓、衣服外边和内部纹样找三个不同作用。"];

const fangyiPhoto={kind:"archive",key:"art-fangyi-photo.webp",title:"兽面纹方彝 · 馆藏实物照片",alt:"带坡形盖的方形青铜礼器，正脸有对称纹样及突出的棱脊。",caption:"从盖的坡面看到侧面。留意中央和四角突出的棱脊怎样断开和重复纹样。",credit:"史密森尼美国国家亚洲艺术博物馆 · F1930.54a-b · CC0"};
const tukePhoto={kind:"archive",key:"art-holbein-tuke.webp",title:"《布赖恩·图克爵士》· 同一位画家的对照作品",alt:"一位穿黑色毛皮斗篷的男子在桌后，胸前有金链，手边有手套和纸。",caption:"同为小汉斯·霍尔拜因的木板油画。对比毛皮、金链和手套的边缘，用这些差异解释物体为何呈现不同质感。",credit:"美国国家美术馆 · Andrew W. Mellon Collection · 1937.1.65 · 公有领域"};
const bridgePhoto={kind:"archive",key:"art-monet-footbridge.webp",title:"《日本桥》· 莫奈另一时期的水景",alt:"青绿色拱桥横过密林环绕的水池，桥下有倒影与散布的浅色睡莲。",caption:"这是 1899 年的对照作品。《蛙塘》的场景在本节馆方链接。两幅图对照时，分别找岸、反射和水面上的色点。",credit:"美国国家美术馆 · 1992.9.1 · 公有领域"};

// 每个数组按正文小节的顺序编排。外馆链接指向作品或讲解原页。
const sections = {
  "art-01":[[[0,14,15],chauvet],[[2,3,4],chauvet,"relief"],[[6,7],chauvet,"relief"],[[8,9,10],blombos,"relief"],[[11,12,13],narmer,"relief"],[[fangyiPhoto,14,15,16],ding,"fangyi"],[[fangyiPhoto,14,17,18],ding,"fangyi"],[[18,19,0],palace]],
  "art-02":[[[0,2],cave,"cave"],[[0,1,3,4],cave,"cave"],[[5,6,7,8],cave,"cave"],[[9,10,11,12],sinai,"relief"],[[14,15,13],cave,"cave"],[[9,15,16],cave,"cave"],[[17,18],cave,"cave"],[[19,16],cave]],
  "art-03":[[[0,1],spring,"landscape","spring-middle"],[[3,2,4,0],fan,"landscape"],[[0,5,7],spring,"landscape","spring-middle"],[[0,8,9],spring,null,"spring-bottom"],[[0,6,10,11,12],spring,"landscape"],[[0,13,14],spring,null,"spring-top"],[[0,15,16,17],spring,"landscape"],[[0,18,19],spring,"landscape"]],
  "art-04":[[[9,0,tukePhoto],holbein],[[1,5,tukePhoto],holbein],[[2,3,4],holbein,"relief"],[[tukePhoto,6,8,15],tuke,"relief","tuke-material"],[[9,10,11,12],night,"lighting","night-center"],[[9,13],night,null,"night-center"],[[9,14,16,17,18],night,"lighting"],[[9,19],night]],
  "art-05":[[[0,2,4,5],wave],[[1,0,2,6,7],wave],[[0,8,9],wavePrint,"print"],[[0,3,12,13],wavePrint,"print"],[[3,0,14,15],wavePrint,"print"],[[16,17,0],wavePrint],[[0,9,10,18],wavePrint,"print"],[[3,0,19],wavePrint],[[0,3,20],wave]],
  "art-06":[[[0,1,2,10],olympia],[[1,2,0],olympia],[[3,4,5,6,8],olympia],[[6,7,8],olympia],[[bridgePhoto,11,12,13],monet,null,"monet-water"],[[11,14,16,bridgePhoto],monet],[[10,15,17],monet],[[18,19,10,bridgePhoto],monet]],
  "art-07":[[[0,1,2],kandinsky],[[1,3,4],kandinsky],[[5,6,12],kandinsky],[[7,8,9],wu],[[7,11,12],wu],[[10,13,14],wu],[[15,16,17],wu],[[17,18,19],kandinsky]],
  "art-08":[[[0,14],duchamp,"fangyi"],[[1,2,3],duchamp],[[3,4,5],duchamp],[[6,7,8],paik,"gallery"],[[8,9,10,15],paik,"gallery"],[[11,12,13],unsupervised,"gallery"],[[16,17,15],unsupervised,"gallery"],[[18,19,0],unsupervised]],
  "art-09":[[[0,14],qi],[[1,15,16],qi],[[2,3,4,5],qi],[[6,7,8],xu],[[9,10,11],lin],[[14,12,13],lin],[[17,18,8],xu],[[19,15],qi]],
  "art-10":[[[0,1,2],spring,"gallery"],[[0,5,6,7],spring,"landscape","spring-middle"],[[1,8,9,10],wave,"print"],[[2,11,12,15],night,"lighting","night-center"],[[2,0,13],night],[[0,1,2,14],night,"gallery"],[[16,17,18,0],spring,"gallery"],[[19,4,3],wave,"gallery"]]
};

export function artEvidence(id, index) {
  const [figures, reference, model, detail] = sections[id]?.[index] ?? [[]];
  return {figures, reference, model, detail,
    extra: id==="art-01" && index===5 ? palace : id==="art-06" && index===4 ? bridge : null};
}
