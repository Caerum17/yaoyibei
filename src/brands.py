# 常见酒品牌库：显示名, 搜索别名(空格分隔), 种类, 常见容量ml
B = """
孟买蓝宝石 Bombay Sapphire|bombay 孟买|gin|700
添加利 Tanqueray|tanqueray 添加利 坦奎瑞|gin|700
必富达 Beefeater|beefeater 必富达 将军|gin|700
亨利爵士 Hendrick's|hendricks 亨利爵士 亨德里克斯|gin|700
哥顿 Gordon's|gordons 哥顿 戈登|gin|700
植物学家 The Botanist|botanist 植物学家|gin|700
罗库 Roku Gin|roku 六|gin|700
猴王47 Monkey 47|monkey 47 猴王|gin|500
希普史密斯 Sipsmith|sipsmith|gin|700
Iron Balls Gin|iron balls ไอรอนบอลส์|gin|700
Gilbey's 金酒 Gilbey's Special Dry Gin|gilbeys gilbey special dry กิลบีย์ 吉尔贝|gin|700
绝对 Absolut|absolut 绝对 瑞典|vodka|700
灰雁 Grey Goose|grey goose 灰雁|vodka|700
斯米诺 Smirnoff|smirnoff 斯米诺 皇冠|vodka|700
Gilbey's 伏特加 Gilbey's Vodka|gilbeys gilbey vodka กิลบีย์ 吉尔贝|vodka|1000
雪树 Belvedere|belvedere 雪树|vodka|700
苏连红 Stolichnaya|stolichnaya stoli 苏连红|vodka|700
诗珞珂 Cîroc|ciroc 诗珞珂|vodka|700
Tito's|titos 蒂托|vodka|750
百加得白朗姆 Bacardi Carta Blanca|bacardi 百加得 carta blanca 白|white_rum|700
百加得黑朗姆 Bacardi Carta Negra|bacardi 百加得 carta negra 黑|dark_rum|700
摩根船长 Captain Morgan|captain morgan 摩根船长|dark_rum|700
哈瓦那俱乐部3年 Havana Club 3|havana club 哈瓦那 3年|white_rum|700
哈瓦那俱乐部7年 Havana Club 7|havana club 哈瓦那 7年|dark_rum|700
海妖 Kraken|kraken 海妖 克拉肯|dark_rum|700
萨凯帕 Zacapa|zacapa 萨凯帕|dark_rum|700
外交官 Diplomático|diplomatico 外交官|dark_rum|700
马利宝 Malibu|malibu 马利宝 椰子|white_rum|700
桑颂 SangSom|sangsom แสงโสม 桑颂 sang som|dark_rum|700
湄公 Mekhong|mekhong แม่โขง 湄公|dark_rum|700
Chalong Bay 朗姆|chalong bay ฉลองเบย์ 普吉|white_rum|700
培恩 Patrón Silver|patron 培恩 silver|tequila|750
豪帅快活 Jose Cuervo|jose cuervo 豪帅 快活 金|tequila|700
唐胡里奥 Don Julio|don julio 唐胡里奥|tequila|750
奥美加 Olmeca|olmeca 奥美加|tequila|700
1800 Tequila|1800|tequila|750
Espolòn|espolon 埃斯波隆|tequila|750
占边 Jim Beam|jim beam 占边|bourbon|700
美格 Maker's Mark|makers mark 美格|bourbon|700
野火鸡 Wild Turkey|wild turkey 野火鸡|bourbon|700
水牛足迹 Buffalo Trace|buffalo trace 水牛足迹|bourbon|700
四玫瑰 Four Roses|four roses 四玫瑰|bourbon|700
活福 Woodford Reserve|woodford 活福|bourbon|700
杰克丹尼 Jack Daniel's|jack daniels 杰克丹尼 杰克丹尼尔|bourbon|700
尊尼获加红牌 Johnnie Walker Red|johnnie walker 尊尼获加 红方 红牌 red|scotch|700
尊尼获加黑牌 Johnnie Walker Black|johnnie walker 尊尼获加 黑方 黑牌 black|scotch|700
芝华士12年 Chivas Regal 12|chivas 芝华士|scotch|700
百龄坛 Ballantine's|ballantines 百龄坛|scotch|700
三只猴子 Monkey Shoulder|monkey shoulder 三只猴子 猴肩|scotch|700
格兰菲迪12年 Glenfiddich 12|glenfiddich 格兰菲迪|scotch|700
格兰威特12年 The Glenlivet 12|glenlivet 格兰威特|scotch|700
麦卡伦12年 Macallan 12|macallan 麦卡伦|scotch|700
拉弗格10年 Laphroaig 10|laphroaig 拉弗格|scotch|700
威雀 Famous Grouse|famous grouse 威雀|scotch|700
帝王 Dewar's|dewars 帝王|scotch|700
尊美醇 Jameson|jameson 尊美醇 爱尔兰|scotch|700
三得利角瓶 Suntory Kakubin|suntory 三得利 角瓶 kakubin 角|scotch|700
三得利季 Suntory Toki|suntory toki 季|scotch|700
一甲 Nikka From the Barrel|nikka 一甲 余市 竹鹤|scotch|500
100 Pipers|100 pipers ร้อยไปเปอร์ 百笛人|scotch|700
Blend 285|blend 285 เบลนด์|scotch|700
Spey Royal|spey royal สเปย์รอยัล|scotch|700
Hong Thong 红天鹅|hong thong หงส์ทอง 红天鹅|scotch|700
Benmore|benmore เบนมอร์|scotch|700
轩尼诗VS Hennessy VS|hennessy 轩尼诗 vs|brandy|700
人头马VSOP Rémy Martin VSOP|remy martin 人头马 vsop|brandy|700
马爹利 Martell|martell 马爹利|brandy|700
Regency 丽晶白兰地|regency รีเจนซี่ 丽晶|brandy|700
君度 Cointreau|cointreau 君度|triple_sec|700
柑曼怡 Grand Marnier|grand marnier 柑曼怡|triple_sec|700
迪凯堡橙皮 De Kuyper Triple Sec|de kuyper dekuyper 迪凯堡 triple sec|triple_sec|700
仙山露红 Cinzano Rosso|cinzano rosso 仙山露 红|sweet_vermouth|750
马天尼红威末 Martini Rosso|martini rosso 马天尼 红|sweet_vermouth|750
马天尼干威末 Martini Extra Dry|martini extra dry 马天尼 干|dry_vermouth|750
诺丽普拉 Noilly Prat|noilly prat 诺丽普拉|dry_vermouth|750
卡帕诺 Carpano Antica|carpano antica 卡帕诺|sweet_vermouth|1000
金巴利 Campari|campari 金巴利|campari|700
阿佩罗 Aperol|aperol 阿佩罗 开胃酒|aperol|700
甘露 Kahlúa|kahlua 甘露 咖啡|coffee_liqueur|700
迪莎罗娜 Disaronno|disaronno 迪莎罗娜 杏仁|amaretto|700
百利甜 Baileys|baileys 百利甜 百利|irish_cream|700
马天尼起泡 Martini Prosecco|martini prosecco 起泡|sparkling_wine|750
酩悦香槟 Moët & Chandon|moet 酩悦 香槟 champagne|sparkling_wine|750
象牌 Chang|chang ช้าง 象牌 象|beer|620
狮牌 Leo|leo ลีโอ 狮牌 豹|beer|620
胜狮 Singha|singha สิงห์ 胜狮|beer|630
Archa|archa อาชา|beer|620
Federbräu|federbrau federbräu เฟดเดอร์บรอย|beer|620
喜力 Heineken|heineken 喜力|beer|330
虎牌 Tiger|tiger 虎牌|beer|330
朝日 Asahi|asahi 朝日 super dry|beer|330
麒麟 Kirin|kirin 麒麟 一番榨|beer|330
科罗娜 Corona|corona 科罗娜|beer|355
青岛 Tsingtao|tsingtao 青岛|beer|330
雪花 Snow|snow 雪花 勇闯天涯|beer|500
百威 Budweiser|budweiser 百威|beer|330
嘉士伯 Carlsberg|carlsberg 嘉士伯|beer|330
生力 San Miguel|san miguel 生力|beer|330
福佳白 Hoegaarden|hoegaarden 福佳 白啤|beer|330
"""
def rows():
    for line in B.strip().splitlines():
        n,a,t,s=line.split("|"); yield [n,a.lower(),t,int(s)]
