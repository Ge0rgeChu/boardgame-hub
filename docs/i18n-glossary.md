# English glossary / 英文术语表

The English terms the site uses, so every screen, log and tutorial says the same thing. Interface text lives in the dictionaries (`src/lib/i18n/common.ts`, `src/lib/avalon/messages.ts`, the `hall` dictionary in `src/components/game-hall.tsx`, for Catan `src/lib/isle/messages.ts`, `ui.ts`, `book.ts` and `tutorial.ts`, for World Tour `src/lib/world/messages.ts`, `card-text.ts`, `ui.ts`, `book.ts` and `tutorial-text.ts`, and for Sanguosha `src/lib/sanguosha/names.ts`, `messages.ts`, `prompts.ts` and `ui.ts`); this file only fixes the terms.

- **Official** means the term matches the publisher's English rules. For World Tour, our own game, it means the standard Monopoly rules wording, or English already printed on our board.
- **Site** means our own wording that is already live on the site.
- **Proposed** means new wording that needs review before it goes into the interface.
- Spelling is American English (harbor, color, neighborhood).
- Catan, World Tour and Sanguosha terms are in the interface. Terms still marked Proposed are in use while they wait for review.
- **Sanguosha base edition: _Legends of the Three Kingdoms_ (LTK, English edition 2012, licensed by ZIKO Games).** Chosen over YOKA's _War of the Three Kingdoms_ (WTK, 2018) because its card names say what the card does (Dismantle, Snatch, Contentment rather than Burning Bridges, Stealing Sheep, Acedia), it is the edition most English players know, and it is the only one with a complete, consistent rulebook text. Sanguosha terms follow LTK only, with four deliberate exceptions noted below: the four roles, the Lord Ability and Negation (WTK names, product decisions), skill names (new translations), general names (standard pinyin) and modes LTK doesn't have.

## Site and games

| 中文 | English | Status | Notes |
| --- | --- | --- | --- |
| 棋牌室 | Boardgame Hub | Site | Site name |
| 选择游戏 | Choose a game | Site | |
| 进入游戏 | Play | Site | Hub button |
| 阿瓦隆 | Avalon | Official | The Resistance: Avalon |
| 圆桌密议 | The Round Table | Site | Avalon's edition label |
| 卡坦岛 | Catan | Official | |
| 海屿棋局 | ISLE | Site | Catan's edition label, kept as in Chinese |
| 大富翁 | World Tour | Site | Our Monopoly-style game; "Monopoly" is a trademark, so it is only used as "Monopoly-style" |
| 世界巡游 | Monopoly-style | Site | World Tour's edition label |
| 三国杀 | Sanguosha | Official | Romanized; Chinese only for now |
| 房间码 | room code | Site | |
| 复制邀请 | Copy invite | Site | |
| 新手教学 | Tutorial | Site | |
| 玩法手册 | Rules | Site | |
| 桌游大厅 | All games | Site | Link back to the hub |
| (English only) | Currently in Chinese only | Site | Hub note on untranslated games, shown only in English |

## Avalon

Source: The Resistance: Avalon rules, Indie Boards & Cards.

| 中文 | English | Status | Notes |
| --- | --- | --- | --- |
| 梅林 | Merlin | Official | |
| 派西维尔 | Percival | Official | |
| 亚瑟的忠臣 | Loyal Servant of Arthur | Official | |
| 刺客 | Assassin | Official | |
| 莫甘娜 | Morgana | Official | |
| 莫德雷德 | Mordred | Official | |
| 奥伯伦 | Oberon | Official | |
| 莫德雷德的爪牙 | Minion of Mordred | Official | |
| 正义阵营 | Good | Official | |
| 邪恶阵营 | Evil | Official | |
| 任务 | Quest | Official | |
| 队长 | Leader | Official | |
| 组队 / 队伍 | Team | Official | |
| 赞成 / 反对 | Approve / Reject | Official | Team vote |
| 成功 / 失败 | Success / Fail | Official | Quest cards |
| 最终刺杀 | Assassination | Official | |
| 身份牌 | role card | Official | |
| 确认身份 | Checking roles | Site | Phase name |
| 选队前发言 | Discussion before the team | Site | Phase name |
| 队长组队 | Leader picks a team | Site | Phase name |
| 选队后发言 | Discussion of the team | Site | Phase name |
| 全员表决 | Team vote | Site | Phase name |
| 表决结果 | Vote result | Site | Phase name |
| 执行任务 | Quest | Site | Phase name |
| 任务结果 | Quest result | Site | Phase name |
| 对局结束 | Game over | Site | Phase name |
| 连续否决 | Rejected teams | Site | Count toward the fifth rejection |
| 公开记录 | Public record | Site | |
| 查看我的身份 | View my role | Site | |
| 离开棋桌 | Leave table | Site | |

