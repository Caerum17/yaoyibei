/* V0.5 (2026-12-28): ice deck replaced by 22 short cards whose copies follow the number of players (see deck.js).
   Flirt and After Dark keep the V0.4 cards: "do it, or take a sip". Card numbers match the review doc (B/C 1-20).
   Framework from GPT V0.3 — Original, single-device party challenges. No persistent roles or scores.
   Each card names its immediate participants, mechanic and complete action.
   Thai text is draft localization; native-speaker review remains pending. */
const make=(id,scope,kind,icon,zh,th,en)=>({id,scope,kind,icon,zh,th,en});
/* 破冰：type drink=直接饮用，safe=幸免，play=互动；table=全桌题；count(人数)=张数（最低 1）；min2:false=两人时不用；two=两人时的说法 */
const ice=(id,type,icon,count,zh,th,en,more={})=>({id,type,icon,count,zh,th,en,...more});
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
ice('i01','drink','🍺',n=>n+2,'自己喝一口','คุณดื่ม 1 อึก','You take a sip'),
ice('i02','drink','🍻',n=>Math.ceil(n/2),'自己喝半杯','คุณดื่มครึ่งแก้ว','You drink half a glass'),
ice('i03','safe','🍀',n=>Math.ceil(n/2),'这轮幸免！','รอบนี้รอดตัว!','Safe this round!'),
ice('i04','drink','👈',n=>n,'左边的人喝','คนทางซ้ายดื่ม','Person on your left drinks',{two:{zh:'对方喝',th:'อีกฝ่ายดื่ม',en:'The other player drinks',icon:'🫵'}}),
ice('i05','drink','👉',n=>n,'右边的人喝','คนทางขวาดื่ม','Person on your right drinks',{min2:false}),
ice('i06','drink','🫵',n=>n,'指定一个人喝','เลือกหนึ่งคนให้ดื่ม','Pick someone to drink'),
ice('i07','play','🎂',n=>n-2,'猜左边的人几月生，猜错你喝','ทายว่าคนทางซ้ายเกิดเดือนอะไร ทายผิดคุณดื่ม','Guess the birth month of the person on your left. Wrong? You drink',{two:{zh:'猜对方几月生，猜错你喝',th:'ทายว่าอีกฝ่ายเกิดเดือนอะไร ทายผิดคุณดื่ม',en:'Guess the other player’s birth month. Wrong? You drink'}}),
ice('i08','play','💘',n=>n,'猜右边的人有没有对象，猜错你喝','ทายว่าคนทางขวามีแฟนไหม ทายผิดคุณดื่ม','Guess if the person on your right is taken. Wrong? You drink',{two:{zh:'猜对方有没有对象，猜错你喝',th:'ทายว่าอีกฝ่ายมีแฟนไหม ทายผิดคุณดื่ม',en:'Guess if the other player is taken. Wrong? You drink'}}),
ice('i09','play','🫶',n=>n-1,'找个人比心，对方不接你喝','ทำมือรูปหัวใจให้ใครสักคน ถ้าเขาไม่ทำตอบ คุณดื่ม','Make a hand heart at someone. Not returned? You drink'),
ice('i10','play','🤳',n=>n-2,'秀出最近一张自拍','โชว์เซลฟี่รูปล่าสุด','Show your latest selfie'),
ice('i11','play','📲',n=>n-2,'找个还没互关的人交换 IG','แลก IG กับคนที่ยังไม่ได้ฟอลกัน','Swap IG with someone you don’t follow yet'),
ice('i12','play','😍',n=>n-1,'指出今晚谁是你的菜','ชี้คนที่ตรงสเปกคุณที่สุดคืนนี้','Point at your type tonight'),
ice('i13','play','🔢',n=>n-3,'找个人心里想个数 0–9，猜错你喝','เลือกหนึ่งคนให้นึกเลข 0–9 ในใจ คุณทายผิด คุณดื่ม','Someone thinks of a number, 0–9. Guess wrong? You drink'),
ice('i14','play','♌',n=>n-3,'右边的人猜你的星座，猜对你喝','ให้คนทางขวาทายราศีคุณ ทายถูกคุณดื่ม','Person on your right guesses your star sign. Correct? You drink',{two:{zh:'对方猜你的星座，猜对你喝',th:'ให้อีกฝ่ายทายราศีคุณ ทายถูกคุณดื่ม',en:'The other player guesses your star sign. Correct? You drink'}}),
ice('i15','play','✌️',n=>n-1,'找个人猜拳，输的喝','เป่ายิ้งฉุบกับใครสักคน คนแพ้ดื่ม','Rock-paper-scissors with someone. Loser drinks'),
ice('i16','play','🌊',n=>n-2,'指出今晚的海王，被指的人喝','ชี้คนที่เจ้าชู้ที่สุดคืนนี้ คนโดนชี้ดื่ม','Point at tonight’s biggest player. They drink'),
ice('i17','play','🖼️',()=>1,'全桌亮壁纸，用自己照片的喝','ทุกคนโชว์วอลเปเปอร์มือถือ ใครใช้รูปตัวเองดื่ม','Everyone shows their wallpaper. If it’s you, drink',{table:true}),
ice('i18','play','🔋',()=>1,'全桌亮电量，最低的喝','ทุกคนโชว์แบตมือถือ แบตน้อยสุดดื่ม','Everyone shows their battery. Lowest drinks',{table:true}),
ice('i19','play','☝️',()=>1,'全桌同时指人，没人指的喝','ทุกคนชี้พร้อมกัน ใครไม่มีคนชี้ดื่ม','Everyone points at once. Nobody points at you? Drink',{table:true,min2:false}),
ice('i20','play','💞',()=>1,'全桌两两比心，落单的喝','ทุกคนจับคู่ทำมือรูปหัวใจ ใครไม่มีคู่ดื่ม','Everyone pairs up for hand hearts. Left out? Drink',{table:true,min2:false}),
ice('i21','play','🥂',()=>1,'去跟隔壁桌敬一杯','ไปชนแก้วกับโต๊ะข้าง ๆ','Go toast the next table'),
ice('i22','play','💌',()=>1,'找隔壁桌的人要个 IG','ไปขอ IG คนโต๊ะข้าง ๆ','Get an IG from someone at the next table')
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
/* 暧昧、成人的牌堆参数。rare：要道具、涉及个人信息或不宜频繁重复的题，张数更少。min2：两人时没法玩的集体题 */
for(const c of [...DECKS.flirt,...DECKS.adult]){
 if(['f07','f08','f09','f18','f19','a09','a15','a19','a20'].includes(c.id))c.rare=true;
 if(['f02','f03','f15','f17','f20','a04','a17'].includes(c.id))c.min2=false;
}
if(typeof module==='object')module.exports={DECKS,CARD_SCOPES,CARD_KINDS};
