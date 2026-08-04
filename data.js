"use strict";

// 01. Core constants and static data
// Keep these browser-global because the project runs by directly opening
// index.html without a bundler or server.
// ============================================================

const SAVE_KEY = "finish-line-2026-save-v1";
const POINTS = [25,18,15,12,10,8,6,4,2,1];
const SPRINT_POINTS = [8,7,6,5,4,3,2,1];
const PLAYER_PERFORMANCE_BASE_OFFSET = -6;
const PLAYER_PERFORMANCE_CAP = 94;
const PLAYER_TRUST_CAP = 96;

// Team, driver, development and calendar data. When this file is eventually
// split, this whole data block should move to data.js first.
const teams = {
  mclaren: {name:"McLaren", zh:"迈凯伦", color:"#ff8700", base:88, speed:90, tyre:88, reliability:82, strategy:79, desc:"高速弯效率出色，双车竞争会带来额外压力。"},
  mercedes:{name:"Mercedes", zh:"梅赛德斯", color:"#35d0ba", base:92, speed:91, tyre:87, reliability:91, strategy:88, desc:"动力与执行稳定，是争冠的标准答案。"},
  ferrari:{name:"Ferrari", zh:"法拉利", color:"#ff3348", base:89, speed:92, tyre:82, reliability:84, strategy:77, desc:"单圈上限极高，但比赛执行需要你的判断。"},
  redbull:{name:"Red Bull Racing", zh:"红牛", color:"#5b74ff", base:85, speed:89, tyre:84, reliability:82, strategy:86, desc:"进攻效率强，赛车窗口相对敏感。"},
  alpine:{name:"Alpine", zh:"Alpine", color:"#ef70c2", base:71, speed:71, tyre:75, reliability:70, strategy:72, desc:"基础较弱，但正确研发能够带来明显跃升。"},
  rb:{name:"Racing Bulls", zh:"Racing Bulls", color:"#79a7ff", base:72, speed:75, tyre:72, reliability:73, strategy:72, desc:"年轻而灵活，适合大胆的发展路线。"},
  haas:{name:"Haas F1 Team", zh:"哈斯", color:"#d7d9dc", base:69, speed:71, tyre:68, reliability:72, strategy:70, desc:"资源有限，每一次升级取舍都很重要。"},
  williams:{name:"Williams", zh:"威廉姆斯", color:"#3b8cff", base:73, speed:77, tyre:70, reliability:74, strategy:72, desc:"直线速度有潜力，长距离需要加强。"},
  audi:{name:"Audi", zh:"奥迪", color:"#d8ff35", base:68, speed:69, tyre:70, reliability:67, strategy:71, desc:"厂队首年，一切都围绕长期项目展开。"},
  aston:{name:"Aston Martin", zh:"阿斯顿·马丁", color:"#22a97a", base:70, speed:72, tyre:71, reliability:69, strategy:72, desc:"技术资源充足，但需要把潜力变成圈速。"},
  cadillac:{name:"Cadillac", zh:"凯迪拉克", color:"#e4b96f", base:65, speed:66, tyre:67, reliability:65, strategy:69, desc:"全新车队，难度最高，也最适合创造奇迹。"}
};

const drivers = [
  {id:"norris",name:"兰多·诺里斯",short:"NOR",num:1,team:"mclaren",rating:91,experience:84,consistency:90},
  {id:"piastri",name:"奥斯卡·皮亚斯特里",short:"PIA",num:81,team:"mclaren",rating:90,experience:79,consistency:88},
  {id:"russell",name:"乔治·拉塞尔",short:"RUS",num:63,team:"mercedes",rating:92,experience:88,consistency:91},
  {id:"antonelli",name:"基米·安东内利",short:"ANT",num:12,team:"mercedes",rating:89,experience:72,consistency:84},
  {id:"leclerc",name:"夏尔·勒克莱尔",short:"LEC",num:16,team:"ferrari",rating:93,experience:89,consistency:89},
  {id:"hamilton",name:"刘易斯·汉密尔顿",short:"HAM",num:44,team:"ferrari",rating:91,experience:99,consistency:92},
  {id:"verstappen",name:"马克斯·维斯塔潘",short:"VER",num:3,team:"redbull",rating:96,experience:95,consistency:95},
  {id:"hadjar",name:"伊萨克·哈贾尔",short:"HAD",num:6,team:"redbull",rating:84,experience:70,consistency:80},
  {id:"gasly",name:"皮埃尔·加斯利",short:"GAS",num:10,team:"alpine",rating:85,experience:87,consistency:84},
  {id:"colapinto",name:"弗朗科·科拉平托",short:"COL",num:43,team:"alpine",rating:80,experience:68,consistency:76},
  {id:"lawson",name:"利亚姆·劳森",short:"LAW",num:30,team:"rb",rating:82,experience:73,consistency:79},
  {id:"lindblad",name:"阿维德·林德布拉德",short:"LIN",num:41,team:"rb",rating:79,experience:62,consistency:73},
  {id:"ocon",name:"埃斯特班·奥康",short:"OCO",num:31,team:"haas",rating:83,experience:89,consistency:83},
  {id:"bearman",name:"奥利弗·贝尔曼",short:"BEA",num:87,team:"haas",rating:84,experience:69,consistency:80},
  {id:"albon",name:"亚历山大·阿尔本",short:"ALB",num:23,team:"williams",rating:85,experience:86,consistency:86},
  {id:"sainz",name:"卡洛斯·塞恩斯",short:"SAI",num:55,team:"williams",rating:88,experience:93,consistency:89},
  {id:"hulkenberg",name:"尼科·霍肯伯格",short:"HUL",num:27,team:"audi",rating:83,experience:95,consistency:86},
  {id:"bortoleto",name:"加布里埃尔·博托莱托",short:"BOR",num:5,team:"audi",rating:80,experience:67,consistency:78},
  {id:"alonso",name:"费尔南多·阿隆索",short:"ALO",num:14,team:"aston",rating:90,experience:99,consistency:92},
  {id:"stroll",name:"兰斯·斯托尔",short:"STR",num:18,team:"aston",rating:78,experience:86,consistency:77},
  {id:"bottas",name:"瓦尔特里·博塔斯",short:"BOT",num:77,team:"cadillac",rating:84,experience:96,consistency:86},
  {id:"perez",name:"塞尔吉奥·佩雷兹",short:"PER",num:11,team:"cadillac",rating:83,experience:96,consistency:82}
];