## Catan

Sources: CATAN base game, CATAN: Seafarers and the 5-6 Player Extension rules, catan.com.

| 中文 | English | Status | Notes |
| --- | --- | --- | --- |
| 砖块 | Brick | Official | Resource |
| 木材 | Lumber | Official | Resource |
| 羊毛 | Wool | Official | Resource |
| 麦子 | Grain | Official | Resource |
| 矿石 | Ore | Official | Resource |
| 沙漠 | Desert | Official | Terrain |
| 金矿 | Gold Field | Official | Seafarers terrain |
| 道路 | Road | Official | |
| 村庄 | Settlement | Official | |
| 城市 | City | Official | |
| 船 | Ship | Official | Seafarers |
| 强盗 | Robber | Official | |
| 海盗 | Pirate | Official | Seafarers |
| 港口 | Harbor | Official | "3:1 harbor", "2:1 brick harbor" |
| 通用港口 | Generic harbor | Official | 3:1 |
| 特殊港口 | Special harbor | Official | 2:1, one resource |
| 银行 | Bank | Official | |
| 玩家交易 | Domestic trade | Official | Interface may say "Trade with players" |
| 银行 / 港口交易 | Maritime trade | Official | Interface may say "Trade with the bank" |
| 掷骰子 | Roll the dice | Official | |
| 初始放置 | Setup phase | Official | |
| 偷取 | Steal | Official | After moving the robber |
| 弃掉一半 | Discard half | Official | On a 7 with more than 7 cards |
| 发展卡 | Development card | Official | |
| 骑士 | Knight | Official | Development card |
| 修路 | Road Building | Official | Development card |
| 丰收 | Year of Plenty | Official | Development card |
| 垄断 | Monopoly | Official | Development card |
| 胜利点 | Victory Point | Official | Card and score |
| 最长道路 | Longest Road | Official | Base game |
| 最长航线 / 最长路线 | Longest Trade Route | Official | Seafarers (roads and ships) |
| 最大骑士军队 | Largest Army | Official | |
| 配对回合 | Paired players | Official | 5-6 Player Extension |
| 主行动 / 额外行动 | main turn / extra turn | Site | Paired players; matches the log text |
| 额外行动者 | Paired player | Official | The player who takes the extra turn |
| 进步卡 | Progress card | Official | Card badge for Road Building, Year of Plenty, Monopoly |
| 行动卡 / 行动发展卡 | action card | Site | Any development card except Victory Point |
| 特殊建造 | Special building phase | Official | Older 5-6 player rule |
| 新海岸 | Heading for New Shores | Official | Seafarers scenario |
| 群岛 | The Four Islands | Proposed | Seafarers scenario; our map is our own layout, so the name may not match the official scenario |
| 迷雾群岛 | The Fog Islands | Official | Seafarers scenario |
| 穿越沙漠 | Through the Desert | Official | Seafarers scenario |
| 遗忘的部族 | The Forgotten Tribe | Official | Seafarers scenario |
| 卡坦布匹 | Cloth for Catan | Official | Seafarers scenario |
| 海盗群岛 | The Pirate Islands | Official | Seafarers scenario |
| 卡坦奇迹 | The Wonders of Catan | Official | Seafarers scenario |
| 新世界 | The New World | Official | Seafarers scenario |
| 金矿 (地块) 自选资源 | chosen resources | Site | What a Gold Field pays out |
| 外海 | off the board | Site | Where a pirate starts or is sent |
| 布 / 布匹 | cloth | Official | Cloth for Catan |
| 战船 | warship | Official | The Pirate Islands |
| 要塞 | fortress | Official | The Pirate Islands |
| 登陆点 | landing spot | Site | The Pirate Islands |
| 部族奖励 | tribe reward | Site | The Forgotten Tribe |
| 长城 | Great Wall | Proposed | Wonder |
| 大桥 | Great Bridge | Proposed | Wonder |
| 大剧院 | Grand Theater | Proposed | Wonder |
| 城堡 | Castle | Proposed | Wonder |
| 纪念碑 | Monument | Proposed | Wonder |
| 灯塔 | Lighthouse | Proposed | Wonder |
| 大图书馆 | Great Library | Proposed | Wonder |
| 你 / 海风 / 松林 / 星野 / 麦浪 / 潮汐 | You / Breeze / Pine / Star / Wheat / Tide | Site | Tutorial practice players |
| 双人版 | two-player game | Site | Catan for Two, from Traders & Barbarians |
| 中立方 | neutral player | Official | Catan for Two |
| 中立甲 / 中立乙 | Neutral A / Neutral B | Site | The two neutral players |
| 交易币 | trade token | Official | Catan for Two |
| 强制交易 | Forced Trade | Official | Trade-token action |
| 替中立方建造 | building for a neutral player | Site | The free neutral road or settlement |

