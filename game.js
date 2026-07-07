"use strict";

// ============================================================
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

// ============================================================
// 02. Runtime state, utilities and persistence
// Owns state shape, save migrations, seeded randomness and tiny DOM helpers.
// ============================================================

let state = null;
let pendingAction = null;
let customDraft = null;
const $ = id => document.getElementById(id);

function clamp(n,min,max){return Math.max(min,Math.min(max,n));}
function random(){
  state.seed = (state.seed * 1664525 + 1013904223) >>> 0;
  return state.seed / 4294967296;
}
function allDrivers(){return state?.customDriver?[...drivers,state.customDriver]:drivers;}
function realDrivers(){return drivers;}
function driver(id){return allDrivers().find(d=>d.id===id)||drivers.find(d=>d.id===id);}
function racingDrivers(){return allDrivers().filter(d=>rosterTeam(d.id));}
function baseDriverTeams(){
  const map=Object.fromEntries(drivers.map(d=>[d.id,d.team]));
  if(state?.customDriver)map[state.customDriver.id]=state.teamId||state.customDriver.team||null;
  return map;
}
function showView(id){document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id===id));window.scrollTo(0,0);}
function setTheme(teamId){document.documentElement.style.setProperty("--team",teams[teamId]?.color||"#58d3ff");}
const TEAM_PERFORMANCE_KEYS=["base","speed","tyre","reliability","strategy"];
function effectiveTeam(teamId){
  const base=teams[teamId];
  if(!base)return null;
  const form=state?.teamForm?.[teamId]||{};
  const merged={...base,form};
  TEAM_PERFORMANCE_KEYS.forEach(k=>merged[k]=clamp(Math.round((base[k]||0)+(form[k]||0)),k==="base"?55:45,k==="base"?96:99));
  return merged;
}
function playerBaseStats(teamId){
  const t=effectiveTeam(teamId);
  return {
    speed:clamp(t.speed+PLAYER_PERFORMANCE_BASE_OFFSET,45,PLAYER_PERFORMANCE_CAP),
    tyre:clamp(t.tyre+PLAYER_PERFORMANCE_BASE_OFFSET,45,PLAYER_PERFORMANCE_CAP),
    reliability:clamp(t.reliability+PLAYER_PERFORMANCE_BASE_OFFSET,45,PLAYER_PERFORMANCE_CAP),
    strategy:clamp(t.strategy+PLAYER_PERFORMANCE_BASE_OFFSET,45,PLAYER_PERFORMANCE_CAP)
  };
}
function normalizeStatsObject(stats){
  if(!stats)return stats;
  ["speed","tyre","reliability","strategy"].forEach(k=>stats[k]=clamp(Math.round(stats[k]||45),45,PLAYER_PERFORMANCE_CAP));
  stats.trust=clamp(Math.round(stats.trust??72),45,PLAYER_TRUST_CAP);
  stats.risk=clamp(Math.round(stats.risk||0),0,30);
  return stats;
}
function teamFormSummary(teamId){
  const form=state?.teamForm?.[teamId];
  if(!form)return "";
  const parts=TEAM_PERFORMANCE_KEYS.filter(k=>form[k]).map(k=>`${{base:"基础",speed:"速度",tyre:"轮胎",reliability:"可靠",strategy:"策略"}[k]} ${form[k]>0?"+":""}${form[k]}`);
  return parts.length?`${form.note||"年度技术状态变化"}：${parts.join(" · ")}`:(form.note||"");
}
function save(){if(state)localStorage.setItem(SAVE_KEY,JSON.stringify(state));updateContinue();}
function updateContinue(){ $("continueBtn").classList.toggle("hidden",!localStorage.getItem(SAVE_KEY)); }
function migrateState(saved){
  if(!saved)return null;
  if((saved.version||1)<3){
    // Legacy saves used ten races. Preserve their chronological position;
    // newly inserted rounds that already passed are skipped.
    const legacyNextRace=[0,1,2,4,6,9,10,13,16,17,22];
    if(saved.phase==="season")saved.raceIndex=legacyNextRace[clamp(saved.raceIndex||0,0,10)];
    saved.version=3;
  }
  if((saved.version||1)<4){
    const map=baseDriverTeams();
    if(saved.driverId&&saved.teamId)map[saved.driverId]=saved.teamId;
    if(saved.swapDriverId&&saved.originTeam)map[saved.swapDriverId]=saved.originTeam;
    saved.driverTeams=map;
    saved.marketOffers=null;
    saved.currentContract=null;
    saved.version=4;
  }
  if((saved.version||1)<5){
    saved.negotiations=null;
    saved.version=5;
  }
  if((saved.version||1)<6){
    saved.careerMode=saved.careerMode||"real";
    saved.customDriver=saved.customDriver||null;
    saved.version=6;
  }
  if((saved.version||1)<7){
    if(saved.careerMode==="custom"&&saved.customDriver&&(saved.career?.seasons||0)===0){
      ["rating","experience","consistency"].forEach(k=>saved.customDriver[k]=clamp(saved.customDriver[k]||0,0,82));
    }
    saved.version=7;
  }
  if((saved.version||1)<8){
    saved.teamForm=saved.teamForm||{};
    saved.version=8;
  }
  saved.seasonYear=saved.seasonYear||2026;
  saved.career=saved.career||{seasons:0,titles:0,totalWins:0,totalPodiums:0,records:[]};
  saved.career.records=saved.career.records||[];
  saved.lastSeasonReview=saved.lastSeasonReview||null;
  saved.seasonCompletedYear=saved.seasonCompletedYear||null;
  saved.driverTeams=saved.driverTeams||baseDriverTeams();
  saved.marketOffers=saved.marketOffers||null;
  saved.currentContract=saved.currentContract||null;
  saved.negotiations=saved.negotiations||null;
  saved.teamForm=saved.teamForm||{};
  saved.careerMode=saved.careerMode||"real";
  saved.customDriver=saved.customDriver||null;
  if(saved.customDriver){
    saved.customDriver.growthPoints=saved.customDriver.growthPoints||0;
    saved.customDriver.growthLog=saved.customDriver.growthLog||[];
  }
  if(saved.customDriver&&saved.driverTeams)saved.driverTeams[saved.customDriver.id]=saved.teamId||saved.customDriver.team||saved.driverTeams[saved.customDriver.id];
  saved.stats=normalizeStatsObject(saved.stats);
  saved.points=saved.points||{};
  if(saved.driverId&&!Object.prototype.hasOwnProperty.call(saved.points,saved.driverId))saved.points[saved.driverId]=0;
  return saved;
}
function load(){try{return migrateState(JSON.parse(localStorage.getItem(SAVE_KEY)));}catch{return null;}}

// ============================================================
// 03. Career setup and roster management
// Future custom-driver work should start here: add allDrivers(), then make
// driver(), baseDriverTeams(), standings() and race generation use it.
// ============================================================

