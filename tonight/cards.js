/* V0.3 — Original, single-device party challenges. No persistent roles or scores.
   Each card names its immediate participants, mechanic and complete action.
   Thai text is draft localization; native-speaker review remains pending. */
const make=(id,scope,kind,icon,zh,th,en)=>({id,scope,kind,icon,zh,th,en});
const CARD_SCOPES={
 solo:{zh:'你自己',th:'คุณคนเดียว',en:'You'},
 pair:{zh:'你＋自选搭档',th:'คุณ + คู่ที่เลือก',en:'You + chosen partner'},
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
make('i01','all','vote','🫵','倒数三秒，一起指出最会装无辜的人。','นับถอยหลัง 3 วินาที แล้วชี้คนที่ทำเป็นใสซื่อเก่งที่สุดพร้อมกัน','Count down from three. Point at the best actor at playing innocent.'),
make('i02','all','reveal','🙊','曾经把私聊消息发错对象的人举手。','ใครเคยส่งข้อความส่วนตัวผิดคน ยกมือ','Raise your hand if you have ever sent a private message to the wrong person.'),
make('i03','left','duel','😏','与左边的人对视五秒，先笑的人输。','สบตาคนทางซ้าย 5 วินาที ใครขำก่อนแพ้','Stare at the player on your left for five seconds. First to laugh loses.'),
make('i04','all','action','🎭','模仿同桌一人的坐姿和表情，大家指向猜到的人。','เลียนแบบท่านั่งและสีหน้าของคนหนึ่งในวง ให้ทุกคนชี้ว่าเป็นใคร','Copy one player’s posture and expression. Everyone points at their guess.'),
make('i05','pair','choice','⏰','选一个人，同时指向你俩中最容易迟到的人。','เลือกคนหนึ่ง แล้วชี้พร้อมกันว่าในสองคนนี้ใครมาสายบ่อยกว่า','Pick a partner. Both point at whichever of you is more likely to be late.'),
make('i06','all','match','👀','全桌闭眼，倒数三秒后睁眼看任意一人。互相对视的人击掌。','ทุกคนหลับตา นับถอยหลัง 3 วินาที ลืมตาแล้วมองคนหนึ่ง ถ้าสบตากันให้แปะมือ','Everyone closes their eyes. At three, look at someone. Any mutual gaze gets a high-five.'),
make('i07','three','duel','✊','猜左右谁会赢，然后让两边的人猜拳。平局再来一次。','ทายว่าคนซ้ายหรือขวาจะชนะ แล้วให้ทั้งสองเป่ายิ้งฉุบ ถ้าเสมอเล่นอีกครั้ง','Predict which neighbor wins. They play rock-paper-scissors; replay a tie.'),
make('i08','all','vote','📩','一起指出最可能凌晨给前任发消息的人。','ชี้พร้อมกันว่าใครน่าจะทักหาแฟนเก่าตอนดึกที่สุด','Everyone points to the person most likely to text an ex late at night.'),
make('i09','all','reveal','😳','曾经误以为别人喜欢自己的人举手。','ใครเคยเข้าใจผิดว่ามีคนชอบตัวเอง ยกมือ','Hands up if you have ever mistaken friendliness for flirting.'),
make('i10','right','duel','👈','倒数三秒，你指左或右，右边的人同时转头。方向相同，对方输。','นับถอยหลัง 3 วินาที คุณชี้ซ้ายหรือขวา คนขวาหันหน้าพร้อมกัน ถ้าหันตรงทิศที่คุณชี้ เขาแพ้','At three, point left or right while your right neighbor turns their head. If directions match, they lose.'),
make('i11','pair','action','🧢','与一位玩家交换帽子、眼镜或外搭。没有配饰就交换坐姿。','แลกหมวก แว่นตา หรือเสื้อคลุมกับคนหนึ่ง ถ้าไม่มีของให้เลียนแบบท่านั่งกัน','Swap a hat, glasses or outer layer with someone. No accessory? Copy each other’s pose.'),
make('i12','all','match','✋','倒数三秒，全桌同时出拳或张掌。少数派举手；平局结束。','นับถอยหลัง 3 วินาที ทุกคนกำมือหรือแบมือพร้อมกัน ฝั่งคนน้อยยกมือ ถ้าเสมอจบรอบ','At three, show fist or open palm. The minority raises their hands; a tie ends the round.'),
make('i13','right','choice','🧐','猜右边的人是夜猫子还是早起党：1 夜猫子，2 早起。对方随后亮答案。','ทายคนทางขวา: 1 นอนดึก 2 ตื่นเช้า ให้เขาเฉลยด้วยนิ้ว','Guess your right neighbor: 1 night owl or 2 early bird. They reveal their answer.'),
make('i14','all','vote','🎬','如果这桌人一起演电影，指出最像反派角色的人。','ถ้าโต๊ะนี้เล่นหนังด้วยกัน ชี้คนที่เหมาะกับบทตัวร้ายที่สุด','If the table were a movie cast, point at its best villain.'),
make('i15','solo','action','😎','让任意一人做个鬼脸；你立刻一模一样地复制。','ให้คนหนึ่งทำหน้าตลก แล้วคุณเลียนแบบให้เหมือนทันที','Ask someone to make a ridiculous face. Copy it instantly.'),
make('i16','all','reveal','🫣','曾经假装忙碌，只为躲掉一个约会或聚会的人举手。','ใครเคยแกล้งทำเป็นยุ่งเพื่อเลี่ยงนัดหรือปาร์ตี้ ยกมือ','Hands up if you have ever pretended to be busy to avoid a date or party.'),
make('i17','all','choice','📱','手机只剩5%电：1 回家，2 借充电器，3 继续玩。大家同时亮手指。','มือถือเหลือ 5%: 1 กลับบ้าน 2 ยืมที่ชาร์จ 3 เล่นต่อ ทุกคนชูนิ้วพร้อมกัน','Phone at 5%: 1 go home, 2 borrow a charger, 3 keep partying. Show fingers together.'),
make('i18','pair','duel','🖐️','选一人。你连续三次出拳或张掌，搭档要立刻做相反动作；三次都对就赢。','เลือกคนหนึ่ง คุณกำมือหรือแบมือ 3 ครั้ง ให้คู่ทำท่าตรงข้ามทันที ถ้าถูกครบเขาชนะ','Choose a partner. Show fist or palm three times; they immediately show the opposite. All three correct wins.'),
make('i19','all','reveal','🤫','曾经忘了对方名字，却假装认识很久的人举手。','ใครเคยลืมชื่ออีกฝ่าย แต่ทำเป็นรู้จักกันมานาน ยกมือ','Hands up if you’ve ever forgotten someone’s name but pretended you’ve known them for ages.'),
make('i20','three','match','✌️','你和左右两人同时出一、二或三根手指。三个人一样就庆祝击掌。','คุณและคนข้างทั้งสองชู 1, 2 หรือ 3 นิ้วพร้อมกัน ถ้าตรงกันทั้งสามคนให้แปะมือฉลอง','You and both neighbors show one, two or three fingers together. All match? Celebrate with a high-five.')
],
flirt:[
make('f01','all','vote','💘','倒数三秒，一起指出今晚最有魅力的人。','นับถอยหลัง 3 วินาที แล้วชี้คนที่มีเสน่ห์ที่สุดคืนนี้พร้อมกัน','Count down from three. Point at tonight’s most charming person.'),
make('f02','pair','match','💕','选一人，双方同时亮出：1 朋友，2 有好感，3 想约会。','เลือกคู่ แล้วชูนิ้วพร้อมกัน: 1 เพื่อน 2 รู้สึกดีด้วย 3 อยากเดต','Choose a partner. Reveal together: 1 friends, 2 attracted, 3 would date.'),
make('f03','left','duel','👀','邀请左边的人近距离对视五秒，谁先笑谁输。','ชวนคนซ้ายสบตาใกล้ ๆ 5 วินาที ใครขำก่อนแพ้','Invite your left neighbor to close eye contact for five seconds. First to laugh loses.'),
make('f04','solo','choice','🌹','向你想再次见的人发出下次单独约会的邀请。','ชวนคนที่คุณอยากเจออีกไปเดตกันสองคนครั้งหน้า','Invite someone you want to see again on a one-on-one date.'),
make('f05','all','reveal','✨','曾经对第一次见面的人一见钟情的人举手。','ใครเคยตกหลุมรักคนที่เพิ่งเจอครั้งแรก ยกมือ','Hands up if you have fallen for someone at first sight.'),
make('f06','pair','action','🤝','选一人。一起选择牵手五秒或击掌。','เลือกคนหนึ่ง แล้วเลือกด้วยกันว่าจะจับมือ 5 วินาทีหรือแปะมือ','Choose someone. Together, choose a five-second handhold or a high-five.'),
make('f07','all','vote','😉','同时指出最容易让别人误会自己在调情的人。','ชี้พร้อมกันว่าใครทำให้คนอื่นคิดว่ากำลังจีบง่ายที่สุด','Point at the person most likely to be mistaken for flirting.'),
make('f08','pair','choice','🫣','猜搭档喜欢主动追人还是被追：1 主动，2 被追。对方亮答案。','ทายคู่: 1 ชอบเป็นฝ่ายจีบ 2 ชอบให้คนมาจีบ แล้วให้คู่เฉลย','Guess your partner: 1 prefers making the first move, 2 being approached. They reveal.'),
make('f09','three','vote','💌','让左右两人同时指出他们认为最适合与你约会的人。','ให้คนซ้ายและขวาชี้พร้อมกันว่าใครน่าจะเข้ากับคุณในเดตที่สุด','Both neighbors point at who they think would be your best date.'),
make('f10','all','choice','🌟','第一眼最在意什么？1 长相，2 笑容，3 穿搭。全桌同时亮手指。','สิ่งแรกที่สะดุดตา: 1 หน้าตา 2 รอยยิ้ม 3 การแต่งตัว ทุกคนชูนิ้วพร้อมกัน','What catches your eye first? 1 looks, 2 smile, 3 style. Everyone reveals together.'),
make('f11','pair','action','🫶','选一人。如果双方愿意，肩贴肩保持五秒。','เลือกคนหนึ่ง ถ้าทั้งคู่โอเค ให้นั่งไหล่แนบกัน 5 วินาที','Choose someone. If you both want to, sit shoulder to shoulder for five seconds.'),
make('f12','solo','choice','💞','只用一个手势，邀请一位有好感的人坐近一点。','ใช้ท่าทางเพียงท่าเดียว ชวนคนที่ถูกใจมานั่งใกล้ขึ้น','Use just one gesture to invite someone you like to sit closer.'),
make('f13','all','match','📲','倒数三秒，同时指向最想交换联系方式的人。互选者可以交换。','นับถอยหลัง 3 วินาที ชี้คนที่อยากแลกช่องทางติดต่อ ถ้าชี้หากันค่อยแลกกันได้','At three, point at who you’d like to stay in touch with. Mutual matches may swap contacts.'),
make('f14','right','choice','🌙','猜右边的人喜欢哪种约会：1 夜市，2 安静酒吧，3 二人晚餐。随后揭晓。','ทายเดตที่คนขวาชอบ: 1 ตลาดกลางคืน 2 บาร์ชิล ๆ 3 ดินเนอร์สองคน แล้วเฉลย','Guess your right neighbor’s date: 1 night market, 2 quiet bar, 3 dinner for two. Then reveal.'),
make('f15','pair','duel','😳','选一个愿意的搭档，面对面保持一掌距离，先笑的人输。','เลือกคู่ที่โอเค หันหน้าเข้าหากันห่างหนึ่งฝ่ามือ ใครขำก่อนแพ้','With a willing partner, face each other a palm’s width apart. First to laugh loses.'),
make('f16','all','reveal','🤭','曾经偷偷喜欢过朋友的人举手。','ใครเคยแอบชอบเพื่อนตัวเอง ยกมือ','Raise your hand if you have ever secretly liked a friend.'),
make('f17','solo','choice','📸','指一个人：你最愿意和谁拍今晚的合照？不用真的拍。','ชี้หนึ่งคนที่อยากถ่ายรูปคู่ด้วยที่สุดคืนนี้ ไม่ต้องถ่ายจริง','Point at who you’d most like a photo with tonight. No actual photo needed.'),
make('f18','pair','match','💗','两人同时亮出喜欢对方的：1 眼神，2 笑容，3 气质。','ทั้งคู่ชูนิ้วพร้อมกันว่าชอบอะไรในตัวอีกฝ่าย: 1 สายตา 2 รอยยิ้ม 3 เสน่ห์','Both reveal what you like most about the other: 1 eyes, 2 smile, 3 vibe.'),
make('f19','all','vote','👫','用两只手分别指出在座最有情侣感的两个人。','ใช้สองมือชี้คนสองคนในวงที่ดูเหมาะจะเป็นคู่กันที่สุด','Use both hands to point out the two people with the best couple chemistry.'),
make('f20','pair','action','🤍','邀一位搭档，双方选择击掌或手背吻。','ชวนคู่หนึ่งคน แล้วเลือกด้วยกันว่าจะแปะมือหรือจุ๊บหลังมือ','Invite a partner. Together choose a high-five or a kiss on the hand.')
],
adult:[
make('a01','all','reveal','🌙','有过一夜情经历、愿意公开的人举手。','ใครเคยมีความสัมพันธ์แบบคืนเดียวและอยากเปิดเผย ยกมือ','If you’ve had a one-night stand and want to share, raise your hand.'),
make('a02','pair','match','💋','选一位愿意的搭档。同时亮出：1 脸颊吻，2 嘴唇吻。双方同选才进行。','เลือกคู่ที่ยินดี ชูนิ้วพร้อมกัน: 1 หอมแก้ม 2 จูบปาก ทำเมื่อเลือกตรงกันและทั้งคู่โอเค','Choose a willing partner. Reveal: 1 cheek kiss, 2 lip kiss. Only do it if you match and both want to.'),
make('a03','left','action','🔥','向左边的成年人发出一次三秒亲吻邀请。','ชวนผู้ใหญ่ทางซ้ายจูบกัน 3 วินาที','Invite the adult on your left to a three-second kiss.'),
make('a04','all','reveal','🙈','曾经在第一场约会结束前接吻的人举手。','ใครเคยจูบกันก่อนจบเดตแรก ยกมือ','Hands up if you’ve kissed someone before the first date ended.'),
make('a05','pair','match','❤️','选一人，同时亮出：1 想做朋友，2 想单独约会，3 想亲吻。只公布选择。','เลือกคนหนึ่ง ชูนิ้วพร้อมกัน: 1 อยากเป็นเพื่อน 2 อยากเดตกันสองคน 3 อยากจูบ แค่เปิดเผยคำตอบ','Choose someone. Reveal: 1 friends, 2 date alone, 3 kiss. Just reveal your choices.'),
make('a06','pair','action','🪑','邀请一位成年人坐在你腿上三秒；座位不方便就选择靠肩。','ชวนผู้ใหญ่คนหนึ่งนั่งตัก 3 วินาที ถ้าที่นั่งไม่สะดวกให้เลือกพิงไหล่','Invite an adult to sit on your lap for three seconds; offer a shoulder lean if seating is unsuitable.'),
make('a07','all','vote','👄','全桌指出今晚最可能主动提出接吻的人。','ทุกคนชี้คนที่น่าจะเป็นฝ่ายชวนจูบก่อนคืนนี้','Everyone points at who is most likely to initiate a kiss tonight.'),
make('a08','pair','duel','🫂','和愿意的搭档额头轻贴，保持五秒；谁先笑谁输。','กับคู่ที่โอเค เอาหน้าผากแตะกันเบา ๆ 5 วินาที ใครขำก่อนแพ้','With a willing partner, touch foreheads lightly for five seconds. First to laugh loses.'),
make('a09','all','reveal','💄','在同一晚和不同的人接过吻、愿意公开的人举手。','ใครเคยจูบคนละคนในคืนเดียวและอยากเปิดเผย ยกมือ','If you’ve kissed different people on the same night and want to share, raise your hand.'),
make('a10','pair','choice','🫴','向一位成人伸出手。对方选择牵手、手背吻或摆手跳过。','ยื่นมือให้ผู้ใหญ่หนึ่งคน ให้เขาเลือกจับมือ จุ๊บหลังมือ หรือโบกมือขอผ่าน','Offer your hand to an adult. They choose to hold it, kiss it or wave to pass.'),
make('a11','solo','reveal','🤫','用点头或摇头回答：曾经故意向心动的人隐瞒自己的好感吗？','พยักหน้าหรือส่ายหน้า: เคยตั้งใจซ่อนความรู้สึกจากคนที่ชอบไหม','Nod or shake your head: Have you ever deliberately hidden your attraction to someone?'),
make('a12','three','choice','🌶️','左右两人猜你的接吻偏好：1 主动，2 被主动。你随后亮答案。','ให้คนซ้ายและขวาทายสไตล์การจูบของคุณ: 1 เริ่มก่อน 2 ให้อีกฝ่ายเริ่ม แล้วเฉลย','Both neighbors guess your kissing style: 1 initiate, 2 be approached. Reveal your answer.'),
make('a13','pair','action','🖤','邀请一位愿意的成人，坐近并搂腰五秒。','ชวนผู้ใหญ่ที่โอเคมานั่งใกล้กัน แล้วโอบเอวกัน 5 วินาที','Invite a willing adult to sit close with arms around each other’s waists for five seconds.'),
make('a14','all','choice','❣️','第一次见面就接吻，你能接受吗？1 可以，2 不行。全桌同时亮答案。','จูบกันตั้งแต่พบครั้งแรก โอเคไหม? 1 ได้ 2 ไม่ได้ ทุกคนชูนิ้วพร้อมกัน','Would you kiss on the first meeting? 1 yes, 2 no. Reveal together.'),
make('a15','pair','choice','🌃','向一位成人发出散场后单独相处的邀请，对方用点头或摇头回应。','ชวนผู้ใหญ่คนหนึ่งไปใช้เวลาสองคนหลังปาร์ตี้ ให้เขาพยักหน้าหรือส่ายหน้า','Invite an adult to spend time alone after the party. They nod or shake their head.'),
make('a16','all','reveal','🫦','曾经接吻后才知道对方名字、愿意分享的人举手。','ใครเคยจูบกันแล้วค่อยรู้ชื่ออีกฝ่ายและอยากแชร์ ยกมือ','If you’ve kissed someone before learning their name and want to share, raise your hand.'),
make('a17','right','action','💌','问右边的成年人是否愿意给你一个脸颊吻，对方可直接回应。','ถามผู้ใหญ่ทางขวาว่าอยากหอมแก้มคุณไหม ให้ตอบได้ตรง ๆ','Ask the adult on your right for a cheek kiss. They can answer directly.'),
make('a18','pair','match','👐','与你选的成人背对背，同时伸出左手或右手。若同侧，可选择牵手五秒。','หันหลังชนกันกับผู้ใหญ่ที่เลือก ยื่นมือซ้ายหรือขวาพร้อมกัน ถ้าตรงกัน เลือกจับมือ 5 วินาทีได้','Face away from your chosen adult. Show left or right hand together. Match? You may hold hands for five seconds.'),
make('a19','all','choice','💬','你更容易被什么吸引？1 外貌，2 身体吸引力，3 相处感觉。一起亮手指。','อะไรดึงดูดคุณที่สุด? 1 หน้าตา 2 แรงดึงดูดทางกาย 3 ความรู้สึกเวลาอยู่ด้วยกัน ชูนิ้วพร้อมกัน','What attracts you most? 1 looks, 2 physical chemistry, 3 how it feels together. Reveal together.'),
make('a20','all','reveal','😈','曾经和朋友发展过超越友情的关系、愿意分享的人举手。','ใครเคยพัฒนาความสัมพันธ์เกินเพื่อนกับเพื่อนของตัวเองและอยากแชร์ ยกมือ','If a friendship has ever become intimate and you want to share, raise your hand.')
]
};
