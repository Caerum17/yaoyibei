/* V0.4 (2026-12-25): every card is "do it, or take a sip". Card numbers match the review doc (A/B/C 1-20).
   Framework from GPT V0.3 — Original, single-device party challenges. No persistent roles or scores.
   Each card names its immediate participants, mechanic and complete action.
   Thai text is draft localization; native-speaker review remains pending. */
const make=(id,scope,kind,icon,zh,th,en)=>({id,scope,kind,icon,zh,th,en});
const CARD_SCOPES={
 solo:{zh:'你自己',th:'คุณคนเดียว',en:'You'},
 pair:{zh:'你＋你选的人',th:'คุณ + คนที่คุณเลือก',en:'You + your pick'},
 front:{zh:'你＋对面的人',th:'คุณ + คนตรงข้าม',en:'You + player across'},
 left:{zh:'你＋左侧玩家',th:'คุณ + คนทางซ้าย',en:'You + player on your left'},
 right:{zh:'你＋右侧玩家',th:'คุณ + คนทางขวา',en:'You + player on your right'},
 three:{zh:'你＋左右玩家（3人起）',th:'คุณ + คนซ้ายและขวา (3 คนขึ้นไป)',en:'You + both neighbors (3+)'},
 all:{zh:'全桌参与',th:'ทุกคนร่วมเล่น',en:'Everyone at the table'}
};
const CARD_KINDS={
 vote:{zh:'集体投票',th:'โหวตพร้อมกัน',en:'Group vote'},
 reveal:{zh:'同步揭晓',th:'เปิดเผยพร้อมกัน',en:'Reveal'},
 duel:{zh:'即时对抗',th:'ดวลทันที',en:'Quick duel'},
 action:{zh:'现场互动',th:'ทำภารกิจ',en:'Action'},
 choice:{zh:'大胆选择',th:'เลือกตรง ๆ',en:'Bold choice'},
 match:{zh:'双向默契',th:'ใจตรงกันไหม',en:'Match'}
};
const DECKS={
ice:[
make('i01','solo','reveal','💞','比手指：你谈过几次恋爱？','ชูนิ้วตอบ: เคยมีแฟนมาแล้วกี่คน','Fingers up: how many relationships have you had?'),
make('i02','solo','reveal','🪞','比手指：给自己今晚的样子打几分？满分十分。','ชูนิ้วตอบ: คืนนี้ให้คะแนนลุคตัวเองเท่าไหร่ เต็ม 10','Fingers up: rate your own look tonight out of ten.'),
make('i03','solo','reveal','📲','比手指：你用过几个交友软件？','ชูนิ้วตอบ: เคยเล่นแอปหาคู่มาแล้วกี่แอป','Fingers up: how many dating apps have you used?'),
make('i04','solo','reveal','💬','比手指：你最久几天没回别人消息？','ชูนิ้วตอบ: เคยดองแชตคนอื่นนานสุดกี่วัน','Fingers up: what’s the longest you’ve left a message unanswered, in days?'),
make('i05','all','vote','🌊','数到三，一起指出全桌最像海王的人。被指最多的人喝。','นับ 1-2-3 แล้วชี้พร้อมกัน ใครดูเจ้าชู้ที่สุดในโต๊ะ คนที่โดนชี้เยอะสุดดื่ม','On three, point at the biggest player at the table. Most pointed at drinks.'),
make('i06','all','vote','👻','数到三，一起指出最可能已读不回的人。被指最多的人喝。','นับ 1-2-3 แล้วชี้พร้อมกัน ใครน่าจะอ่านแล้วไม่ตอบที่สุด คนที่โดนชี้เยอะสุดดื่ม','On three, point at who’s most likely to leave you on read. Most pointed at drinks.'),
make('i07','all','vote','📩','数到三，一起指出喝醉后最可能给前任发消息的人。被指最多的人喝。','นับ 1-2-3 แล้วชี้พร้อมกัน ใครเมาแล้วน่าจะทักหาแฟนเก่าที่สุด คนที่โดนชี้เยอะสุดดื่ม','On three, point at who’s most likely to drunk-text an ex. Most pointed at drinks.'),
make('i08','all','vote','😇','数到三，一起指出看起来最乖、其实最会玩的人。被指最多的人喝。','นับ 1-2-3 แล้วชี้พร้อมกัน ใครดูเรียบร้อยแต่จริง ๆ แสบสุด คนที่โดนชี้เยอะสุดดื่ม','On three, point at who looks innocent but really isn’t. Most pointed at drinks.'),
make('i09','all','choice','👀','偷看过前任社交账号的人举手，举手的喝。没人举手，你喝。','ใครเคยแอบส่องโซเชียลแฟนเก่า ยกมือแล้วดื่ม ถ้าไม่มีใครยก คุณดื่ม','Hands up if you’ve stalked an ex’s socials, then drink. No hands? You drink.'),
make('i10','all','choice','🙈','看到消息却装作没看到的人举手，举手的喝。没人举手，你喝。','ใครเคยเห็นข้อความแล้วแกล้งทำเป็นไม่เห็น ยกมือแล้วดื่ม ถ้าไม่มีใครยก คุณดื่ม','Hands up if you’ve seen a message and pretended you didn’t, then drink. No hands? You drink.'),
make('i11','all','choice','🥷','用小号看过别人动态的人举手，举手的喝。没人举手，你喝。','ใครเคยใช้แอคหลุมไปส่องคนอื่น ยกมือแล้วดื่ม ถ้าไม่มีใครยก คุณดื่ม','Hands up if you’ve used a secret account to check on someone, then drink. No hands? You drink.'),
make('i12','all','choice','↩️','发完消息马上后悔撤回的人举手，举手的喝。没人举手，你喝。','ใครเคยส่งข้อความไปแล้วเปลี่ยนใจ รีบกดยกเลิกทันที ยกมือแล้วดื่ม ถ้าไม่มีใครยก คุณดื่ม','Hands up if you’ve sent a message and instantly unsent it, then drink. No hands? You drink.'),
make('i13','all','match','🤫','你现在有没有正在聊的暧昧对象？全桌先用拇指朝上或朝下猜，你再点头或摇头。猜错的人喝。','ตอนนี้คุณมีคนคุยอยู่ไหม ให้ทุกคนทายก่อน นิ้วโป้งขึ้นคือมี คว่ำลงคือไม่มี แล้วคุณค่อยพยักหน้าหรือส่ายหน้า ใครทายผิดดื่ม','Are you talking to someone right now? Everyone guesses: thumbs up for yes, down for no. Then nod or shake your head. Wrong guesses drink.'),
make('i14','solo','reveal','🔍','点头或摇头：你有没有偷偷翻过在座某个人的社交账号？','พยักหน้าหรือส่ายหน้า: เคยแอบส่องโซเชียลของใครในโต๊ะนี้ไหม','Nod or shake: have you secretly gone through the socials of anyone here?'),
make('i15','front','duel','😏','和对面的人对视十秒，先笑的人喝。','จ้องตากับคนที่นั่งตรงข้าม 10 วินาที ใครหลุดขำก่อนดื่ม','Lock eyes with the person across from you for ten seconds. First to laugh drinks.'),
make('i16','left','duel','✊','把一个小东西藏在一只手里，让左边的人猜。猜中你喝，猜错对方喝。','ซ่อนของชิ้นเล็ก ๆ ไว้ในมือข้างหนึ่ง ให้คนทางซ้ายทาย ทายถูกคุณดื่ม ทายผิดเขาดื่ม','Hide something small in one hand. Your left neighbor guesses which. Right, you drink. Wrong, they drink.'),
make('i17','solo','action','🤳','把手机里最近一张自拍给全桌看。','เปิดเซลฟี่รูปล่าสุดในมือถือให้ทุกคนดู','Show everyone the latest selfie on your phone.'),
make('i18','solo','action','😂','亮出你最常用的三个表情。','โชว์อีโมจิ 3 ตัวที่คุณใช้บ่อยที่สุด','Show your three most-used emojis.'),
make('i19','solo','action','🔋','亮出手机电量，低于一半就喝。','โชว์แบตมือถือ ถ้าเหลือไม่ถึงครึ่ง ดื่ม','Show your phone battery. Under half? Drink.'),
make('i20','solo','action','⏳','亮出今天的手机使用时间，超过五小时就喝。','โชว์ว่าวันนี้เล่นมือถือไปกี่ชั่วโมง ถ้าเกิน 5 ชั่วโมง ดื่ม','Show today’s screen time. Over five hours? Drink.')
],
flirt:[
make('f01','solo','reveal','💓','比手指：在座有几个人让你有点心动？','ชูนิ้วตอบ: ในโต๊ะนี้มีกี่คนที่ทำให้คุณใจเต้น','Fingers up: how many people here give you butterflies?'),
make('f02','all','match','🫰','数到三，每人指一个最想单独聊天的人。互相指到的两个人，十指相扣十秒。没人互指，你喝。','นับ 1-2-3 ทุกคนชี้คนที่อยากคุยด้วยสองต่อสองที่สุด คู่ไหนชี้ตรงกัน จับมือประสานนิ้วกัน 10 วินาที ถ้าไม่มีคู่ไหนตรงกัน คุณดื่ม','On three, everyone points at who they’d most like to talk to alone. Mutual picks lock fingers for ten seconds. No match? You drink.'),
make('f03','all','vote','😉','全桌指出今晚最会撩的人。这个人选一个人，对视十秒，先躲的喝。','ทุกคนชี้คนที่อ่อยเก่งที่สุดคืนนี้ ให้คนนั้นเลือกหนึ่งคนมาจ้องตากัน 10 วินาที ใครหลบตาก่อนดื่ม','Everyone points at tonight’s best flirt. They pick someone for ten seconds of eye contact. First to look away drinks.'),
make('f04','pair','action','🤝','选一个人，十指相扣，直到下一张卡。','เลือกหนึ่งคน จับมือประสานนิ้วกันไว้จนถึงการ์ดใบต่อไป','Pick someone. Lock fingers until the next card.'),
make('f05','pair','duel','👃','选一个人，鼻尖碰鼻尖，对视十秒。谁先躲，谁喝。','เลือกหนึ่งคน เอาจมูกแตะกันแล้วจ้องตา 10 วินาที ใครหลบก่อนดื่ม','Pick someone. Nose to nose, lock eyes for ten seconds. First to pull away drinks.'),
make('f06','pair','action','🌬️','选一个人，在对方耳边轻轻吹一口气。','เลือกหนึ่งคน เป่าลมเบา ๆ ข้างหูเขา','Pick someone. Blow softly by their ear.'),
make('f07','pair','choice','💋','选一个人，中间隔一张纸巾，嘴对嘴亲一下。','เลือกหนึ่งคน เอาทิชชู่กั้นไว้หนึ่งแผ่น แล้วจุ๊บปากกันหนึ่งที','Pick someone. Kiss on the lips through a tissue.'),
make('f08','pair','duel','🥤','选一个人，咬住同一根吸管的两头，对视十秒。谁先松口，谁喝。','เลือกหนึ่งคน คาบหลอดเดียวกันคนละปลาย จ้องตากัน 10 วินาที ใครปล่อยก่อนดื่ม','Pick someone. Each bite one end of a straw and lock eyes for ten seconds. First to let go drinks.'),
make('f09','pair','match','👄','用嘴叼住一张纸巾，让你选的人用嘴接过去。','ใช้ปากคาบทิชชู่หนึ่งแผ่น แล้วให้คนที่คุณเลือกใช้ปากรับไป','Hold a tissue in your lips. The person you pick takes it with theirs.'),
make('f10','pair','choice','🌸','选一个人，闻一下对方的脖子，再用手指给味道打分。','เลือกหนึ่งคน ดมคอเขา แล้วชูนิ้วให้คะแนนความหอม','Pick someone. Smell their neck, then score it with your fingers.'),
make('f11','pair','action','☝️','选一个人，用一根手指从对方的手腕慢慢划到肩膀。','เลือกหนึ่งคน ใช้นิ้วเดียวลากช้า ๆ จากข้อมือไปถึงไหล่ของเขา','Pick someone. Slowly trace one finger from their wrist to their shoulder.'),
make('f12','pair','action','🫂','选一个人，让对方靠在你怀里，直到下一张卡。','เลือกหนึ่งคน ให้เขาซบอกคุณไว้จนถึงการ์ดใบต่อไป','Pick someone. They lean on your chest until the next card.'),
make('f13','pair','action','🥰','选一个人，搂住对方，脸贴脸十秒。','เลือกหนึ่งคน กอดเขาไว้ แก้มแนบแก้ม 10 วินาที','Pick someone. Hold them cheek to cheek for ten seconds.'),
make('f14','pair','choice','🪑','选一个人，坐到对方腿上十秒，或者让对方坐你腿上。','เลือกหนึ่งคน นั่งตักเขา 10 วินาที หรือให้เขามานั่งตักคุณก็ได้','Pick someone. Sit on their lap for ten seconds, or have them sit on yours.'),
make('f15','all','choice','😚','愿意亲你脸的人举手，全桌从里面挑一个。你闭上眼，亲完猜是谁，猜错就喝。没人举手，你喝。','ใครยอมหอมแก้มคุณ ยกมือ แล้วให้ทั้งโต๊ะเลือกมาหนึ่งคน คุณหลับตา โดนหอมแล้วทายว่าใคร ทายผิดดื่ม ถ้าไม่มีใครยก คุณดื่ม','Hands up if you’d kiss this player’s cheek; the table picks one. The player closes their eyes, gets kissed and guesses who. Wrong or no hands? They drink.'),
make('f16','pair','match','🔢','选一个人，同时出手指：1 拥抱，2 亲脸，3 亲手背。一样就做，不一样都喝。','เลือกหนึ่งคน ชูนิ้วพร้อมกัน 1 กอด 2 หอมแก้ม 3 จุ๊บหลังมือ ถ้าตรงกันก็ทำเลย ไม่ตรงกันดื่มทั้งคู่','Pick someone. Show fingers together: 1 hug, 2 cheek kiss, 3 hand kiss. Match? Do it. No match? Both drink.'),
make('f17','all','choice','🌹','想和你约会的人举手。你选一个，抱住五秒。没人举手，你喝。','ใครอยากไปเดตกับคุณ ยกมือ คุณเลือกหนึ่งคนแล้วกอด 5 วินาที ถ้าไม่มีใครยก คุณดื่ม','Hands up if you’d go on a date with this player. They pick one and hug for five seconds. No hands? They drink.'),
make('f18','pair','choice','➕','选一个人，亮出你的社交账号。对方愿意就加你，不愿意你喝。','เลือกหนึ่งคน เปิดโซเชียลของคุณให้เขาดู ถ้าเขาอยากรู้จักก็แอดเลย ถ้าไม่ คุณดื่ม','Pick someone and show them your social account. They add you, or you drink.'),
make('f19','pair','reveal','📱','选一个人，用一个手机表情形容对方今晚给你的感觉，亮给对方看。','เลือกหนึ่งคน เลือกอีโมจิหนึ่งตัวที่บอกว่าคืนนี้เขาทำให้คุณรู้สึกยังไง แล้วเปิดให้เขาดู','Pick someone. Choose one emoji for how they make you feel tonight and show them.'),
make('f20','all','vote','👫','全桌指出最该在一起的两个人。两人都点头，就拥抱十秒；有人摇头，你喝。','ทุกคนชี้สองคนที่ควรได้คู่กันที่สุด ถ้าพยักหน้าทั้งคู่ กอดกัน 10 วินาที ถ้ามีคนส่ายหน้า คุณดื่ม','Everyone points at the two who should be together. Both nod? Hug for ten seconds. Anyone shakes their head? You drink.')
],
adult:[
make('a01','solo','reveal','🔥','比手指：在座有几个人你愿意亲？','ชูนิ้วตอบ: ในโต๊ะนี้มีกี่คนที่คุณยอมจูบ','Fingers up: how many people here would you kiss?'),
make('a02','all','match','⏰','你上次接吻是什么时候？1 这周，2 这个月，3 更久。全桌先出手指猜，你再亮答案，猜错的人喝。','คุณจูบครั้งล่าสุดเมื่อไหร่ 1 อาทิตย์นี้ 2 เดือนนี้ 3 นานกว่านั้น ให้ทุกคนชูนิ้วทายก่อน แล้วคุณเฉลย ใครทายผิดดื่ม','When was your last kiss? 1 this week, 2 this month, 3 longer ago. Everyone guesses with fingers, then you reveal. Wrong guesses drink.'),
make('a03','all','choice','🌙','第一次见面就和人接过吻的举手，举手的喝。没人举手，你喝。','ใครเคยจูบกับคนที่เพิ่งเจอกันครั้งแรก ยกมือแล้วดื่ม ถ้าไม่มีใครยก คุณดื่ม','Hands up if you’ve kissed someone the first time you met, then drink. No hands? You drink.'),
make('a04','all','match','❤️‍🔥','数到三，每人指一个最想亲的人。互相指到的两个人，接吻五秒，或者都喝。没人互指，你喝。','นับ 1-2-3 ทุกคนชี้คนที่อยากจูบที่สุด คู่ไหนชี้ตรงกัน จูบกัน 5 วินาที หรือดื่มทั้งคู่ ถ้าไม่มีคู่ไหนตรงกัน คุณดื่ม','On three, everyone points at who they’d most like to kiss. Mutual picks kiss for five seconds, or both drink. No match? You drink.'),
make('a05','pair','action','💋','选一个人，接吻五秒。','เลือกหนึ่งคน จูบกัน 5 วินาที','Pick someone. Kiss for five seconds.'),
make('a06','pair','action','🫦','选一个人，深吻十秒。','เลือกหนึ่งคน จูบแบบดูดดื่ม 10 วินาที','Pick someone. Kiss deeply for ten seconds.'),
make('a07','pair','action','🧛','选一个人，亲对方的脖子，停三秒。','เลือกหนึ่งคน จูบคอเขา ค้างไว้ 3 วินาที','Pick someone. Kiss their neck and hold for three seconds.'),
make('a08','pair','action','👂','选一个人，轻轻咬一下对方的耳垂。','เลือกหนึ่งคน งับติ่งหูเขาเบา ๆ','Pick someone. Gently nibble their earlobe.'),
make('a09','pair','match','🧊','选一个人，用嘴把一块冰传到对方嘴里。','เลือกหนึ่งคน ใช้ปากส่งน้ำแข็งหนึ่งก้อนเข้าปากเขา','Pick someone. Pass an ice cube from your mouth to theirs.'),
make('a10','pair','action','💧','选一个人，在对方锁骨上滴一滴杯里的酒或饮料，舔掉。','เลือกหนึ่งคน หยดเครื่องดื่มในแก้วลงบนไหปลาร้าเขาหนึ่งหยด แล้วเลียออก','Pick someone. Put one drop from your glass on their collarbone and lick it off.'),
make('a11','pair','action','🖤','选一个人，跨坐在对方腿上，面对面搂住脖子十秒。','เลือกหนึ่งคน นั่งคร่อมตักหันหน้าเข้าหากัน กอดคอเขาไว้ 10 วินาที','Pick someone. Straddle their lap face to face, arms around their neck, for ten seconds.'),
make('a12','pair','choice','🎯','选一个人，对方指自己身上一个地方，你亲那里。','เลือกหนึ่งคน ให้เขาชี้ตรงไหนก็ได้บนตัวเขา แล้วคุณจูบตรงนั้น','Pick someone. They point to a spot on their body. Kiss it.'),
make('a13','pair','match','🔢','选一个人，同时出手指：1 亲嘴，2 亲脖子，3 坐腿上。一样就做，不一样都喝。','เลือกหนึ่งคน ชูนิ้วพร้อมกัน 1 จูบปาก 2 จูบคอ 3 นั่งตัก ถ้าตรงกันก็ทำเลย ไม่ตรงกันดื่มทั้งคู่','Pick someone. Show fingers together: 1 lips, 2 neck, 3 lap. Match? Do it. No match? Both drink.'),
make('a14','pair','action','💫','选一个人，从对方的手腕一路亲到肩膀，至少五下。','เลือกหนึ่งคน จูบไล่จากข้อมือไปถึงไหล่ของเขา อย่างน้อย 5 ที','Pick someone. Kiss from their wrist up to their shoulder, at least five kisses.'),
make('a15','pair','choice','🧥','选一个人，让对方亲手脱掉你身上一件外套或饰品，下一张卡前不能拿回来。','เลือกหนึ่งคน ให้เขาถอดเสื้อคลุมหรือเครื่องประดับของคุณหนึ่งชิ้น ห้ามเอาคืนจนกว่าจะถึงการ์ดใบต่อไป','Pick someone. They take off your jacket or one accessory. No getting it back until the next card.'),
make('a16','pair','action','🫴','选一个人，让对方把手伸进你的外套，搂住你的腰十秒。没穿外套就贴身抱。','เลือกหนึ่งคน ให้เขาสอดมือเข้าไปในเสื้อคลุมของคุณ แล้วโอบเอวไว้ 10 วินาที ถ้าไม่ได้ใส่เสื้อคลุม ให้กอดกันแนบตัว','Pick someone. They slip their hands inside your jacket and hold your waist for ten seconds. No jacket? Hug close.'),
make('a17','all','choice','🙋','今晚愿意和你接吻的人举手。你选一个，亲五秒。没人举手，你喝。','คืนนี้ใครยอมจูบกับคุณ ยกมือ คุณเลือกหนึ่งคนแล้วจูบกัน 5 วินาที ถ้าไม่มีใครยก คุณดื่ม','Hands up if you’d kiss this player tonight. They pick one and kiss for five seconds. No hands? They drink.'),
make('a18','pair','duel','🤏','选一个人，嘴唇只隔一根手指，坚持十秒。谁先躲或先亲上，谁喝。','เลือกหนึ่งคน เอาปากเข้าใกล้กันให้ห่างแค่หนึ่งนิ้วมือ ค้างไว้ 10 วินาที ใครหลบก่อนหรือเผลอจูบก่อนดื่ม','Pick someone. Lips one finger apart for ten seconds. First to pull away or give in drinks.'),
make('a19','pair','action','💄','选一个人，在对方脖子上留一个吻痕。','เลือกหนึ่งคน ฝากรอยจูบไว้บนคอเขาหนึ่งรอย','Pick someone. Leave a love bite on their neck.'),
make('a20','pair','choice','😈','指一个今晚最想带走的人。对方点头，你就坐到对方腿上，直到下一张卡；摇头，你喝。','ชี้คนที่คืนนี้คุณอยากพากลับด้วยที่สุด ถ้าเขาพยักหน้า ไปนั่งตักเขาจนถึงการ์ดใบต่อไป ถ้าส่ายหน้า คุณดื่ม','Point at who you’d most like to take home tonight. They nod? Sit on their lap until the next card. They shake their head? You drink.')
]
};