// Ages at the start of the 2026 season. Runtime ageing lives in the save-file
// override layer; this table is immutable reference data.
const REAL_DRIVER_AGES_2026 = {
  norris:26,piastri:24,russell:28,antonelli:19,leclerc:28,hamilton:41,
  verstappen:28,hadjar:21,gasly:30,colapinto:22,lawson:24,lindblad:18,
  ocon:29,bearman:20,albon:29,sainz:31,hulkenberg:38,bortoleto:21,
  alonso:44,stroll:27,bottas:36,perez:36
};

const customBackgrounds = [
  {id:"karting",name:"卡丁车天才",desc:"单圈速度最突出，但经验和稳定性需要成长。",rating:78,experience:50,consistency:68},
  {id:"f2",name:"F2 冠军",desc:"最均衡的新秀模板，适合第一段自建生涯。",rating:76,experience:60,consistency:72},
  {id:"sim",name:"模拟器车手",desc:"稳定和反馈能力强，速度上限略低。",rating:72,experience:64,consistency:78},
  {id:"sponsor",name:"赞助席位",desc:"开局能力较弱，但更适合从中下游慢慢打上来。",rating:67,experience:54,consistency:66},
  {id:"endurance",name:"耐力赛转型",desc:"经验和稳定性强，排位速度需要补课。",rating:70,experience:72,consistency:76}
];

const development = [
  {kicker:"第一次技术会议",title:"新规时代，从一张白纸开始",text:"风洞和模拟器给出了三个方向。资源只够优先推进其中一个，你的意见将决定赛车的基础性格。",choices:[
    {label:"追求单圈极限",desc:"强化前端响应与高速下压力。",tag:"高上限",effects:{speed:6,reliability:-2,risk:2}},
    {label:"扩大比赛窗口",desc:"让赛车在更多温度和赛道上保持稳定。",tag:"均衡",effects:{tyre:4,reliability:3}},
    {label:"优先长距离",desc:"牺牲一点排位速度，保护轮胎和比赛节奏。",tag:"稳健",effects:{tyre:7,speed:-2,strategy:2}}
  ]},
  {kicker:"冬季测试 · 第二天",title:"模拟器与赛道数据出现偏差",text:"赛车在模拟器里非常稳定，真实赛道上却会在高速入弯时突然失去后轴。测试时间正在减少。",choices:[
    {label:"相信车手反馈",desc:"立刻修改机械平衡，承担进度延期。",tag:"主动修正",effects:{speed:2,trust:3,risk:1}},
    {label:"扩大数据样本",desc:"按原计划继续测试，避免被短期波动误导。",tag:"低风险",effects:{reliability:3,strategy:2}},
    {label:"同时开发两套方案",desc:"保留上限，但会消耗额外资源。",tag:"高成本",effects:{speed:3,tyre:3,risk:2}}
  ]},
  {kicker:"车队内部会议",title:"两台赛车该如何分配资源？",text:"队友希望完整共享设置数据。工程团队认为这有助于研发，但也可能让队友更快地追上你。",choices:[
    {label:"完全共享",desc:"先让整支车队变快。",tag:"团队优先",effects:{trust:5,strategy:3}},
    {label:"共享基础数据",desc:"保留最后的驾驶细节。",tag:"平衡",effects:{speed:2,trust:1}},
    {label:"明确一号车手",desc:"关键升级和策略优先给我。",tag:"高压力",effects:{speed:4,trust:-4,risk:3}}
  ]},
  {kicker:"揭幕战前一周",title:"最终升级包需要签字确认",text:"激进版本可能立即带来速度，也可能在赛季初暴露可靠性问题。保守版本没有惊喜，但能减少意外。",choices:[
    {label:"完整激进套件",desc:"冠军不能等，第一站就全力进攻。",tag:"高风险",effects:{speed:6,reliability:-5,risk:4}},
    {label:"分阶段升级",desc:"先验证核心部件，再逐步释放性能。",tag:"推荐",effects:{speed:3,reliability:2,strategy:2}},
    {label:"可靠性优先",desc:"先保证完赛，再从稳定结果中寻找机会。",tag:"最稳健",effects:{reliability:7,tyre:2,risk:-3}}
  ]}
];