## World Tour

Our own Monopoly-style game. Money stays as plain numbers, as on the board. Chance and City Post card titles are flavor text and are translated with the interface, not listed here.

### Rule versions and decks

| 中文 | English | Status | Notes |
| --- | --- | --- | --- |
| 经典规则 | Classic rules | Proposed | |
| 旧道具规则 | Original item rules | Proposed | The earlier item-card version, kept for old rooms |
| 机会与命运 | Chance and Fate | Site | Current version; the hub already says "Chance and Fate cards" |
| 道具牌 | item card | Proposed | |
| 普通牌 / 超级牌 | regular card / super card | Proposed | Chance and Fate version |
| 超级监狱 | Super Jail | Proposed | Jail run by the player who sent you there |
| 旅行奇遇 | Bon Chance | Official | Printed on the board (Chance deck) |
| 城市来信 | City Post | Official | Printed on the board (our Community Chest) |

### Board

| 中文 | English | Status | Notes |
| --- | --- | --- | --- |
| 启程广场 | Bon Voyage | Official | Printed on the board (our GO) |
| 拘留所 / 监狱 / 探访 | Jail / Just Visiting | Official | Board prints JUST VISITING |
| 临时拘留 | Go to Jail | Official | Printed on the board |
| 中央公园 | Take a Breath | Official | Printed on the board (our Free Parking) |
| 所得税 | Income Tax | Official | Printed on the board |
| 奢侈税 | Luxury Tax | Official | Printed on the board |
| 海岸列车 / 东方快线 / 大陆铁路 / 极光专列 | Coast Express / Orient Express / Continental / Aurora Express | Official | Printed on the board (railroads) |
| 光能电站 / 海湾水务 | Solar Works / Water Works | Official | Printed on the board (utilities) |
| 街道名 | Positano, Santorini, Copenhagen... Star Harbor | Official | All 22 streets keep their printed board names, in title case in sentences |
| 地中海小镇 | Mediterranean Towns | Proposed | Color group |
| 北欧港湾 | Nordic Harbors | Proposed | Color group |
| 樱花街区 | Cherry Blossom Quarter | Proposed | Color group |
| 沙漠集市 | Desert Bazaar | Proposed | Color group |
| 巴黎大道 | Paris Boulevards | Proposed | Color group |
| 纽约都会 | New York City | Proposed | Color group |
| 热带海岸 | Tropical Coast | Proposed | Color group |
| 未来之城 | City of Tomorrow | Proposed | Color group |
| 帆船 / 猫咪 / 火箭 / 跑车 / 热气球 / 飞鸟 | Sailboat / Cat / Rocket / Sports Car / Hot-Air Balloon / Bird | Proposed | Player tokens |