function renderDriverGrid(){
  $("driverGrid").innerHTML=realDrivers().map(d=>{const t=teams[d.team];return `<button class="driver-card" style="--card:${t.color}" data-driver="${d.id}"><span class="num">${d.num}</span><small>${t.zh} · ${d.short}</small><strong>${d.name}</strong><div class="driver-meta"><span>速度 ${d.rating}</span><span>经验 ${d.experience}</span><span>稳定 ${d.consistency}</span></div></button>`}).join("");
  document.querySelectorAll("[data-driver]").forEach(b=>b.onclick=()=>selectDriver(b.dataset.driver));
}
function beginSetup(){state=null;customDraft=null;$("customCreator").classList.add("hidden");$("driverGrid").classList.remove("hidden");$("teamGrid").classList.add("hidden");$("setupTitle").textContent="选择你的车手";$("setupStep").textContent="01 / 02";$("setupIntro").textContent="每位车手拥有不同的速度、经验和稳定性。选择后仍可决定新赛季效力的车队。";renderDriverGrid();showView("setup");}
function selectDriver(id){
  const d=driver(id),t=teams[d.team];state={version:8,careerMode:"real",customDriver:null,teamForm:{},seed:(Date.now()>>>0),driverId:id,originTeam:d.team,teamId:null,swapDriverId:null,driverTeams:baseDriverTeams(),marketOffers:null,currentContract:null,negotiations:null,seasonYear:2026,seasonCompletedYear:null,lastSeasonReview:null,career:{seasons:0,titles:0,totalWins:0,totalPodiums:0,records:[]},devIndex:0,raceIndex:0,phase:"team",stats:{speed:t.speed,tyre:t.tyre,reliability:t.reliability,strategy:t.strategy,trust:75,risk:0},points:{},wins:0,podiums:0,dnfs:0,history:[]};
  renderTeamGrid();
}
function beginCustomSetup(){
  state=null;customDraft={backgroundId:"f2",adds:{rating:0,experience:0,consistency:0}};
  $("driverGrid").classList.add("hidden");$("teamGrid").classList.add("hidden");$("customCreator").classList.remove("hidden");
  $("setupTitle").textContent="创建你的车手";$("setupStep").textContent="01 / 03";$("setupIntro").textContent="选择背景模板，再分配 6 点自由加点。单项最高 82，之后再选择你的第一支 F1 车队。";
  $("customName").value=$("customName").value||"";
  $("customShort").value=$("customShort").value||"YOU";
  $("customNation").value=$("customNation").value||"中国";
  renderCustomCreator();showView("setup");
}
function customBackground(){return customBackgrounds.find(b=>b.id===customDraft.backgroundId)||customBackgrounds[1];}
function customValue(key){return clamp(customBackground()[key]+(customDraft.adds[key]||0),0,82);}
function customGrowthCap(){
  const seasons=state?.career?.seasons||0;
  if(seasons<2)return 86;
  if(seasons<4)return 90;
  return 94;
}
function customGrowthLabel(key){return {rating:"速度",experience:"经验",consistency:"稳定"}[key]||key;}
function customPointsUsed(){return Object.values(customDraft.adds).reduce((a,b)=>a+b,0);}
function renderCustomCreator(){
  $("backgroundGrid").innerHTML=customBackgrounds.map(b=>`<button class="background-card ${b.id===customDraft.backgroundId?"selected":""}" data-background="${b.id}"><strong>${b.name}</strong><small>${b.desc}</small><span>速 ${b.rating} · 经 ${b.experience} · 稳 ${b.consistency}</span></button>`).join("");
  document.querySelectorAll("[data-background]").forEach(b=>b.onclick=()=>{customDraft.backgroundId=b.dataset.background;customDraft.adds={rating:0,experience:0,consistency:0};renderCustomCreator();});
  const labels={rating:"速度",experience:"经验",consistency:"稳定"};
  $("customPointsLeft").textContent=`剩余 ${6-customPointsUsed()}`;
  $("customPointRows").innerHTML=Object.entries(labels).map(([key,label])=>`<div class="point-row"><span>${label}</span><button data-point="${key}" data-dir="-1">-</button><strong>${customValue(key)}</strong><button data-point="${key}" data-dir="1">+</button><small>加点 +${customDraft.adds[key]||0}</small></div>`).join("");
  document.querySelectorAll("[data-point]").forEach(btn=>btn.onclick=()=>adjustCustomPoint(btn.dataset.point,Number(btn.dataset.dir)));
}
function adjustCustomPoint(key,dir){
  const current=customDraft.adds[key]||0,used=customPointsUsed(),base=customBackground()[key];
  if(dir>0&&(used>=6||current>=4||base+current>=82))return;
  if(dir<0&&current<=0)return;
  customDraft.adds[key]=current+dir;renderCustomCreator();
}
function sanitizeShort(value){return String(value||"YOU").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,4)||"YOU";}
function createCustomDriver(){
  const name=String($("customName").value||"").trim();
  const short=sanitizeShort($("customShort").value);
  const num=clamp(Number($("customNumber").value)||24,2,99);
  const nation=String($("customNation").value||"中国").trim().slice(0,16)||"中国";
  if(!name){$("customError").textContent="请输入车手姓名。";return;}
  if(realDrivers().some(d=>d.num===num)){$("customError").textContent="这个车号已被现实车手使用，请换一个。";return;}
  const bg=customBackground();
  const customDriver={id:"player_custom",name,short,num,nationality:nation,background:bg.name,team:null,rating:customValue("rating"),experience:customValue("experience"),consistency:customValue("consistency"),growthPoints:0,growthLog:[]};
  state={version:8,careerMode:"custom",customDriver,teamForm:{},seed:(Date.now()>>>0),driverId:customDriver.id,originTeam:null,teamId:null,swapDriverId:null,driverTeams:baseDriverTeams(),marketOffers:null,currentContract:null,negotiations:null,seasonYear:2026,seasonCompletedYear:null,lastSeasonReview:null,career:{seasons:0,titles:0,totalWins:0,totalPodiums:0,records:[]},devIndex:0,raceIndex:0,phase:"team",stats:{speed:75,tyre:75,reliability:75,strategy:75,trust:72,risk:0},points:{},wins:0,podiums:0,dnfs:0,history:[]};
  state.customDriver.team=null;state.driverTeams[state.driverId]=null;$("customCreator").classList.add("hidden");renderTeamGrid();
}
function renderTeamGrid(){
  $("customCreator").classList.add("hidden");$("driverGrid").classList.add("hidden");$("teamGrid").classList.remove("hidden");$("setupTitle").textContent="决定新赛季去向";$("setupStep").textContent=state.careerMode==="custom"?"03 / 03":"02 / 02";$("setupIntro").textContent=`${driver(state.driverId).name} 收到了所有车队的项目说明。强队更接近冠军，后排车队则能提供更大的逆袭空间。`;
  $("teamGrid").innerHTML=Object.entries(teams).map(([id,t])=>`<button class="team-card" style="--card:${t.color}" data-team="${id}"><small>${id===state.originTeam?"当前车队 · ":"新合同 · "}${t.name}</small><strong>${t.zh}</strong><span>${t.desc}</span><div class="team-score">${[1,2,3,4,5].map(n=>`<i class="${t.base>=55+n*7?'on':''}"></i>`).join("")}</div></button>`).join("");
  document.querySelectorAll("[data-team]").forEach(b=>b.onclick=()=>chooseTeam(b.dataset.team));
}
function chooseTeam(teamId){
  movePlayerToTeam(teamId);
  const t=effectiveTeam(teamId),baseStats=playerBaseStats(teamId);state.stats.speed=baseStats.speed;state.stats.tyre=baseStats.tyre;state.stats.reliability=baseStats.reliability;state.stats.strategy=baseStats.strategy;state.phase="development";
  state.currentContract={teamId,role:"新赛季合同",target:"完成首个完整赛季，建立车队信任。",pressure:72,trust:75,developmentRoom:clamp(100-t.base,8,38),baseDelta:0,teammateId:teammate()?.id||null,home:teamId===state.originTeam,terms:[],length:1,year:state.seasonYear};
  allDrivers().forEach(d=>state.points[d.id]=0);save();setTheme(teamId);showView("game");renderGame();
}

function movePlayerToTeam(teamId){
  state.driverTeams=state.driverTeams||baseDriverTeams();
  const previousTeam=state.teamId||state.originTeam||driver(state.driverId)?.team||null;
  const displaced=teamId===previousTeam?null:(realDrivers().filter(d=>d.id!==state.driverId&&rosterTeam(d.id)===teamId).sort((a,b)=>a.rating-b.rating)[0]||null);
  state.teamId=teamId;
  if(state.customDriver)state.customDriver.team=teamId;
  state.driverTeams[state.driverId]=teamId;
  state.swapDriverId=displaced?.id||null;
  if(displaced&&previousTeam)state.driverTeams[displaced.id]=previousTeam;
  if(displaced&&!previousTeam)state.driverTeams[displaced.id]=null;
  state.originTeam=previousTeam||teamId;
  return displaced;
}
function rosterTeam(driverId){
  if(state.driverTeams&&Object.prototype.hasOwnProperty.call(state.driverTeams,driverId))return state.driverTeams[driverId];
  if(driverId===state.driverId)return state.teamId;
  if(state.swapDriverId&&driverId===state.swapDriverId)return state.originTeam;
  return driver(driverId)?.team||null;
}
function teammate(){return allDrivers().filter(d=>d.id!==state.driverId&&rosterTeam(d.id)===state.teamId).sort((a,b)=>b.rating-a.rating)[0]||driver(state.swapDriverId);}
function applyEffects(e){
  Object.entries(e||{}).forEach(([k,v])=>state.stats[k]=clamp((state.stats[k]||0)+v,k==="risk"?0:45,k==="risk"?30:k==="trust"?PLAYER_TRUST_CAP:PLAYER_PERFORMANCE_CAP));
}
function progress(){return state.phase==="development"?(state.devIndex/4)*20:20+(state.raceIndex/races.length)*80;}

// ============================================================
// 04. Main game rendering and season dashboard
// These functions write page state only; gameplay calculations should stay
// in the sections below.
// ============================================================