// Current 2026 calendar: 22 Grands Prix. Sprint venues are marked explicitly.
const races = [
  {code:"AUS",country:"MELBOURNE",name:"澳大利亚大奖赛",type:"balanced",title:"揭幕战：最后一次排位尝试",text:"赛道温度正在下降。提前出场能避开交通，但最后出场可能获得更快的赛道。你只有一次决定机会。",choices:[
    {label:"最后时刻出场",desc:"争取最佳赛道条件。",mode:"attack",bonus:7,risk:4,story:"你把压力留到最后一圈，赛车在极限状态下冲过终点线。"},
    {label:"立即完成计时圈",desc:"锁定一个可靠成绩。",mode:"balanced",bonus:3,risk:0,story:"你避开了混乱，用一圈干净的成绩建立赛季基础。"},
    {label:"正赛调校优先",desc:"接受较低发车位，换取长距离。",mode:"tyre",bonus:1,risk:-2,story:"你没有执着于排位，把真正的速度留给了周日。"}
  ]},
  {code:"CHN",country:"SHANGHAI",name:"中国大奖赛",type:"tyre",title:"前轮颗粒化正在扩大",text:"赛道的长弯不断消耗前轮。对手开始提速，你可以跟进，也可以把轮胎留到最后阶段。",choices:[
    {label:"现在回应对手",desc:"守住赛道位置，增加轮胎风险。",mode:"attack",bonus:6,risk:4,story:"你选择立即回应，比赛变成了一场轮胎与意志的较量。"},
    {label:"控制节奏",desc:"把轮胎留在工作窗口内。",mode:"tyre",bonus:5,risk:0,story:"你没有被对手的圈速带走，耐心等待比赛回到自己手中。"},
    {label:"提前进站",desc:"用新胎尝试undercut。",mode:"strategy",bonus:4,risk:2,story:"你把决定权交给维修区，用提前进站改变了比赛顺序。"}
  ],sprint:true},
  {code:"JPN",country:"SUZUKA",name:"日本大奖赛",type:"speed",title:"高速弯里的风向正在改变",text:"蛇形弯的侧风比预报更强。前翼角度可以换来稳定，但会损失直道速度，排位前只剩最后一次调整机会。",choices:[
    {label:"保留低阻力设定",desc:"相信车手控制，守住直道优势。",mode:"attack",bonus:7,risk:5,story:"你保留了锋利的赛车，在高速弯中用方向盘修正每一次侧风。"},
    {label:"增加前翼角度",desc:"提高弯中信心，接受尾速损失。",mode:"balanced",bonus:5,risk:0,story:"赛车不再那么敏感，你用稳定的节奏完成了整个周末。"},
    {label:"优先保护轮胎",desc:"为长距离保留更宽的工作窗口。",mode:"tyre",bonus:3,risk:-2,story:"你没有追逐一圈的极限，而是让赛车在长距离里保持一致。"}
  ]},
  {code:"MIA",country:"MIAMI",name:"迈阿密大奖赛",type:"speed",title:"安全车窗口突然打开",text:"安全车刚好在你经过维修区入口后出动。下一圈进站会损失位置，留在赛道则必须使用旧胎防守。",choices:[
    {label:"下一圈进站",desc:"接受暂时损失，获得新胎。",mode:"strategy",bonus:5,risk:1,story:"你放弃眼前的位置，为比赛最后阶段换来进攻能力。"},
    {label:"留在赛道",desc:"守住位置，承受旧胎压力。",mode:"balanced",bonus:3,risk:2,story:"你选择留在前方，接下来的每一个弯角都必须精准防守。"},
    {label:"反向使用硬胎",desc:"赌比赛不会再次中断。",mode:"attack",bonus:7,risk:6,story:"你采用完全不同的轮胎方案，把比赛推向未知。"}
  ],sprint:true},
  {code:"CAN",country:"MONTREAL",name:"加拿大大奖赛",type:"strategy",title:"冲刺周末遭遇间歇阵雨",text:"赛道一半已经变湿，另一半仍能使用干胎。冲刺赛积分近在眼前，但错误轮胎会让整个周末失去节奏。",choices:[
    {label:"立即换半雨胎",desc:"抢先覆盖降雨，承担干地过热。",mode:"strategy",bonus:7,risk:4,story:"你率先相信雨势会扩大，用轮胎选择抢到了赛道主动权。"},
    {label:"再观察一圈",desc:"等待雷达和对手圈速确认。",mode:"balanced",bonus:5,risk:1,story:"你没有被第一批雨点带走，用更多信息换来更可靠的判断。"},
    {label:"坚持干胎",desc:"押注阵雨很快离开。",mode:"attack",bonus:8,risk:7,story:"你在湿滑赛道上坚持干胎，把每个制动区都变成一次赌博。"}
  ],sprint:true},
  {code:"MON",country:"MONACO",name:"摩纳哥大奖赛",type:"speed",title:"最后一圈，护栏近在咫尺",text:"排位决定大部分比赛结果。你目前暂列第四，赛车还有潜力，但最后一个计时圈不会给任何错误留下空间。",choices:[
    {label:"全力冲击杆位",desc:"贴近护栏，释放全部速度。",mode:"attack",bonus:9,risk:8,story:"你把每一厘米赛道都用到了极限。"},
    {label:"确保第二排",desc:"减少风险，保留争夺领奖台的机会。",mode:"balanced",bonus:4,risk:-1,story:"你完成了一圈克制而精准的排位，赛车完好地回到维修区。"},
    {label:"为正赛保存轮胎",desc:"接受位置，等待比赛事件。",mode:"strategy",bonus:1,risk:-2,story:"你没有在排位孤注一掷，而是把希望交给完整的比赛。"}
  ]},
  {code:"CAT",country:"BARCELONA",name:"巴塞罗那-加泰罗尼亚大奖赛",type:"tyre",title:"长弯正在放大赛车弱点",text:"连续高速弯让左前轮温度持续上升。工程师建议降低前轴负荷，但这会牺牲你最有信心的入弯响应。",choices:[
    {label:"保持激进前轴",desc:"守住单圈速度，管理轮胎峰值。",mode:"attack",bonus:7,risk:5,story:"你保留了敏锐的前轴，用驾驶方式承担轮胎管理压力。"},
    {label:"扩大平衡窗口",desc:"降低峰值，追求稳定长距离。",mode:"tyre",bonus:6,risk:0,story:"赛车不再追求瞬间抓地力，却能在整个赛段维持速度。"},
    {label:"两停主动进攻",desc:"用更多新胎抵消磨损。",mode:"strategy",bonus:5,risk:2,story:"你把轮胎劣势转化成进站节奏，主动创造追击机会。"}
  ]},
  {code:"AUT",country:"SPIELBERG",name:"奥地利大奖赛",type:"speed",title:"赛道界限正在吞掉圈速",text:"最快的一圈因赛道界限被删除。你仍有一次机会，但继续使用同样的线路可能再次失去成绩。",choices:[
    {label:"继续压上路肩",desc:"不改变最快线路。",mode:"attack",bonus:8,risk:7,story:"你再次贴着白线完成计时圈，把判罚风险留给终点后的屏幕。"},
    {label:"保留半个车宽",desc:"确保成绩有效。",mode:"balanced",bonus:5,risk:0,story:"你牺牲几百分之一秒，换回一圈确定有效的成绩。"},
    {label:"改用正赛设定",desc:"接受排位损失，改善牵引。",mode:"tyre",bonus:2,risk:-2,story:"你把注意力转向长距离，让赛车在低速弯出口更容易控制。"}
  ]},
  {code:"GBR",country:"SILVERSTONE",name:"英国大奖赛",type:"speed",title:"高速升级包首次投入比赛",text:"新底板在风洞中非常出色，但真实赛道数据仍然有限。车队需要你决定是否使用完整版本。",choices:[
    {label:"使用完整升级",desc:"直接检验性能上限。",mode:"attack",bonus:8,risk:6,story:"你让新套件接受高速弯最直接的检验。"},
    {label:"只使用验证部件",desc:"减少相关性风险。",mode:"balanced",bonus:4,risk:0,story:"你保留可靠部分，让周末维持在可控范围内。"},
    {label:"回到旧规格",desc:"牺牲上限，确保熟悉的驾驶感受。",mode:"reliability",bonus:1,risk:-3,story:"你选择熟悉的赛车，用稳定换取确定性。"}
  ],sprint:true},
  {code:"BEL",country:"SPA",name:"比利时大奖赛",type:"strategy",title:"雨线正在快速穿过赛道",text:"第一计时段已经接近干胎窗口，最后一段仍在下雨。雷达无法给出确定答案，对手开始陆续进站。",choices:[
    {label:"立即换干胎",desc:"抢占交叉点，承担湿滑风险。",mode:"attack",bonus:8,risk:7,story:"你比所有人更早相信抓地力正在回来。"},
    {label:"再等一圈",desc:"观察对手圈速后再决定。",mode:"strategy",bonus:5,risk:1,story:"你等待第一批数据，用判断而不是冲动决定轮胎。"},
    {label:"继续使用半雨胎",desc:"等待下一阵雨。",mode:"reliability",bonus:1,risk:2,story:"你选择相信雷达，但天气没有义务配合任何人。"}
  ]},
  {code:"HUN",country:"BUDAPEST",name:"匈牙利大奖赛",type:"strategy",title:"前车正在压缩你的进站窗口",text:"超车困难的赛道上，你被困在更慢的赛车之后。提前进站可以尝试undercut，但新胎可能在比赛末段衰退。",choices:[
    {label:"立即undercut",desc:"用干净空气争取赛道位置。",mode:"strategy",bonus:7,risk:3,story:"你提前离开车阵，用连续几个排位圈改变了比赛顺序。"},
    {label:"延长第一赛段",desc:"等待轮胎差和安全车机会。",mode:"tyre",bonus:5,risk:1,story:"你忍住了进站冲动，把更好的轮胎留给比赛后半段。"},
    {label:"赛道上强行进攻",desc:"立即解决交通，承担接触风险。",mode:"attack",bonus:8,risk:7,story:"你不再等待策略窗口，在狭窄赛道上直接发起进攻。"}
  ]},
  {code:"NED",country:"ZANDVOORT",name:"荷兰大奖赛",type:"tyre",title:"冲刺赛后轮胎数据互相矛盾",text:"冲刺赛显示软胎速度很快，但长弯负荷让衰退突然加剧。正赛前，车队必须决定是否相信短距离数据。",choices:[
    {label:"沿用冲刺设定",desc:"保留峰值速度和赛道位置。",mode:"attack",bonus:7,risk:5,story:"你相信短距离验证出的速度，准备在轮胎下滑前建立优势。"},
    {label:"转向轮胎保护",desc:"降低峰值，稳定整个赛段。",mode:"tyre",bonus:6,risk:0,story:"你重新平衡赛车，让轮胎在倾斜弯中保持更久。"},
    {label:"尝试反向策略",desc:"避开主流进站窗口。",mode:"strategy",bonus:5,risk:3,story:"你选择不同的轮胎顺序，等待比赛节奏与你相遇。"}
  ],sprint:true},
  {code:"ITA",country:"MONZA",name:"意大利大奖赛",type:"speed",title:"能量部署只够完成一次进攻",text:"你紧跟前车进入最后十圈。工程师确认电量只够一次完整攻击，时机比速度更加重要。",choices:[
    {label:"立即进攻",desc:"趁对手尚未准备完成超车。",mode:"attack",bonus:6,risk:4,story:"你没有等待完美机会，在对手反应之前发起攻击。"},
    {label:"留到最后三圈",desc:"让对手无法再次反击。",mode:"strategy",bonus:7,risk:3,story:"你耐心保存电量，把整场比赛压缩成最后一次进攻。"},
    {label:"保护当前名次",desc:"不让可靠积分变成零分。",mode:"reliability",bonus:2,risk:-3,story:"你把赛车带回终点，拒绝让贪心毁掉整个周末。"}
  ]},
  {code:"MAD",country:"MADRID",name:"西班牙大奖赛",type:"strategy",title:"新赛道没有可靠历史数据",text:"模拟器预测与周五实跑差异明显。继续相信模型能保留理论上限，转向实测数据则更稳妥。",choices:[
    {label:"相信模拟器模型",desc:"追求理论最优设定。",mode:"attack",bonus:8,risk:6,story:"你坚持赛前模型，把新赛道当成一次对工程体系的全面检验。"},
    {label:"以实测数据为准",desc:"降低上限，换取可预测性。",mode:"balanced",bonus:5,risk:0,story:"你让赛车回到真实数据能够解释的范围，稳定完成首次挑战。"},
    {label:"扩大策略弹性",desc:"牺牲排位，保留更多轮胎方案。",mode:"strategy",bonus:6,risk:2,story:"你没有押注唯一答案，而是为正赛准备了更多变化空间。"}
  ]},
  {code:"AZE",country:"BAKU",name:"阿塞拜疆大奖赛",type:"speed",title:"尾翼选择决定攻防主动权",text:"低下压力能在超长直道上进攻，却会让城堡区更难控制。对手的设定仍然未知。",choices:[
    {label:"极低下压力",desc:"最大化直道速度。",mode:"attack",bonus:8,risk:7,story:"你让赛车在直道上接近极限，也接受了狭窄弯区的不稳定。"},
    {label:"中等下压力",desc:"兼顾直道与弯区信心。",mode:"balanced",bonus:5,risk:1,story:"赛车没有单一领域的绝对优势，却在整圈保持可控。"},
    {label:"高下压力保轮胎",desc:"放弃尾速，等待比赛变化。",mode:"tyre",bonus:3,risk:-1,story:"你用弯中稳定保护轮胎，把超车机会交给策略和安全车。"}
  ]},
  {code:"SGP",country:"SINGAPORE",name:"新加坡大奖赛",type:"tyre",title:"刹车温度已经接近极限",text:"高温和低速让刹车持续过热。放慢节奏能够完赛，但可能失去对身后赛车的防守主动权。",choices:[
    {label:"继续保持压力",desc:"维持圈速，承担机械风险。",mode:"attack",bonus:7,risk:7,story:"你拒绝让高温决定比赛，继续把赛车推向极限。"},
    {label:"分阶段冷却",desc:"在安全位置管理温度。",mode:"balanced",bonus:4,risk:0,story:"你在攻防之间寻找冷却窗口，让赛车活到最后。"},
    {label:"提前收油滑行",desc:"优先确保完赛。",mode:"reliability",bonus:1,risk:-4,story:"你牺牲圈速保护赛车，把长期目标放在一场攻防之前。"}
  ],sprint:true},
  {code:"USA",country:"AUSTIN",name:"美国大奖赛",type:"balanced",title:"高速风向变化打乱赛车平衡",text:"赛车后轴在高速弯中不够稳定。排位前只剩一次调整机会，激进修改可能解决问题，也可能让整个周末失去方向。",choices:[
    {label:"大幅修改设置",desc:"追求更高上限。",mode:"attack",bonus:8,risk:6,story:"你用极少的数据做出重大改变，整个周末因此重新洗牌。"},
    {label:"微调机械平衡",desc:"保留已知基础。",mode:"balanced",bonus:5,risk:0,story:"你只修正最明显的问题，让赛车保持可预测。"},
    {label:"长距离表现优先",desc:"接受排位损失，改善正赛轮胎。",mode:"tyre",bonus:3,risk:-2,story:"你没有为单圈成绩牺牲正赛，把资源留给更高分值的周日。"}
  ]},
  {code:"MEX",country:"MEXICO CITY",name:"墨西哥城大奖赛",type:"reliability",title:"高海拔让冷却系统接近极限",text:"稀薄空气同时影响下压力和散热。继续使用封闭车身能保持气动效率，但动力单元温度正在上升。",choices:[
    {label:"保持封闭车身",desc:"守住气动效率，承担过热风险。",mode:"attack",bonus:7,risk:6,story:"你保留了更快的车身方案，让每一圈都在温度警报边缘运行。"},
    {label:"打开冷却出口",desc:"损失速度，确保动力单元安全。",mode:"reliability",bonus:4,risk:-3,story:"你接受额外阻力，把稳定完赛放在峰值速度之前。"},
    {label:"间歇抬升滑行",desc:"在比赛中动态控制温度。",mode:"balanced",bonus:5,risk:1,story:"你在关键区域保留速度，并在安全位置主动管理温度。"}
  ]},
  {code:"BRA",country:"SAO PAULO",name:"圣保罗大奖赛",type:"strategy",title:"天气雷达只给出五分钟窗口",text:"雨云正在接近因特拉格斯。提前换胎可能白白损失时间，晚一圈又可能在湿滑赛道上无法回到维修区。",choices:[
    {label:"提前覆盖降雨",desc:"先换半雨胎等待雨势。",mode:"strategy",bonus:7,risk:4,story:"你比雨更早完成决定，等待赛道条件证明这次判断。"},
    {label:"看到雨再进站",desc:"减少错误轮胎的时间。",mode:"balanced",bonus:5,risk:1,story:"你把判断推迟到抓地力真正下降的那一刻。"},
    {label:"留在干胎上赌博",desc:"押注雨云擦过赛道。",mode:"attack",bonus:9,risk:8,story:"你拒绝跟随车阵进站，在逐渐变暗的天空下继续使用干胎。"}
  ]},
  {code:"LVG",country:"LAS VEGAS",name:"拉斯维加斯大奖赛",type:"tyre",title:"低温让轮胎始终无法进入窗口",text:"夜间低温让前轮缺乏抓地力。更激进的暖胎圈能改善起步，却会提高锁死和爆胎风险。",choices:[
    {label:"激进暖胎",desc:"尽快获得抓地力。",mode:"attack",bonus:8,risk:6,story:"你在安全车线前反复加载轮胎，让起步圈立即进入攻击状态。"},
    {label:"渐进建立温度",desc:"接受前几圈防守。",mode:"tyre",bonus:5,risk:0,story:"你耐心建立温度，没有让寒冷赛道诱发不必要的错误。"},
    {label:"降低胎压赌博",desc:"扩大接地面积，承担结构风险。",mode:"strategy",bonus:7,risk:7,story:"你选择更极端的胎压窗口，把速度与可靠性绑在一起。"}
  ]},
  {code:"QAT",country:"LUSAIL",name:"卡塔尔大奖赛",type:"tyre",title:"高速连续弯正在累积轮胎负荷",text:"轮胎侧壁承受的能量高于模拟值。维持一停可以保住赛道位置，增加进站则能降低结构风险。",choices:[
    {label:"坚持一停",desc:"守住赛道位置，管理轮胎寿命。",mode:"tyre",bonus:7,risk:5,story:"你坚持原定计划，把轮胎寿命管理到每一个弯角。"},
    {label:"主动增加一停",desc:"用新胎降低风险并追击。",mode:"strategy",bonus:6,risk:1,story:"你放弃眼前位置，用更安全的新胎重新追赶。"},
    {label:"降低高速弯速度",desc:"优先确保赛车和轮胎完好。",mode:"reliability",bonus:3,risk:-3,story:"你在最高负荷区主动留出余量，确保把赛车带到收官战。"}
  ]},
  {code:"UAE",country:"ABU DHABI",name:"阿布扎比大奖赛",type:"balanced",title:"最后一站：冠军只差最后一个决定",text:"积分榜已经没有退路。工程师给出三种方案：主动进攻、控制对手，或者用完全不同的策略制造最后一次机会。",choices:[
    {label:"主动争胜",desc:"不把命运交给积分计算。",mode:"attack",bonus:9,risk:7,story:"你把整个赛季的压力变成速度，主动追逐最后一场胜利。"},
    {label:"控制主要对手",desc:"根据实时积分管理比赛。",mode:"balanced",bonus:6,risk:0,story:"你没有被最后一站的气氛带走，只关注真正决定冠军的人。"},
    {label:"反向策略",desc:"主动制造轮胎差异。",mode:"strategy",bonus:8,risk:6,story:"你拒绝复制对手，把冠军押在另一条比赛路线。"}
  ]}
];

