"use client";
import { useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Anchor,
  BookOpen,
  Castle,
  Compass,
  House,
  Route,
  Search,
  Shield,
  Star,
  Users,
} from "lucide-react";
import { RESOURCES, LABEL, COLOR } from "@/lib/board";
import { DEVELOPMENT_CARDS, DEVELOPMENT_ORDER } from "@/lib/development-cards";
import { ResourceIcon } from "./board";
import { Cost } from "./cost-display";
import DevelopmentCard from "./development-card";

const CHAPTERS = [
  ["开始游戏", "目标 人数 新手 入门 操作 10分"],
  ["认识这座岛", "地形 资源 概率 数字 骰子 木材 砖块 羊毛 麦子 矿石 沙漠"],
  ["初始放置", "开局 顺序 倒序 起始 先手 村庄 道路"],
  ["一回合怎么进行", "回合 掷骰 生产 交易 建造 结束 银行 缺货"],
  ["建造与费用", "建设 费用 木材 砖块 羊毛 麦子 矿石 道路 村庄 城市 距离"],
  ["交易与港口", "交易 银行 港口 小船 报价 兑换 2:1 3:1 4:1"],
  ["强盗与弃牌", "强盗 七 7 弃牌 偷取 骑士"],
  ["发展卡全图鉴", "发展卡 骑士 修路 丰收 垄断 胜利点 25 卡牌"],
  ["荣誉与胜利", "最长道路 最大骑士军队 计分 胜利 平手 10分"],
  ["在线棋桌答疑", "断线 重连 刷新 手机 浏览器 邀请 音效 动画 手牌 房间 准备"],
  ["5–6 人扩展", "5 6 五 六 扩展 配对 主行动 额外行动 30 34 24 差异"],
];
function Example({ children }: { children: ReactNode }) {
  return (
    <aside className="book-example">
      <b>举个例子</b>
      <div>{children}</div>
    </aside>
  );
}
function Note({ children }: { children: ReactNode }) {
  return (
    <aside className="book-note">
      <Compass size={18} />
      <div>{children}</div>
    </aside>
  );
}
function Sub({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="book-section">
      <h3>{title}</h3>
      {children}
    </section>
  );
}
function Chapter({ page }: { page: number }) {
  if (page === 10)
    return (
      <>
        <p>
          已经会玩 3–4
          人基础版？扩展只需要记住以下差异。本网站采用新版「配对玩家」规则；首页另有直接从实战局面开始的扩展教学。
        </p>
        <Sub title="地图和牌堆扩大，费用与目标不变">
          <table className="expansion-rules-table">
            <thead>
              <tr>
                <th>项目</th>
                <th>3–4 人</th>
                <th>5–6 人</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["地形", "19 块 · 1 沙漠", "30 块 · 2 沙漠"],
                ["地形数量", "木4 / 砖3 / 羊4 / 麦4 / 矿3", "木6 / 砖5 / 羊6 / 麦6 / 矿5"],
                ["强盗", "1 个", "仍为 1 个"],
                ["资源供应", "每类 19 张", "每类 24 张"],
                ["发展卡", "25 张", "34 张"],
                ["港口", "9 个", "11 个"],
                ["获胜目标", "10 分", "仍为 10 分"],
              ].map((row) => (
                <tr key={row[0]}>
                  {row.map((cell, i) => (
                    <td key={i}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            扩展牌堆：20 骑士、5 胜利点、3 修路、3 丰收、3 垄断。额外港口为 1 个通用港口、1
            个羊毛港口。两种人数都使用全部扩展地形和卡牌。每人仍有 15 条路、5 座村庄、4
            座城市，费用完全不变；超过 7 张资源仍须弃半。
          </p>
        </Sub>
        <Sub title="Ⅰ 主行动 → Ⅱ 额外行动 → 下一组">
          <ol className="book-steps">
            <li>
              <b>主玩家：</b>照基础版正常掷骰，处理生产或 7，再交易、建造和用卡。
            </li>
            <li>
              <b>额外行动者：</b>是主玩家按座位顺序往后数第 3
              位。在主玩家结束后行动，不掷骰、不再次生产。
            </li>
            <li>
              <b>两人完成后：</b>主标记和额外标记各向后移动一个座位。新主玩家开始掷骰。
            </li>
          </ol>
          <Example>
            六人 A、B、C、D、E、F：A 主 → D 额外 → B 主 → E 额外 → C 主 → F 额外。五人
            A、B、C、D、E：A 主 → D 额外 → B 主 → E 额外 → C 主 → A
            额外。标记代表当前角色，不是固定队伍。
          </Example>
        </Sub>
        <Sub title="额外行动能做什么">
          <ul>
            <li>可以按通常规则建造道路、村庄、城市，购买任意数量发展卡。</li>
            <li>可以与银行或自己拥有的港口兑换。</li>
            <li>可以使用 1 张此前买到的行动发展卡。</li>
            <li>
              <b>不能与其他玩家交易。</b>双方都不能发起、接受或回应报价。
            </li>
            <li>不能掷骰，不会额外触发一轮生产。</li>
          </ul>
          <p>这不是旧版的「所有人特殊建造阶段」。只有拿到额外标记的那位朋友行动，其他人等待。</p>
        </Sub>
        <Sub title="发展卡：两次行动分别计算">
          <p>
            在自己主行动买到的卡，下次自己的额外行动可以用；额外行动买到的卡，下次自己的主行动可以用。刚买到的同一阶段仍不能用。主行动、额外行动分别最多使用
            1 张行动发展卡。胜利点卡仍然自动计分。
          </p>
          <p>
            额外行动打出骑士或修路，正常完成强盗或免费道路后继续额外行动，不会因此获得掷骰机会。
          </p>
        </Sub>
        <Sub title="额外行动也能立即赢">
          <p>
            当前主玩家或额外行动者达到至少 10
            分，立即获胜。主玩家先获胜时，不再执行配对玩家的额外行动。其他人即使在非自己行动时达到
            10 分，也须等到自己的主行动或额外行动开始。
          </p>
        </Sub>
        <Sub title="开局、随机地图与在线计时">
          <p>
            仍按正序、倒序各放一组村庄与道路，只按第二座村庄领取起始资源。本网站使用自由落子的随机开局；5
            人局没有第六人的中立建筑。
          </p>
          <p>
            延续本网站的随机地图方案：地形与港口洗牌，数字按扩展数量随机分配并避免红色 6/8
            相邻。扩展的 2、12 各 2 枚，3、4、5、6、8、9、10、11 各 3
            枚。这属于本网站的随机摆盘方式；官方扩展手册的可变摆盘使用字母顺序逆时针向内排列，跳过两片沙漠。
          </p>
          <p>
            主行动与额外行动分别获得房主设置的完整回合时间。额外行动超时直接结束，不会自动掷骰。骑士、免费道路等必要操作仍使用独立计时。轮到额外行动也会发出回合提示音。
          </p>
        </Sub>
        <Note>地图虽大，胜利仍只需 10 分。额外行动可更早花掉资源，但并没有提高弃牌门槛。</Note>
        <div className="book-sources">
          <a
            href="https://www.catan.com/sites/default/files/2025-03/CN3082%20CATAN%20%E2%80%93%205-6%20Rulebook%202025%20reduced.pdf"
            target="_blank"
            rel="noreferrer"
          >
            官方 2025 配对玩家规则 ↗
          </a>
        </div>
      </>
    );

  if (page === 0)
    return (
      <>
        <div className="book-lead">
          <span className="book-cover-mark">
            <Compass size={44} />
          </span>
          <p>
            每位玩家从两座村庄和两条道路开始。掷骰获得资源，通过交易、建造和发展卡累积分数，率先在自己的回合达到
            10 分即可获胜。
          </p>
        </div>
        <div className="book-facts">
          <span>
            <Users />
            3–6 人
          </span>
          <span>
            <Star />
            10 分获胜
          </span>
          <span>
            <BookOpen />
            基础 + 扩展
          </span>
        </div>
        <Sub title="先记住这三个动作">
          <ol className="book-steps">
            <li>
              <b>掷骰收资源。</b>对应数字的地形生产，邻接它的所有玩家都可能获得资源。
            </li>
            <li>
              <b>交易补缺口。</b>和当前回合玩家谈交易，或者用银行、港口兑换。
            </li>
            <li>
              <b>建造争取分数。</b>村庄值 1 分，城市值 2 分。道路帮助你到达更多地点。
            </li>
          </ol>
        </Sub>
        <Sub title="怎样获得 10 分">
          <div className="scoring-grid">
            <span>
              <House />
              村庄<b>1 分 / 座</b>
            </span>
            <span>
              <Castle />
              城市<b>2 分 / 座</b>
            </span>
            <span>
              <Route />
              最长道路<b>2 分</b>
            </span>
            <span>
              <Shield />
              最大骑士军队<b>2 分</b>
            </span>
            <span>
              <Star />
              胜利点卡<b>1 分 / 张</b>
            </span>
          </div>
        </Sub>
        <Note>
          必须在<strong>自己的回合</strong>达到至少 10
          分。你的分数包含自己的隐藏胜利点卡，对手暂时看不到这些隐藏分。
        </Note>
        <Sub title="如何操作棋盘">
          <p>
            轮到你时，棋盘下方会写出下一步。选择建造项目后，合法的交点或道路会发光；点击亮处先查看半透明预览、费用与效果，再点「确认建造」落子并支付。确认前可以改选位置，或点「取消预览」。开局与免费道路也使用相同的确认操作。
          </p>
          <p>
            第一次玩，建议先回到首页体验「新手教学」：和两位模拟朋友分 30 步练习，从开局到 10
            分获胜，支持按章节复习与继续进度。
          </p>
        </Sub>
      </>
    );
  if (page === 1)
    return (
      <>
        <p>
          基础版岛屿有 19 块六边形地形（5–6
          人差异见末章）。数字圆牌决定它在什么时候生产，地形决定它生产什么。
        </p>
        <div className="book-resources">
          {RESOURCES.map((r, i) => (
            <div key={r}>
              <ResourceIcon type={r} size={27} />
              <strong>{LABEL[r]}</strong>
              <span>
                {["森林 · 4 块", "丘陵 · 3 块", "牧场 · 4 块", "麦田 · 4 块", "山脉 · 3 块"][i]}
              </span>
              <small>银行共 19 张</small>
            </div>
          ))}
        </div>
        <p>剩下 1 块是沙漠：没有数字，不生产资源，强盗最初停在这里。</p>
        <Sub title="看懂棋盘的位置">
          <ul>
            <li>
              <b>交点：</b>六边形的角，用来放村庄或城市。
            </li>
            <li>
              <b>边：</b>两个交点之间的线，用来放道路。
            </li>
            <li>
              <b>海边的小船：</b>港口。与它连接的两个交点中，有你的村庄或城市就能使用。
            </li>
          </ul>
        </Sub>
        <Sub title="为什么大家喜欢 6 和 8">
          <p>
            两枚六面骰共有 36 种等可能结果。越靠近 7
            的点数通常越容易出现，数字下面的圆点越多，生产机会越多。7 不对应生产，而是触发强盗。
          </p>
          <div className="probability-chart" aria-label="两枚骰子总点数概率">
            {Array.from({ length: 11 }, (_, i) => i + 2).map((n) => (
              <div key={n} className={n === 7 ? "seven" : n === 6 || n === 8 ? "likely" : ""}>
                <span style={{ height: (6 - Math.abs(7 - n)) * 10 + 10 }} />
                <b>{n}</b>
                <small>{6 - Math.abs(7 - n)}/36</small>
              </div>
            ))}
          </div>
        </Sub>
        <Example>
          同一块 8 点麦田旁，你有一座村庄，朋友有一座城市。任何人掷出 8，你拿 1 麦子，朋友拿 2
          麦子。
        </Example>
      </>
    );
  if (page === 2)
    return (
      <>
        <p>
          本网站使用随机地图，并避免 6 与 8
          这类高频数字彼此相邻。系统掷骰决定先手，其余玩家按原座位顺序接在后面。
        </p>
        <Sub title="每个人免费放两组建筑">
          <ol className="book-steps">
            <li>
              <b>第一轮正序：</b>从先手开始，每人放 1 座村庄，再放 1 条与它相连的道路。
            </li>
            <li>
              <b>第二轮倒序：</b>最后一位玩家立即再放一组，然后反向轮到先前的玩家。
            </li>
            <li>
              <b>领取起始资源：</b>只按第二座村庄相邻的地形，各领取 1 张对应资源。沙漠不发资源。
            </li>
          </ol>
        </Sub>
        <div className="setup-sequence">
          <span>4 人示例</span>
          <b>A → B → C → D</b>
          <b>D → C → B → A</b>
        </div>
        <Sub title="开局也必须遵守间距">
          <p>
            村庄不能紧挨任何人的村庄或城市。它相邻的每一个交点都必须空着，也就是两座建筑之间至少隔两条边。
          </p>
          <p>
            开局两座村庄不需要互相连接；每条免费道路只要连接刚放下的那座村庄。开局结束后，新村庄必须连到自己的道路。
          </p>
        </Sub>
        <Example>
          第二座村庄挨着森林、丘陵和麦田，你起手得到 1 木材、1 砖块、1
          麦子。第一座村庄在这里不再额外发起始资源。
        </Example>
        <Note>
          不要只看数字。资源种类、未来可扩张的位置，以及是否靠近港口，同样会影响你的下一步。
        </Note>
      </>
    );
  if (page === 3)
    return (
      <>
        <div className="turn-flow">
          <span>可先用旧发展卡</span>
          <ArrowRight />
          <span>掷骰</span>
          <ArrowRight />
          <span>处理生产 / 强盗</span>
          <ArrowRight />
          <span>交易与建造</span>
          <ArrowRight />
          <span>结束回合</span>
        </div>
        <Sub title="1 · 掷两枚骰子">
          <p>
            轮到你，点击「掷骰子」。骰子落定后，所有对应数字的地形生产。村庄每座获得 1
            张，城市每座获得 2 张；同一玩家有多座相邻建筑时会累加。强盗所在的地形不生产。
          </p>
          <p>
            动画显示服务器确认的发放结果。资源从地块飞向你的资源栏或对应玩家，数字代表实际获得数量。飞行结束后，棋盘下方会留下「上次掷骰收获」，按产地列出你实际拿到的资源；没有收获时会解释未命中、强盗封锁或银行缺货。
          </p>
        </Sub>
        <Sub title="2 · 如果掷出 7">
          <p>
            本次没有生产。所有需要弃牌的玩家先完成弃牌，然后当前玩家移动强盗并选择偷取对象。完成前不能开始普通交易或建造。
          </p>
        </Sub>
        <Sub title="3 · 自由安排交易与建造">
          <p>
            本网站采用合并阶段：可以交易、建造，再交易、再建造，只要资源和棋子允许。买发展卡也在这个阶段进行。
          </p>
          <p>
            一个回合不限制购买多少张发展卡，但最多使用 1
            张行动发展卡。旧卡可以在掷骰前使用，不能在正在弃牌、移动强盗等操作中插入另一张。
          </p>
        </Sub>
        <Sub title="4 · 点击结束回合">
          <p>
            结束后轮到下一位。未成交报价清除。别人回合里，你也可能因掷骰获得资源，或与当前玩家交易。
          </p>
        </Sub>
        <Sub title="银行资源不够怎么办">
          <p>
            基础版每类资源只有 19 张，扩展版为 24
            张。如果某类资源无法满足多个玩家，这次所有人都不领取该类资源；其他类型照常发放。如果只有一名玩家应得该类资源，他可以领取银行剩余的部分。
          </p>
        </Sub>
        <Example>
          你的一座城市应得 2 矿石，但银行只剩 1 张。如果没有别人也应得矿石，你拿到剩下的 1
          张；如果另一个玩家也应得矿石，则本次双方都不领矿石。
        </Example>
      </>
    );
  if (page === 4)
    return (
      <>
        <p>
          建造费用会归还银行。建造栏的每个小资源图标独立显示：彩色代表已经有的部分，灰色代表尚缺；旁边的分数表示已拥有
          / 所需数量。
        </p>
        <div className="book-cost-table">
          {[
            ["road", "道路", "不直接计分 · 每人 15 条"],
            ["settlement", "村庄", "1 分 · 每人 5 座"],
            ["city", "城市", "2 分 · 每人 4 座"],
            ["development", "发展卡", "随机抽取 · 基础 25 张 / 扩展 34 张"],
          ].map(([kind, label, note]) => (
            <div key={kind}>
              <strong>
                {label}
                <small>{note}</small>
              </strong>
              <Cost kind={kind} />
            </div>
          ))}
        </div>
        <Sub title="道路：沿自己的网络延伸">
          <p>
            新道路连接自己的道路、村庄或城市，每条边最多一条道路。对手的建筑会阻断道路，不能从它的另一侧继续连接。海岸边也可以修路。
          </p>
        </Sub>
        <Sub title="村庄：有路，还要有间距">
          <p>
            新村庄必须放在空交点，连接自己的道路，并且所有相邻交点都没有村庄或城市，包括你自己的。系统会高亮满足条件的位置。
          </p>
        </Sub>
        <Sub title="城市：升级，不能凭空建造">
          <p>
            支付 2 麦子 + 3 矿石，选择自己的村庄升级。村庄棋子归还供应，可以以后再次使用。城市总分为
            2，因此升级让你净增加 1 分；相邻地形每次生产的收入从 1 变为 2。
          </p>
        </Sub>
        <Sub title="为什么资源齐了仍然不能点">
          <ul>
            <li>还不是你的回合，或者尚未掷骰、处理完强盗。</li>
            <li>这个项目没有合法的放置位置。</li>
            <li>对应棋子或发展卡已经用完。</li>
            <li>一次操作仍在与服务器同步。</li>
          </ul>
        </Sub>
        <Example>
          你有 1 砖块、0 木材。道路按钮暂时不可用，但砖块图标会保持彩色，木材显示缺少，提示「还缺 1
          木材」。
        </Example>
      </>
    );
  if (page === 5)
    return (
      <>
        <Sub title="与朋友交易">
          <p>
            点「交易」→「与朋友交易」，分别选择愿意付出和想要的资源，再发送报价。当前玩家可以向所有人或某个人报价；其他玩家只能向当前玩家报价。
          </p>
          <p>
            报价卡按你的视角列出「你付出 /
            你获得」，并标明交易对象；资源不足时会显示缺少的种类和数量。收到合适的报价后，点击接受；不想交易时可以点击「拒绝交易」。报价者会看到已拒绝人数、名字和等待回应的人数（不包含自己），所有人拒绝后可撤回并重新报价。拒绝只影响这笔报价，不会扣牌。双方资源会同时交换。你也可以撤回自己的报价。交易至少要包含当前回合玩家，两个非当前玩家不能私下互换。
          </p>
          <ul>
            <li>双方必须都提供资源；不能赠送或借贷。</li>
            <li>不能用同一种资源换它自身。</li>
            <li>不能交易发展卡、建筑、未来收入或承诺。</li>
            <li>如果任一方资源已经变化，旧报价可能失效，需要重新报价。</li>
          </ul>
        </Sub>
        <Sub title="与银行或港口兑换">
          <div className="harbor-rules">
            <div>
              <Anchor />
              <b>4 : 1</b>
              <strong>普通银行</strong>
              <p>4 张相同资源，换 1 张任意现有资源。不需要港口。</p>
            </div>
            <div>
              <Anchor />
              <b>3 : 1</b>
              <strong>通用港口</strong>
              <p>任意一种资源凑 3 张，换 1 张现有资源。</p>
            </div>
            <div>
              <Anchor />
              <b>2 : 1</b>
              <strong>专属港口</strong>
              <p>船旁标注的资源凑 2 张，换 1 张现有资源。</p>
            </div>
          </div>
          <p>
            你必须在小船连接的任一交点拥有村庄或城市，才能使用港口。单纯道路接到港口不算。港口比例不能叠加，但会自动选用你拥有的最佳比例。
          </p>
        </Sub>
        <Example>
          你有木材专属港口：2 木材可换 1 矿石，4 木材可换 2 矿石。其他资源仍按普通银行
          4:1，除非你还拥有另一个适用港口。
        </Example>
        <Note>海运交易只在自己的交易建造阶段进行。刚在港口建好村庄，当回合就能使用优惠。</Note>
      </>
    );
  if (page === 6)
    return (
      <>
        <Sub title="掷出 7：先弃牌，再移动">
          <ol className="book-steps">
            <li>
              <b>检查所有玩家的资源总数。</b>超过 7 张的玩家必须弃掉一半，向下取整。发展卡不计入。
            </li>
            <li>
              <b>各自选择弃哪些资源。</b>系统显示所需数量，选择后确认，资源归还银行。
            </li>
            <li>
              <b>当前玩家必须移动强盗。</b>选择另一块地形，包括沙漠，不能留在原处。
            </li>
            <li>
              <b>选择一位相邻对手。</b>从其手牌中随机拿走 1 张资源，不能指定类型。
            </li>
          </ol>
        </Sub>
        <div className="discard-examples">
          <span>
            7 张<b>不用弃</b>
          </span>
          <span>
            8 张<b>弃 4 张</b>
          </span>
          <span>
            9 张<b>弃 4 张</b>
          </span>
          <span>
            11 张<b>弃 5 张</b>
          </span>
        </div>
        <Sub title="被封锁的地形">
          <p>
            只要强盗留在那里，这一整块地形都不生产，不论周围是你的建筑还是对手的。其他同数字地形仍正常生产。
          </p>
        </Sub>
        <Sub title="没有人可偷时">
          <p>
            如果新地形旁没有持有资源的对手，移动后直接继续回合。有多个可以偷取的对手则只选一个；本网站只列出有资源可偷的相邻对手。发展卡永远不会被偷。
          </p>
        </Sub>
        <Example>
          强盗停在一块 6 点森林。掷出 6 时，这块森林不发木材，但另一块没有强盗的 6
          点麦田仍会发麦子。
        </Example>
        <Note>
          <strong>骑士与掷出 7 不相同：</strong>
          使用骑士会移动强盗并偷牌，但不会触发任何玩家弃掉一半资源。
        </Note>
      </>
    );
  if (page === 7)
    return (
      <>
        <div className="book-deck-heading">
          <BookOpen size={27} />
          <div>
            <strong>基础版 25 张卡，5 种效果</strong>
            <p>14 骑士 · 2 修路 · 2 丰收 · 2 垄断 · 5 胜利点</p>
          </div>
        </div>
        <p>
          5–6 人扩展为 34 张：20 骑士、5 胜利点、其余各 3 张；卡牌效果相同，跨阶段用卡见扩展章节。
        </p>
        <Sub title="先读这四条通则">
          <ol>
            <li>支付 1 羊毛 + 1 麦子 + 1 矿石，从牌堆随机买 1 张；不能挑选卡种。</li>
            <li>行动卡每回合最多使用 1 张，买到的当回合不能使用。</li>
            <li>自己的回合，掷骰前或交易建造时都可以使用旧行动卡。</li>
            <li>胜利点卡不需要点“使用”，系统自动计算隐藏分；它不受上述行动卡限制。</li>
          </ol>
        </Sub>
        <div className="book-card-index">
          {DEVELOPMENT_ORDER.map((kind) => {
            const card = DEVELOPMENT_CARDS[kind];
            return (
              <section key={kind} className="book-card-entry">
                <DevelopmentCard kind={kind} compact status={`原始牌堆 ${card.count} 张`} />
                <div>
                  <h3>{card.name} · 使用说明</h3>
                  <p className="book-timing">{card.timing}</p>
                  <ol>
                    {card.steps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ol>
                  <Example>{card.example}</Example>
                  <p className="card-fine-print">{card.note}</p>
                </div>
              </section>
            );
          })}
        </div>
        <Note>
          使用后的行动卡不会回到牌堆。已打出的骑士数量公开；购买到的卡种和未使用的卡面只对自己可见。
        </Note>
      </>
    );
  if (page === 8)
    return (
      <>
        <Sub title="最长道路 · 2 分">
          <p>
            第一位拥有至少 5
            段连续道路的玩家获得。计算时每段道路只能经过一次，分叉不能简单把所有支路相加；闭环可以计入，但不能重复计算边。
          </p>
          <p>
            别人必须修出严格更长的连续道路才能夺走。对手在你的道路上合法建村庄时，会把路径截断，系统重新计算。
          </p>
          <p>
            平手时，原持有者只要仍属于最长者就保留。若原持有者已被截断而落后，新的最长者又不止一人，奖励暂时无人持有。
          </p>
        </Sub>
        <Sub title="最大骑士军队 · 2 分">
          <p>
            第一位<strong>打出</strong>至少 3
            张骑士的玩家获得。另一位玩家打出的骑士数严格更多时夺取；持平不会转移。买到但尚未打出的骑士不算。
          </p>
        </Sub>
        <Sub title="胜利检查">
          <p>
            只有轮到你时，你的总分达到至少 10
            分才会获胜。包括建筑、两项荣誉和自己未公开的胜利点卡。自己的隐藏卡已计入自己的分数显示。
          </p>
          <p>
            如果你在别人回合因荣誉转移达到 10
            分，要等自己的回合；其间分数仍可能变化。自己的回合买到胜利点卡并凑到 10
            分时，可立即获胜。
          </p>
        </Sub>
        <Example>
          你有 2 座村庄（2 分）、3 座城市（6 分）和 2 张隐藏胜利点卡（2 分），总共 10
          分。轮到你时获胜；对手此前只看到公开的 8 分。
        </Example>
      </>
    );
  return (
    <>
      <Sub title="如何邀请朋友">
        <p>
          选择基础版（3–4 人）或扩展版（5–6 人）建桌后，复制邀请链接发给朋友，也可以发 8
          位房间码。朋友输入昵称加入，各自准备后由房主开始。基础版至少 3 人，扩展版至少 5 人。
        </p>
      </Sub>
      <Sub title="结束后怎样再玩一局">
        <p>
          点击「查看得分复盘」，可以看到所有人的村庄、城市、胜利点卡、荣誉奖励与总分。房主点「再来一局」后，房间码和座位保留，地图和资源重置。朋友重新准备后，由房主开始新局；等候室仍可展开上一局得分。
        </p>
      </Sub>
      <Sub title="断网或刷新会丢失对局吗">
        <p>
          房间状态保存在服务器。短暂断网会显示重连状态，恢复后继续同步；刷新或重新打开邀请链接，会在原浏览器中回到原座位。
        </p>
        <Note>
          座位凭证保存在当前浏览器 Cookie
          中。清除网站数据、改用另一浏览器或换设备，不能接管原来的座位。开启计时后，关闭页面不会暂停倒计时；超时处理会在下一次玩家请求到达服务器时执行。所有人离线期间不会不断推进整场游戏。
        </Note>
      </Sub>
      <Sub title="回合计时与自动操作">
        <p>
          创建房间或在等候室由房主设置：每回合 30–900
          秒，或关闭计时；弃牌、移动强盗与偷取、免费道路分别使用 30–180
          秒的特殊操作时间。新房间默认每回合 120 秒、特殊操作 60
          秒。保存修改后朋友需要重新准备。旧房间和教程默认不限时。
        </p>
        <p>
          开局一座村庄和相连道路共用一次时限。普通回合中，掷骰与资源结算动画不扣时间；进入特殊操作时暂停普通回合，完成后恢复剩余时间。强盗移动和偷取共用一个时限。
        </p>
        <p>
          普通回合超时会自动掷骰（若还未掷），处理必要步骤后结束回合。特殊操作超时只会代为随机弃牌、合法移动强盗与偷取，或放置剩余免费道路，然后恢复回合；不会替你购买、主动交易或建造收费建筑。倒计时由服务器判定，界面归零后稍候同步。
        </p>
      </Sub>
      <Sub title="骰子和抽卡公平吗">
        <p>
          正式对局使用服务器的加密随机数。两枚骰子各自独立且 1–6
          等可能，没有保底或按输赢调整。点数和 2 到 12 的组合数依次为
          1、2、3、4、5、6、5、4、3、2、1，共 36 种；7 的概率为 6/36，6 或 8 各为
          5/36。短期连出同一点数仍可能发生。
        </p>
        <p>
          基础版 25 张、扩展版 34 张发展卡先整副洗牌，再逐张抽取，不放回。初始牌堆骑士 14/25、胜利点
          5/25、三种行动卡各 2/25；抽过之后概率会随剩余牌改变。扩展初始概率为骑士 20/34、胜利点
          5/34、其余各 3/34。教程骰点与手牌是固定教学示例。
        </p>
      </Sub>
      <Sub title="别人能看到我的牌吗">
        <p>
          朋友只看到你的资源总数、发展卡总数与公开分数。你的具体资源、未打出卡牌及隐藏胜利分只对自己可见。对局结束后手牌和完整分数公开。资源生产是公开事件；偷取的资源种类与新购买的卡种不会作为公开动画发给别人。
        </p>
      </Sub>
      <Sub title="看不清棋盘怎么办">
        <p>
          使用棋盘右下角的放大、缩小按钮。手机上可以滚动棋盘区域。高亮交点是村庄 /
          城市的位置，虚线是道路的位置。也可用键盘 Tab 选择，再按 Enter 或空格确认。
        </p>
      </Sub>
      <Sub title="音效与动画">
        <p>
          音效默认开启；轮到每位玩家时会有提示，需要你弃牌时使用另一种提示音。首次点击页面后浏览器才允许播放声音；如有提示，请点击「启用提醒音」。右上角可关闭并记住偏好。后台声音仍受浏览器及设备静音设置影响。动画只解释已经确认的操作，不改变骰点与资源。系统启用“减少动态效果”时，会减少翻滚与飞行，仍保留文字结果。
        </p>
      </Sub>
      <Sub title="版本与规则来源">
        <p>
          这是使用原创美术的非官方朋友桌游项目，提供 3–4 人基础玩法和 5–6
          人配对玩家扩展，采用随机地图与可交替交易和建造的阶段。尚不包含其他扩展包、单人
          AI、观战或公开匹配。
        </p>
        <p>手册为针对本网站重新编写的说明；例子是教学示例。详细原版规则可查阅官方资料。</p>
        <div className="book-sources">
          <a
            href="https://www.catan.com/understand-catan/game-rules"
            target="_blank"
            rel="noreferrer"
          >
            官方规则入口 ↗
          </a>
          <a
            href="https://www.catan.com/sites/default/files/2021-06/catan_base_rules_2020_200707.pdf"
            target="_blank"
            rel="noreferrer"
          >
            基础版规则与详解 ↗
          </a>
          <a href="https://www.catan.com/faq/basegame" target="_blank" rel="noreferrer">
            官方常见问题 ↗
          </a>
        </div>
      </Sub>
    </>
  );
}

export default function Rules() {
  const [page, setPage] = useState(0),
    [query, setQuery] = useState("");
  const content = useRef<HTMLDivElement>(null);
  function navigate(n: number) {
    setPage(n);
    content.current?.scrollTo({ top: 0, behavior: "instant" });
  }
  return (
    <div className="rulebook">
      <nav className="book-nav" aria-label="手册章节">
        <div className="book-nav-title">
          <BookOpen size={19} />
          目录<small>海屿 · 基础与扩展说明书</small>
        </div>
        <label className="book-search">
          <Search size={14} />
          <input
            aria-label="搜索手册章节"
            placeholder="搜索章节或卡牌…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <div className="book-chapters">
          {CHAPTERS.map(
            ([title, keywords], i) =>
              (title + keywords).includes(query.trim()) && (
                <button
                  key={title}
                  aria-current={page === i ? "page" : undefined}
                  onClick={() => navigate(i)}
                >
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  {title}
                </button>
              ),
          )}
          {!CHAPTERS.some((c) => c.join("").includes(query.trim())) && (
            <p>没有匹配章节，试试「骑士」或「港口」。</p>
          )}
        </div>
      </nav>
      <div className="book-reading">
        <div
          className="rulebook-page"
          ref={content}
          tabIndex={0}
          aria-label={`${CHAPTERS[page][0]}正文`}
        >
          <header className="book-chapter-title">
            <span>规则 / {String(page + 1).padStart(2, "0")}</span>
            <h2>{CHAPTERS[page][0]}</h2>
            <div />
          </header>
          <Chapter page={page} />
        </div>
        <footer className="book-pagination">
          <button disabled={page === 0} onClick={() => navigate(page - 1)}>
            <ArrowLeft size={15} />
            上一章
          </button>
          <span aria-live="polite">
            {page + 1} / {CHAPTERS.length}
          </span>
          <button disabled={page === CHAPTERS.length - 1} onClick={() => navigate(page + 1)}>
            下一章
            <ArrowRight size={15} />
          </button>
        </footer>
      </div>
    </div>
  );
}