function renderGame(){
  const d=driver(state.driverId),t=teams[state.teamId];setTheme(state.teamId);document.querySelector(".brand-mini span").textContent=state.seasonYear;$("autoRaceBtn").classList.toggle("hidden",state.phase!=="season");$("progressFill").style.width=`${progress()}%`;$("driverName").textContent=d.name;$("teamName").textContent=`${t.zh} · ${state.seasonYear} 赛季`;$("driverNumber").textContent=d.num;$("winsStat").textContent=state.wins;$("podiumsStat").textContent=state.podiums;$("pointsStat").textContent=state.points[d.id]||0;renderDriverProfile();renderStats();renderStandings();renderContractOverview();renderAchievementOverview();
  if(state.phase==="development")renderDevelopment();else if(state.phase==="season")renderRace();else if(state.phase==="final")renderFinal();
}
function adaptationStage(){
  const seasons=state.career?.seasons||0;
  if(state.careerMode!=="custom")return {label:"现实车手",note:"既有 F1 履历，系统不会套用新秀适应惩罚。"};
  if(seasons===0)return {label:"新秀适应",note:"首个 F1 赛季，系统代跑会优先完赛和稳定拿分。"};
  if(seasons===1)return {label:"成长期",note:"第二个赛季适应压力降低，可以在明确收益时提高风险。"};
  return {label:"成熟车手",note:"已完成 F1 适应期，策略选择主要看积分形势和赛车属性。"};
}
function renderDriverProfile(){
  const card=$("driverProfileCard");
  if(!card)return;
  const d=driver(state.driverId);
  if(state.careerMode!=="custom"){
    card.classList.add("hidden");
    return;
  }
  const stage=adaptationStage();
  $("driverProfileStage").textContent=stage.label;
  $("driverProfileInfo").innerHTML=`<div class="driver-profile-grid"><div><strong>${d.rating}</strong><span>速度</span></div><div><strong>${d.experience}</strong><span>经验</span></div><div><strong>${d.consistency}</strong><span>稳定</span></div></div><div class="driver-profile-note"><b>${escapeHtml(d.background||"自建车手")}</b><span>${escapeHtml(stage.note)}</span></div>`;
  card.classList.remove("hidden");
}
function currentContract(){
  const t=effectiveTeam(state.teamId),mate=teammate();
  return state.currentContract||{teamId:state.teamId,role:"赛季基础合同",target:"完成本赛季目标，争取更好的市场报价。",pressure:state.stats.risk>=10?82:72,trust:state.stats.trust||75,developmentRoom:clamp(100-t.base,8,38),baseDelta:0,teammateId:mate?.id||null,terms:[],length:1,year:state.seasonYear};
}
function renderContractOverview(){
  const c=currentContract(),t=teams[c.teamId]||teams[state.teamId],mate=c.teammateId?driver(c.teammateId):teammate();
  $("contractYear").textContent=`${c.year||state.seasonYear}`;
  $("contractInfo").innerHTML=`<div class="contract-main"><strong>${escapeHtml(t.zh)}</strong><span>${escapeHtml(c.role||"车队车手")}</span></div><div class="contract-lines"><p>${escapeHtml(c.target||"完成赛季目标。")}</p><div><b>${c.length||1} 年</b><span>合同年限</span></div><div><b>${c.pressure??"-"}</b><span>压力</span></div><div><b>${c.trust??state.stats.trust}</b><span>信任</span></div><div><b>${mate?escapeHtml(mate.short):"TBD"}</b><span>队友</span></div></div>${c.terms?.length?`<div class="contract-terms">${c.terms.map(termLabel).join(" · ")}</div>`:"<div class=\"contract-terms muted\">暂无特殊谈判条款</div>"}`;
}
function bestCareerRank(){
  const ranks=(state.career?.records||[]).map(r=>r.rank).filter(Boolean);
  return ranks.length?Math.min(...ranks):null;
}
function renderAchievementOverview(){
  const list=standings(),rank=list.findIndex(d=>d.id===state.driverId)+1,points=state.points[state.driverId]||0,best=bestCareerRank();
  const seasonCounted=state.seasonCompletedYear===state.seasonYear;
  const careerWins=(state.career?.totalWins||0)+(seasonCounted?0:state.wins);
  const careerPodiums=(state.career?.totalPodiums||0)+(seasonCounted?0:state.podiums);
  $("achievementInfo").innerHTML=`<div class="achievement-grid"><div><strong>P${rank}</strong><span>本季排名</span></div><div><strong>${points}</strong><span>本季积分</span></div><div><strong>${state.wins}</strong><span>本季胜场</span></div><div><strong>${state.podiums}</strong><span>本季领奖台</span></div><div><strong>${state.career?.titles||0}</strong><span>生涯冠军</span></div><div><strong>${careerWins}</strong><span>生涯胜场</span></div><div><strong>${careerPodiums}</strong><span>生涯领奖台</span></div><div><strong>${best?`P${best}`:"-"}</strong><span>最佳排名</span></div></div>`;
}
function careerSummaryData(){
  const list=standings(),rank=list.findIndex(d=>d.id===state.driverId)+1,points=state.points[state.driverId]||0,best=bestCareerRank();
  const seasonCounted=state.seasonCompletedYear===state.seasonYear;
  const careerWins=(state.career?.totalWins||0)+(seasonCounted?0:state.wins);
  const careerPodiums=(state.career?.totalPodiums||0)+(seasonCounted?0:state.podiums);
  return {rank,points,best,careerWins,careerPodiums};
}
function archiveStat(label,value){return `<div><strong>${escapeHtml(value)}</strong><span>${escapeHtml(label)}</span></div>`;}
function growthArchiveHtml(){
  if(state.careerMode!=="custom"||!state.customDriver)return "";
  const d=state.customDriver,cap=customGrowthCap(),points=d.growthPoints||0;
  const keys=[["rating","速度"],["experience","经验"],["consistency","稳定"]];
  const rows=keys.map(([key,label])=>`<div class="growth-row"><span>${label}</span><strong>${d[key]}</strong><button data-growth="${key}" ${points<=0||d[key]>=cap?"disabled":""}>+1</button></div>`).join("");
  const log=(d.growthLog||[]).slice(-3).reverse().map(x=>`<small>${x.year}：+${x.points} 点 · P${x.rank} · ${escapeHtml(x.teammate)}</small>`).join("")||"<small>赛季结束后根据排名、胜场、队友对比和退赛数获得成长点。</small>";
  return `<section class="archive-section"><h3>车手成长</h3><div class="growth-panel"><div class="growth-head"><strong>${points}</strong><span>可用成长点 · 当前上限 ${cap}</span></div>${rows}<div class="growth-log">${log}</div></div></section>`;
}
function renderCareerArchive(){
  const d=driver(state.driverId),c=currentContract(),contractTeam=teams[c.teamId]||teams[state.teamId],mate=c.teammateId?driver(c.teammateId):teammate();
  const summary=careerSummaryData(),records=[...(state.career?.records||[])].sort((a,b)=>b.year-a.year);
  const currentTeammate=teammateComparisonFromStandings();
  const currentSeasonHtml=`<section class="archive-section"><h3>当前赛季</h3><div class="archive-grid">${[
    archiveStat("赛季",state.seasonYear),
    archiveStat("当前排名",`P${summary.rank}`),
    archiveStat("积分",summary.points),
    archiveStat("胜场",state.wins),
    archiveStat("领奖台",state.podiums),
    archiveStat("退赛",state.dnfs),
    archiveStat("队友对比",currentTeammate?currentTeammate.label:"暂无"),
    archiveStat("队友分差",currentTeammate?`${currentTeammate.pointsGap>=0?"+":""}${currentTeammate.pointsGap}`:"-")
  ].join("")}</div></section>`;
  const contractHtml=`<section class="archive-section"><h3>当前合同</h3><div class="archive-contract"><div><small>TEAM</small><strong>${escapeHtml(contractTeam.zh)}</strong><span>${escapeHtml(c.role||"车队车手")}</span></div><p>${escapeHtml(c.target||"完成赛季目标。")}</p><div class="archive-grid">${[
    archiveStat("合同年限",`${c.length||1} 年`),
    archiveStat("压力",c.pressure??"-"),
    archiveStat("信任",c.trust??state.stats.trust),
    archiveStat("队友",mate?mate.short:"TBD")
  ].join("")}</div>${c.terms?.length?`<div class="contract-terms">${c.terms.map(termLabel).join(" · ")}</div>`:"<div class=\"contract-terms muted\">暂无特殊谈判条款</div>"}</div></section>`;
  const careerHtml=`<section class="archive-section"><h3>生涯总览</h3><div class="archive-grid">${[
    archiveStat("模式",state.careerMode==="custom"?"自建车手":"现实车手"),
    archiveStat("车手",`${d.short} · ${d.name}`),
    archiveStat("完成赛季",state.career?.seasons||0),
    archiveStat("世界冠军",state.career?.titles||0),
    archiveStat("生涯胜场",summary.careerWins),
    archiveStat("生涯领奖台",summary.careerPodiums),
    archiveStat("最佳排名",summary.best?`P${summary.best}`:"-"),
    archiveStat("当前车队",teams[state.teamId]?.zh||"-")
  ].join("")}</div></section>`;
  const recordRows=records.length?records.map(r=>`<div class="archive-record-row"><b>${r.year}</b><span>${escapeHtml(teams[r.teamId]?.zh||r.teamId||"-")}</span><span>P${r.rank}</span><span>${r.points} 分</span><span>${r.wins} 胜</span><span>${r.podiums} 台</span><small>${r.teammate?`${r.teammate.label} · ${r.teammate.pointsGap>=0?"+":""}${r.teammate.pointsGap} 分`:"无队友记录"}</small></div>`).join(""):`<p class="archive-empty">还没有完整赛季记录。</p>`;
  const transferRows=(state.history||[]).filter(h=>h.phase==="新赛季").slice().reverse().map(h=>`<div class="archive-transfer-row"><b>${escapeHtml(h.title||"新赛季")}</b><span>${escapeHtml(h.choice||"")}</span></div>`).join("")||`<p class="archive-empty">还没有转会或换季记录。</p>`;
  $("careerArchiveFull").innerHTML=`${careerHtml}${growthArchiveHtml()}${contractHtml}${currentSeasonHtml}<section class="archive-section"><h3>历史赛季</h3><div class="archive-records">${recordRows}</div></section><section class="archive-section"><h3>转会 / 换季记录</h3><div class="archive-transfers">${transferRows}</div></section>`;
  document.querySelectorAll("[data-growth]").forEach(btn=>btn.onclick=()=>applyCustomGrowth(btn.dataset.growth));
}
function openCareerArchive(){
  renderCareerArchive();
  $("careerArchiveModal").classList.add("open");
}
function applyCustomGrowth(key){
  if(state.careerMode!=="custom"||!state.customDriver)return;
  const cap=customGrowthCap();
  if((state.customDriver.growthPoints||0)<=0||state.customDriver[key]>=cap)return;
  state.customDriver[key]++;
  state.customDriver.growthPoints--;
  state.customDriver.growthLog=state.customDriver.growthLog||[];
  state.customDriver.growthLog.push({year:state.seasonYear,points:-1,rank:"训练",teammate:`加点：${customGrowthLabel(key)}`});
  save();
  renderDriverProfile();
  renderCareerArchive();
}
function renderStats(){
  const labels={speed:"速度",tyre:"轮胎",reliability:"可靠",strategy:"策略",trust:"信任"};
  $("statBars").innerHTML=Object.entries(labels).map(([k,v])=>`<div class="stat-row"><span>${v}</span><div class="stat-track"><i style="width:${state.stats[k]}%"></i></div><b>${state.stats[k]}</b></div>`).join("");
  $("formLabel").textContent=state.stats.risk>=12?"高风险":state.stats.risk>=6?"进取":"稳定";
}
function standings(){return racingDrivers().map(d=>({...d,pts:state.points[d.id]||0,activeTeam:rosterTeam(d.id)})).sort((a,b)=>b.pts-a.pts||b.rating-a.rating);}
function standingRow(d,i,full=false){return `<div class="standing-row ${d.id===state.driverId?'player':''}"><span>${i+1}</span><span>${d.short} · ${d.name}</span>${full?`<span>${teams[d.activeTeam].zh}</span>`:""}<b>${d.pts}</b></div>`;}
function renderStandings(){const list=standings();$("standingsMini").innerHTML=list.slice(0,5).map((d,i)=>standingRow(d,i)).join("");$("standingsFull").innerHTML=list.map((d,i)=>standingRow(d,i,true)).join("");}
function escapeHtml(value){return String(value??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));}
function rankMap(list){return Object.fromEntries(list.map((d,i)=>[d.id,i+1]));}
function rankDeltaText(beforeRank,afterRank){if(!beforeRank||!afterRank||beforeRank===afterRank)return "—";const diff=beforeRank-afterRank;return diff>0?`↑${diff}`:`↓${Math.abs(diff)}`;}

// ============================================================
// 05. Pre-season development flow
// ============================================================