### Play

| 中文 | English | Status | Notes |
| --- | --- | --- | --- |
| 地产 / 地契 | property / title deed | Official | |
| 街道 / 铁路 / 公共事业 | street / railroad / utility | Official | |
| 同色组 / 完整同色组 | color group / full color group | Official | |
| 租金 / 收租 / 付租 | rent / collect rent / pay rent | Official | |
| 房屋 / 酒店 | house / hotel | Official | |
| 抵押 / 赎回 | mortgage / unmortgage | Official | |
| 拍卖 | auction | Official | |
| 破产 | bankrupt | Official | |
| 银行 / 银行库存 | Bank / the Bank's supply | Official | |
| 掷骰 / 双数 | roll / doubles | Official | |
| 经过起点领取 200 | pass Bon Voyage, collect 200 | Official | Same rule as passing GO |
| 免费出狱 | Get Out of Jail Free | Official | |
| 出狱费 | jail fee | Proposed | |
| 纸钞 | bills | Proposed | |
| 筹款阶段 | raising money | Proposed | When you can't pay yet |

### Item cards

| 中文 | English | Status | What it does |
| --- | --- | --- | --- |
| 当场举报 | Caught in the Act | Proposed | Cancels the card just played |
| 撤销行动 | Overruled | Proposed | Cancels a regular or super card |
| 建设许可 | Building Permit | Proposed | Build without landing there |
| 酒店特许 | Hotel Franchise | Proposed | Free hotel on your property |
| 特价地契 | Bargain Deed | Proposed | Buy property cheaply |
| 低价收购 | Lowball Offer | Proposed | Buy an opponent's property at half price |
| 一元收购 | One-Coin Buyout | Proposed | Buy an opponent's property for 1 |
| 整组买断 | Buy the Set | Proposed | Buy a full color group for 500 |
| 拿走产权 | Seize the Deed | Proposed | Take an opponent's property |
| 顺走地契 | Snatch the Deed | Proposed | Take a property just bought |
| 调包地契 | Deed Swap | Proposed | Swap one property each |
| 双份换约 | Double Swap | Proposed | Swap two properties each |
| 以地换地 | Land Swap | Proposed | Trade yours for an unowned one |
| 地契回扣 | Deed Kickback | Proposed | Others pay you per property you own |
| 银行补贴 | Bank Subsidy | Proposed | Free property plus its price |
| 寻找空地 | Find Open Land | Proposed | Move to the next unowned property |
| 自由行程 | Pick Your Route | Proposed | Choose your move instead of rolling |
| 搭乘列车 | Take the Train | Proposed | Move to the next railroad |
| 下一站劫案 | Next-Stop Heist | Proposed | Move to the next railroad; rent goes to you |
| 租金减免 | Rent Relief | Proposed | Pay up to 100 less rent |
| 临时涨租 | Rent Hike | Proposed | Double the rent you collect |
| 反向收租 | Reverse Rent | Proposed | The owner pays you instead |
| 房东请离场 | Evict the Landlord | Proposed | Skip rent and jail the owner |
| 送你进去 | Lock Them Up | Proposed | Send a player to your Super Jail |
| 转移嫌疑 | Shift the Blame | Proposed | Send someone else to jail instead |
| 出狱过路费 | Release Toll | Proposed | Others pay you 150 when they leave jail |
| 全桌通牒 | Ultimatum | Proposed | Everyone pays 100 or goes to your jail |
| 两种开价 | Two Offers | Proposed | 50 from everyone, or 150 from one |
| 摸走纸钞 | Pickpocket | Proposed | Take a bill or some cash |
| 交换钱包 | Swap Wallets | Proposed | Swap all cash with a player |
| 账面魔术 | Creative Accounting | Proposed | Pay 1, collect 500 |
| 邻里回馈 | Neighborhood Rebate | Proposed | Collect 50 from the Bank |
| 趁虚而入 | Kick Them While Down | Proposed | Take a property from each jailed player |
| 偷走手牌 | Card Thief | Proposed | Take a regular card from each player |

### Item-card rules