const RACE_SCENARIO_VARIANTS = {
  speed: [
    r => ({title:`${r.name}：低下压力窗口正在收窄`,text:"直道速度能带来超车机会，但高速弯和刹车区的稳定性开始变差。工程师要求你在排位前决定是否继续追求极速。",choices:[
      {label:"继续降低阻力",desc:"把直道速度推到极限。",mode:"attack",bonus:8,risk:6,story:"你保留了最锋利的空气动力设定，在直道末端发起决定性进攻。"},
      {label:"回到中性设定",desc:"保留速度，同时减少失误窗口。",mode:"balanced",bonus:5,risk:0,story:"你让赛车回到更稳定的平衡点，用完整周末而不是单圈豪赌拿分。"},
      {label:"牺牲尾速保护轮胎",desc:"让正赛后段更有余地。",mode:"tyre",bonus:3,risk:-2,story:"你放弃部分极速，把赛车调成更适合长距离追击的状态。"}
    ]}),
    r => ({title:`${r.name}：最后一次 DRS 进攻机会`,text:"你被困在前车一秒之内，电量和轮胎都只够支撑一次完整进攻。时机选择会决定本站结果。",choices:[
      {label:"立刻发起进攻",desc:"趁对手尚未调整防守线路。",mode:"attack",bonus:7,risk:5,story:"你没有等待完美机会，而是在对手反应前把赛车塞进内线。"},
      {label:"再蓄电两圈",desc:"用更完整的能量部署换取成功率。",mode:"strategy",bonus:6,risk:2,story:"你把攻击压缩到最合适的窗口，用电量差完成关键一击。"},
      {label:"守住当前积分",desc:"避免接触和赛道界限处罚。",mode:"reliability",bonus:2,risk:-3,story:"你拒绝把稳定积分变成零分，把赛车完整带回终点。"}
    ]})
  ],
  tyre: [
    r => ({title:`${r.name}：轮胎窗口比预期更窄`,text:"长距离数据开始恶化，前后轮温差让赛车平衡不断漂移。车队需要在速度和保护之间做取舍。",choices:[
      {label:"维持高压节奏",desc:"趁轮胎还在窗口内扩大优势。",mode:"attack",bonus:7,risk:5,story:"你把轮胎最好的阶段全部转化成圈速，试图在衰退前拉开差距。"},
      {label:"提前进入管理模式",desc:"牺牲短期速度，保护比赛后段。",mode:"tyre",bonus:6,risk:0,story:"你把每一次出弯都处理得更克制，让轮胎寿命覆盖完整赛段。"},
      {label:"改用进站策略解决",desc:"用新胎抵消衰退。",mode:"strategy",bonus:5,risk:2,story:"你把问题交给维修区，用节奏变化重新打开比赛。"}
    ]}),
    r => ({title:`${r.name}：安全车打乱轮胎计划`,text:"安全车让大部分对手获得免费进站机会。你可以跟进换胎，也可以留在赛道上争取位置。",choices:[
      {label:"立即跟进换胎",desc:"避免被新胎车群吞没。",mode:"strategy",bonus:6,risk:2,story:"你跟随车群完成进站，把比赛重置成最后阶段的冲刺。"},
      {label:"留在赛道守位置",desc:"赌旧胎仍能坚持到终点。",mode:"tyre",bonus:5,risk:4,story:"你选择赛道位置优先，接下来每一次防守都必须干净。"},
      {label:"换硬胎跑到底",desc:"放弃峰值速度，换取确定性。",mode:"reliability",bonus:3,risk:-2,story:"你选择最稳妥的轮胎方案，把变数压到最低。"}
    ]})
  ],
  strategy: [
    r => ({title:`${r.name}：对手率先打开进站窗口`,text:"积分榜主要对手提前进站，维修区墙正在等待你的决定。覆盖能降低风险，反向策略则可能带来更高回报。",choices:[
      {label:"立即覆盖对手",desc:"减少被 undercut 的风险。",mode:"balanced",bonus:5,risk:0,story:"你没有让对手获得干净空气优势，稳稳守住直接对比。"},
      {label:"延长当前赛段",desc:"等待安全车或后段轮胎优势。",mode:"strategy",bonus:7,risk:4,story:"你把比赛拉向更长的博弈，等待局势给出回报。"},
      {label:"强行赛道进攻",desc:"用位置优势摆脱策略被动。",mode:"attack",bonus:8,risk:7,story:"你不再等待维修区答案，而是在赛道上直接解决问题。"}
    ]}),
    r => ({title:`${r.name}：天气预报出现分歧`,text:"雷达和赛道实感给出不同答案。一个小窗口可能带来巨大收益，也可能让整场比赛失去节奏。",choices:[
      {label:"相信雷达提前进站",desc:"抢在天气变化前完成准备。",mode:"strategy",bonus:8,risk:6,story:"你比雨线更早行动，把不确定性变成主动权。"},
      {label:"等待赛道确认",desc:"用真实抓地力变化做判断。",mode:"balanced",bonus:5,risk:1,story:"你把决定推迟到信息更完整的时刻，避免被假警报带走。"},
      {label:"坚持原计划",desc:"让对手先承担错误成本。",mode:"reliability",bonus:3,risk:-1,story:"你没有被天气噪音扰乱，继续执行可控的比赛计划。"}
    ]})
  ],
  reliability: [
    r => ({title:`${r.name}：赛车温度持续报警`,text:"动力单元和刹车温度都接近上限。继续进攻可能保住名次，但任何过热都会毁掉整个周末。",choices:[
      {label:"继续全力防守",desc:"守住位置，承受机械风险。",mode:"attack",bonus:7,risk:6,story:"你让赛车继续贴着警戒线运行，用风险换取赛道位置。"},
      {label:"主动打开冷却窗口",desc:"损失圈速，保证完赛。",mode:"reliability",bonus:5,risk:-3,story:"你接受短期损失，让赛车从危险温度里退出来。"},
      {label:"分段管理温度",desc:"在安全区域释放速度。",mode:"balanced",bonus:5,risk:1,story:"你只在关键弯和长直道释放性能，其余时间主动保护赛车。"}
    ]}),
    r => ({title:`${r.name}：振动数据突然升高`,text:"工程师发现后轴振动超过预期。换节奏能降低风险，但可能让身后的赛车进入攻击距离。",choices:[
      {label:"无视振动继续推进",desc:"保住当前节奏和位置。",mode:"attack",bonus:8,risk:7,story:"你选择相信赛车还能承受，把每一圈都跑在风险边缘。"},
      {label:"避开路肩和高负荷线",desc:"保护赛车结构。",mode:"reliability",bonus:4,risk:-4,story:"你主动改变线路，牺牲一点速度换取可靠完赛。"},
      {label:"调整策略减少缠斗",desc:"通过进站窗口避开交通。",mode:"strategy",bonus:6,risk:2,story:"你用策略把赛车带离乱流和路肩区，减少继续恶化的机会。"}
    ]})
  ],
  balanced: [
    r => ({title:`${r.name}：赛车平衡只差最后一步`,text:"长距离和单圈数据都不差，但没有任何一项足够突出。工程师希望你决定本站的主要方向。",choices:[
      {label:"押注单圈速度",desc:"提升排位上限，增加正赛风险。",mode:"attack",bonus:7,risk:5,story:"你把赛车调向更敏锐的前端，准备用排位位置打开周末。"},
      {label:"保持均衡窗口",desc:"让赛车在更多情况下可控。",mode:"balanced",bonus:6,risk:0,story:"你没有追逐极端设定，而是让赛车在整个周末保持稳定。"},
      {label:"转向长距离保护",desc:"牺牲一点爆发力，等待比赛回报。",mode:"tyre",bonus:4,risk:-2,story:"你把注意力放到正赛后段，让轮胎成为真正的优势。"}
    ]}),
    r => ({title:`${r.name}：队友数据给出相反方向`,text:"队友的设置在第一段更快，你的设置在长距离更稳定。车队只能优先推进其中一条路线。",choices:[
      {label:"采用队友激进方向",desc:"追求更高上限。",mode:"attack",bonus:7,risk:4,story:"你接受更敏感的赛车，用驾驶修正换取速度上限。"},
      {label:"保留自己的基准",desc:"相信长距离反馈。",mode:"balanced",bonus:5,risk:0,story:"你坚持更熟悉的赛车平衡，让比赛执行保持清晰。"},
      {label:"混合两套设定",desc:"增加复杂度，换取策略弹性。",mode:"strategy",bonus:6,risk:3,story:"你让工程团队合并两套数据，得到一台更难调校但选择更多的赛车。"}
    ]})
  ]
};

function buildRaceScenarios(r){
  if(Array.isArray(r.scenarios)&&r.scenarios.length)return r.scenarios;
  const original={title:r.title,text:r.text,choices:r.choices};
  const variants=RACE_SCENARIO_VARIANTS[r.type]||RACE_SCENARIO_VARIANTS.balanced;
  r.scenarios=[original,...variants.slice(0,2).map(create=>create(r))];
  return r.scenarios;
}
function raceScenarioIndex(r,raceIndex=state?.raceIndex||0){
  const scenarios=buildRaceScenarios(r);
  const season=state?.seasonYear||2026;
  const seed=state?.seed||0;
  return Math.abs((seed>>>0)+season*31+raceIndex*17)%scenarios.length;
}
function raceScenario(r,raceIndex=state?.raceIndex||0){
  const scenarios=buildRaceScenarios(r);
  return scenarios[raceScenarioIndex(r,raceIndex)]||scenarios[0];
}