function renderDevelopment(){
  const s=development[state.devIndex];const carryText=state.devIndex===0&&state.lastSeasonReview?`${state.lastSeasonReview}\n\n车队已经根据上赛季结果调整基础赛车，现在需要确定新一年的研发方向。\n\n`:"";$("phaseChip").textContent=`${state.seasonYear} 季前研发`;$("roundLabel").textContent=`决策 ${state.devIndex+1} / ${development.length}`;$("raceCountry").textContent=`PRE-SEASON ${state.seasonYear}`;$("raceCode").textContent="R&D";$("storyKicker").textContent=s.kicker;$("storyTitle").textContent=state.devIndex===0&&state.lastSeasonReview?`${state.seasonYear}：在上一季基础上重新出发`:s.title;$("storyText").textContent=`${carryText}${s.text}`;$("circuitVisual").classList.remove("race-live");renderChoices(s.choices,i=>developmentChoice(i));
}
function renderChoices(items,handler){$("choices").innerHTML=items.map((c,i)=>`<button class="choice-btn" data-choice="${i}"><span class="choice-key">${String.fromCharCode(65+i)}</span><span><strong>${c.label}</strong><small>${c.desc}</small></span><span class="risk-tag">${c.tag||riskText(c.risk)}</span></button>`).join("");document.querySelectorAll("[data-choice]").forEach(b=>b.onclick=()=>handler(Number(b.dataset.choice)));}
function riskText(n=0){return n>=6?"极高风险":n>=3?"进取":n<0?"稳健":"标准";}
function developmentChoice(index){const s=development[state.devIndex],c=s.choices[index];applyEffects(c.effects);state.history.push({phase:"研发",title:s.title,choice:c.label});state.devIndex++;if(state.devIndex>=development.length){state.phase="season";state.raceIndex=0;}save();renderGame();}

// ============================================================
// 06. Race logic, AI strategy and race-result reports
// ============================================================

function championshipSituation(isFinalRound=false){
  const list=standings();
  const playerIndex=list.findIndex(d=>d.id===state.driverId);
  const me=list[playerIndex];
  const rival=playerIndex===0?list[1]:list[0];
  const gap=me.pts-rival.pts;
  const base={rank:playerIndex+1,points:me.pts,rival,gap,clinched:false,eliminated:false};

  if(!isFinalRound){
    if(me.pts===0&&rival.pts===0)return {...base,line:"赛前积分形势：新赛季从零开始，所有车手都还没有积分。"};
    if(playerIndex===0)return {...base,line:`赛前积分形势：你以 ${me.pts} 分领跑，领先 ${rival.name} ${gap} 分。`};
    return {...base,line:`赛前积分形势：你以 ${me.pts} 分排名 P${playerIndex+1}，落后榜首 ${rival.name} ${Math.abs(gap)} 分。`};
  }

  if(playerIndex===0&&gap>25){
    return {...base,clinched:true,title:"冠军已经锁定，最后一站为赛季收尾",line:`你以 ${me.pts} 分领跑，领先 ${rival.name} ${gap} 分。即使对手取胜，你也已提前锁定车手总冠军。`};
  }
  if(playerIndex===0){
    const needed=26-gap;
    let safePos=null;
    for(let i=POINTS.length-1;i>=0;i--){if(POINTS[i]>=needed){safePos=i+1;break;}}
    const safeText=safePos?`如果 ${rival.name} 获胜，你至少需要获得 P${safePos} 才能确保积分领先。`:`你必须尽量在 ${rival.name} 前方完赛。`;
    return {...base,title:`最后一站：你带着 ${gap} 分优势进入决战`,line:`你以 ${me.pts} 分排名 P1，${rival.name} 以 ${rival.pts} 分紧随其后。${safeText}`};
  }
  if(Math.abs(gap)>25){
    return {...base,eliminated:true,title:"冠军已无数学可能，最后一站争取最佳排名",line:`你以 ${me.pts} 分排名 P${playerIndex+1}，落后榜首 ${rival.name} ${Math.abs(gap)} 分。单站最多25分，冠军已经无法追回，但年度排名仍可能改变。`};
  }
  return {...base,title:`最后一站：落后 ${Math.abs(gap)} 分，冠军仍有机会`,line:`你以 ${me.pts} 分排名 P${playerIndex+1}，落后榜首 ${rival.name} ${Math.abs(gap)} 分。你必须比对手至少多拿 ${Math.abs(gap)+1} 分，才能反超夺冠。`};
}