| 中文 | English | Status | Notes |
| --- | --- | --- | --- |
| 机会 / 命运 | Chance / Fate | Site | The two decks in Chance and Fate |
| 踩地建设 | build on landing | Proposed | Pay to add one level to the property you land on |
| 普通监狱 | Regular Jail | Proposed | As opposed to Super Jail |
| 留狱 | stay (in jail) | Proposed | Original item rules: stay a turn and take a card |
| 事件骰 / 逃脱骰 / 抢劫骰 | event die / Escape Die / Heist Die | Proposed | Original item rules |
| 回应窗口 / 响应窗口 | response window | Proposed | When other players may answer a card |
| 响应牌 / 回应牌 | response card | Proposed | |
| 主动牌 / 主动道具 | active card | Proposed | Played on your own turn |
| 移动牌 / 移动道具 | move card | Proposed | Replaces your first roll |
| 保留卡 | keep card | Proposed | Held until used, like Get Out of Jail Free |
| 正常回合 | regular turn | Proposed | New cards are usable from your next regular turn |
| 资产分 | asset score | Proposed | Final scoring |
| 印刷租金 / 印刷地价 | printed rent / printed price | Proposed | The amounts on the deed |
| 你 / 小岚 / 阿澈 | You / Mist / Brook | Proposed | Tutorial practice players |

## Sanguosha

Base edition: _Legends of the Three Kingdoms_ (LTK), see the note at the top. **Official** here means the LTK name, taken from a transcript of the LTK rulebook; no printed card or rulebook scan was available to check. Exceptions: the four roles, 主公技 and 无懈可击 use the WTK names (Lord, Loyalist, Rebel, Spy, Lord Ability, Negation), chosen because they read more plainly to new players; skills are new translations of the Chinese (the LTK skill names often drift from the meaning), generals use standard pinyin (the LTK rulebook spells them inconsistently, for example Diao Chen and Diao Chan), and modes LTK doesn't have get new names.

### Roles and factions

| 中文 | English | Status | Notes |
| --- | --- | --- | --- |
| 主公 | Lord | Official | WTK, our one exception to LTK (LTK says Monarch) |
| 忠臣 | Loyalist | Official | WTK (LTK says Minister) |
| 反贼 | Rebel | Official | Same in LTK and WTK |
| 内奸 | Spy | Official | WTK (LTK says Turncoat) |
| 魏 | Wei | Official | LTK |
| 蜀 | Shu | Official | LTK |
| 吴 | Wu | Official | LTK |
| 群 | Qun | Official | LTK core rules |

### Card types

| 中文 | English | Status | Notes |
| --- | --- | --- | --- |
| 基本牌 | Basic Card | Official | LTK |
| 锦囊牌 | Scroll Card | Official | LTK |
| 延时锦囊 | Delayed Scroll Card | Official | LTK |
| 装备牌 | Equipment Card | Official | LTK has Weapon, Armor and Mount cards in the Equipment Field |
| 武器 / 防具 | Weapon / Armor | Official | LTK |
| +1马 / -1马 | +1 Mount / -1 Mount | Official | LTK |

### Cards

