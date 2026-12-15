import { bundle, translate, type Lang, type Params } from "../i18n/core";
import { sgsNames, type SgsNameKey } from "./names";

/**
 * Sanguosha table text in both languages: mode and team labels, prompts,
 * buttons, hints, card and target reasons. Chinese strings are the original
 * copy. Card and ability names come in as params from sgsNames (names.ts).
 * English follows docs/i18n-glossary.md.
 */
export const sgsPrompts = bundle(
  {
    // Modes and teams
    "sgs.mode.identity.name": "经典身份局",
    "sgs.mode.identity.edition": "经典标准版",
    "sgs.mode.identity.summary":
      "主公先五选一，其余三选一（十人两选一）；四人主公不加体力。六、八人可选双内奸，十人固定双内奸。",
    "sgs.mode.duel.name": "1v1 三将对决",
    "sgs.mode.duel.edition": "2011 经典规则",
    "sgs.mode.duel.summary":
      "十将明暗轮选，各取五将，秘密安排三将顺序。先选方后行动；先行动者首摸少一张，三将全败才落败。",
    "sgs.mode.landlord.name": "三人斗地主",
    "sgs.mode.landlord.edition": "2024 面杀规则 · 经典将池",
    "sgs.mode.landlord.summary":
      "三张候选先叫分，地主追加两张候选及一点体力；地主飞扬、跋扈，农民队友阵亡可发动共苦。",
    "sgs.mode.two-v-two.name": "2v2 同袍",
    "sgs.mode.two-v-two.edition": "经典2v2 · 2024面杀选将",
    "sgs.mode.two-v-two.summary":
      "先选队，每队共享十将；1、4号对2、3号，依座次行动。1号首摸少一张，4号起手多一张；可查看队友手牌，队友阵亡摸一张。",
    "sgs.mode.three-v-three.name": "3v3 统帅",
    "sgs.mode.three-v-three.edition": "2011 经典规则",
    "sgs.mode.three-v-three.summary":
      "每方主帅从八将中部署三将；双方交替选择主帅或前锋行动，击败对方主帅获胜，不加入闪电。",
    "sgs.mode.label": "{name} · {count}人",
    "sgs.mode.team.unset": "阵营待定",
    "sgs.mode.team.landlord": "地主",
    "sgs.mode.team.farmers": "农民",
    "sgs.mode.team.firstPicker": "先选方",
    "sgs.mode.team.secondPicker": "后选方",
    "sgs.mode.team.warm": "暖色方",
    "sgs.mode.team.cool": "冷色方",
    "sgs.mode.team.warmLeader": "暖色方主帅",
    "sgs.mode.team.coolLeader": "冷色方主帅",
    "sgs.mode.team.warmVanguard": "暖色方前锋",
    "sgs.mode.team.coolVanguard": "冷色方前锋",
    // Landlord mode abilities, which names.ts doesn't list
    "sgs.mode.skill.feiyang": "飞扬",
    "sgs.mode.skill.gongku": "共苦",
    // Interaction modes and generic buttons
    "sgs.prompt.mode.normal": "直接用牌",
    "sgs.prompt.mode.guicai": "{skill}换判",
    "sgs.prompt.mode.yijiGive": "分配{skill}牌",
    "sgs.prompt.mode.feiyang": "{skill}弃牌",
    "sgs.prompt.someone": "该角色",
    "sgs.prompt.ability": "技能",
    "sgs.prompt.weapon": "武器",
    "sgs.prompt.effect": "效果",
    "sgs.prompt.invoke": "发动{skill}",
    "sgs.prompt.decline": "不发动{skill}",
    "sgs.prompt.stop": "停止{skill}",
    "sgs.prompt.useCard": "使用{card}",
    "sgs.prompt.playCard": "打出{card}",
    "sgs.prompt.dontPlay": "不出{card}",
    "sgs.prompt.normalDiscard": "正常弃牌",
    "sgs.prompt.normalDraw": "正常摸牌",
    // Prompts: who acts and what they are asked
    "sgs.prompt.finished.title": "本局结束",
    "sgs.prompt.finished.text": "可查看公开身份与牌桌记录。",
    "sgs.prompt.dead.title": "你已阵亡",
    "sgs.prompt.dead.text": "可继续查看公开战况。",
    "sgs.prompt.wait.title": "等待{name}",
    "sgs.prompt.wait.text": "可以查看自己的牌与规则，等待行动交接。",
    "sgs.prompt.unavailable.title": "该技能暂不可用",
    "sgs.prompt.unavailable.text": "请切换回当前可用的操作方式。",
    "sgs.prompt.feiyang.title": "{skill}：移除判定牌",
    "sgs.prompt.feiyang.text":
      "选择两张不同的手牌或装备作为费用，再选择自己判定区的一张牌。判定牌不能支付费用。",
    "sgs.prompt.feiyang.confirm": "弃牌并移除判定牌",
    "sgs.prompt.gongku.title": "{skill}：队友阵亡",
    "sgs.prompt.gongku.text": "可以回复一点体力或摸两张牌，也可以放弃。本局仅此一次。",
    "sgs.prompt.gongku.confirm": "确认{skill}选择",
    "sgs.prompt.teamTurn.title": "统率本方行动",
    "sgs.prompt.teamTurn.text":
      "选择本方本轮尚未行动的角色。选择前锋后，另一名尚未行动的前锋会接续行动。",
    "sgs.prompt.teamTurn.confirm": "确认行动者",
    "sgs.prompt.jianxiong.text": "是否获得造成这次伤害的牌？",
    "sgs.prompt.guanxing.text": "是否查看并调整牌堆顶的牌？",
    "sgs.prompt.drawOne": "是否摸一张牌？",
    "sgs.prompt.drawTwo": "是否摸两张牌？",
    "sgs.prompt.jizhi.text": "是否摸一张牌，再继续结算锦囊？",
    "sgs.prompt.tiandu.text": "是否获得当前判定牌？",
    "sgs.prompt.fankui.text": "是否获得{name}的一张手牌或装备？",
    "sgs.prompt.yiji.text": "是否摸两张牌并逐张分配？",
    "sgs.prompt.luoshen.text": "是否判定？黑色牌归你，之后可以继续。",
    "sgs.prompt.ganglie.text": "是否判定？非红桃时令伤害来源弃牌或受伤。",
    "sgs.prompt.tieji.text": "是否对{name}判定？红色则其不能出闪。",
    "sgs.prompt.keji.text": "本阶段没有使用或打出杀，可以跳过弃牌。",
    "sgs.prompt.tuxi.text": "选择一至两名有手牌的其他角色，各随机拿一张手牌。",
    "sgs.prompt.yingzi.text": "是否多摸一张牌？",
    "sgs.prompt.luoyi.text": "是否少摸一张牌，使本回合杀和决斗伤害加一？",
    "sgs.prompt.arrange.title": "排列{skill}牌",
    "sgs.prompt.arrange.text": "将所有私有候选分配到牌堆顶或底，按显示顺序放回。",
    "sgs.prompt.arrange.confirm": "确认{skill}顺序",
    "sgs.prompt.guess.title": "{skill}：猜花色",
    "sgs.prompt.guess.text": "选择一种花色；猜错先受一点伤害，之后获得那张牌。",
    "sgs.prompt.guess.confirm": "确认花色",
    "sgs.prompt.choose.title": "选择{name}的牌",
    "sgs.prompt.choose.fankui": "可选随机手牌或一张公开装备，不能选择判定区。",
    "sgs.prompt.choose.any": "可选随机手牌、公开装备或判定区的牌。",
    "sgs.prompt.choose.confirm": "确认选牌",
    "sgs.prompt.ice.title": "{card}：弃置目标牌",
    "sgs.prompt.ice.text": "选择{name}的手牌或装备，还需弃{count}张；不能中途放弃。",
    "sgs.prompt.ice.confirm": "弃置此牌",
    "sgs.prompt.grace.text": "从公开展示的牌中选择一张获得。",
    "sgs.prompt.grace.confirm": "获得此牌",
    "sgs.prompt.give.text": "选择本次{skill}牌和一名存活角色，可以交给自己。",
    "sgs.prompt.give.confirm": "确认分配",
    "sgs.prompt.guicai.title": "{skill}：替换判定牌",
    "sgs.prompt.guicai.text": "选择一张手牌换判；不能使用装备区的牌。",
    "sgs.prompt.guicai.confirm": "确认换判",
    "sgs.prompt.ganglieCost.title": "{skill}：弃牌或受伤",
    "sgs.prompt.ganglieCost.text": "选择两张不同手牌弃置，或受到一点伤害。",
    "sgs.prompt.ganglieCost.confirm": "弃置两张手牌",
    "sgs.prompt.ganglieCost.pass": "受到1点伤害",
    "sgs.prompt.doubleSword.text": "弃一张手牌，或让出杀者摸一张牌。",
    "sgs.prompt.doubleSword.confirm": "弃置一张手牌",
    "sgs.prompt.doubleSword.pass": "让对方摸一张牌",
    "sgs.prompt.liuli.title": "{skill}：转移杀",
    "sgs.prompt.liuli.text": "以{skill}选择一张手牌或装备，再选择弃牌后攻击范围内的其他角色。",
    "sgs.prompt.lordAid.title": "为{name}提供{card}",
    "sgs.prompt.lordAid.text": "目标已由主公固定，不需要重新选择目标。",
    "sgs.prompt.lordAid.confirm": "提供{card}",
    "sgs.prompt.lordAid.pass": "不提供援助",
    "sgs.prompt.respond.title": "请打出{card}",
    "sgs.prompt.respond.text": "{name}的{source}需要响应。{rest}",
    "sgs.prompt.respond.more": "仍需{count}张，每次提交一张。",
    "sgs.prompt.respond.one": "选择对应的牌，或明确放弃。",
    "sgs.prompt.nullify.recounter": "是否反无懈？",
    "sgs.prompt.nullify.use": "是否使用{card}？",
    "sgs.prompt.nullify.text": "当前锦囊作用于{name}；{rest}",
    "sgs.prompt.nullify.canceled": "效果已被抵消，可再次反制。",
    "sgs.prompt.nullify.open": "可以出无懈，或放弃本次响应。",
    "sgs.prompt.nullify.confirmRecounter": "反无懈",
    "sgs.prompt.nullify.pass": "不使用无懈",
    "sgs.prompt.rescue.title": "救援{name}",
    "sgs.prompt.rescue.text": "选择桃或适用的急救材料；每次提交一张，直到脱离濒死。",
    "sgs.prompt.rescue.confirm": "使用桃救援",
    "sgs.prompt.rescue.pass": "放弃本次救援",
    "sgs.prompt.collateral.title": "借刀：出杀或交出武器",
    "sgs.prompt.collateral.text": "杀的必选目标为{name}。方天可另选附加目标。",
    "sgs.prompt.collateral.pass": "不出杀，交出武器",
    "sgs.prompt.axe.title": "{card}：强制命中",
    "sgs.prompt.axe.text": "弃两张手牌或其他装备，不能弃{card}本身。",
    "sgs.prompt.axe.confirm": "支付两张牌",
    "sgs.prompt.blade.title": "{card}：追杀",
    "sgs.prompt.blade.text": "可继续对{name}出杀，无需重新选择目标。",
    "sgs.prompt.blade.confirm": "继续出杀",
    "sgs.prompt.blade.pass": "不追杀",
    "sgs.prompt.bow.title": "{card}：弃置坐骑",
    "sgs.prompt.bow.text": "选择{name}的一张公开坐骑，或不发动。",
    "sgs.prompt.bow.confirm": "弃置此坐骑",
    "sgs.prompt.weapon.ice": "防止本次伤害，改为依次弃置目标两张手牌或装备。",
    "sgs.prompt.weapon.swords": "是否让目标选择弃一张手牌或让你摸一张牌？",
    "sgs.prompt.weapon.pass": "不发动武器",
    "sgs.prompt.discard.title": "弃置{count}张手牌",
    "sgs.prompt.discard.text": "手牌上限为当前体力{hp}；只选择手牌。",
    "sgs.prompt.discard.confirm": "确认弃置{count}张",
    "sgs.prompt.jijiang.text": "先选择合法目标，再请蜀将提供杀。无需选择自己的牌。",
    "sgs.prompt.fanjian.text": "选择一名其他角色；送出的牌由服务器随机抽取。",
    "sgs.prompt.play.title": "你的出牌阶段",
    "sgs.prompt.play.text": "选择可用的牌，再选择高亮目标；无目标的牌可直接确认。",
    "sgs.prompt.play.confirm": "使用所选牌",
    "sgs.prompt.lijian.first": "决斗发起者",
    "sgs.prompt.lijian.second": "决斗目标（先出杀）",
    // Why a card can or can't be chosen
    "sgs.prompt.card.notInZone": "这张牌不属于当前可选区域。",
    "sgs.prompt.card.needRed": "此技能需要红色牌。",
    "sgs.prompt.card.needBlack": "此技能需要黑色牌。",
    "sgs.prompt.card.needDiamond": "{skill}需要方块牌。",
    "sgs.prompt.card.longdan": "{skill}只能转换手牌中的杀或闪。",
    "sgs.prompt.card.axeItself": "不能弃置正在发动的{card}。",
    "sgs.prompt.card.need": "当前需要{card}，这张牌不能直接响应。",
    "sgs.prompt.card.jink": "闪只能在需要闪的响应中打出。",
    "sgs.prompt.card.nullification": "无懈可击只能在对应的响应窗口使用。",
    "sgs.prompt.card.fullLife": "你当前体力已满，不能对自己使用桃。",
    "sgs.prompt.card.slashLimit": "本阶段已使用过杀，达到{count}次上限。",
    "sgs.prompt.card.lightning": "你的判定区已有闪电。",
    "sgs.prompt.card.deselect": "再次点击取消选择。",
    "sgs.prompt.card.tooMany": "最多选择{count}张牌，请先取消一张。",
    "sgs.prompt.card.stale": "已有选择已失效，请重新选择。",
    "sgs.prompt.card.material": "可作为本次操作的材料。",
    "sgs.prompt.card.ok": "可以选择；需要目标时会显示可选角色。",
    "sgs.prompt.card.needCount": "这项操作需要{count}张可用牌。",
    "sgs.prompt.card.noCompletion": "当前没有符合条件的目标或完整选择。",
    "sgs.prompt.card.switch": "{reason} 可切换{modes}使用。",
    // Why a character can or can't be a target
    "sgs.prompt.target.notYourTurn": "当前由其他玩家操作。",
    "sgs.prompt.target.none": "这项操作无需指定目标。",
    "sgs.prompt.target.gone": "该角色不存在或已阵亡。",
    "sgs.prompt.target.cantUse": "当前不能发动{skill}。",
    "sgs.prompt.target.giveOther": "{skill}必须交给其他角色。",
    "sgs.prompt.target.notSelf": "{skill}不能转给自己。",
    "sgs.prompt.target.notSource": "{skill}不能转给出杀者。",
    "sgs.prompt.target.emptySlash": "{skill}：没有手牌，不能成为杀的目标。",
    "sgs.prompt.target.liuliRange": "弃牌后距离{distance}，超出攻击范围{range}。",
    "sgs.prompt.target.usedThisPhase": "本阶段已发动过{skill}。",
    "sgs.prompt.target.other": "{skill}必须选择其他角色。",
    "sgs.prompt.target.male": "{skill}只能选择男性角色。",
    "sgs.prompt.target.anotherDuelist": "必须选择另一名决斗角色。",
    "sgs.prompt.target.emptyDuel": "{skill}：不能作为{source}的决斗目标。",
    "sgs.prompt.target.noHand": "该角色没有手牌，不能成为{skill}目标。",
    "sgs.prompt.target.twoCards": "{skill}需要两张手牌。",
    "sgs.prompt.target.another": "{skill}必须选择另一名角色。",
    "sgs.prompt.target.jieyinFull": "该角色体力已满，{skill}需要受伤男性。",
    "sgs.prompt.target.wounded": "{skill}需要选择已受伤的角色。",
    "sgs.prompt.target.noHandSelf": "没有手牌，不能发动{skill}。",
    "sgs.prompt.target.holderFirst": "借刀先选择其他持武器角色。",
    "sgs.prompt.target.noWeapon": "该角色没有装备武器。",
    "sgs.prompt.target.notHolder": "杀的目标不能是持刀者自己。",
    "sgs.prompt.target.holderRange": "与持刀者距离{distance}，超出其攻击范围{range}。",
    "sgs.prompt.target.notYourself": "这张牌不能指定自己。",
    "sgs.prompt.target.emptyNew": "{skill}：没有手牌，不能成为杀或决斗的新目标。",
    "sgs.prompt.target.modest": "{skill}：不能成为顺手牵羊或乐不思蜀的目标。",
    "sgs.prompt.target.fixed": "必选的出杀目标已经固定，不需要再次选择。",
    "sgs.prompt.target.range": "距离{distance}，超出攻击范围{range}。",
    "sgs.prompt.target.snatch": "距离{distance}，顺手牵羊要求距离1。",
    "sgs.prompt.target.nothing": "该角色的手牌、装备和判定区都没有可选的牌。",
    "sgs.prompt.target.contented": "该角色的判定区已有乐不思蜀。",
    // Hints under the selected cards
    "sgs.prompt.hint.feiyang":
      "选择两张不同的手牌或装备作为费用，再选择自己判定区的一张牌移除；也可放弃。",
    "sgs.prompt.hint.lordAid": "代主公提供{card}。目标已固定，不需要重新选择；可放弃。",
    "sgs.prompt.hint.rende":
      "选择任意数量的手牌和一名其他角色；本回合累计给出至少两张时回复 1 点体力。",
    "sgs.prompt.hint.jijiang": "选择主公攻击范围内的一名合法目标，请其他蜀势力角色提供杀。",
    "sgs.prompt.hint.liuli":
      "选择一张手牌或装备，再选一名你弃牌后的攻击范围内角色；不能选出杀者、自己或空城角色。",
    "sgs.prompt.hint.lijian":
      "选择一张手牌或装备，再依次选决斗发起者和目标（目标先出杀）。两人须为其他男性，空城只能选作发起者。",
    "sgs.prompt.hint.guicai": "选择一张手牌替换当前判定牌，或放弃{skill}。不能用装备区的牌。",
    "sgs.prompt.hint.yijiGive": "从本次{skill}牌中选一张，再选一名存活角色（可选自己），逐张分配。",
    "sgs.prompt.hint.jieyin":
      "选择两张不同手牌和一名其他受伤男性。双方各回复 1 点体力；你可以未受伤。",
    "sgs.prompt.hint.fanjian":
      "选择一名其他角色。随机抽出一张手牌，猜错先受到 1 点伤害；结算后存活才获得该牌。",
    "sgs.prompt.hint.ganglieCost": "选择两张不同的手牌弃置（不能用装备），或选择受到 1 点伤害。",
    "sgs.prompt.hint.tuxi": "选择一至两名有手牌的其他角色。",
    "sgs.prompt.hint.discard": "请选择 {count} 张手牌弃置。",
    "sgs.prompt.hint.targets": "选择 {count} 名目标；可选目标已启用。",
    "sgs.prompt.hint.targetRange": "选择 {min}–{max} 名目标；可选目标已启用。",
    "sgs.prompt.hint.materials": "先选择可用的手牌或装备作为材料。",
    "sgs.prompt.hint.pick": "先选择一张可用手牌；需要目标时，再点选角色。",
    "sgs.prompt.hint.invalid": "所选牌不符合当前操作，请更换手牌或使用适用的技能。",
    "sgs.prompt.hint.noTarget": "这项操作不需要指定目标，可以确认。",
  },
  {
    // Modes and teams
    "sgs.mode.identity.name": "Identity mode",
    "sgs.mode.identity.edition": "Classic standard edition",
    "sgs.mode.identity.summary":
      "The Lord picks one of five generals, everyone else one of three (one of two with ten players); with four players the Lord gets no extra life. Six or eight players can have two Spies; ten players always do.",
    "sgs.mode.duel.name": "One vs One: Three Generals",
    "sgs.mode.duel.edition": "2011 classic rules",
    "sgs.mode.duel.summary":
      "Take turns drafting from ten generals, some face up and some face down, five each, then secretly set the order of three. The first picker acts second; whoever acts first draws one fewer card on the first draw. You lose only when all three generals are defeated.",
    "sgs.mode.landlord.name": "Landlord (Dou Dizhu)",
    "sgs.mode.landlord.edition": "2024 tabletop rules · classic generals",
    "sgs.mode.landlord.summary":
      "Bid after seeing three candidate generals; the Landlord gets two more candidates and 1 extra life. The Landlord has Soar and Overbearing; a Farmer whose teammate dies can use Shared Hardship.",
    "sgs.mode.two-v-two.name": "Two vs Two: Comrades",
    "sgs.mode.two-v-two.edition": "Classic 2v2 · 2024 tabletop draft",
    "sgs.mode.two-v-two.summary":
      "Pick teams first; each team shares ten generals. Seats 1 and 4 play seats 2 and 3, in seat order. Seat 1 draws one fewer card on the first draw and seat 4 starts with one extra card. You can see your teammate's hand, and you draw a card when your teammate dies.",
    "sgs.mode.three-v-three.name": "Three vs Three: Commanders",
    "sgs.mode.three-v-three.edition": "2011 classic rules",
    "sgs.mode.three-v-three.summary":
      "Each Commander deploys three of eight generals. The teams take turns acting with their Commander or their Vanguards. Defeat the enemy Commander to win. Lightning is not used.",
    "sgs.mode.label": "{name} · {count} players",
    "sgs.mode.team.unset": "Team not set",
    "sgs.mode.team.landlord": "Landlord",
    "sgs.mode.team.farmers": "Farmers",
    "sgs.mode.team.firstPicker": "First picker",
    "sgs.mode.team.secondPicker": "Second picker",
    "sgs.mode.team.warm": "Warm team",
    "sgs.mode.team.cool": "Cool team",
    "sgs.mode.team.warmLeader": "Warm Commander",
    "sgs.mode.team.coolLeader": "Cool Commander",
    "sgs.mode.team.warmVanguard": "Warm Vanguard",
    "sgs.mode.team.coolVanguard": "Cool Vanguard",
    "sgs.mode.skill.feiyang": "Soar",
    "sgs.mode.skill.gongku": "Shared Hardship",
    // Interaction modes and generic buttons
    "sgs.prompt.mode.normal": "Normal play",
    "sgs.prompt.mode.guicai": "Swap with {skill}",
    "sgs.prompt.mode.yijiGive": "Hand out {skill} cards",
    "sgs.prompt.mode.feiyang": "Discard for {skill}",
    "sgs.prompt.someone": "this character",
    "sgs.prompt.ability": "Ability",
    "sgs.prompt.weapon": "Weapon",
    "sgs.prompt.effect": "effect",
    "sgs.prompt.invoke": "Use {skill}",
    "sgs.prompt.decline": "Don't use {skill}",
    "sgs.prompt.stop": "Stop {skill}",
    "sgs.prompt.useCard": "Use {card}",
    "sgs.prompt.playCard": "Play {card}",
    "sgs.prompt.dontPlay": "Don't play {card}",
    "sgs.prompt.normalDiscard": "Discard as usual",
    "sgs.prompt.normalDraw": "Draw as usual",
    // Prompts: who acts and what they are asked
    "sgs.prompt.finished.title": "Game over",
    "sgs.prompt.finished.text": "You can see the revealed roles and the table log.",
    "sgs.prompt.dead.title": "You're out",
    "sgs.prompt.dead.text": "You can keep watching the game.",
    "sgs.prompt.wait.title": "Waiting for {name}",
    "sgs.prompt.wait.text": "You can look at your cards and the rules while you wait.",
    "sgs.prompt.unavailable.title": "This ability can't be used now",
    "sgs.prompt.unavailable.text": "Switch back to an action you can use now.",
    "sgs.prompt.feiyang.title": "{skill}: remove a judgment card",
    "sgs.prompt.feiyang.text":
      "Choose two different hand cards or equipment as the cost, then a card in your judgment area. Judgment cards can't pay the cost.",
    "sgs.prompt.feiyang.confirm": "Discard and remove",
    "sgs.prompt.gongku.title": "{skill}: your teammate is out",
    "sgs.prompt.gongku.text":
      "Recover 1 life or draw two cards, or pass. You can do this once per game.",
    "sgs.prompt.gongku.confirm": "Confirm {skill}",
    "sgs.prompt.teamTurn.title": "Choose who acts for your team",
    "sgs.prompt.teamTurn.text":
      "Choose a character on your team who hasn't acted this round. If you choose a Vanguard, the other Vanguard who hasn't acted goes next.",
    "sgs.prompt.teamTurn.confirm": "Confirm",
    "sgs.prompt.jianxiong.text": "Take the card that dealt this damage?",
    "sgs.prompt.guanxing.text": "Look at the top cards of the deck and rearrange them?",
    "sgs.prompt.drawOne": "Draw a card?",
    "sgs.prompt.drawTwo": "Draw two cards?",
    "sgs.prompt.jizhi.text": "Draw a card, then let the scroll resolve?",
    "sgs.prompt.tiandu.text": "Take the current judgment card?",
    "sgs.prompt.fankui.text": "Take a hand card or equipment from {name}?",
    "sgs.prompt.yiji.text": "Draw two cards and hand them out one at a time?",
    "sgs.prompt.luoshen.text": "Make a judgment? Black cards go to you, and you can keep going.",
    "sgs.prompt.ganglie.text":
      "Make a judgment? If it isn't a heart, the damage source must discard or take damage.",
    "sgs.prompt.tieji.text": "Make a judgment against {name}? On red, they can't play a Dodge.",
    "sgs.prompt.keji.text":
      "You didn't use or play a Strike this phase, so you can skip discarding.",
    "sgs.prompt.tuxi.text":
      "Choose one or two other characters with hand cards and take a random hand card from each.",
    "sgs.prompt.yingzi.text": "Draw one extra card?",
    "sgs.prompt.luoyi.text":
      "Draw one fewer card so your Strikes and Duels deal 1 extra damage this turn?",
    "sgs.prompt.arrange.title": "Arrange the {skill} cards",
    "sgs.prompt.arrange.text":
      "Put each card on the top or bottom of the deck. They go back in the order shown.",
    "sgs.prompt.arrange.confirm": "Confirm {skill} order",
    "sgs.prompt.guess.title": "{skill}: guess a suit",
    "sgs.prompt.guess.text":
      "Choose a suit. If you guess wrong, you take 1 damage first. Then you get that card.",
    "sgs.prompt.guess.confirm": "Confirm suit",
    "sgs.prompt.choose.title": "Choose a card from {name}",
    "sgs.prompt.choose.fankui":
      "Choose a random hand card or a face-up equipment card. The judgment area is off limits.",
    "sgs.prompt.choose.any":
      "Choose a random hand card, a face-up equipment card or a card in the judgment area.",
    "sgs.prompt.choose.confirm": "Confirm card",
    "sgs.prompt.ice.title": "{card}: discard the target's cards",
    "sgs.prompt.ice.text": {
      one: "Choose one of {name}'s hand cards or equipment. {count} more card to discard; you can't stop partway.",
      other:
        "Choose one of {name}'s hand cards or equipment. {count} more cards to discard; you can't stop partway.",
    },
    "sgs.prompt.ice.confirm": "Discard this card",
    "sgs.prompt.grace.text": "Choose one of the revealed cards to take.",
    "sgs.prompt.grace.confirm": "Take this card",
    "sgs.prompt.give.text":
      "Choose one of the {skill} cards and a living character. You can give it to yourself.",
    "sgs.prompt.give.confirm": "Give",
    "sgs.prompt.guicai.title": "{skill}: replace the judgment card",
    "sgs.prompt.guicai.text":
      "Choose a hand card to replace the judgment card. Cards in your equipment area can't be used.",
    "sgs.prompt.guicai.confirm": "Replace",
    "sgs.prompt.ganglieCost.title": "{skill}: discard or take damage",
    "sgs.prompt.ganglieCost.text": "Discard two different hand cards, or take 1 damage.",
    "sgs.prompt.ganglieCost.confirm": "Discard two cards",
    "sgs.prompt.ganglieCost.pass": "Take 1 damage",
    "sgs.prompt.doubleSword.text": "Discard a hand card, or let the Strike's user draw a card.",
    "sgs.prompt.doubleSword.confirm": "Discard a card",
    "sgs.prompt.doubleSword.pass": "Let them draw",
    "sgs.prompt.liuli.title": "{skill}: redirect the Strike",
    "sgs.prompt.liuli.text":
      "For {skill}, choose a hand card or equipment, then another character in your attack range after the discard.",
    "sgs.prompt.lordAid.title": "Give {name} a {card}",
    "sgs.prompt.lordAid.text": "The Lord has already chosen the target, so you don't need to.",
    "sgs.prompt.lordAid.confirm": "Give {card}",
    "sgs.prompt.lordAid.pass": "Don't help",
    "sgs.prompt.respond.title": "Play a {card}",
    "sgs.prompt.respond.text": "{name}'s {source} needs a response. {rest}",
    "sgs.prompt.respond.more": "{count} more needed. Play one at a time.",
    "sgs.prompt.respond.one": "Choose the matching card, or pass.",
    "sgs.prompt.nullify.recounter": "Negate the Negation?",
    "sgs.prompt.nullify.use": "Use {card}?",
    "sgs.prompt.nullify.text": "The current scroll affects {name}. {rest}",
    "sgs.prompt.nullify.canceled": "Its effect was canceled; you can counter again.",
    "sgs.prompt.nullify.open": "You can play a Negation, or pass.",
    "sgs.prompt.nullify.confirmRecounter": "Negate it",
    "sgs.prompt.nullify.pass": "Don't negate",
    "sgs.prompt.rescue.title": "Save {name}",
    "sgs.prompt.rescue.text":
      "Choose a Peach or a card for First Aid. Play one at a time until they're no longer near death.",
    "sgs.prompt.rescue.confirm": "Save with Peach",
    "sgs.prompt.rescue.pass": "Don't save",
    "sgs.prompt.collateral.title": "Borrowed Sword: play a Strike or give up your weapon",
    "sgs.prompt.collateral.text":
      "The Strike must target {name}. With the Heavenly Double Halberd you can add targets.",
    "sgs.prompt.collateral.pass": "Give up weapon",
    "sgs.prompt.axe.title": "{card}: force a hit",
    "sgs.prompt.axe.text": "Discard two hand cards or other equipment, not the {card} itself.",
    "sgs.prompt.axe.confirm": "Pay two cards",
    "sgs.prompt.blade.title": "{card}: strike again",
    "sgs.prompt.blade.text":
      "You can play another Strike at {name} without choosing the target again.",
    "sgs.prompt.blade.confirm": "Strike again",
    "sgs.prompt.blade.pass": "Don't strike again",
    "sgs.prompt.bow.title": "{card}: discard a mount",
    "sgs.prompt.bow.text": "Choose one of {name}'s face-up mounts, or skip it.",
    "sgs.prompt.bow.confirm": "Discard this mount",
    "sgs.prompt.weapon.ice":
      "Prevent this damage and discard two of the target's hand cards or equipment, one at a time, instead.",
    "sgs.prompt.weapon.swords":
      "Make the target choose: discard a hand card or let you draw a card?",
    "sgs.prompt.weapon.pass": "Don't use weapon",
    "sgs.prompt.discard.title": {
      one: "Discard {count} hand card",
      other: "Discard {count} hand cards",
    },
    "sgs.prompt.discard.text":
      "Your hand limit is your current life, {hp}. Choose hand cards only.",
    "sgs.prompt.discard.confirm": "Discard {count}",
    "sgs.prompt.jijiang.text":
      "Choose a valid target, then ask the Shu generals for a Strike. You don't need to choose any of your cards.",
    "sgs.prompt.fanjian.text": "Choose another character. The card you give is picked at random.",
    "sgs.prompt.play.title": "Your Play Phase",
    "sgs.prompt.play.text":
      "Choose a card you can use, then a highlighted target. Cards without a target can be confirmed right away.",
    "sgs.prompt.play.confirm": "Use card",
    "sgs.prompt.lijian.first": "Duel challenger",
    "sgs.prompt.lijian.second": "Duel target (plays a Strike first)",
    // Why a card can or can't be chosen
    "sgs.prompt.card.notInZone": "This card isn't in the area you can choose from.",
    "sgs.prompt.card.needRed": "This ability needs a red card.",
    "sgs.prompt.card.needBlack": "This ability needs a black card.",
    "sgs.prompt.card.needDiamond": "{skill} needs a diamond card.",
    "sgs.prompt.card.longdan":
      "{skill} can only turn a Strike or Dodge in your hand into the other.",
    "sgs.prompt.card.axeItself": "You can't discard the {card} you're using.",
    "sgs.prompt.card.need": "A {card} is needed now. This card can't be used to respond.",
    "sgs.prompt.card.jink": "A Dodge can only be played when a Dodge is needed.",
    "sgs.prompt.card.nullification": "Negation can only be used in response to a scroll.",
    "sgs.prompt.card.fullLife": "Your life is full, so you can't use a Peach on yourself.",
    "sgs.prompt.card.slashLimit": {
      one: "You've already used {count} Strike this phase, the most you can.",
      other: "You've already used {count} Strikes this phase, the most you can.",
    },
    "sgs.prompt.card.lightning": "Your judgment area already has Lightning.",
    "sgs.prompt.card.deselect": "Click again to deselect.",
    "sgs.prompt.card.tooMany": {
      one: "You can choose at most {count} card. Deselect one first.",
      other: "You can choose at most {count} cards. Deselect one first.",
    },
    "sgs.prompt.card.stale": "Your selection is no longer valid. Choose again.",
    "sgs.prompt.card.material": "You can use this card for this action.",
    "sgs.prompt.card.ok":
      "You can choose this card. If it needs a target, valid characters light up.",
    "sgs.prompt.card.needCount": {
      one: "This action needs {count} usable card.",
      other: "This action needs {count} usable cards.",
    },
    "sgs.prompt.card.noCompletion": "There's no valid target or complete choice right now.",
    "sgs.prompt.card.switch": "{reason} You can switch to {modes}.",
    // Why a character can or can't be a target
    "sgs.prompt.target.notYourTurn": "Another player is acting now.",
    "sgs.prompt.target.none": "This action doesn't need a target.",
    "sgs.prompt.target.gone": "That character isn't in the game or is out.",
    "sgs.prompt.target.cantUse": "You can't use {skill} now.",
    "sgs.prompt.target.giveOther": "{skill} cards must go to another character.",
    "sgs.prompt.target.notSelf": "{skill} can't redirect to yourself.",
    "sgs.prompt.target.notSource": "{skill} can't redirect to the Strike's user.",
    "sgs.prompt.target.emptySlash":
      "{skill}: no hand cards, so they can't be targeted by a Strike.",
    "sgs.prompt.target.liuliRange":
      "After the discard the distance is {distance}, beyond your attack range of {range}.",
    "sgs.prompt.target.usedThisPhase": "You've already used {skill} this phase.",
    "sgs.prompt.target.other": "{skill} must target another character.",
    "sgs.prompt.target.male": "{skill} can only target a male character.",
    "sgs.prompt.target.anotherDuelist": "Choose a different character for the Duel.",
    "sgs.prompt.target.emptyDuel": "{skill}: can't be the Duel target for {source}.",
    "sgs.prompt.target.noHand":
      "That character has no hand cards, so they can't be a {skill} target.",
    "sgs.prompt.target.twoCards": "{skill} needs two hand cards.",
    "sgs.prompt.target.another": "{skill} must target another character.",
    "sgs.prompt.target.jieyinFull":
      "That character's life is full. {skill} needs a wounded male character.",
    "sgs.prompt.target.wounded": "{skill} needs a wounded character.",
    "sgs.prompt.target.noHandSelf": "You have no hand cards, so you can't use {skill}.",
    "sgs.prompt.target.holderFirst":
      "For Borrowed Sword, first choose another character with a weapon.",
    "sgs.prompt.target.noWeapon": "That character has no weapon equipped.",
    "sgs.prompt.target.notHolder": "The Strike can't target the weapon's holder.",
    "sgs.prompt.target.holderRange":
      "The distance from the weapon's holder is {distance}, beyond their attack range of {range}.",
    "sgs.prompt.target.notYourself": "This card can't target you.",
    "sgs.prompt.target.emptyNew":
      "{skill}: no hand cards, so they can't become a new target of a Strike or Duel.",
    "sgs.prompt.target.modest": "{skill}: can't be targeted by Snatch or Contentment.",
    "sgs.prompt.target.fixed":
      "The Strike's required target is already set; you don't need to choose it again.",
    "sgs.prompt.target.range": "The distance is {distance}, beyond your attack range of {range}.",
    "sgs.prompt.target.snatch": "The distance is {distance}; Snatch needs a distance of 1.",
    "sgs.prompt.target.nothing":
      "That character has no cards in hand, equipment or judgment area to choose.",
    "sgs.prompt.target.contented": "That character already has Contentment in their judgment area.",
    // Hints under the selected cards
    "sgs.prompt.hint.feiyang":
      "Choose two different hand cards or equipment as the cost, then a card in your judgment area to remove. Or pass.",
    "sgs.prompt.hint.lordAid":
      "Give a {card} for the Lord. The target is already set, so you don't choose one. You can pass.",
    "sgs.prompt.hint.rende":
      "Choose any number of hand cards and another character. Once you've given at least two cards this turn, you recover 1 life.",
    "sgs.prompt.hint.jijiang":
      "Choose a valid target in the Lord's attack range and ask the other Shu characters for a Strike.",
    "sgs.prompt.hint.liuli":
      "Choose a hand card or equipment, then a character in your attack range after the discard. Not the Strike's user, yourself or a character protected by Empty City.",
    "sgs.prompt.hint.lijian":
      "Choose a hand card or equipment, then the Duel challenger and the target (the target plays a Strike first). Both must be other male characters; a character protected by Empty City can only be the challenger.",
    "sgs.prompt.hint.guicai":
      "Choose a hand card to replace the current judgment card, or don't use {skill}. Equipment cards can't be used.",
    "sgs.prompt.hint.yijiGive":
      "Choose one of the {skill} cards, then a living character (you can choose yourself). Hand them out one at a time.",
    "sgs.prompt.hint.jieyin":
      "Choose two different hand cards and another wounded male character. You both recover 1 life; you don't need to be wounded.",
    "sgs.prompt.hint.fanjian":
      "Choose another character. One of your hand cards is drawn at random; if they guess its suit wrong, they take 1 damage first, and they get the card only if they survive.",
    "sgs.prompt.hint.ganglieCost":
      "Choose two different hand cards to discard (not equipment), or take 1 damage.",
    "sgs.prompt.hint.tuxi": "Choose one or two other characters who have hand cards.",
    "sgs.prompt.hint.discard": {
      one: "Choose {count} hand card to discard.",
      other: "Choose {count} hand cards to discard.",
    },
    "sgs.prompt.hint.targets": {
      one: "Choose {count} target. Valid targets are highlighted.",
      other: "Choose {count} targets. Valid targets are highlighted.",
    },
    "sgs.prompt.hint.targetRange": "Choose {min} to {max} targets. Valid targets are highlighted.",
    "sgs.prompt.hint.materials": "First choose a usable hand card or equipment.",
    "sgs.prompt.hint.pick":
      "First choose a usable hand card, then a character if it needs a target.",
    "sgs.prompt.hint.invalid":
      "The chosen card doesn't fit this action. Pick another card or use a suitable ability.",
    "sgs.prompt.hint.noTarget": "This action doesn't need a target. You can confirm.",
  },
);
export type SgsPromptKey = keyof typeof sgsPrompts.zh;

/** A prompt text in the given language. */
export const promptText = (lang: Lang, key: SgsPromptKey, params?: Params) =>
  translate(sgsPrompts, lang, key, params);

/** A card's name by id; an unknown id is shown as it is. */
export function cardName(id: string, lang: Lang = "zh") {
  const key = `sgs.card.${id}`;
  return key in sgsNames.zh ? translate(sgsNames, lang, key as SgsNameKey) : id;
}

/** An ability's name by id, including the Landlord mode abilities. */
export function skillName(id: string, lang: Lang = "zh") {
  const key = `sgs.skill.${id}`,
    mode = `sgs.mode.skill.${id}`;
  if (key in sgsNames.zh) return translate(sgsNames, lang, key as SgsNameKey);
  return mode in sgsPrompts.zh ? translate(sgsPrompts, lang, mode as SgsPromptKey) : id;
}