function renderRace(){
  const r=races[state.raceIndex];
  const isFinalRound=state.raceIndex===races.length-1;
  const situation=championshipSituation(isFinalRound);
  let title=isFinalRound?situation.title:r.title;
  let text=r.text;
  let choices=r.choices;
  if(isFinalRound){
    text=text.replace("积分榜已经没有退路。","");
    choices=r.choices.map((choice,index)=>({...choice}));
    choices[0].desc=situation.clinched?"以世界冠军身份争取收官胜利。":situation.eliminated?"用一场胜利结束这个赛季。":"不计算保底，主动争取最高分。";
    choices[1].desc=situation.clinched?"控制风险，完整跑完冠军赛季。":situation.rank===1?`围绕对 ${situation.rival.name} 的 ${situation.gap} 分优势管理比赛。`:`紧盯 ${situation.rival.name}，等待直接反击机会。`;
    choices[2].desc=situation.clinched?"在没有积分压力时尝试不同路线。":situation.eliminated?"用轮胎差异冲击领奖台。":`制造策略差异，争取净追回 ${Math.abs(situation.gap)+1} 分。`;
  }
  $("phaseChip").textContent="正式赛季";$("roundLabel").textContent=`第 ${state.raceIndex+1} / ${races.length} 站`;$("raceCountry").textContent=r.country;$("raceCode").textContent=r.code;$("storyKicker").textContent=`${r.name} · 当前 P${situation.rank}`;$("storyTitle").textContent=title;$("storyText").textContent=`${situation.line}\n\n${text.trim()}`;$("circuitVisual").classList.add("race-live");renderChoices(choices,i=>raceChoice(i));
}
function modeTrackFit(mode,type){
  const table={
    balanced:{balanced:2.4,speed:.8,tyre:.8,strategy:.8,reliability:1.1},
    attack:{balanced:.9,speed:2.8,tyre:-1.4,strategy:.5,reliability:-2.2},
    tyre:{balanced:.5,speed:-.8,tyre:3.1,strategy:.7,reliability:.9},
    strategy:{balanced:1.1,speed:.4,tyre:.9,strategy:3.2,reliability:.6},
    reliability:{balanced:.2,speed:-1.2,tyre:.8,strategy:-.3,reliability:3.4}
  };
  return (table[mode]&&table[mode][type])||0;
}
function modeCapability(mode,car){
  if(mode==="attack")return (car.speed-75)*.11;
  if(mode==="tyre")return (car.tyre-75)*.12;
  if(mode==="strategy")return (car.strategy-75)*.12;
  if(mode==="reliability")return (car.reliability-75)*.11;
  return ((car.speed+car.tyre+car.strategy+car.reliability)/4-75)*.07;
}
function strategicRaceEffect(r,c,car){
  let effect=(c.bonus||0)+modeTrackFit(c.mode,r.type)+modeCapability(c.mode,car);
  if(c.mode==="attack"&&car.reliability<76)effect-=Math.max(0,(76-car.reliability)*.08);
  if(c.mode==="reliability"&&r.type!=="reliability")effect-=1.2;
  if(c.mode==="strategy"&&r.sprint)effect+=.6;
  if(r.type==="balanced"&&c.mode==="balanced")effect+=.8;
  return effect;
}
function teamAggression(teamId){
  return ({redbull:.9,ferrari:.55,mclaren:.35,rb:.35,williams:.25,cadillac:.2,mercedes:-.2,aston:-.15,alpine:.05,haas:.1,audi:-.05}[teamId]||0);
}
function driverRaceContext(d){
  const list=standings();
  const rank=list.findIndex(x=>x.id===d.id)+1;
  const leader=list[0];
  const pts=state.points[d.id]||0;
  const gap=pts-(leader?.pts||0);
  return {rank,gap,leader};
}
function aiChoiceIndex(d,r){
  const teamId=rosterTeam(d.id),t=effectiveTeam(teamId),ctx=driverRaceContext(d);
  const urgency=ctx.rank===1?0:clamp(Math.abs(ctx.gap)/35,0,2.4);
  let bestIndex=0,bestScore=-Infinity;
  r.choices.forEach((choice,index)=>{
    let score=strategicRaceEffect(r,choice,t);
    score+=teamAggression(teamId);
    score+=(d.experience-80)*.015+(d.consistency-82)*.012;
    score-=Math.max(0,choice.risk||0)*((100-t.reliability)/70+Math.max(0,1.1-urgency)*.35);
    if(choice.mode==="attack")score+=urgency*1.4+teamAggression(teamId);
    if(choice.mode==="strategy")score+=(t.strategy-75)*.04+urgency*.45;
    if(choice.mode==="tyre")score+=(t.tyre-75)*.04;
    if(choice.mode==="reliability")score+=(t.reliability-75)*.04-urgency*.55;
    if(ctx.rank===1&&choice.risk<2)score+=1.4;
    score+=(random()-.5)*1.2;
    if(score>bestScore){bestScore=score;bestIndex=index;}
  });
  return bestIndex;
}
function playerPerformance(r,c){
  const d=driver(state.driverId),t=effectiveTeam(state.teamId);let score=d.rating*.42+t.base*.18+state.stats.speed*.14+state.stats.tyre*.08+state.stats.strategy*.08+state.stats.reliability*.05+strategicRaceEffect(r,c,state.stats);
  if(r.type==="speed")score+=(state.stats.speed-75)*.12;
  if(r.type==="tyre")score+=(state.stats.tyre-75)*.14;
  if(r.type==="strategy")score+=(state.stats.strategy-75)*.14;
  if(r.type==="reliability")score+=(state.stats.reliability-75)*.14;
  score-=customAdaptationPenalty(d,t);
  const incidentChance=clamp(.05+(c.risk+state.stats.risk-state.stats.reliability*.08)/100,.025,.32);
  let incident=null;
  if(random()<incidentChance){const bad=random();incident=bad<.18?"机械故障迫使你退赛":bad<.48?"一次慢进站让你损失大量时间":"比赛中的小失误让你掉出理想位置";score-=bad<.18?60:12+random()*8;}
  score+=(random()-.5)*10;return {score,incident};
}
function customAdaptationPenalty(d,t){
  if(state.careerMode!=="custom"||d.id!==state.driverId)return 0;
  const seasons=state.career?.seasons||0;
  const seasonPenalty=seasons===0?2.8:seasons===1?1.2:0;
  const experiencePenalty=Math.max(0,78-d.experience)*.03;
  const consistencyPenalty=Math.max(0,78-d.consistency)*.02;
  const eliteSeatPenalty=t.base>=84?(t.base-82)*.45:0;
  return seasonPenalty+experiencePenalty+consistencyPenalty+eliteSeatPenalty;
}
function aiPerformanceDetail(d,r){
  const teamId=rosterTeam(d.id),t=effectiveTeam(teamId),choice=r.choices[aiChoiceIndex(d,r)];
  let s=d.rating*.52+t.base*.28+t.reliability*.08+t.strategy*.07+strategicRaceEffect(r,choice,t)*.65+(random()-.5)*10;
  if(r.type==="speed")s+=(t.speed-75)*.06;
  if(r.type==="tyre")s+=(t.tyre-75)*.07;
  if(r.type==="strategy")s+=(t.strategy-75)*.07;
  if(r.type==="reliability")s+=(t.reliability-75)*.07;
  const incidentChance=clamp(.035+((choice.risk||0)-t.reliability*.055+(88-d.consistency)*.035)/100,.015,.26);
  let incident=null;
  if(random()<incidentChance){const severe=random();incident=severe<.16?"机械故障退赛":choice.mode==="attack"?"激进策略失误":"比赛中损失时间";s-=severe<.16?55:9+random()*10;}
  return {score:s,choice,incident};
}
function aiPerformance(d,r){
  return aiPerformanceDetail(d,r).score;
}
function playerRaceRole(situation){
  const rank=situation.rank||22;
  const seasons=state.career?.seasons||0;
  if(state.careerMode==="custom"&&seasons===0)return {name:"rookie",riskBias:1.35,attackBonus:-.9,reliabilityBonus:.9};
  if(state.careerMode==="custom"&&seasons===1)return {name:"developing",riskBias:1.16,attackBonus:-.35,reliabilityBonus:.45};
  if(rank<=3&&Math.abs(situation.gap||0)<=45)return {name:"title",riskBias:.82,attackBonus:1.2,reliabilityBonus:-.5};
  if(rank<=6)return {name:"podium",riskBias:1.02,attackBonus:.45,reliabilityBonus:.1};
  if(rank<=12)return {name:"points",riskBias:1.22,attackBonus:-.35,reliabilityBonus:.65};
  return {name:"rebuild",riskBias:1.38,attackBonus:-.75,reliabilityBonus:1.1};
}
function automaticChoiceIndex(r){
  const isFinal=state.raceIndex===races.length-1;
  const situation=championshipSituation(isFinal);
  if(isFinal&&situation.clinched)return 1;
  if(isFinal&&situation.eliminated)return 0;
  if(isFinal&&situation.rank===1)return 1;
  const role=playerRaceRole(situation);
  const reliabilityFactor=(100-state.stats.reliability)/22;
  const rawUrgency=situation.rank===1?0:Math.min(2.2,Math.abs(situation.gap)/15);
  const urgency=role.name==="rookie"?Math.min(rawUrgency,.75):role.name==="developing"?Math.min(rawUrgency,1.15):rawUrgency;
  let bestIndex=0,bestScore=-Infinity;
  r.choices.forEach((choice,index)=>{
    let score=choice.bonus*2-Math.max(0,choice.risk||0)*(reliabilityFactor+Math.max(0,1-urgency))*role.riskBias;
    if(choice.mode==="strategy")score+=(state.stats.strategy-70)*.12;
    if(choice.mode==="tyre")score+=(state.stats.tyre-70)*.12;
    if(choice.mode==="reliability")score+=(state.stats.reliability-70)*.1+role.reliabilityBonus;
    if(choice.mode==="attack")score+=urgency*2+role.attackBonus;
    if(state.stats.trust<62&&choice.risk>2)score-=1.4;
    if(state.stats.risk>=10&&choice.risk>1)score-=1.6;
    if(situation.rank===1&&choice.risk<2)score+=2;
    if(score>bestScore){bestScore=score;bestIndex=index;}
  });
  return bestIndex;
}
function autoRace(){
  if(!state||state.phase!=="season"||$("resultModal").classList.contains("open"))return;
  const r=races[state.raceIndex];
  raceChoice(automaticChoiceIndex(r),true);
}
function raceChoice(index,auto=false){
  const r=races[state.raceIndex],c=r.choices[index],p=playerPerformance(r,c),beforeRanks=rankMap(standings());const results=racingDrivers().map(d=>{if(d.id===state.driverId)return {id:d.id,score:p.score,choice:c,incident:p.incident,player:true,racePoints:0,sprintPoints:0};const ai=aiPerformanceDetail(d,r);return {id:d.id,score:ai.score,choice:ai.choice,incident:ai.incident,player:false,racePoints:0,sprintPoints:0};}).sort((a,b)=>b.score-a.score);
  const pos=results.findIndex(x=>x.id===state.driverId)+1;
  results.forEach((x,i)=>x.pos=i+1);
  results.slice(0,10).forEach((x,i)=>{x.racePoints=POINTS[i];state.points[x.id]+=POINTS[i];});
  let sprintGain=0;
  let sprint=[];
  if(r.sprint){sprint=results.slice().sort((a,b)=>(b.score+(random()-.5)*8)-(a.score+(random()-.5)*8));sprint.forEach((x,i)=>x.sprintPos=i+1);sprint.slice(0,8).forEach((x,i)=>{const pts=SPRINT_POINTS[i];x.sprintPoints=pts;state.points[x.id]+=pts;if(x.id===state.driverId)sprintGain=pts;});}
  if(pos===1)state.wins++;if(pos<=3)state.podiums++;if(pos>20||p.incident?.includes("退赛"))state.dnfs++;
  state.stats.risk=clamp(state.stats.risk+Math.max(-1,Math.round((c.risk||0)/3)),0,30);state.history.push({phase:"比赛",title:r.name,choice:c.label,pos,incident:p.incident,auto});
  const afterRanks=rankMap(standings());
  const report={results:results.map(x=>({...x,beforeRank:beforeRanks[x.id],afterRank:afterRanks[x.id]})),sprint:sprint.map(x=>({id:x.id,pos:x.sprintPos,points:x.sprintPoints||0})),teammateId:teammate()?.id||null,rivalId:championshipSituation(false).rival?.id||null};
  save();showRaceResult(r,c,pos,p.incident,sprintGain,auto);renderRaceReport(report);
}
function showRaceResult(r,c,pos,incident,sprintGain,auto=false){
  const afterRace=championshipSituation(false);
  $("resultEyebrow").textContent=`ROUND ${state.raceIndex+1} · ${r.code}${auto?" · SYSTEM CONTROL":""}`;$("resultPosition").textContent=pos<=22?`P${pos}`:"DNF";$("resultTitle").textContent=pos===1?"分站胜利":pos<=3?"登上领奖台":pos<=10?"带回积分":"艰难周末";$("resultText").textContent=`${auto?`系统根据当前积分、赛车属性和风险，选择了“${c.label}”。\n\n`:""}${c.story}${incident?` 然而，${incident}。`:""}\n\n${afterRace.line.replace("赛前积分形势：","本站结束后：")}`;
  const gain=pos<=10?POINTS[pos-1]:0;$("resultGain").innerHTML=`<span>正赛 +${gain} 分</span>${sprintGain?`<span>冲刺 +${sprintGain} 分</span>`:""}<span>赛季积分 ${state.points[state.driverId]}</span>`;$("resultModal").classList.add("open");pendingAction=()=>{state.raceIndex++;if(state.raceIndex>=races.length){completeSeason();state.phase="final";}save();renderGame();};
}
function resultMiniRow(entry){const d=driver(entry.id),total=(entry.racePoints||0)+(entry.sprintPoints||0);return `<div class="race-report-row ${entry.id===state.driverId?"player":""}"><span>P${entry.pos}</span><strong>${escapeHtml(d.short)}</strong><small>${escapeHtml(teams[rosterTeam(entry.id)].zh)}</small><b>+${total}</b></div>`;}
function focusDriverCard(title,entry){if(!entry)return `<div class="race-report-focus"><h4>${escapeHtml(title)}</h4><p>暂无直接对比对象。</p></div>`;const d=driver(entry.id),pts=(entry.racePoints||0)+(entry.sprintPoints||0),change=rankDeltaText(entry.beforeRank,entry.afterRank),incident=entry.incident?` · ${entry.incident}`:"";return `<div class="race-report-focus"><h4>${escapeHtml(title)}</h4><p><strong>${escapeHtml(d.short)}</strong> P${entry.pos}，本站 +${pts} 分，积分榜 ${change}${escapeHtml(incident)}</p></div>`;}
function renderRaceReport(report){
  const target=$("raceReport");if(!target||!report)return;
  const top10=report.results.slice(0,10).map(resultMiniRow).join("");
  const teammateEntry=report.results.find(x=>x.id===report.teammateId),rivalEntry=report.results.find(x=>x.id===report.rivalId);
  const incidents=report.results.filter(x=>x.incident).slice(0,4).map(x=>`${driver(x.id).short}：${x.incident}`);
  const sprintText=report.sprint&&report.sprint.length?`<div class="race-report-sprint"><strong>冲刺赛前八</strong><span>${report.sprint.slice(0,8).map(x=>`${driver(x.id).short} P${x.pos} +${x.points}`).join(" · ")}</span></div>`:"";
  target.innerHTML=`<div class="race-report-grid"><section><h3>本站前十</h3>${top10}</section><section>${focusDriverCard("队友表现",teammateEntry)}${focusDriverCard("争冠对手",rivalEntry)}<div class="race-report-focus"><h4>关键事件</h4><p>${escapeHtml(incidents.length?incidents.join("；"):"本场没有重大事故，名次主要由速度和策略决定。")}</p></div>${sprintText}</section></div>`;
}