| 中文 | English | Status | Notes |
| --- | --- | --- | --- |
| 杀 | Strike | Official | LTK |
| 闪 | Dodge | Official | LTK |
| 桃 | Peach | Official | LTK |
| 决斗 | Duel | Official | LTK |
| 过河拆桥 | Dismantle | Official | LTK |
| 顺手牵羊 | Snatch | Official | LTK |
| 无中生有 | Something for Nothing | Official | LTK |
| 南蛮入侵 | Barbarian Invasion | Official | LTK |
| 万箭齐发 | Arrow Barrage | Official | LTK |
| 桃园结义 | Peach Garden | Official | LTK |
| 五谷丰登 | Bountiful Harvest | Official | LTK |
| 借刀杀人 | Borrowed Sword | Official | LTK |
| 无懈可击 | Negation | Site | WTK name, a product decision: it says what the card does (LTK: Ward) |
| 乐不思蜀 | Contentment | Official | LTK |
| 闪电 | Lightning | Official | LTK |
| 诸葛连弩 | Zhuge Crossbow | Official | Later LTK printings; the 2012 rulebook says Chu Ko Nu |
| 雌雄双股剑 | Yin-Yang Swords | Official | LTK |
| 青釭剑 | Black Pommel | Official | LTK |
| 青龙偃月刀 | Green Dragon Crescent Blade | Official | LTK |
| 丈八蛇矛 | Eighteen-Span Viper Spear | Official | LTK |
| 贯石斧 | Stone Piercing Axe | Official | LTK |
| 方天画戟 | Heavenly Double Halberd | Official | LTK |
| 麒麟弓 | Qilin Bow | Official | LTK |
| 寒冰剑 | Frost Sword | Official | LTK |
| 八卦阵 | Eight Diagram Formation | Official | LTK |
| 仁王盾 | Sage King Shield | Official | LTK |
| 赤兔 | Red Hare | Proposed | -1 Mount; LTK fan card list |
| 大宛 | Da Yuan | Proposed | -1 Mount; LTK fan card list |
| 紫骍 | Zi Xing | Proposed | -1 Mount; LTK fan card list |
| 的卢 | Di Lu | Proposed | +1 Mount; LTK fan card list |
| 绝影 | Shadow Runner | Proposed | +1 Mount; LTK fan card list |
| 爪黄飞电 | Storm Runner | Proposed | +1 Mount; LTK fan card list |

### Generals

| 中文 | English | Status | Notes |
| --- | --- | --- | --- |
| 刘备 | Liu Bei | Proposed |  |
| 关羽 | Guan Yu | Proposed |  |
| 张飞 | Zhang Fei | Proposed |  |
| 诸葛亮 | Zhuge Liang | Proposed |  |
| 赵云 | Zhao Yun | Proposed |  |
| 马超 | Ma Chao | Proposed |  |
| 黄月英 | Huang Yueying | Proposed |  |
| 孙权 | Sun Quan | Proposed |  |
| 甘宁 | Gan Ning | Proposed |  |
| 吕蒙 | Lü Meng | Proposed |  |
| 黄盖 | Huang Gai | Proposed |  |
| 周瑜 | Zhou Yu | Proposed |  |
| 大乔 | Da Qiao | Proposed |  |
| 陆逊 | Lu Xun | Proposed |  |
| 孙尚香 | Sun Shangxiang | Proposed |  |
| 曹操 | Cao Cao | Proposed |  |
| 司马懿 | Sima Yi | Proposed |  |
| 夏侯惇 | Xiahou Dun | Proposed |  |
| 张辽 | Zhang Liao | Proposed |  |
| 许褚 | Xu Chu | Proposed |  |
| 郭嘉 | Guo Jia | Proposed |  |
| 甄姬 | Zhen Ji | Proposed |  |
| 华佗 | Hua Tuo | Proposed |  |
| 吕布 | Lü Bu | Proposed |  |
| 貂蝉 | Diaochan | Proposed |  |

### Abilities (skills)

