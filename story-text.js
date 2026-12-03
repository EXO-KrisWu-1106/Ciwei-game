const requested = new URLSearchParams(location.search).get('lang');
export const language = ['zh-Hans','zh-Hant','en'].includes(requested) ? requested : 'zh-Hans';
const text = {
  '勇气的魔法':['勇氣的魔法','The Magic of Courage'],
  '玩法':['玩法','How to play'],
  '路线进度':['路線進度','Progress'],
  '退出游戏':['退出遊戲','Exit game'],
  '回书架':['回書架','Bookshelf'],
  '正在打开落叶堡的花园…':['正在打開落葉堡的花園…','Opening the garden…'],
  '花园加载失败，请刷新后重试。':['花園載入失敗，請重新整理後再試。','The garden could not open. Refresh to try again.'],
  '全屏':['全螢幕','Full screen'],'退出全屏':['退出全螢幕','Exit full screen'],
  '当前预览不支持全屏，请在独立浏览器中打开游戏。':['這個預覽無法全螢幕顯示，請在瀏覽器中打開遊戲。','Open the game in a browser for full screen.'],
  '静音':['靜音','Mute'],'开启声音':['開啟聲音','Sound on'],'声音不可用':['聲音無法使用','Sound unavailable'],
  '重播片头':['重播片頭','Replay opening'],'跳过开场':['跳過開場','Skip opening'],
  '你愿意陪小刺猬从落叶堡出发，一起点亮这座花园吗？':['你願意陪小刺蝟從落葉堡出發，一起點亮這座花園嗎？','Will you walk out of Leafkeep Castle with Little Hedgehog and light up the garden?'],
  '陪她出发':['陪她出發','Go with her'],'按住蓄力，松手起跳':['按住蓄力，鬆手起跳','Hold to charge, release to hop'],
  '小刺猬正站在城堡门前，第一跳可以落在坡道尽头的花砖上。按住鼠标左键，等指针移到色块再松手。绿色跳一格，紫色出现时可以跳两格。':['小刺蝟正站在城堡門前，第一跳可以落在坡道盡頭的花磚上。按住滑鼠左鍵，等指針移到色塊再鬆手。綠色跳一格，紫色出現時可以跳兩格。','Little Hedgehog is at the castle door. Hold the left mouse button, then release on green to hop onto the first flower tile. When purple appears, you can hop two tiles.'],
  '按住这里试试':['按住這裡試試','Hold here to practise'],'开始游戏':['開始遊戲','Start hopping'],
  '落在灰色区会跳空。':['落在灰色區會跳空。','Release over gray and you will miss.'],'看到色块就松手。':['看到色塊就鬆手。','Release when you reach a color.'],
  '落在紫色区，可以跳两格。':['落在紫色區，可以跳兩格。','Purple! You can hop two tiles.'],'落在绿色区，可以跳一格。':['落在綠色區，可以跳一格。','Green! You can hop one tile.'],'落在灰色区了，再试一次。':['落在灰色區了，再試一次。','That was gray. Give it another try.'],
  '第 {n} / {total} 格':['第 {n} / {total} 格','Tile {n} / {total}'],'按住蓄力，指针落在色块内起跳':['按住蓄力，指針落在色塊內起跳','Hold to charge. Release on a color.'],
  '近 · 1 格':['近 · 1 格','Near · 1 tile'],'远 · 2 格':['遠 · 2 格','Far · 2 tiles'],
  '近跳 1 格 · 稳稳落上':['近跳 1 格 · 穩穩落上','One tile · Safe landing'],'远跳 2 格 · 稳稳落上':['遠跳 2 格 · 穩穩落上','Two tiles · Safe landing'],
  '没够着 · 框外 {d} 米':['沒夠著 · 框外 {d} 米','A little short · {d} m away'],'落在两台之间 · 框外 {d} 米':['落在兩個跳墩之間 · 框外 {d} 米','Between tiles · {d} m away'],'落点框外 {d} 米':['落點框外 {d} 米','Missed by {d} m'],
  '指针落在彩色区才入框，灰区一律跳空':['指針落在彩色區才入框，灰區會跳空','Aim for the colored part of the bar.'],'再出发':['再出發','Try again'],
  '闯关成功':['闖關成功','You lit up the garden!'],'再玩一次':['再玩一次','Play again'],
  '小小一步也很好':['小小一步也很好','Even a little hop counts.'],'我在这里陪你':['我在這裡陪你','I’m here with you.'],'慢慢来，别着急':['慢慢來，別著急','Take your time.'],'今天也辛苦你了':['今天也辛苦你了','You did so much today. Rest awhile.'],
  '星星背包':['星星背包','Star pouch'],'星星':['星星','Stars'],'月光围巾':['月光圍巾','Moon scarves'],
  '用 3 枚星星换 1 条月光围巾':['用 3 枚星星換 1 條月光圍巾','Trade 3 stars for 1 moon scarf'],
  '还差 {n} 枚星星':['還差 {n} 枚星星','Stars still needed: {n}'],
  '本局获得 {n} 枚星星・背包 {bag} 枚':['本局獲得 {n} 枚星星・背包 {bag} 枚','Stars earned: {n} · In pouch: {bag}'],
  '通知与兑换':['通知與兌換','Notifications and scarf exchange'],'通知与兑换，有未读消息':['通知與兌換，有未讀訊息','Notifications and scarf exchange, unread message'],
  '本局收集的星星会在结算时放进背包。':['本局收集的星星會在結算時放進背包。','The stars you collect go into your pouch at the end of each run.'],
  '我以前最喜欢坐在门口，等花园里的灯一盏一盏亮起来。':['我以前最喜歡坐在門口，等花園裡的燈一盞一盞亮起來。','I used to sit by the door and watch the garden lights come on.'],
  '有时是小路那盏先亮，有时是城堡二楼的窗。我还把它们画下来过。':['有時是小路那盞先亮，有時是城堡二樓的窗。我還把它們畫下來過。','Sometimes the path lamp was first. Sometimes the upstairs window. I drew them both.'],
  '可最近，我总是坐一会儿，就想回屋了。':['可最近，我總是坐一會兒，就想回屋了。','Lately, though, I only sit a little while before I want to go inside.'],
  '这本画册也一直搁在门边。我都有点记不清，上一次沿着那条小路往前走，是什么时候了。':['這本畫冊也一直擱在門邊。我都有點記不清，上一次沿著那條小路往前走，是什麼時候了。','My sketchbook is still by the door. I can hardly remember the last time I followed that path.'],
  '今天我又坐了一会儿。天已经暗下来了，那盏小灯还没亮。':['今天我又坐了一會兒。天已經暗下來了，那盞小燈還沒亮。','Today I sat here again. It’s getting dark. The little lamp is still asleep.'],
  '要是能再看见它亮起来……我想，我会很高兴的。':['要是能再看見它亮起來……我想，我會很高興的。','If I could see it shine again… I think that would make me happy.'],
  '门外的小路看起来有点远。不过，先跳到第一块花砖上……这一步，我想试试。':['門外的小路看起來有點遠。不過，先跳到第一塊花磚上……這一步，我想試試。','The path looks long from here. But that first flower tile… I think I could try that.']
};
export function t(source,values={}) {
  let label = text[source]?.[language==='en'?1:0];
  if(language==='zh-Hans'||!label) label=source;
  return label.replace(/\{(\w+)\}/g,(match,key)=>values[key]??match);
}