// Season completion is part of the contract/market flow because it creates
// the record used by offers, negotiation chance and next-season adjustments.
function completeSeason(){
  if(state.seasonCompletedYear===state.seasonYear)return state.career.records[state.career.records.length-1];
  const list=standings();
  const rank=list.findIndex(d=>d.id===state.driverId)+1;
  const me=list[rank-1];
  const teammateReview=teammateComparisonFromStandings(list);
  const record={year:state.seasonYear,rank,points:me.pts,wins:state.wins,podiums:state.podiums,dnfs:state.dnfs,teamId:state.teamId,teammate:teammateReview};
  state.career.seasons++;
  if(rank===1)state.career.titles++;
  state.career.totalWins+=state.wins;
  state.career.totalPodiums+=state.podiums;
  state.career.records.push(record);
  state.seasonCompletedYear=state.seasonYear;
  const growthLine=awardCustomGrowth(record);
  const teammateLine=teammateSeasonLine(teammateReview);
  state.lastSeasonReview=`${state.seasonYear} 赛季：你以 ${me.pts} 分排名 P${rank}，取得 ${state.wins} 场胜利和 ${state.podiums} 次领奖台。${teammateLine?` ${teammateLine}`:""}${growthLine?` ${growthLine}`:""}`;
  return record;
}
function awardCustomGrowth(record){
  if(state.careerMode!=="custom"||!state.customDriver)return "";
  let points=2;
  if(record.rank<=10)points++;
  if(record.rank<=3)points++;
  if(record.rank===1)points++;
  if(record.wins>=2)points++;
  if(record.podiums>=4)points++;
  if(record.teammate?.beatTeammate)points++;
  if(record.teammate?.level==="dominant")points++;
  if(record.dnfs>=3)points--;
  points=clamp(points,1,8);
  state.customDriver.growthPoints=(state.customDriver.growthPoints||0)+points;
  state.customDriver.growthLog=state.customDriver.growthLog||[];
  state.customDriver.growthLog.push({year:record.year,points,rank:record.rank,teammate:record.teammate?.label||"无队友记录"});
  return `自建成长：获得 ${points} 点成长点。`;
}
function teammateComparisonFromStandings(list=standings()){
  const mate=teammate();
  if(!mate)return null;
  const playerIndex=list.findIndex(d=>d.id===state.driverId);
  const teammateIndex=list.findIndex(d=>d.id===mate.id);
  const me=list[playerIndex],tm=list[teammateIndex];
  if(playerIndex<0||teammateIndex<0||!me||!tm)return null;
  const pointsGap=(me.pts||0)-(tm.pts||0);
  const rankGap=(teammateIndex+1)-(playerIndex+1);
  const beatTeammate=pointsGap>0||(pointsGap===0&&playerIndex<teammateIndex);
  let level,label,marketBonus;
  if(pointsGap>=30||rankGap>=3){level="dominant";label="压制队友";marketBonus=12;}
  else if(pointsGap>0){level="ahead";label="击败队友";marketBonus=8;}
  else if(pointsGap===0||pointsGap>=-15){level="close";label="接近队友";marketBonus=2;}
  else if(pointsGap>=-40){level="behind";label="落后队友";marketBonus=-6;}
  else{level="poor";label="明显落后";marketBonus=-12;}
  return {
    teammateId:mate.id,
    teammateName:mate.name,
    teammateShort:mate.short,
    teammateRank:teammateIndex+1,
    teammatePoints:tm.pts||0,
    pointsGap,
    rankGap,
    beatTeammate,
    level,
    label,
    marketBonus
  };
}
function teammateSeasonLine(review){
  if(!review)return "";
  const absGap=Math.abs(review.pointsGap);
  const gapText=review.pointsGap>=0?`领先 ${absGap} 分`:`落后 ${absGap} 分`;
  return `队友对比：${review.label}，对 ${review.teammateShort} ${gapText}，队友排名 P${review.teammateRank}。`;
}
// ============================================================
// 07. Season completion, contracts, market and negotiation
// ============================================================

