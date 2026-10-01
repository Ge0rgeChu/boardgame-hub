import {BALANCED_ITEMS,retainedCard} from './balanced-cards';
export type JailCard={id:string;en:string;title:string;deck:'normal'|'super';copies:number;timing:'active'|'move'|'counter'|'rent'|'jail'|'purchase'|'release'|'free';body:string;target:'none'|'player'|'own'|'other'|'unowned'|'swap'|'swap2'|'bank-swap'|'space'|'group';};
export const JAIL_CARDS:JailCard[]=[
 {id:'bait',en:"Bait & Switch",title:'调包地契',deck:'normal',copies:2,timing:'active',target:'swap',body:'选择自己与一位对手的各一块地产交换；双方都不能属于完整同色组。建筑随产权转移。'},
 {id:'fraud',en:"Bank Fraud",title:'低价收购',deck:'normal',copies:1,timing:'active',target:'other',body:'付给地主印刷地价的一半，买下其一块不属于完整同色组的地产。接收抵押地另付利息。'},
 {id:'bribe',en:"Bribe",title:'地契回扣',deck:'normal',copies:2,timing:'active',target:'none',body:'每位其他玩家付给你 10 × 你当前持有的地产数量。'},
 {id:'arrest',en:"Citizen’s Arrest",title:'当场举报',deck:'normal',copies:2,timing:'counter',target:'none',body:'取消刚打出的普通牌，并将那张牌的使用者送进由你看管的超级监狱。反制牌也可被反制。'},
 {id:'zoning',en:"Creative Zoning",title:'建设许可',deck:'normal',copies:2,timing:'active',target:'own',body:'任选自己一块未抵押的彩色地产，免费增加最多两栋房屋，最多到四房。无需踩中，不可借此升级酒店；受银行库存限制。'},
 {id:'evict',en:"Evict THAT",title:'房东请离场',deck:'normal',copies:1,timing:'rent',target:'none',body:'你即将交租时使用：免除本笔租金，把地主送入由你看管的超级监狱。'},
 {id:'framed',en:"Framed",title:'转移嫌疑',deck:'normal',copies:2,timing:'jail',target:'player',body:'你即将入狱时，改送另一位玩家去同一监狱。同一转移链不能再次选中已被指向的人。'},
 {id:'insider',en:"Insider Trading",title:'双份换约',deck:'normal',copies:1,timing:'active',target:'swap2',body:'将自己的两块地产与同一位对手的两块地产交换；任何选中地产都不能属于完整同色组。'},
 {id:'loan',en:"Loan Shark",title:'出狱过路费',deck:'normal',copies:1,timing:'release',target:'none',body:'另一位玩家办妥出狱手续时，让其额外付给你 150。原出狱费或交牌仍照常结算。'},
 {id:'launder',en:"Money Laundering",title:'特价地契',deck:'normal',copies:2,timing:'active',target:'unowned',body:'支付银行 50，买下棋盘上任意一块无主地产。'},
 {id:'lam',en:"On the Lam",title:'自由行程',deck:'normal',copies:3,timing:'move',target:'space',body:'替代本回合首次掷骰，正向前往任意格并处理落点。经过或到达起点领 200；选择原位置会绕行一圈。'},
 {id:'petty',en:"Petty Theft",title:'顺走地契',deck:'normal',copies:1,timing:'purchase',target:'none',body:'别人买地或拍卖成交后，立即取走刚获得的地产。也可响应卡牌付费购买；交换或无偿获赠不触发。'},
 {id:'pocket',en:"Pickpocket",title:'摸走纸钞',deck:'normal',copies:2,timing:'active',target:'none',body:'从每位其他玩家的现金中，随机抽取一张实际持有的纸钞。没有纸钞的玩家跳过。'},
 {id:'hike',en:"Rent Hike",title:'临时涨租',deck:'normal',copies:1,timing:'rent',target:'none',body:'你即将收租时，将这笔租金翻倍。与完整同色组的 ×2 不叠加，已经翻倍时不能使用。'},
 {id:'snitch',en:"Snitch",title:'送你进去',deck:'normal',copies:1,timing:'active',target:'player',body:'将另一位玩家送入由你看管的超级监狱。'},
 {id:'stick',en:"Stick Up",title:'反向收租',deck:'normal',copies:2,timing:'rent',target:'none',body:'你即将交租时，改由地主向你支付这笔最终租金。每笔租金只能反向一次。'},
 {id:'swindle',en:"Swindle",title:'以地换地',deck:'normal',copies:1,timing:'active',target:'bank-swap',body:'交还自己一块没有建筑、未抵押的地产，换取任意一块无主地产，不补差价。'},
 {id:'train',en:"Train Heist",title:'下一站劫案',deck:'normal',copies:1,timing:'move',target:'none',body:'替代首次掷骰，前进至下一座车站。无主则免费取得；已有他人持有则由车站主人付租给你。经过起点领 200。'},
 {id:'trespass',en:"Trespass",title:'寻找空地',deck:'normal',copies:4,timing:'move',target:'none',body:'替代首次掷骰，前往下一块无主地产，可原价购买或交付拍卖。经过起点领 200。'},
 {id:'auction',en:"Auction Hoax",title:'银行补贴',deck:'super',copies:1,timing:'active',target:'unowned',body:'免费取得一块无主地产，银行再支付给你该地的印刷价格。'},
 {id:'blackmail',en:"Blackmail",title:'两种开价',deck:'super',copies:1,timing:'active',target:'player',body:'选择：每位其他玩家各付你 50，或指定一位玩家付你 150。'},
 {id:'caper',en:"Caper",title:'全桌通牒',deck:'super',copies:1,timing:'active',target:'none',body:'每位其他玩家依次选择付给你 100，或进入由你看管的超级监狱。拒付不会直接判破产。'},
 {id:'cook',en:"Cook the Books",title:'账面魔术',deck:'super',copies:1,timing:'active',target:'none',body:'先交给银行 1，再从银行领取 500，净收入 499。'},
 {id:'forgery',en:"Forgery",title:'拿走产权',deck:'super',copies:1,timing:'active',target:'other',body:'直接取得另一位玩家的一块地产，可以拆散完整同色组；建筑随产权转移。'},
 {id:'scam',en:"Good Ol’-Fashioned Scam",title:'一元收购',deck:'super',copies:1,timing:'active',target:'other',body:'支付地主 1，买下其一块不属于完整同色组的地产。接收抵押地另付利息。'},
 {id:'greasy',en:"Greasy Palms",title:'整组买断',deck:'super',copies:1,timing:'active',target:'group',body:'付给一位对手 500，买下其拥有的一整个完整同色组；建筑保留，抵押费用另计。'},
 {id:'identity',en:"Identity Theft",title:'交换钱包',deck:'super',copies:1,timing:'active',target:'player',body:'与一位其他玩家交换全部现金和对应纸钞；地产与手牌不交换。'},
 {id:'long',en:"Long Con",title:'酒店特许',deck:'super',copies:1,timing:'active',target:'own',body:'任选自己一块未抵押的彩色地产，直接免费放置一座酒店，已有房屋归还银行。可以从空地开始；需有酒店库存。'},
 {id:'obstruct',en:"Obstructing Injustice",title:'撤销行动',deck:'super',copies:1,timing:'counter',target:'none',body:'取消刚打出的普通牌或超级牌。反制牌也可以成为目标，后打出的牌先结算。'},
 {id:'robbery',en:"Robbery",title:'趁虚而入',deck:'super',copies:1,timing:'active',target:'other',body:'从每位当前被关押的其他玩家各取走一块地产。有地产者都需选择一块，允许拆完整同色组。'},
 {id:'shoplift',en:"Shoplift",title:'偷走手牌',deck:'super',copies:1,timing:'active',target:'none',body:'从每位其他玩家手中随机抽一张普通牌；没有普通牌者跳过。获得后须等自己的下一正常回合才能使用。'},
];
export function jailCard(id:string){const c=[...JAIL_CARDS,...BALANCED_ITEMS].find(c=>c.id===id.split('#')[0])??retainedCard(id);if(!c)throw Error('未知道具牌。');return c;}
export const cardIds=(deck:'normal'|'super')=>JAIL_CARDS.filter(c=>c.deck===deck).flatMap(c=>Array.from({length:c.copies},(_,i)=>`${c.id}#${i}`));
export const timingLabel={active:'自己的回合',move:'替代首次掷骰',counter:'回应出牌',rent:'租金结算前',jail:'即将入狱',purchase:'别人买地后',release:'别人出狱时',free:'回合开始时出狱'};
