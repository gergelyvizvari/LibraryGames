W={1:'egy',2:'kettő',3:'három',4:'négy',5:'öt',6:'hat',7:'hét',8:'nyolc',9:'kilenc',10:'tíz',11:'tizenegy',12:'tizenkettő',13:'tizenhárom',14:'tizennégy',15:'tizenöt',16:'tizenhat',17:'tizenhét',18:'tizennyolc',19:'tizenkilenc',20:'húsz'}
B={}
B['feed1']=('cheerful',[(f'Pontosan ennyit kérek: {n}!',f'Pontosan ennyit kérek: {W[n]}!') for n in range(3,11)])
B['feed2']=('cheerful',[(f'Pontosan ennyit kérek: {n}!',f'Pontosan ennyit kérek: {W[n]}!') for n in range(11,21)])
B['more1']=('happy',[(f'Nyami! Még {n} kell!',f'Nyami! Még {W[n]} kell!') for n in range(1,11)])
B['more2']=('happy',[(f'Nyami! Még {n} kell!',f'Nyami! Még {W[n]} kell!') for n in range(11,20)])
B['much1']=('playful',[(f'Ez túl sok! Csak {n} kell',f'Ez túl sok! Csak {W[n]} kell!') for n in range(1,11)])
B['much2']=('playful',[(f'Ez túl sok! Csak {n} kell',f'Ez túl sok! Csak {W[n]} kell!') for n in range(11,21)])
B['game']=('excited',[(s,s) for s in ['Hoppá! Jön egy új szörny.','Nyami, jóllaktam!','Ügyes! A nagy sütiktől gyorsan jóllakott!','Minden szörny jóllakott!']])
B['pet1']=('cheerful',[(s,s) for s in ['Válassz egy barátot!','Mi legyen a nevem?','Hurrá, itt vagy! Játsszunk?','Bontsd ki az ajándékot','Megnőttem!','Egy puha szőnyeg!','Egy meleg fényű lámpa!','Egy kép a falra!','Egy szobanövény!','Egy pattogós labda!']])
B['pet2']=('excited',[(s,s) for s in ['Egy puha kis ágy!','Zászlófüzér!','Egy polc könyvekkel!']+[f'Szia! Én vagyok {n}!' for n in ['Pufi','Bogyó','Mumu','Csoki','Szilva','Málna']]])
if __name__=='__main__':
    import sys
    tone,ls=B[sys.argv[1]]
    print(f'[{tone}] '+'\n[long pause]\n'.join(s for _,s in ls))