const negotiationTerms=[
  {id:"numberOne",label:"一号车手地位",desc:"信任提高、压力下降，但强队更难接受。",difficulty:18},
  {id:"priorityResources",label:"更多研发资源",desc:"下赛季速度和策略收益更高，年度期待同步上升。",difficulty:15},
  {id:"lowerTarget",label:"降低年度目标",desc:"压力下降、容错更高，但争冠队通常抗拒。",difficulty:12},
  {id:"longContract",label:"更长合同",desc:"合同稳定性提高，续约叙事更强。",difficulty:10},
  {id:"aggressiveTech",label:"激进技术路线",desc:"赛车上限提高，但可靠性和累计风险更吃紧。",difficulty:13}
];
function ensureNegotiations(){
  if(!state.negotiations||state.negotiations.year!==state.seasonYear)state.negotiations={year:state.seasonYear,teams:{}};
  return state.negotiations;
}
function negotiationInfo(teamId){
  const n=ensureNegotiations();
  n.teams[teamId]=n.teams[teamId]||{attempts:0,withdrawn:false,acceptedTerms:[],lastResult:""};
  return n.teams[teamId];
}
function teamNegotiationProfile(teamId,record){
  const t=effectiveTeam(teamId),home=teamId===state.teamId;
  return {
    patience:clamp(Math.round(2+(home?1:0)+(t.base<78?1:0)-(t.base>=88&&record.rank>3?1:0)),1,3),
    budget:clamp(Math.round(100-t.base+(record.rank<=3?10:0)+(home?5:0)),8,42),
    ambition:clamp(Math.round(t.base+(record.rank<=3?10:record.rank<=8?4:0)),55,98),
    statusFlex:clamp(Math.round(95-t.base+(home?12:0)+(record.rank<=3?10:0)),10,80),
    riskAppetite:clamp(Math.round(70-t.reliability+teamAggression(teamId)*20+(record.rank>6?8:0)),8,78)
  };
}
function termDifficulty(termId,offer,record){
  const profile=offer.profile||teamNegotiationProfile(offer.teamId,record),t=effectiveTeam(offer.teamId);
  if(termId==="numberOne")return 20+Math.max(0,t.base-76)*.45-profile.statusFlex*.16;
  if(termId==="priorityResources")return 18-profile.budget*.28+(t.base>=88?7:0);
  if(termId==="lowerTarget")return 10+Math.max(0,profile.ambition-76)*.28;
  if(termId==="longContract")return 12+(t.base>=86?8:0)-(offer.home?4:0);
  if(termId==="aggressiveTech")return 12-profile.riskAppetite*.18+(t.reliability<74?-4:3);
  return 12;
}
function negotiationChance(offer,selected,record,info){
  let chance=48+(record.rank===1?22:record.rank<=3?15:record.rank<=6?9:record.rank<=10?3:-6)+record.wins*2+record.podiums-record.dnfs*5+(offer.home?10:0);
  selected.forEach(termId=>chance-=termDifficulty(termId,offer,record));
  chance-=info.attempts*18;
  return clamp(Math.round(chance),8,88);
}
function chanceLabel(chance){return chance>=64?"高":chance>=38?"中":"低";}
function applyOfferTerms(offer,terms){
  const applied=new Set([...(offer.terms||[]),...terms]);
  const next={...offer,terms:[...applied]};
  if(applied.has("numberOne")){next.role=next.role.includes("一号车手")?next.role:`一号车手 · ${next.role.replace("续约 · ","")}`;next.trust=clamp(next.trust+8,45,99);next.pressure=clamp(next.pressure-5,45,99);}
  if(applied.has("priorityResources")){next.developmentRoom=clamp(next.developmentRoom+8,6,45);next.baseDelta=clamp(next.baseDelta+1,-3,7);next.pressure=clamp(next.pressure+4,45,99);}
  if(applied.has("lowerTarget"))next.pressure=clamp(next.pressure-10,45,99);
  if(applied.has("longContract"))next.length=2;
  if(applied.has("aggressiveTech")){next.baseDelta=clamp(next.baseDelta+2,-3,8);next.techRisk=2;}
  return next;
}
function isProofOffer(teamId,rank){
  return effectiveTeam(teamId).base>=84&&rank>6&&rank<=10;
}
function offerRole(teamId,rank){
  const base=effectiveTeam(teamId).base;
  if(isProofOffer(teamId,rank))return "证明合同";
  if(base>=86&&rank<=3)return "争冠核心";
  if(base>=82)return "领奖台领袖";
  if(base>=72)return "项目核心";
  return "重建领袖";
}
function offerTarget(teamId,rank){
  const base=effectiveTeam(teamId).base;
  if(isProofOffer(teamId,rank))return "用稳定积分证明席位价值，至少压缩与队友的差距。";
  if(base>=86)return rank<=3?"延续争冠，至少拿到 3 场胜利。":"重返争冠集团，年度前五。";
  if(base>=78)return "稳定领奖台竞争，冲击至少 1 场胜利。";
  if(base>=70)return "稳定拿分，推动赛车进入中游前列。";
  return "完成长期重建，争取首个稳定积分赛季。";
}
function projectedTeammate(teamId){
  return racingDrivers().filter(d=>d.id!==state.driverId&&rosterTeam(d.id)===teamId).sort((a,b)=>b.rating-a.rating)[0]||realDrivers().filter(d=>d.id!==state.driverId&&d.team===teamId).sort((a,b)=>b.rating-a.rating)[0];
}
function buildOffer(teamId,record,index){
  const t=effectiveTeam(teamId),rank=record.rank,home=teamId===state.teamId;
  const proof=isProofOffer(teamId,rank);
  const teammateBonus=record.teammate?.marketBonus||0;
  const teammatePressure=teammateBonus>=8?-2:teammateBonus<=-6?3:0;
  const pressure=clamp(Math.round(t.base+(proof?9:rank<=3?8:rank<=8?3:-2)+(home?-4:2)+teammatePressure),55,96);
  const room=clamp(Math.round(100-t.base+(rank>10?8:rank>3?4:0)),6,38);
  const baseDelta=clamp(Math.round((82-t.base)/8+(record.rank<=3?1:0)+(proof?-1:0)), -2, 5);
  const mate=projectedTeammate(teamId);
  const profile=teamNegotiationProfile(teamId,record);
  return {teamId,role:home?"续约 · "+offerRole(teamId,rank):offerRole(teamId,rank),target:offerTarget(teamId,rank),pressure,trust:clamp(86-pressure+record.podiums*2+(home?10:0)+(proof?-6:0)+Math.round(teammateBonus*.35),42,90),developmentRoom:room,baseDelta,teammateId:mate?.id||null,home,index,terms:[],length:1,techRisk:0,profile,proof};
}
function marketInterest(teamId,record){
  const t=effectiveTeam(teamId),rank=record.rank;
  const teammateBonus=record.teammate?.marketBonus||0;
  let interest=t.base*.45+record.points*.035+record.wins*3+record.podiums*1.4-record.dnfs*2+teammateBonus;
  if(teamId===state.teamId)interest+=18;
  if(teamId===state.teamId&&record.teammate?.beatTeammate)interest+=4;
  if(t.base>=86&&teammateBonus<0)interest+=teammateBonus*.5;
  if(rank===1)interest+=22;
  else if(rank<=3)interest+=t.base>=82?16:9;
  else if(rank<=6)interest+=t.base>=72&&t.base<90?12:-8;
  else if(rank<=10)interest+=t.base<82?12:-18;
  else interest+=t.base<74?14:-30;
  return interest;
}
function generateMarketOffers(){
  const record=completeSeason();
  if(state.marketOffers&&state.marketOffers.year===state.seasonYear)return state.marketOffers.offers;
  let candidates=Object.keys(teams).filter(teamId=>{
    if(teamId===state.teamId)return true;
    const base=effectiveTeam(teamId).base,rank=record.rank;
    if(rank===1)return true;
    if(rank<=3)return base>=78;
    if(rank<=6)return base>=70&&base<=92;
    if(rank<=10)return base<=82;
    return base<=74;
  }).map(teamId=>({teamId,score:marketInterest(teamId,record)})).sort((a,b)=>b.score-a.score);
  const current=candidates.find(x=>x.teamId===state.teamId)||{teamId:state.teamId,score:marketInterest(state.teamId,record)};
  candidates=[current,...candidates.filter(x=>x.teamId!==state.teamId)];
  const offers=candidates.slice(0,5).map((x,i)=>buildOffer(x.teamId,record,i));
  state.marketOffers={year:state.seasonYear,offers};
  save();
  return offers;
}
function marketSummaryHtml(record){
  const review=record.teammate;
  const teammateClass=review?.marketBonus>=8?"positive":review?.marketBonus<0?"negative":"neutral";
  const teammateMain=review?review.label:"暂无队友对比";
  const teammateDetail=review?`${review.pointsGap>=0?"领先":"落后"} ${Math.abs(review.pointsGap)} 分 · 队友 ${escapeHtml(review.teammateShort)} P${review.teammateRank}`:"本赛季没有稳定队友数据";
  return `<div class="market-summary">
    <div class="market-summary-card">
      <small>LAST SEASON</small>
      <strong>P${record.rank} · ${record.points} 分</strong>
      <span>${record.wins} 胜 · ${record.podiums} 次领奖台</span>
    </div>
    <div class="market-summary-card highlight ${teammateClass}">
      <small>TEAMMATE CHECK</small>
      <strong>${escapeHtml(teammateMain)}</strong>
      <span>${teammateDetail}</span>
    </div>
    <div class="market-summary-card">
      <small>NEXT MOVE</small>
      <strong>${state.seasonYear+1} 赛季合同</strong>
      <span>选择一份合同，决定新赛季车队和队友</span>
    </div>
  </div>`;
}
function renderMarket(){
  const record=completeSeason(),offers=generateMarketOffers();
  $("marketSeasonLabel").textContent=`${state.seasonYear} DRIVER MARKET`;
  $("marketIntro").innerHTML=marketSummaryHtml(record);
  $("negotiationPanel").classList.add("hidden");
  $("offerGrid").innerHTML=offers.map((o,i)=>marketOfferCard(o,i,record)).join("");
  document.querySelectorAll("[data-offer]").forEach(b=>b.onclick=()=>acceptMarketOffer(Number(b.dataset.offer)));
  document.querySelectorAll("[data-negotiate]").forEach(b=>b.onclick=()=>openNegotiation(Number(b.dataset.negotiate)));
  showView("market");
}
function openMarket(){
  state.phase="market";
  save();
  renderMarket();
}
function acceptMarketOffer(index){
  const offer=generateMarketOffers()[index];
  if(!offer)return;
  const previous=teams[state.teamId].zh,displaced=movePlayerToTeam(offer.teamId);
  state.currentContract={...offer,fromTeam:previous,displacedDriverId:displaced?.id||null,year:state.seasonYear+1};
  startNextSeason(state.currentContract);
}
function marketOfferCard(o,i,record){
  const t=teams[o.teamId],mate=o.teammateId?driver(o.teammateId):null,info=negotiationInfo(o.teamId);
  const withdrawn=info.withdrawn;
  const terms=o.terms?.length?`<div class="offer-terms">已谈成：${o.terms.map(termLabel).join(" · ")}</div>`:"";
  const patienceLeft=Math.max(0,(o.profile?.patience||2)-info.attempts);
  const activeOffers=generateMarketOffers().filter(offer=>!negotiationInfo(offer.teamId).withdrawn).length;
  const safetyNote=!withdrawn&&activeOffers<=1?`<div class="offer-result">最后一份有效报价会保留原合同，但车队仍可能拒绝额外条件。</div>`:"";
  const proofNote=o.proof?`<div class="offer-terms">证明合同：强队愿意续约，但信任低、压力高，需要用稳定拿分证明席位。</div>`:"";
  const canNegotiate=!withdrawn&&patienceLeft>0;
  const patienceNote=!withdrawn&&patienceLeft<=0?`<div class="offer-result">谈判空间已耗尽，原合同仍可接受。</div>`:"";
  return `<article class="offer-card ${withdrawn?"withdrawn":""}" style="--card:${t.color}"><small>${o.home?"CURRENT TEAM":"NEW CONTRACT"}</small><h2>${t.zh}</h2><div class="offer-role">${o.role}</div><p class="offer-target">${o.target}</p><div class="offer-meta"><div><strong>${o.pressure}</strong><span>压力</span></div><div><strong>${o.trust}</strong><span>初始信任</span></div><div><strong>${o.developmentRoom}</strong><span>研发空间</span></div><div><strong>${o.baseDelta>=0?"+":""}${o.baseDelta}</strong><span>赛车修正</span></div></div><div class="offer-teammate">预计队友：${mate?mate.name:"待定"}</div><div class="offer-teammate">谈判耐心：${withdrawn?"报价已撤回":`${patienceLeft} / ${o.profile?.patience||2}`}</div>${proofNote}${terms}${info.lastResult?`<div class="offer-result">${escapeHtml(info.lastResult)}</div>`:""}${safetyNote}${patienceNote}<div class="offer-actions"><button class="offer-action" data-offer="${i}" ${withdrawn?"disabled":""}>接受合同</button><button class="offer-action ghost" data-negotiate="${i}" ${canNegotiate?"":"disabled"}>${canNegotiate?"谈判":"无谈判空间"}</button></div></article>`;
}
function termLabel(id){return negotiationTerms.find(t=>t.id===id)?.label||id;}
function openNegotiation(index){
  const record=completeSeason(),offer=generateMarketOffers()[index];if(!offer)return;
  const info=negotiationInfo(offer.teamId);if(info.withdrawn)return;
  const chance=negotiationChance(offer,["priorityResources"],record,info),left=Math.max(0,(offer.profile?.patience||2)-info.attempts);
  if(left<=0)return;
  const activeOffers=generateMarketOffers().filter(o=>!negotiationInfo(o.teamId).withdrawn).length;
  const safetyText=activeOffers<=1?"这是最后一份有效报价，原合同不会撤回，但额外条件可能被拒绝。":"强队更难让出地位和目标，中下游车队更愿意给资源与长期合同。";
  $("negotiationPanel").classList.remove("hidden");
  $("negotiationPanel").innerHTML=`<div class="negotiation-head"><div><p class="eyebrow">CONTRACT TALK</p><h2>${teams[offer.teamId].zh} 合同谈判</h2><p>最多选择 2 个条件。本队剩余谈判耐心：${left}。单项资源要求成功率参考：${chanceLabel(chance)}。</p></div><button class="close-btn" id="closeNegotiation">×</button></div><div class="negotiation-options">${negotiationTerms.map(term=>{const already=offer.terms?.includes(term.id);return `<label class="term-option ${already?"done":""}"><input type="checkbox" value="${term.id}" ${already?"checked disabled":""}><span><strong>${term.label}</strong><small>${term.desc}</small></span></label>`;}).join("")}</div><div class="negotiation-actions"><button class="primary-btn" id="submitNegotiation" data-submit-negotiation="${index}">提交谈判</button><button class="ghost-btn" id="cancelNegotiation">取消</button></div><p class="negotiation-note" id="negotiationNote">提示：${safetyText}</p>`;
  $("closeNegotiation").onclick=closeNegotiation;$("cancelNegotiation").onclick=closeNegotiation;$("submitNegotiation").onclick=()=>submitNegotiation(index);
  $("negotiationPanel").scrollIntoView({behavior:"smooth",block:"start"});
}
function closeNegotiation(){$("negotiationPanel").classList.add("hidden");$("negotiationPanel").innerHTML="";}
function submitNegotiation(index){
  const record=completeSeason(),offers=generateMarketOffers(),offer=offers[index];if(!offer)return;
  const info=negotiationInfo(offer.teamId);
  if(Math.max(0,(offer.profile?.patience||2)-info.attempts)<=0){$("negotiationNote").textContent="谈判空间已耗尽，原合同仍可接受。";return;}
  const selected=[...$("negotiationPanel").querySelectorAll("input[type='checkbox']:checked:not(:disabled)")].map(x=>x.value);
  if(selected.length===0){$("negotiationNote").textContent="至少选择一个新条件，或者直接接受原合同。";return;}
  if(selected.length>2){$("negotiationNote").textContent="第一版谈判每次最多选择 2 个条件。";return;}
  const chance=negotiationChance(offer,selected,record,info),roll=random()*100;
  info.attempts++;
  let accepted=[];
  if(roll<=chance)accepted=selected;
  else if(roll<=chance+22&&selected.length>1)accepted=[selected[0]];
  if(accepted.length){
    offers[index]=applyOfferTerms(offer,accepted);
    info.acceptedTerms=[...new Set([...(info.acceptedTerms||[]),...accepted])];
    info.lastResult=accepted.length===selected.length?`车队接受了 ${accepted.map(termLabel).join("、")}。`:`车队只接受了 ${accepted.map(termLabel).join("、")}，其余条件暂缓。`;
  }else{
    const patience=offer.profile?.patience||2;
    const mustKeep=offers.filter(o=>!negotiationInfo(o.teamId).withdrawn).length<=1;
    if(info.attempts>=patience&&!mustKeep){info.withdrawn=true;info.lastResult="谈判破裂，车队撤回了这份报价。";}
    else info.lastResult="车队拒绝让步，但报价暂时保留。";
  }
  state.marketOffers.offers=offers;
  save();
  renderMarket();
}
function randInt(min,max){return Math.floor(random()*(max-min+1))+min;}
function generateTeamForm(record,contract=null){
  const form={};
  Object.keys(teams).forEach(teamId=>{
    const t=teams[teamId],isPlayerTeam=teamId===state.teamId;
    const catchup=t.base>=86?-1:t.base>=78?0:t.base>=70?1:2;
    const contractBoost=contract?.teamId===teamId&&contract.terms?.includes("priorityResources")?1:0;
    const championTax=isPlayerTeam&&record.rank===1?-1:0;
    const rebuildBoost=isPlayerTeam&&record.rank>10?1:0;
    const deltas={
      base:clamp(randInt(-2,2)+catchup+contractBoost+championTax+rebuildBoost,-3,3),
      speed:clamp(randInt(-3,3)+contractBoost+rebuildBoost+championTax,-4,4),
      tyre:clamp(randInt(-2,2)+(t.tyre<72?1:0),-3,3),
      reliability:clamp(randInt(-3,3)+(t.reliability<70?1:0),-4,4),
      strategy:clamp(randInt(-2,2)+(t.strategy<72?1:0),-3,3)
    };
    const total=TEAM_PERFORMANCE_KEYS.reduce((sum,k)=>sum+Math.abs(deltas[k]),0);
    const note=total>=10?"年度技术路线变化明显":deltas.base>=2?"规则窗口利用出色":deltas.base<=-2?"规则平衡带来压力":catchup>0?"重建项目获得追赶空间":"年度技术状态小幅波动";
    if(total>0)form[teamId]={...deltas,note};
  });
  return form;
}
function startNextSeason(contract=null){
  const record=completeSeason();
  state.teamForm=generateTeamForm(record,contract);
  const t=playerBaseStats(state.teamId);
  ["speed","tyre","reliability","strategy"].forEach(key=>{state.stats[key]=Math.round(state.stats[key]*.7+t[key]*.3);});
  let impact="";
  if(record.rank===1){
    state.stats.speed-=3;state.stats.reliability-=2;state.stats.trust+=6;state.stats.risk+=2;
    impact="卫冕冠军受到规则平衡和更高期待影响，赛车速度被压缩，但车队信任显著提高。";
  }else if(record.rank<=3){
    state.stats.speed+=2;state.stats.strategy+=3;state.stats.trust+=4;
    impact="争冠表现换来了更多研发资源，车队在速度和策略部门继续加码。";
  }else if(record.rank<=10){
    state.stats.speed+=4;state.stats.tyre+=2;state.stats.reliability+=2;state.stats.trust+=1;
    impact="车队批准了追赶计划，新赛车获得额外开发空间。";
  }else{
    state.stats.speed+=6;state.stats.tyre+=4;state.stats.reliability+=4;state.stats.trust-=2;
    impact="糟糕排名触发全面重建，基础赛车得到补强，但管理层耐心正在减少。";
  }
  if(contract){
    state.stats.speed+=contract.baseDelta;
    state.stats.strategy+=Math.round(contract.developmentRoom/14);
    state.stats.trust=Math.round((state.stats.trust+contract.trust)/2);
    if(contract.terms?.includes("numberOne"))state.stats.trust+=5;
    if(contract.terms?.includes("priorityResources")){state.stats.speed+=2;state.stats.strategy+=2;}
    if(contract.terms?.includes("lowerTarget"))state.stats.trust+=2;
    if(contract.terms?.includes("longContract"))state.stats.trust+=3;
    if(contract.terms?.includes("aggressiveTech")){state.stats.speed+=3;state.stats.reliability-=3;state.stats.risk+=contract.techRisk||2;}
    const mate=contract.teammateId?driver(contract.teammateId):teammate();
    impact+=`\n合同选择：${contract.fromTeam&&contract.fromTeam!==teams[contract.teamId].zh?`离开 ${contract.fromTeam}，加盟 `:"续约 "}${teams[contract.teamId].zh}，定位为${contract.role.replace("续约 · ","")}。${mate?`新队友是 ${mate.name}。`:""}`;
    if(contract.terms?.length)impact+=`谈判条款：${contract.terms.map(termLabel).join("、")}。`;
  }
  const formText=teamFormSummary(state.teamId);
  if(formText)impact+=`\n年度技术变化：${formText}。`;
  state.stats.risk=clamp(Math.round(state.stats.risk*.45),0,30);
  normalizeStatsObject(state.stats);
  state.lastSeasonReview=`${state.lastSeasonReview}\n${impact}`;
  state.seasonYear++;
  state.marketOffers=null;
  state.negotiations=null;
  state.seasonCompletedYear=null;
  state.devIndex=0;state.raceIndex=0;state.wins=0;state.podiums=0;state.dnfs=0;state.phase="development";
  allDrivers().forEach(d=>state.points[d.id]=0);
  state.history.push({phase:"新赛季",title:`进入 ${state.seasonYear} 赛季`,choice:impact});
  save();showView("game");renderGame();
}