| 中文 | English | Status | Notes |
| --- | --- | --- | --- |
| 仁德 | Benevolence | Proposed | LTK Kindness |
| 激将 | Rouse | Proposed | LTK Goad |
| 武圣 | Warrior Saint | Proposed | LTK Master of Warfare |
| 咆哮 | Roar | Proposed | LTK Battlecry |
| 观星 | Stargazing | Proposed | LTK Astrology |
| 空城 | Empty City | Proposed | LTK Empty Fortress |
| 龙胆 | Dragon Heart | Proposed | LTK Courage |
| 马术 | Horsemanship | Proposed | LTK |
| 铁骑 | Iron Cavalry | Proposed | LTK Cavalry |
| 集智 | Insight | Proposed | LTK Intuition |
| 奇才 | Genius | Proposed | LTK Wizardry |
| 制衡 | Balance of Power | Proposed | LTK Balance |
| 救援 | Rescue | Proposed | LTK Support |
| 奇袭 | Surprise Raid | Proposed | LTK Ambush |
| 克己 | Self-Restraint | Proposed | LTK Discipline |
| 苦肉 | Self-Sacrifice | Proposed | LTK Desperation |
| 英姿 | Valiant | Proposed | LTK Heroic |
| 反间 | Sow Discord | Proposed | LTK Counter Spy |
| 国色 | National Beauty | Proposed | LTK Beauty |
| 流离 | Deflect | Proposed | LTK Outcast |
| 谦逊 | Modesty | Proposed | LTK Humble |
| 连营 | Linked Camps | Proposed | LTK Alliance |
| 结姻 | Marriage | Proposed | LTK Engagement |
| 枭姬 | Warrior Princess | Proposed | LTK Heroine |
| 奸雄 | Villainous Hero | Proposed | LTK Treachery |
| 护驾 | Royal Guard | Proposed | LTK Escort |
| 反馈 | Feedback | Proposed | LTK |
| 鬼才 | Devilish Talent | Proposed | LTK Sorcery |
| 刚烈 | Unyielding | Proposed | LTK |
| 突袭 | Raid | Proposed | LTK Assault |
| 裸衣 | Bare-Chested | Proposed | LTK Armorless |
| 天妒 | Envy of Heaven | Proposed | LTK Talented |
| 遗计 | Last Plan | Proposed | LTK Legacy |
| 倾国 | Captivating | Proposed | LTK Gorgeous |
| 洛神 | Goddess of the Luo | Proposed | LTK Siren |
| 急救 | First Aid | Proposed | LTK Triage; LTK swaps the two healing names |
| 青囊 | Green Satchel | Proposed | LTK First Aid |
| 无双 | Peerless | Proposed | LTK Unrivaled |
| 离间 | Sow Strife | Proposed | LTK Mischief |
| 闭月 | Eclipse the Moon | Proposed | LTK Eclipse |

### Play

| 中文 | English | Status | Notes |
| --- | --- | --- | --- |
| 技能 | ability | Official | LTK says ability, not skill |
| 体力 | life | Official | LTK life points |
| 体力上限 | max life | Official | LTK 3v3 rules |
| 手牌 | hand | Official | LTK hand cards |
| 判定 | judgment | Official | LTK |
| 准备 / 判定 / 摸牌 / 出牌 / 弃牌 / 结束阶段 | Start / Judgment / Draw / Play / Discard / End Phase | Official | LTK |
| 濒死 | near death | Official | LTK |
| 主公技 | Lord Ability | Official | WTK, follows the role names (LTK says Monarch Ability) |
| 锁定技 | Passive Ability | Official | LTK |
| 限定技 | One-off Ability | Proposed | Not in the LTK rulebook; LTK-based player text |
| 距离 | distance | Official | LTK |
| 攻击范围 | attack range | Official | LTK |

### Modes

| 中文 | English | Status | Notes |
| --- | --- | --- | --- |
| 经典身份局 | Identity mode | Proposed | LTK just calls it the standard game |
| 1v1 三将对决 | One vs One: Three Generals | Proposed | LTK One vs One |
| 三人斗地主 | Landlord (Dou Dizhu) | Proposed | Not in LTK |
| 2v2 同袍 | Two vs Two: Comrades | Proposed | Not in LTK |
| 3v3 统帅 | Three vs Three: Commanders | Proposed | LTK Three vs Three |

### Mode terms

| 中文 | English | Status | Notes |
| --- | --- | --- | --- |
| 地主 / 农民 | Landlord / Farmers | Proposed | Landlord mode sides |
| 飞扬 | Soar | Proposed | Landlord ability |
| 跋扈 | Overbearing | Proposed | Landlord ability |
| 共苦 | Shared Hardship | Proposed | Farmer ability when a teammate falls |
| 主帅 / 前锋 | Commander / Vanguard | Proposed | Three vs Three roles |
| 暖色方 / 冷色方 | Warm team / Cool team | Proposed | Team modes |
| 先选方 / 后选方 | First picker / Second picker | Proposed | One vs One sides |
| 阵营待定 | Team not set | Proposed | |
| 直接用牌 | Normal play | Proposed | Card mode toggle, as opposed to using a card through an ability |
