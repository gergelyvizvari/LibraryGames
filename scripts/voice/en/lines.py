W={1:'one',2:'two',3:'three',4:'four',5:'five',6:'six',7:'seven',8:'eight',9:'nine',10:'ten',11:'eleven',12:'twelve',13:'thirteen',14:'fourteen',15:'fifteen',16:'sixteen',17:'seventeen',18:'eighteen',19:'nineteen',20:'twenty'}
B={}
B['feed1']=('cheerful',[(f'I would like exactly {n}!',f'I would like exactly {W[n]}!') for n in range(3,11)])
B['feed2']=('cheerful',[(f'I would like exactly {n}!',f'I would like exactly {W[n]}!') for n in range(11,21)])
B['more1']=('happy',[(f'Yum! {n} more!',f'Yum! {W[n]} more!') for n in range(1,11)])
B['more2']=('happy',[(f'Yum! {n} more!',f'Yum! {W[n]} more!') for n in range(11,20)])
B['much1']=('playful',[(f'Too much! I only need {n}',f'Too much! I only need {W[n]}!') for n in range(1,11)])
B['much2']=('playful',[(f'Too much! I only need {n}',f'Too much! I only need {W[n]}!') for n in range(11,21)])
B['game']=('excited',[(s,s) for s in ['Oops! Here comes a new monster.','Yum, I am full!','Clever! Big cookies filled it up fast!','Every monster is full!']])
B['pet1']=('cheerful',[(s,s) for s in ['Pick a friend!','What shall we call me?','Yay, you’re here! Shall we play?','Open the present','I grew bigger!','A soft rug!','A cosy lamp!','A picture for the wall!','A plant!','A bouncy ball!']])
B['pet2']=('excited',[(s,s) for s in ['A snug little bed!','Party flags!','A shelf of books!']+[f'Hello! I am {n}!' for n in ['Puff','Berry','Momo','Choco','Plum','Bean']]])
if __name__=='__main__':
    import sys
    tone,ls=B[sys.argv[1]]
    print(f'[{tone}] '+'\n[long pause]\n'.join(s for _,s in ls))