// ============================================================
// 08. Final screens and app event binding
// ============================================================

function finalDescriptor(rank){
  if(rank===1&&state.wins>=4)return ["统治级世界冠军","你把速度、研发和比赛判断连成了一条完整的冠军路线。这不是运气，而是一整个赛季的控制力。"];
  if(rank===1)return [state.seasonYear+" 世界冠军","你并非每站都最快，但在决定赛季的节点上几乎没有犯错。稳定最终变成了冠军。"];
  if(rank===2)return ["年度亚军","冠军直到最后一站才分出归属。你已经证明速度足够，缺少的只是一个更完整的周末。"];
  if(rank===3)return ["年度季军","这个赛季拥有胜利和高光，但几次关键损失让争冠主动权离开了手中。"];
  if(state.teamId==="cadillac"&&rank<=8)return ["新军奇迹","你把一支全新车队带进前列。积分榜没有完全说明这个赛季的价值。"];
  if(rank<=6)return ["分站冠军级赛季","你能够挑战任何对手，但赛车、执行与风险控制还没有在每个周末同时到位。"];
  if(rank<=12)return ["重建中的赛季","方向已经出现，只是项目仍需要时间。每一次选择都在为下一个赛季积累答案。"];
  return ["艰难赛季","速度没有稳定转化为结果。重新选择车队与研发路线，故事仍有另一种可能。"];
}
function renderFinal(){
  const record=completeSeason();
  const list=standings(),rank=list.findIndex(d=>d.id===state.driverId)+1,[title,summary]=finalDescriptor(rank);
  const me=list[rank-1],reference=rank===1?list[1]:list[0],gap=me.pts-reference.pts;
  const pointsSummary=rank===1?`最终以 ${me.pts} 分夺冠，领先 ${reference.name} ${gap} 分。`:`最终以 ${me.pts} 分排名 P${rank}，距离冠军 ${reference.name} 相差 ${Math.abs(gap)} 分。`;
  const teammateLine=teammateSeasonLine(record.teammate);
  setTheme(state.teamId);
  $("finalSeasonLabel").textContent=`${state.seasonYear} SEASON COMPLETE · CAREER ${state.career.seasons}`;
  $("nextSeasonBtn").textContent=`查看 ${state.seasonYear+1} 车手市场`;
  $("finalRank").textContent=`P${rank}`;
  $("finalTitle").textContent=title;
  $("finalSummary").textContent=`${pointsSummary}${summary}${teammateLine?`\n\n${teammateLine}`:""}`;
  $("finalStats").innerHTML=`<div><strong>${state.points[state.driverId]}</strong><span>本季积分</span></div><div><strong>${state.wins}</strong><span>本季胜场</span></div><div><strong>${state.career.titles}</strong><span>生涯冠军</span></div><div><strong>${state.career.seasons}</strong><span>完成赛季</span></div>`;
  save();showView("final");
}
function resume(){state=load();if(!state)return beginSetup();setTheme(state.teamId||state.originTeam);if(state.phase==="team"){showView("setup");renderTeamGrid();}else if(state.phase==="final")renderFinal();else if(state.phase==="market")renderMarket();else{showView("game");renderGame();}}

// DOM event binding lives at the bottom so future file splitting can move
// pure logic out first and leave startup wiring in game.js.

$("newGameBtn").onclick=beginSetup;$("customGameBtn").onclick=beginCustomSetup;$("createCustomBtn").onclick=createCustomDriver;$("continueBtn").onclick=resume;$("setupBack").onclick=()=>{if(!$("customCreator").classList.contains("hidden")){customDraft=null;state=null;showView("landing");}else if(state&&state.phase==="team"&&!$("teamGrid").classList.contains("hidden")){state=null;beginSetup();}else showView("landing");};
$("saveExitBtn").onclick=()=>{save();showView("landing");updateContinue();};
$("autoRaceBtn").onclick=autoRace;
$("resultContinue").onclick=()=>{$("resultModal").classList.remove("open");if(pendingAction){const fn=pendingAction;pendingAction=null;fn();}};
$("expandStandings").onclick=()=>$("standingsModal").classList.add("open");$("reviewBtn").onclick=()=>{$("standingsModal").classList.add("open");renderStandings();};$("closeStandings").onclick=()=>$("standingsModal").classList.remove("open");
$("standingsModal").onclick=e=>{if(e.target===$("standingsModal"))$("standingsModal").classList.remove("open");};
$("careerArchiveBtn").onclick=openCareerArchive;$("finalCareerArchiveBtn").onclick=openCareerArchive;$("closeCareerArchive").onclick=()=>$("careerArchiveModal").classList.remove("open");
$("careerArchiveModal").onclick=e=>{if(e.target===$("careerArchiveModal"))$("careerArchiveModal").classList.remove("open");};
$("restartBtn").onclick=()=>{localStorage.removeItem(SAVE_KEY);beginSetup();};
$("nextSeasonBtn").onclick=openMarket;
$("marketBackBtn").onclick=()=>{state.phase="final";save();renderFinal();};
document.addEventListener("keydown",e=>{if(e.key==="Escape"){document.querySelectorAll(".modal.open").forEach(m=>m.classList.remove("open"));}});

updateContinue();
