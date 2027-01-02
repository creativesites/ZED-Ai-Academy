from bake import *
Y,M,O='young','middleage','old'
cs=[
 dict(id='me',sex='male',h=1.81,muscle=.5,weight=.45,skin='young_african_male',brow='eyebrow001',hair=('short04','#1c1715'),shoe=('shoes03','#3a332c'),wear=[('toigo_suit_with_dinner_jacket',['#5a554c','#2c2d30',None,None,'#d8d1c4',None,'#d8d1c4','#4e4941','#d8d1c4'])],teeth=1),
 dict(id='tembo',sex='female',h=1.71,old=.62,muscle=.36,weight=.5,skin='middleage_african_female',brow='eyebrow003',hair=('short04','#aaa49b'),shoe=('shoes02','#1f1d1c'),wear=[('toigo_female_suit',['#33363c',None,None,'#d9d2c5','#26282d','#26282d',None]),('female_casualsuit01',[None,'#2c2f34'])],teeth=1,glasses=1),
 dict(id='chipo',sex='female',h=1.69,muscle=.34,weight=.42,skin='young_african_female',brow='eyebrow002',hair=('rehmanpolanski_hair_bun_brown','#1b1513'),shoe=('shoes02','#2a211d'),map='solid',wear=[('female_elegantsuit01',['#a2957f',None]),('female_casualsuit01',[None,'#33353a'])],teeth=1),
 dict(id='joseph',sex='male',h=1.83,old=.28,muscle=.55,weight=.55,skin='middleage_african_male',brow='eyebrow006',hair=('short04','#2a2624'),shoe=('shoes03','#241f1c'),wear=[('toigo_suit_with_dinner_jacket',['#4c535c','#34383f',None,None,'#8d8a83',None,'#8d8a83','#454b53','#8d8a83'])],teeth=1),
 dict(id='mutale',sex='male',h=1.76,muscle=.45,weight=.42,skin='young_african_male',brow='eyebrow008',hair=('short01','#1a1614'),shoe=('shoes01','#4a4038'),map='solid',wear=[('male_casualsuit03',['#b7b1a4','#3a3e45'])]),
 dict(id='anita',sex='female',h=1.66,old=.22,muscle=.35,weight=.5,eth=dict(asian=.5,caucasian=.3,african=.2),skin='middleage_asian_female',brow='eyebrow002',hair=('rehmanpolanski_hair_bun_brown','#33251e'),shoe=('shoes03','#2a2422'),lite=9000,wear=[('toigo_female_suit',['#6e5f55',None,'#6e5f55','#cfc7b9','#4a4038','#4a4038',None])]),
 dict(id='paul',sex='male',h=1.79,old=.6,muscle=.42,weight=.6,eth=dict(caucasian=1),skin='old_caucasian_male',eyes='brown',brow='eyebrow006',hair=('short02','#8d8881'),shoe=('shoes01','#3b3029'),map='solid',wear=[('male_casualsuit05',['#5d6157','#77706a','#4c5047','#cbc4b7'])]),
 dict(id='grace',sex='female',h=1.74,muscle=.4,weight=.48,skin='middleage_african_female',brow='eyebrow004',hair=('short03','#191412'),shoe=('shoes02','#1f1c1b'),map='solid',wear=[('female_casualsuit01',['#6b5a52','#33343a'])])]
cs[7]['hair']=('short04','#191412')
write(cs,'people.js')
d=json.load(open('/dev/stdin')) if 0 else None
