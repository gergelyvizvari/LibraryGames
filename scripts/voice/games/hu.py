# Lines of the old (painted) games, as the paper strip shows them → how they are spoken.
# A shown text starting with "~" is a pattern ({x} = anything): one general line for many versions.
W={1:'egy',2:'kettő',3:'három',4:'négy',5:'öt',6:'hat',7:'hét',8:'nyolc',9:'kilenc',10:'tíz',11:'tizenegy',12:'tizenkettő',13:'tizenhárom',14:'tizennégy',15:'tizenöt',16:'tizenhat',17:'tizenhét',18:'tizennyolc',19:'tizenkilenc',20:'húsz',21:'huszonegy',22:'huszonkettő'}
# Before a noun: "két makk", "huszonkét makk".
A={n:(w[:-5]+'két' if w.endswith('kettő') else w) for n,w in W.items()}
same=lambda ls:[(s,s) for s in ls]
B={}
# Feed the Monster (most lines were recorded already; these are the ones still missing)
B['fm']=('cheerful',same(['Ügyes! Ilyen kevés sütiből!']))
# Acorn Shop
B['shop1']=('cheerful',[(f'Ez {n} makkba kerül. Fizess pontosan!',f'Ez {A[n]} makkba kerül. Fizess pontosan!') for n in range(2,12)])
B['shop2']=('cheerful',[(f'Ez {n} makkba kerül. Fizess pontosan!',f'Ez {A[n]} makkba kerül. Fizess pontosan!') for n in range(12,23)])
B['shop3']=('playful',[(f'Ez már több, mint {n}! Vegyél vissza egyet.',f'Ez már több, mint {W[n]}! Vegyél vissza egyet.') for n in range(2,12)])
B['shop4']=('playful',[(f'Ez már több, mint {n}! Vegyél vissza egyet.',f'Ez már több, mint {W[n]}! Vegyél vissza egyet.') for n in range(12,23)]+same(['Pont annyi! Jó étvágyat!']))
# Puppy Spots
B['pup']=('cheerful',same(['Koppints egy foltra, és odaül egy kutyus','Jelöld meg, hová nem ülhet kutyus','Két kutyus egy sorban? Azt nem szeretik!','Két kutyus egy oszlopban? Azt nem szeretik!','Ennek a színnek már van kutyusa!','Túl közel! A kutyusok nem érhetnek össze.','Ebben a sorban nem maradt hely kutyusnak. Vegyél le egyet!','Ebben az oszlopban nem maradt hely kutyusnak. Vegyél le egyet!','Ezen a színen nem maradt hely kutyusnak. Vegyél le egyet!','Ez a kutyus már itt volt. Ő marad!','Minden kutyusnak megvan a helye!','Hibátlan! Boldog kutyusok!','Ez a kutyus rossz helyen ült.','Itt egy jó hely egy kutyusnak.']))
# Rainbow Mix
C=['narancssárga','zöld','lila','rózsaszín','világoskék','barackszínű','mentazöld','halványlila','barna','pirosas narancssárga','sárgás narancssárga','sárgászöld','kékeszöld','kékes lila','pirosas lila','sötét rózsaszín','halvány rózsaszín','halványkék','égszínkék']
P=['piros','sárga','kék','fehér']
B['rb1']=('cheerful',[(f'Szeretnék {c} sörényt!',)*2 for c in C])
B['rb2']=('playful',[(f'Ez {c} lett. Hasonlítsd össze azzal, amit kértem!',)*2 for c in P+C])
B['rb3']=('cheerful',[(f'Súgok: kell bele {p} is!',)*2 for p in P]+[(f'Súgok: {p} nem kell bele!',)*2 for p in P]+same(['Pont ilyen színű sörényt szeretnék!','Tegyél bele még egy cseppet, aztán keverd!','Tele a tál. Keverd össze, vagy vegyél ki egy cseppet!','Keverem, keverem…','Hm, ez más szín lett. Nézd meg lent, miből keverted!','Jók a festékek! Most azon változtass, melyikből hány csepp kell.','De szép sörény! Köszönöm!'])+[('~Ez {made} lett, nem {colour}. Nézd meg, miből keverted!','Ez nem az a szín lett, amit kértem. Nézd meg, miből keverted!')])
# Pegasus Post
B['peg']=('cheerful',same(['Kell minden levél! Egy felhőre csak egyszer szállhatok le.','Kell minden levél, aztán haza a szivárványkapun át!','Csak a mellettem lévő felhőre tudok átrepülni.','Ott már jártam. Minden felhőre csak egyszer!','A szivárványkapu akkor nyílik ki, ha minden levél a táskámban van.','Jaj, elakadtam! Lépj vissza, és próbálj más utat.','Próbáld ezt a felhőt!','Innen nem megy tovább. Lépj vissza egy kicsit!','Minden levél a táskámban van. Köszönöm!']))
# Hedgehog Post
B['hog']=('cheerful',same(['Merre van a borítékos ház? Rakd ki az utat nyilakkal!','Kész? Nyomd meg az Indulj gombot!','Megyek, megyek…','Hoppá, arra nincs út! Javítsd ki a piros kártyát.','Még nem értem oda. Kell még néhány lépés!','Nincs több hely. Koppints egy kártyára, hogy kivedd.','Megérkezett a levél. Köszönöm!']))
# Colour Sort (the strip shows "Kész!" with a sticker after it)
B['tube']=('cheerful',same(['Koppints egy kémcsőre, hogy felvedd','Most koppints oda, ahová önteni akarsz','Ez a szín nem illik oda!','Ez a kémcső tele van!','Nincs több lépés! Próbáld a Vissza vagy az Újra gombot.','Kész!']))
# Forest Feast
B['feast']=('cheerful',same(['Mindenki kér valamit. Ki hová üljön?','Én az ablak mellett szeretnék ülni.','Én a torta előtt szeretnék ülni.','Én a barátom mellé szeretnék ülni.','Én nem szeretnék mellé ülni.','Én bárhová leülök!','Valaki még szomorú. Ültesd át!','Mindenki boldog. Jó étvágyat!']))
if __name__=='__main__':
    import sys
    tone,ls=B[sys.argv[1]]
    print(f'[{tone}] '+'\n[long pause]\n'.join(s for _,s in ls))
